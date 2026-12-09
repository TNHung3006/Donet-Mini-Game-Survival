import { ObjectPool } from './ObjectPool.js';
import { SpatialGrid } from './SpatialGrid.js';
import { InputManager } from './InputManager.js';
import { WORLD_SIZE, pickRandomMapId } from '../config/maps.js';
import { MAX_STAGE, getStageConfig } from '../config/stages.js';
import { GameMap } from '../world/GameMap.js';
import { Camera } from '../world/Camera.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Projectile } from '../entities/Projectile.js';
import { ExperienceGem } from '../entities/ExperienceGem.js';
import { Particle, FloatingText } from '../entities/Particle.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SkillSystem } from '../systems/SkillSystem.js';
import { WaveDirector } from '../systems/WaveDirector.js';
import { PowerUpSystem } from '../systems/PowerUpSystem.js';
import { MetaProgression } from '../systems/MetaProgression.js';
import { SpriteBaker } from '../rendering/SpriteBaker.js';
import { VfxRenderer } from '../rendering/VfxRenderer.js';
import { Renderer } from '../rendering/Renderer.js';

const BEST_RECORD_KEY = 'mini_survivors_best_v1';

export class GameEngine {
  constructor(canvas, uiManager, soundManager, metaStorage = null) {
    this.canvas = canvas;
    this.ui = uiManager;
    this.audio = soundManager;
    this.meta = new MetaProgression(metaStorage);

    this.state = 'CharacterSelect';
    this.selectedClassId = 'gunner';
    this.selectedStage = 1;
    this.currentStageConfig = getStageConfig(1);
    this.lastMapId = null;
    this.mapRevealTimer = 0;
    this.time = 0;
    this.pendingLevelUps = 0;
    this.currentLevelOptions = [];
    this.stats = { kills: 0, damageDealt: 0 };

    this.input = new InputManager();
    this.grid = new SpatialGrid(WORLD_SIZE, WORLD_SIZE, 96);
    this.enemies = new ObjectPool(250, () => new Enemy(), (e) => e.clear());
    this.projectiles = new ObjectPool(400, () => new Projectile(), (p) => p.clear());
    this.gems = new ObjectPool(300, () => new ExperienceGem(), (g) => g.clear());
    this.particles = new ObjectPool(500, () => new Particle(), (p) => p.clear());
    this.damageTexts = new ObjectPool(120, () => new FloatingText(), (t) => t.clear());

    this.spriteBaker = new SpriteBaker();
    this.vfx = new VfxRenderer();
    this.renderer = new Renderer(canvas, this.spriteBaker, this.vfx);
    this.camera = new Camera(canvas.width || 1000, canvas.height || 700, WORLD_SIZE, WORLD_SIZE);

    this.gameMap = null;
    this.player = null;
    this.combat = null;
    this.skills = null;
    this.waveDirector = null;
    this.powerUps = new PowerUpSystem();

    this._moveVec = { x: 0, y: 0 };
    this._rafId = 0;
    this._lastTimestamp = 0;
    this._running = false;
    this._handleVisibility = () => {
      if (document.hidden && this.state === 'Playing') {
        this.togglePause();
      }
    };
  }

  init() {
    this.spriteBaker.bakeAll();
    this.input.attach(window);
    document.addEventListener('visibilitychange', this._handleVisibility);
    // Prepare background preview scene
    this.gameMap = new GameMap('moonlit_forest', 101);
    this.gameMap.bakeChunks();
    this.player = new Player('gunner', WORLD_SIZE * 0.5, WORLD_SIZE * 0.5, this.meta.getHeroModifiers('gunner'));
    this.camera.snapTo(this.player.x, this.player.y);
    this.selectedStage = this.meta.getHeroState(this.selectedClassId).unlockedStage;
    this.currentStageConfig = getStageConfig(this.selectedStage);
    this._setState('CharacterSelect');
    this._syncMetaLobby();
  }

  getMetaLobbySnapshot() {
    const heroes = {};
    for (const id of ['gunner', 'warrior', 'mage', 'crossbowman']) {
      heroes[id] = {
        state: this.meta.getHeroState(id),
        mods: this.meta.getHeroModifiers(id),
        spentCrystals: this.meta.getHeroSpentCrystals(id)
      };
    }
    return {
      crystals: this.meta.getCrystals(),
      selectedClassId: this.selectedClassId,
      selectedStage: this.selectedStage,
      heroes
    };
  }

  _syncMetaLobby() {
    if (this.ui && this.ui.syncMetaLobby) {
      this.ui.syncMetaLobby(this.getMetaLobbySnapshot());
    }
  }

  selectClass(classId) {
    this.selectedClassId = classId;
    this.selectedStage = this.meta.getHeroState(classId).unlockedStage;
    this.currentStageConfig = getStageConfig(this.selectedStage);
    if (this.ui && this.ui.setSelectedClass) {
      this.ui.setSelectedClass(classId);
    }
    this._syncMetaLobby();
  }

  selectStage(stageNum) {
    const unlocked = this.meta.getHeroState(this.selectedClassId).unlockedStage;
    const clamped = Math.max(1, Math.min(unlocked, Math.floor(Number(stageNum) || 1)));
    this.selectedStage = clamped;
    this.currentStageConfig = getStageConfig(clamped);
    this._syncMetaLobby();
  }

  upgradeHeroStat(classId, statId) {
    const ok = this.meta.upgradeStat(classId, statId);
    if (ok) {
      this.audio.play('upgrade');
      this._syncMetaLobby();
    }
    return ok;
  }

  upgradeHeroSkill(classId, skillSlot) {
    const ok = this.meta.upgradeSkill(classId, skillSlot);
    if (ok) {
      this.audio.play('upgrade');
      this._syncMetaLobby();
    }
    return ok;
  }

  resetHeroUpgrades(classId) {
    const refunded = this.meta.resetHeroUpgrades(classId);
    if (refunded > 0) {
      this.audio.play('gem');
      this._syncMetaLobby();
    }
    return refunded;
  }

  resize(width, height, dpr = window.devicePixelRatio || 1) {
    const cappedDpr = this.camera.resize(width, height, dpr);
    this.canvas.width = Math.round(this.camera.width * cappedDpr);
    this.canvas.height = Math.round(this.camera.height * cappedDpr);
    this.canvas.style.width = `${this.camera.width}px`;
    this.canvas.style.height = `${this.camera.height}px`;
  }

  startLoop() {
    if (this._running) return;
    this._running = true;
    this._lastTimestamp = performance.now();
    const tick = (now) => {
      if (!this._running) return;
      const dt = (now - this._lastTimestamp) / 1000;
      this._lastTimestamp = now;
      this.step(dt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    this._running = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  destroy() {
    this.stopLoop();
    this.input.detach();
    document.removeEventListener('visibilitychange', this._handleVisibility);
  }

  _setState(nextState, payload = null) {
    this.state = nextState;
    this.input.clearPressed();
    if (this.ui && this.ui.setState) {
      this.ui.setState(nextState, payload);
    }
  }

  startRun(classId = this.selectedClassId, stageNum = null) {
    this.audio.unlock();
    this.selectedClassId = classId;
    const heroState = this.meta.getHeroState(classId);
    const requestedStage = stageNum !== null && stageNum !== undefined ? stageNum : this.selectedStage;
    const clampedStage = Math.max(1, Math.min(heroState.unlockedStage, Math.floor(Number(requestedStage) || 1)));
    this.selectedStage = clampedStage;
    this.currentStageConfig = getStageConfig(clampedStage);

    if (this.ui && this.ui.closeUpgradeModal) {
      this.ui.closeUpgradeModal();
    }
    if (this.ui && this.ui.setSelectedClass) {
      this.ui.setSelectedClass(classId);
    }
    this._syncMetaLobby();

    // Reset all pools, zones, hazards & transient VFX cleanly
    this.enemies.clear();
    this.projectiles.clear();
    this.gems.clear();
    this.particles.clear();
    this.damageTexts.clear();
    this.grid.clear();
    this.vfx.clear();
    if (this.combat) this.combat.clearHazards();
    if (this.skills) this.skills.reset();
    this.input.clearPressed();

    this.pendingLevelUps = 0;
    this.currentLevelOptions = [];
    this.stats = { kills: 0, damageDealt: 0 };

    // Roll a random map (never repeating immediately previous map)
    const rolledMapId = pickRandomMapId(this.lastMapId);
    this.lastMapId = rolledMapId;
    this.gameMap = new GameMap(rolledMapId, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    this.gameMap.bakeChunks();

    this.player = new Player(classId, WORLD_SIZE * 0.5, WORLD_SIZE * 0.5, this.meta.getHeroModifiers(classId));
    this.camera.snapTo(this.player.x, this.player.y);

    const ctx = {
      gameMap: this.gameMap,
      player: this.player,
      grid: this.grid,
      enemies: this.enemies,
      projectiles: this.projectiles,
      gems: this.gems,
      particles: this.particles,
      damageTexts: this.damageTexts,
      vfx: this.vfx,
      audio: this.audio,
      camera: this.camera,
      stats: this.stats,
      onLevelUpQueued: (count) => this._queueLevelUps(count),
      onSpawnBurnZone: (x, y, passiveLv, baseDmg) => {
        if (this.skills) this.skills.addBurnZone(x, y, passiveLv, baseDmg);
      },
      onBossSummon: (bx, by) => {
        if (this.waveDirector) this.waveDirector.summonEscortMinions(bx, by);
      },
      onBossEnraged: (boss) => {
        if (this.ui && this.ui.showBossNotice) {
          this.ui.showBossNotice(`BOSS CUỒNG NỘ: ${boss.config.name.toUpperCase()}!`);
        }
      },
      onBossSpawned: (boss, isFinal) => {
        this.audio.play('boss');
        this.camera.addShake(isFinal ? 10 : 7, 0.32);
        if (this.ui && this.ui.showBossNotice) {
          this.ui.showBossNotice(
            isFinal
              ? `CẢNH BÁO BOSS CUỐI MÀN ${this.selectedStage}: ${boss.config.name.toUpperCase()}!`
              : `MINI-BOSS MÀN ${this.selectedStage}: ${boss.config.name.toUpperCase()}!`
          );
        }
      }
    };

    this.combat = new CombatSystem(ctx);
    this.skills = new SkillSystem(ctx, this.combat);
    this.waveDirector = new WaveDirector(ctx, this.currentStageConfig);

    this.mapRevealTimer = 1.5;
    this._setState('MapReveal', this.gameMap.config);
    if (this.ui && this.ui.showMapReveal) {
      this.ui.showMapReveal(this.gameMap.config, this.currentStageConfig);
    }
    this._syncHud();
  }

  grantPlayerExp(amount) {
    if (!this.player) return;
    const levels = this.player.gainExp(amount);
    if (levels > 0 && this.player.lastLevelHeal > 0 && this.combat) {
      this.combat.spawnDamageText(this.player.x, this.player.y - 26, `+${this.player.lastLevelHeal} HP`, false, '#4ade80');
      this.player.lastLevelHeal = 0;
    }
    if (levels > 0) {
      this._queueLevelUps(levels);
    }
  }

  _queueLevelUps(count) {
    this.pendingLevelUps += count;
    if (this.state === 'Playing' && this.pendingLevelUps > 0) {
      this._openNextLevelUp();
    }
  }

  _openNextLevelUp() {
    if (this.pendingLevelUps <= 0) {
      this._setState('Playing');
      return;
    }
    this.pendingLevelUps--;
    this.currentLevelOptions = this.powerUps.rollOptions(this.player, 3);
    this.audio.play('levelup');
    this._setState('LevelUp', this.currentLevelOptions);
    if (this.ui && this.ui.showLevelUp) {
      this.ui.showLevelUp(this.currentLevelOptions, this.player.level);
    }
  }

  selectUpgrade(index) {
    if (this.state !== 'LevelUp') return;
    const card = this.currentLevelOptions[index];
    if (!card) return;
    this.powerUps.applyOption(this.player, card);
    this.currentLevelOptions = [];
    this.audio.play('gem');
    if (this.pendingLevelUps > 0) {
      this._openNextLevelUp();
    } else {
      this._setState('Playing');
    }
    this._syncHud();
  }

  togglePause() {
    if (this.state === 'Playing') {
      this._setState('Paused');
    } else if (this.state === 'Paused') {
      this._setState('Playing');
    }
  }

  returnToCharacterSelect() {
    this.enemies.clear();
    this.projectiles.clear();
    this.gems.clear();
    this.particles.clear();
    this.damageTexts.clear();
    this.vfx.clear();
    if (this.combat) this.combat.clearHazards();
    if (this.skills) this.skills.reset();
    if (this.ui && this.ui.closeUpgradeModal) this.ui.closeUpgradeModal();
    this._setState('CharacterSelect');
    this._syncMetaLobby();
  }

  _finishRun(victory) {
    this.audio.play(victory ? 'victory' : 'gameover');
    const elapsed = this.waveDirector.elapsed;
    const reward = this.meta.recordRunOutcome({
      classId: this.player.classId,
      stage: this.selectedStage,
      victory,
      elapsed
    });
    const summary = {
      victory,
      className: this.player.config.name,
      classId: this.player.classId,
      stage: this.selectedStage,
      stageName: this.currentStageConfig.name,
      mapName: this.gameMap.config.name,
      timeSurvived: Math.round(elapsed),
      level: this.player.level,
      kills: this.stats.kills,
      damageDealt: Math.round(this.stats.damageDealt),
      crystalsEarned: reward.crystalsEarned,
      firstClearBonus: reward.firstClearBonus,
      unlockedNextStage: reward.unlockedNextStage,
      totalCrystals: reward.totalCrystals,
      canAdvanceStage: victory && this.selectedStage < MAX_STAGE,
      bestRecord: this._saveBestRecord(victory, Math.round(elapsed), this.stats.kills)
    };
    this._setState(victory ? 'Victory' : 'GameOver', summary);
    this._syncMetaLobby();
    if (this.ui && this.ui.showEndSummary) {
      this.ui.showEndSummary(summary);
    }
  }

  _saveBestRecord(victory, seconds, kills) {
    let best = { victories: 0, bestSeconds: 0, bestKills: 0 };
    try {
      const raw = localStorage.getItem(BEST_RECORD_KEY);
      if (raw) best = { ...best, ...JSON.parse(raw) };
      if (victory) best.victories++;
      if (seconds > best.bestSeconds) best.bestSeconds = seconds;
      if (kills > best.bestKills) best.bestKills = kills;
      localStorage.setItem(BEST_RECORD_KEY, JSON.stringify(best));
    } catch {
      // Ignore storage failures in restricted contexts
    }
    return best;
  }

  _handleShortcuts() {
    if (this.input.consumeKeyPress('KeyM')) {
      this.audio.toggleMute();
      this._syncHud();
    }

    if (this.state === 'Playing' || this.state === 'Paused') {
      if (this.input.consumeKeyPress('KeyP') || this.input.consumeKeyPress('Escape')) {
        this.togglePause();
      }
    } else if (this.state === 'LevelUp') {
      if (this.input.consumeKeyPress('Digit1')) this.selectUpgrade(0);
      else if (this.input.consumeKeyPress('Digit2')) this.selectUpgrade(1);
      else if (this.input.consumeKeyPress('Digit3')) this.selectUpgrade(2);
    } else if (this.state === 'CharacterSelect') {
      const upgradeOpen = Boolean(this.ui && this.ui.isUpgradeModalOpen && this.ui.isUpgradeModalOpen());
      if (upgradeOpen) {
        if (this.input.consumeKeyPress('Escape')) {
          this.ui.closeUpgradeModal();
        }
      } else {
        if (this.input.consumeKeyPress('Digit1')) this.selectClass('gunner');
        else if (this.input.consumeKeyPress('Digit2')) this.selectClass('warrior');
        else if (this.input.consumeKeyPress('Digit3')) this.selectClass('mage');
        else if (this.input.consumeKeyPress('Digit4')) this.selectClass('crossbowman');
        else if (this.input.consumeKeyPress('Enter')) this.startRun(this.selectedClassId, this.selectedStage);
      }
    } else if ((this.state === 'Victory' || this.state === 'GameOver') && this.ui && this.ui.isUpgradeModalOpen && this.ui.isUpgradeModalOpen()) {
      if (this.input.consumeKeyPress('Escape')) {
        this.ui.closeUpgradeModal();
      }
    }
  }

  step(rawDt) {
    const dt = Math.max(0, Math.min(0.05, Number.isFinite(rawDt) ? rawDt : 0));
    this.time += dt;
    this._handleShortcuts();

    if (this.state === 'MapReveal') {
      this.mapRevealTimer -= dt;
      this.input.getMoveVector(this._moveVec);
      this.player.update(dt, this._moveVec.x, this._moveVec.y, this.gameMap);
      this.camera.follow(this.player.x, this.player.y, dt);
      if (this.mapRevealTimer <= 0) {
        this._setState('Playing');
      }
      this._syncHud();
      return;
    }

    if (this.state !== 'Playing') {
      this.input.clearPressed();
      return;
    }

    // Movement & Space active skill
    this.input.getMoveVector(this._moveVec);
    this.player.update(dt, this._moveVec.x, this._moveVec.y, this.gameMap);

    if (this.input.consumeKeyPress('Space') && this.player.canCastActive()) {
      const nearest = this.grid.queryNearest(this.player.x, this.player.y, 540, (e) => e.active);
      this.player.triggerActiveSkill(this.gameMap, nearest, {
        spawnProjectile: (opts) => this.combat.spawnProjectile(opts),
        onShockwave: (x, y, r, dmg, kb, slow, dur, evoLv = 0) => {
          this.combat.triggerShockwave(x, y, r, dmg, kb, slow, dur);
          if (evoLv > 0) {
            const mult = [0, 0.65, 0.85, 1.1][evoLv] || 0.65;
            this.skills.queueGunnerAftershock(x, y, r, dmg * mult, kb * 0.85, slow, dur, 0.28);
          }
        },
        onGravityWell: (x, y, skillCfg, baseDmg, evoLv = 0) =>
          this.skills.addGravityWell(x, y, skillCfg, baseDmg, evoLv),
        onPinningVolley: (x, y, skillCfg, baseDmg, evoLv = 0) =>
          this.skills.addPinningVolley(x, y, skillCfg, baseDmg, evoLv),
        onWhirlwindCharge: (skillCfg, baseDmg, meleeBonus, evoLv = 0) =>
          this.skills.triggerWhirlwindCharge(skillCfg, baseDmg, meleeBonus, evoLv)
      });
    }

    // Discard any unconsumed one-shot key presses from this frame
    this.input.clearPressed();

    // Core simulation systems — short-circuit Victory before taking further damage
    const waveStatus = this.waveDirector.update(dt);
    if (waveStatus === 'victory') {
      this._finishRun(true);
      this._syncHud();
      return;
    }

    this.combat.update(dt);
    this.skills.update(dt);
    this.vfx.update(dt);
    this.camera.follow(this.player.x, this.player.y, dt);

    if (this.player.hp <= 0) {
      this._finishRun(false);
    }

    this._syncHud();
  }

  _syncHud() {
    if (!this.ui || !this.ui.updateHud || !this.player || !this.waveDirector) return;
    const boss = this.waveDirector.finalBossRef && this.waveDirector.finalBossRef.active
      ? this.waveDirector.finalBossRef
      : null;
    this.ui.updateHud({
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      exp: this.player.exp,
      nextLevelExp: this.player.nextLevelExp,
      level: this.player.level,
      remaining: this.waveDirector.remaining,
      isOvertime: this.waveDirector.isOvertime,
      stage: this.selectedStage,
      kills: this.stats.kills,
      className: this.player.config.name,
      mapName: this.gameMap ? this.gameMap.config.name : '',
      activeSkillName: this.player.config.activeSkill.name,
      activeCooldown: this.player.activeCooldown,
      activeMaxCooldown: this.player.activeMaxCooldown,
      secondarySkills: this.player.secondarySkills,
      muted: this.audio.muted,
      boss: boss
        ? {
            name: boss.enraged ? `${boss.config.name} (CUỒNG NỘ)` : boss.config.name,
            hp: boss.hp,
            maxHp: boss.maxHp,
            enraged: boss.enraged
          }
        : null
    });
  }

  render() {
    if (!this.gameMap || !this.player) return;
    this.renderer.render({
      gameMap: this.gameMap,
      camera: this.camera,
      player: this.player,
      enemies: this.enemies,
      projectiles: this.projectiles,
      gems: this.gems,
      particles: this.particles,
      damageTexts: this.damageTexts,
      skillRenderState: this.skills ? this.skills.getRenderState() : null,
      enemyHazards: this.combat ? this.combat.enemyHazards : null,
      time: this.time
    });
  }

  getSnapshot() {
    return {
      state: this.state,
      mapId: this.gameMap ? this.gameMap.id : null,
      level: this.player ? this.player.level : 0,
      hp: this.player ? this.player.hp : 0,
      enemies: this.enemies.activeCount,
      projectiles: this.projectiles.activeCount,
      gems: this.gems.activeCount,
      particles: this.particles.activeCount
    };
  }
}
