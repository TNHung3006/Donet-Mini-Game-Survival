import { mergeDistantGems } from '../entities/ExperienceGem.js';

export class CombatSystem {
  constructor(context) {
    this.ctx = context;
    this._queryBuf = [];
    this._splashBuf = [];
    this._targetBuf = [];
    this._arcBuf = [];
    this._arcVisited = new Set();
    this.enemyHazards = [];
    this._enemyCallbacks = {
      spawnProjectile: (opts) => this.spawnProjectile(opts),
      spawnHazard: (opts) => this.spawnEnemyHazard(opts),
      summonMinions: (bx, by) => {
        if (this.ctx.onBossSummon) this.ctx.onBossSummon(bx, by);
      },
      onBossEnraged: (boss) => {
        this.ctx.vfx.emit({ kind: 'boss_enrage_burst', x: boss.x, y: boss.y, radius: 170, life: 0.55, color: '#ef4444' });
        this.spawnParticleBurst(boss.x, boss.y, '#ef4444', 24, 240);
        this.ctx.camera.addShake(11, 0.35);
        this.ctx.audio.play('enrage');
        if (this.ctx.onBossEnraged) this.ctx.onBossEnraged(boss);
      }
    };
  }

  clearHazards() {
    this.enemyHazards.length = 0;
  }

  spawnEnemyHazard(opts) {
    if (this.enemyHazards.length >= 24) {
      this.enemyHazards.shift();
    }
    const delay = opts.delay ?? 0.85;
    this.enemyHazards.push({
      kind: opts.kind || 'meteor',
      x: opts.x,
      y: opts.y,
      radius: opts.radius || 62,
      delay,
      maxDelay: delay,
      damage: opts.damage || 20,
      color: opts.color || '#ef4444'
    });
  }

  spawnParticleBurst(x, y, color, count = 7, speed = 130) {
    const { particles } = this.ctx;
    for (let i = 0; i < count; i++) {
      const p = particles.acquireOrRecycleOldest();
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.reset(
        x, y,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        2.5 + Math.random() * 3.5,
        color,
        0.26 + Math.random() * 0.25,
        4.5
      );
    }
  }

  spawnDamageText(x, y, amount, isHeavy = false, color = null) {
    const ft = this.ctx.damageTexts.acquireOrRecycleOldest();
    const ox = (Math.random() - 0.5) * 18;
    const oy = -14 + (Math.random() - 0.5) * 8;
    const label = typeof amount === 'number' ? `${Math.round(amount)}` : String(amount);
    ft.reset(
      x + ox,
      y + oy,
      label,
      color || (isHeavy ? '#fde047' : '#ffffff'),
      isHeavy ? 1.28 : 0.96,
      isHeavy ? 0.8 : 0.58
    );
  }

  damageEnemy(enemy, amount, knockX = 0, knockY = 0, isHeavy = false, textColor = null) {
    if (!enemy || !enemy.active) return false;
    this.ctx.stats.damageDealt += amount;
    const died = enemy.takeDamage(amount, knockX, knockY);
    this.spawnDamageText(enemy.x, enemy.y - enemy.radius * 0.5, amount, isHeavy, textColor);
    if (died) {
      this._handleEnemyDeath(enemy);
      return true;
    }
    return false;
  }

  _handleEnemyDeath(enemy) {
    const { enemies, gems, audio, camera, stats, player } = this.ctx;
    const ex = enemy.x;
    const ey = enemy.y;
    const tier = enemy.tier;
    const expValue = enemy.exp;
    const color = enemy.config.color;

    enemies.release(enemy);
    stats.kills++;
    this.spawnParticleBurst(ex, ey, color, tier === 'boss' ? 32 : (tier === 'miniboss' ? 20 : 8), tier === 'normal' ? 140 : 240);

    // Warrior passive: Blood Frenzy heal on kill (with 0.25s internal cooldown)
    if (player && player.hp > 0 && player.classId === 'warrior' && player.passiveLevel > 0 && player.lifeStealCooldown <= 0) {
      const healAmt = [0, 2, 3, 4][player.passiveLevel] || 0;
      if (healAmt > 0) {
        player.lifeStealCooldown = 0.25;
        const before = player.hp;
        player.heal(healAmt);
        const gained = Math.round(player.hp - before);
        if (gained > 0) {
          this.spawnDamageText(player.x, player.y - 24, `+${gained} HP`, false, '#fb7185');
        }
      }
    }

    if (tier === 'miniboss') {
      camera.addShake(8, 0.25);
      this._spawnPickup(ex, ey, 0, 'chest');
    } else if (tier === 'boss') {
      camera.addShake(12, 0.35);
      this._spawnPickup(ex, ey, expValue, 'gem');
    } else {
      this._spawnPickup(ex, ey, expValue, 'gem');
      // 5% rare health potion drop (+35 HP)
      if (Math.random() < 0.05) {
        this._spawnPickup(ex + 12, ey - 8, 35, 'potion');
      }
    }
    audio.play('hit');
  }

  _spawnPickup(x, y, value, kind) {
    const { gems, player } = this.ctx;
    let item = gems.acquire();
    if (!item) {
      mergeDistantGems(gems, player.x, player.y);
      item = gems.acquire();
    }
    if (item) {
      item.reset(x, y, value, kind);
    }
  }

  spawnProjectile(opts) {
    const proj = this.ctx.projectiles.acquireOrRecycleOldest();
    proj.reset(opts);
    return proj;
  }

  /**
   * Prefers the nearest enemy with clear line-of-sight around tall obstacles,
   * falling back to the nearest enemy in range if all are obstructed.
   */
  findAutoAimTarget(player, grid, gameMap, maxRange = 540) {
    grid.queryCircle(player.x, player.y, maxRange, this._targetBuf);
    let bestClear = null;
    let bestClearDistSq = Infinity;
    let bestAny = null;
    let bestAnyDistSq = Infinity;

    for (let i = 0; i < this._targetBuf.length; i++) {
      const e = this._targetBuf[i];
      if (!e.active) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < bestAnyDistSq) {
        bestAnyDistSq = distSq;
        bestAny = e;
      }
      if (distSq < bestClearDistSq) {
        if (!gameMap || gameMap.hasLineOfSight(player.x, player.y, e.x, e.y)) {
          bestClearDistSq = distSq;
          bestClear = e;
        }
      }
    }
    return bestClear || bestAny;
  }

  firePrimaryAttack(player, target) {
    const { vfx, audio, grid } = this.ctx;
    const weapon = player.config.weapon;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    const dirX = dx / len;
    const dirY = dy / len;
    player.attackAnimTimer = 0.2;
    player.primaryShotCount = (player.primaryShotCount || 0) + 1;

    if (weapon.kind === 'melee') {
      const range = weapon.meleeRange + player.meleeRangeBonus;
      const halfArcRad = ((weapon.arcDegrees + player.meleeArcBonus) * 0.5) * (Math.PI / 180);
      const minDot = Math.cos(halfArcRad);
      const dmg = player.effectiveDamage;

      grid.queryCircle(player.x, player.y, range + 20, this._queryBuf);
      for (let i = 0; i < this._queryBuf.length; i++) {
        const e = this._queryBuf[i];
        if (!e.active) continue;
        const ex = e.x - player.x;
        const ey = e.y - player.y;
        const d = Math.hypot(ex, ey);
        if (d > range + e.radius) continue;
        if (d > 1) {
          const dot = (ex / d) * dirX + (ey / d) * dirY;
          if (dot < minDot) continue;
        }
        const kx = d > 1 ? (ex / d) * weapon.knockback : dirX * weapon.knockback;
        const ky = d > 1 ? (ey / d) * weapon.knockback : dirY * weapon.knockback;
        this.damageEnemy(e, dmg, kx, ky, false);
      }

      vfx.emit({
        kind: 'slash',
        x: player.x,
        y: player.y,
        angle: Math.atan2(dirY, dirX),
        radius: range,
        arcRad: halfArcRad * 2,
        color: weapon.color,
        life: 0.22
      });
      audio.play('slash');
      return;
    }

    const totalShots = 1 + player.bonusProjectiles;
    const baseAngle = Math.atan2(dirY, dirX);
    const spreadStep = 0.14;
    for (let i = 0; i < totalShots; i++) {
      const offset = (i - (totalShots - 1) * 0.5) * spreadStep;
      const a = baseAngle + offset;
      this.spawnProjectile({
        x: player.x + Math.cos(a) * 16,
        y: player.y + Math.sin(a) * 16,
        vx: Math.cos(a) * weapon.projectileSpeed,
        vy: Math.sin(a) * weapon.projectileSpeed,
        damage: player.effectiveDamage,
        radius: weapon.projectileRadius,
        pierce: weapon.pierce,
        splashRadius: weapon.splashRadius,
        owner: 'player',
        kind: weapon.kind,
        color: weapon.color
      });
    }

    vfx.emit({
      kind: 'muzzle',
      x: player.x + dirX * 20,
      y: player.y + dirY * 20,
      color: weapon.color,
      life: 0.1
    });

    // Gunner passive: Arc Ammo chains cyan lightning once every 4th primary volley
    if (player.classId === 'gunner' && player.passiveLevel > 0 && player.primaryShotCount % 4 === 0) {
      this._triggerGunnerArcLightning(player, target);
    }

    audio.play(weapon.kind === 'orb' ? 'magic' : (weapon.kind === 'bolt' ? 'crossbow' : 'shoot'));
  }

  _triggerGunnerArcLightning(player, primaryTarget) {
    const { grid, vfx } = this.ctx;
    const maxTargets = [0, 2, 3, 4][player.passiveLevel] || 0;
    const dmgMult = [0, 0.55, 0.75, 1.0][player.passiveLevel] || 0;
    if (maxTargets <= 0 || dmgMult <= 0) return;

    this._arcVisited.clear();
    const points = [{ x: player.x, y: player.y - 8 }];
    const arcDamage = player.effectiveDamage * dmgMult;
    let curX = player.x;
    let curY = player.y;

    for (let step = 0; step < maxTargets; step++) {
      let next = null;
      if (step === 0 && primaryTarget && primaryTarget.active) {
        next = primaryTarget;
      } else {
        grid.queryCircle(curX, curY, 240, this._arcBuf);
        let bestD = Infinity;
        for (let i = 0; i < this._arcBuf.length; i++) {
          const cand = this._arcBuf[i];
          if (!cand.active || this._arcVisited.has(cand.uid)) continue;
          const d = Math.hypot(cand.x - curX, cand.y - curY);
          if (d <= 240 && d < bestD) {
            bestD = d;
            next = cand;
          }
        }
      }
      if (!next) break;
      this._arcVisited.add(next.uid);
      points.push({ x: next.x, y: next.y });
      curX = next.x;
      curY = next.y;
      this.damageEnemy(next, arcDamage, 0, 0, true, '#38bdf8');
    }

    if (points.length > 1) {
      vfx.emit({ kind: 'arc_lightning', points, life: 0.22, color: '#38bdf8' });
    }
  }

  triggerShockwave(x, y, radius, damage, knockback = 460, slowFactor = 0.35, slowDuration = 1.2) {
    const { grid, vfx, camera, audio } = this.ctx;
    grid.queryCircle(x, y, radius, this._queryBuf);
    for (let i = 0; i < this._queryBuf.length; i++) {
      const e = this._queryBuf[i];
      if (!e.active) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const len = Math.hypot(dx, dy) || 1;
      e.applySlow(slowFactor, slowDuration);
      this.damageEnemy(e, damage, (dx / len) * knockback, (dy / len) * knockback, true, '#38bdf8');
    }
    vfx.emit({ kind: 'shockwave', x, y, radius, life: 0.38, color: '#38bdf8' });
    this.spawnParticleBurst(x, y, '#7dd3fc', 16, 240);
    camera.addShake(7, 0.2);
    audio.play('shockwave');
  }

  triggerWhirlwind(x, y, radius, damage, knockback = 340, pulseIndex = 0) {
    const { grid, vfx, camera, audio } = this.ctx;
    grid.queryCircle(x, y, radius, this._queryBuf);
    for (let i = 0; i < this._queryBuf.length; i++) {
      const e = this._queryBuf[i];
      if (!e.active) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const len = Math.hypot(dx, dy) || 1;
      this.damageEnemy(e, damage, (dx / len) * knockback, (dy / len) * knockback, true, '#fb923c');
    }
    vfx.emit({ kind: 'whirlwind_fire', x, y, radius, pulseIndex, life: 0.34, color: '#fb923c' });
    this.spawnParticleBurst(x, y, '#fbbf24', 12, 220);
    camera.addShake(pulseIndex === 0 ? 7 : 8, 0.2);
    audio.play('whirlwind');
  }

  rebuildSpatialGrid() {
    const { grid, enemies } = this.ctx;
    grid.clear();
    for (let i = 0; i < enemies.activeCount; i++) {
      const e = enemies.items[i];
      grid.insert(e, e.x, e.y, e.radius);
    }
  }

  update(dt) {
    const { player, enemies, projectiles, gems, particles, damageTexts, grid, gameMap, vfx, audio, camera, onLevelUpQueued } = this.ctx;

    // 1. Update enemies
    enemies.forEachActive((e) => {
      e.update(dt, player, gameMap, this._enemyCallbacks);
    });

    // 1b. Update telegraphed enemy hazards (Boss Meteor Rain & Charger Nova)
    for (let i = this.enemyHazards.length - 1; i >= 0; i--) {
      const h = this.enemyHazards[i];
      h.delay -= dt;
      if (h.delay <= 0) {
        if (player.hp > 0) {
          const dist = Math.hypot(player.x - h.x, player.y - h.y);
          if (dist <= h.radius + player.radius) {
            const dmg = player.takeDamage(h.damage);
            if (dmg > 0) {
              this.spawnDamageText(player.x, player.y - 22, dmg, true, '#ef4444');
              this.spawnParticleBurst(player.x, player.y, '#ef4444', 8, 130);
              camera.addShake(7, 0.18);
            }
          }
        }
        vfx.emit({
          kind: h.kind === 'charger_nova' ? 'charger_nova_burst' : 'meteor_impact',
          x: h.x,
          y: h.y,
          radius: h.radius,
          life: h.kind === 'charger_nova' ? 0.28 : 0.42,
          color: h.color
        });
        this.spawnParticleBurst(h.x, h.y, h.color, h.kind === 'charger_nova' ? 10 : 16, 190);
        audio.play(h.kind === 'charger_nova' ? 'hit' : 'meteor');
        this.enemyHazards.splice(i, 1);
      }
    }

    // 2. Rebuild spatial hash grid O(n)
    this.rebuildSpatialGrid();

    // 3. Player auto-attack
    player.attackTimer -= dt;
    if (player.attackTimer <= 0 && enemies.activeCount > 0) {
      const range = player.config.weapon.range || 520;
      const target = this.findAutoAimTarget(player, grid, gameMap, range);
      if (target) {
        player.attackTimer = player.effectiveAttackCooldown;
        this.firePrimaryAttack(player, target);
      }
    }

    // 4. Update projectiles & resolve collisions via SpatialGrid
    projectiles.forEachActive((proj) => {
      let homingTarget = null;
      if (proj.kind === 'homing') {
        homingTarget = grid.queryNearest(proj.x, proj.y, 460, (e) => e.active);
      }
      const alive = proj.update(dt, gameMap, player, homingTarget);
      if (!alive) {
        if (proj.splashRadius > 0) {
          this._explodeSplash(proj.x, proj.y, proj.splashRadius, proj.damage * 0.75, proj.color);
        }
        projectiles.release(proj);
        return;
      }

      if (proj.owner === 'enemy') {
        const dx = proj.x - player.x;
        const dy = proj.y - player.y;
        const sumR = proj.radius + player.radius;
        if (dx * dx + dy * dy <= sumR * sumR) {
          const dmg = player.takeDamage(proj.damage);
          if (dmg > 0) {
            this.spawnDamageText(player.x, player.y - 20, dmg, false, '#f87171');
            camera.addShake(5, 0.14);
          }
          projectiles.release(proj);
        }
        return;
      }

      // Player projectile vs enemies
      grid.queryCircle(proj.x, proj.y, proj.radius + 4, this._queryBuf);
      for (let i = 0; i < this._queryBuf.length; i++) {
        const enemy = this._queryBuf[i];
        if (!enemy.active || proj.hasHit(enemy.uid)) continue;

        const spd = proj.speed || 1;
        const kb = proj.knockback ?? 70;
        let hitDamage = proj.damage;
        let isHeavyHit = false;
        let textColor = null;

        // Crossbowman passive: Frost Bolts slow enemies & deal heavy crit vs slowed/rooted targets
        if (proj.kind === 'bolt' && player.classId === 'crossbowman' && player.passiveLevel > 0) {
          const wasControlled = enemy.slowTimer > 0 || enemy.rootTimer > 0;
          const slowAmt = [0, 0.25, 0.3, 0.35][player.passiveLevel] || 0;
          if (wasControlled) {
            const critBonus = [0, 0.25, 0.4, 0.6][player.passiveLevel] || 0;
            hitDamage = proj.damage * (1 + critBonus);
            isHeavyHit = true;
            textColor = '#fde047';
          }
          enemy.applySlow(slowAmt, 1.6);
        }

        this.damageEnemy(enemy, hitDamage, (proj.vx / spd) * kb, (proj.vy / spd) * kb, isHeavyHit, textColor);

        if (proj.splashRadius > 0) {
          this._explodeSplash(proj.x, proj.y, proj.splashRadius, proj.damage * 0.65, proj.color, enemy.uid);
        }

        const keepFlying = proj.markHit(enemy.uid);
        if (!keepFlying) {
          projectiles.release(proj);
          break;
        }
      }
    });

    // 5. Enemy contact vs player (spatial query around player only!)
    grid.queryCircle(player.x, player.y, player.radius + 4, this._queryBuf);
    for (let i = 0; i < this._queryBuf.length; i++) {
      const e = this._queryBuf[i];
      if (!e.active) continue;
      const dmg = player.takeDamage(e.damage);
      if (dmg > 0) {
        this.spawnDamageText(player.x, player.y - 22, dmg, true, '#ef4444');
        this.spawnParticleBurst(player.x, player.y, '#ef4444', 6, 110);
        camera.addShake(6, 0.16);
        break;
      }
    }

    // 6. Pickups (gems, health potions, mini-boss chest) — skip if player already died this frame
    if (player.hp > 0) {
      gems.forEachActive((g) => {
        const res = g.update(dt, player);
        if (res === 'collected') {
          if (g.kind === 'potion') {
            player.heal(g.value);
            this.spawnDamageText(player.x, player.y - 24, `+${g.value} HP`, false, '#4ade80');
            audio.play('gem');
          } else if (g.kind === 'chest') {
            const healAmt = Math.round(player.maxHp * 0.3);
            player.heal(healAmt);
            this.spawnDamageText(player.x, player.y - 28, 'RƯƠNG KHO BÁU!', true, '#fde047');
            const levels = Math.max(1, player.gainExp(player.nextLevelExp - player.exp, false));
            audio.play('levelup');
            if (onLevelUpQueued) onLevelUpQueued(levels);
          } else {
            const levels = player.gainExp(g.value);
            if (levels > 0 && player.lastLevelHeal > 0) {
              this.spawnDamageText(player.x, player.y - 26, `+${player.lastLevelHeal} HP`, false, '#4ade80');
              player.lastLevelHeal = 0;
            }
            audio.play('gem');
            if (levels > 0 && onLevelUpQueued) {
              onLevelUpQueued(levels);
            }
          }
          gems.release(g);
        }
      });
    }

    // 7. Particles & floating damage texts
    particles.forEachActive((p) => {
      if (!p.update(dt)) particles.release(p);
    });
    damageTexts.forEachActive((ft) => {
      if (!ft.update(dt)) damageTexts.release(ft);
    });
    void vfx;
  }

  _explodeSplash(x, y, radius, damage, color, skipEnemyUid = -1) {
    const { grid, vfx, player, onSpawnBurnZone } = this.ctx;
    grid.queryCircle(x, y, radius, this._splashBuf);
    for (let i = 0; i < this._splashBuf.length; i++) {
      const e = this._splashBuf[i];
      if (!e.active || e.uid === skipEnemyUid) continue;
      this.damageEnemy(e, damage, 0, 0, false, '#f0abfc');
    }
    if (player && player.classId === 'mage' && player.passiveLevel > 0 && typeof onSpawnBurnZone === 'function') {
      onSpawnBurnZone(x, y, player.passiveLevel, player.effectiveDamage);
    }
    vfx.emit({ kind: 'explosion', x, y, radius, color, life: 0.26 });
    this.spawnParticleBurst(x, y, color, 8, 150);
  }
}
