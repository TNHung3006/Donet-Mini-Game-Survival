import {
  MATCH_DURATION,
  MINI_BOSS_TIME,
  FINAL_BOSS_TIME,
  WAVE_PHASES,
  BOSS_ESCORT_WAVE
} from '../config/enemies.js';

export class WaveDirector {
  constructor(context) {
    this.ctx = context;
    this.reset();
  }

  reset() {
    this.elapsed = 0;
    this.spawnTimer = 0.4;
    this.miniBossSpawned = false;
    this.finalBossSpawned = false;
    this.finalBossRef = null;
  }

  get remaining() {
    return Math.max(0, MATCH_DURATION - this.elapsed);
  }

  _getCurrentPhase() {
    for (let i = 0; i < WAVE_PHASES.length; i++) {
      const p = WAVE_PHASES[i];
      if (this.elapsed >= p.start && this.elapsed < p.end) return p;
    }
    return WAVE_PHASES[WAVE_PHASES.length - 1];
  }

  _pickType(weights) {
    const roll = Math.random();
    let acc = 0;
    const keys = Object.keys(weights);
    for (let i = 0; i < keys.length; i++) {
      acc += weights[keys[i]];
      if (roll <= acc) return keys[i];
    }
    return keys[keys.length - 1];
  }

  _findSpawnPosition(isFlying, radius) {
    const { player, gameMap, camera } = this.ctx;
    const minDist = Math.max(camera.width, camera.height) * 0.52 + 40;
    const maxDist = minDist + 160;

    for (let attempt = 0; attempt < 24; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const d = minDist + Math.random() * (maxDist - minDist);
      const sx = Math.max(60, Math.min(gameMap.width - 60, player.x + Math.cos(a) * d));
      const sy = Math.max(60, Math.min(gameMap.height - 60, player.y + Math.sin(a) * d));
      const distPlayer = Math.hypot(sx - player.x, sy - player.y);
      if (distPlayer < 260) continue;
      if (isFlying || !gameMap.isBlockedGround(sx, sy, radius)) {
        return { x: sx, y: sy };
      }
    }
    return {
      x: Math.max(70, Math.min(gameMap.width - 70, player.x + 360)),
      y: Math.max(70, Math.min(gameMap.height - 70, player.y))
    };
  }

  _spawnEnemy(typeId) {
    const { enemies } = this.ctx;
    const isBoss = typeId === 'mini_boss' || typeId === 'final_boss';
    let enemy = enemies.acquire();
    if (!enemy && isBoss) {
      // Guarantee boss spawn by releasing a normal enemy if pool is saturated
      for (let i = 0; i < enemies.activeCount; i++) {
        if (enemies.items[i].tier === 'normal') {
          enemies.releaseAt(i);
          enemy = enemies.acquire();
          break;
        }
      }
    }
    if (!enemy) return null;

    const hpScale = isBoss ? 1 : (1 + (this.elapsed / MATCH_DURATION) * 0.9);
    const dmgScale = isBoss ? 1 : (1 + (this.elapsed / MATCH_DURATION) * 0.45);
    const isFlying = typeId === 'bat';
    const radius = typeId === 'final_boss' ? 40 : (typeId === 'mini_boss' ? 30 : 18);
    const pos = this._findSpawnPosition(isFlying, radius);
    enemy.reset(typeId, pos.x, pos.y, hpScale, dmgScale);
    return enemy;
  }

  _countNormalEnemies() {
    const { enemies } = this.ctx;
    let count = 0;
    for (let i = 0; i < enemies.activeCount; i++) {
      if (enemies.items[i].tier === 'normal') count++;
    }
    return count;
  }

  update(dt) {
    this.elapsed += dt;

    // Early victory when Final Boss is defeated
    if (this.finalBossSpawned && this.finalBossRef && !this.finalBossRef.active) {
      return 'victory';
    }
    if (this.elapsed >= MATCH_DURATION) {
      this.elapsed = MATCH_DURATION;
      return 'victory';
    }

    // Mini-Boss at 90s elapsed
    if (!this.miniBossSpawned && this.elapsed >= MINI_BOSS_TIME) {
      this.miniBossSpawned = true;
      const mb = this._spawnEnemy('mini_boss');
      if (mb && this.ctx.onBossSpawned) {
        this.ctx.onBossSpawned(mb, false);
      }
    }

    // Final Boss at 150s elapsed
    if (!this.finalBossSpawned && this.elapsed >= FINAL_BOSS_TIME) {
      this.finalBossSpawned = true;
      const boss = this._spawnEnemy('final_boss');
      this.finalBossRef = boss;
      if (boss && this.ctx.onBossSpawned) {
        this.ctx.onBossSpawned(boss, true);
      }
    }

    // Regular waves (throttled escort cadence while Final Boss is alive)
    const bossAlive = Boolean(this.finalBossSpawned && this.finalBossRef && this.finalBossRef.active);
    const phase = bossAlive ? BOSS_ESCORT_WAVE : this._getCurrentPhase();
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = phase.interval;
      let count = phase.batchMin + Math.floor(Math.random() * (phase.batchMax - phase.batchMin + 1));
      if (bossAlive) {
        const room = Math.max(0, BOSS_ESCORT_WAVE.maxNormalEnemies - this._countNormalEnemies());
        count = Math.min(count, room);
      }
      for (let i = 0; i < count; i++) {
        const typeId = this._pickType(phase.weights);
        this._spawnEnemy(typeId);
      }
    }

    return 'playing';
  }
}
