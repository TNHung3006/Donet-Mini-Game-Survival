import { mergeDistantGems } from '../entities/ExperienceGem.js';

export class CombatSystem {
  constructor(context) {
    this.ctx = context;
    this._queryBuf = [];
    this._splashBuf = [];
    this._targetBuf = [];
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
    ft.reset(
      x + ox,
      y + oy,
      `${Math.round(amount)}`,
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
    const { enemies, gems, audio, camera, stats } = this.ctx;
    const ex = enemy.x;
    const ey = enemy.y;
    const tier = enemy.tier;
    const expValue = enemy.exp;
    const color = enemy.config.color;

    enemies.release(enemy);
    stats.kills++;
    this.spawnParticleBurst(ex, ey, color, tier === 'boss' ? 32 : (tier === 'miniboss' ? 20 : 8), tier === 'normal' ? 140 : 240);

    if (tier === 'miniboss') {
      camera.addShake(8, 0.25);
      this._spawnPickup(ex, ey, 0, 'chest');
    } else if (tier === 'boss') {
      camera.addShake(12, 0.35);
      this._spawnPickup(ex, ey, expValue, 'gem');
    } else {
      this._spawnPickup(ex, ey, expValue, 'gem');
      // 3.5% rare health potion drop
      if (Math.random() < 0.035) {
        this._spawnPickup(ex + 12, ey - 8, 25, 'potion');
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
    audio.play(weapon.kind === 'orb' ? 'magic' : (weapon.kind === 'bolt' ? 'crossbow' : 'shoot'));
  }

  triggerWhirlwind(x, y, radius, damage) {
    const { grid, vfx, camera, audio } = this.ctx;
    grid.queryCircle(x, y, radius, this._queryBuf);
    for (let i = 0; i < this._queryBuf.length; i++) {
      const e = this._queryBuf[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const len = Math.hypot(dx, dy) || 1;
      this.damageEnemy(e, damage, (dx / len) * 320, (dy / len) * 320, true, '#fb923c');
    }
    vfx.emit({ kind: 'whirlwind', x, y, radius, life: 0.35, color: '#fb923c' });
    camera.addShake(7, 0.2);
    audio.play('active');
  }

  triggerBlinkNova(ox, oy, nx, ny, radius, damage, slowFactor, slowDuration) {
    const { grid, vfx, camera, audio } = this.ctx;
    grid.queryCircle(nx, ny, radius, this._queryBuf);
    for (let i = 0; i < this._queryBuf.length; i++) {
      const e = this._queryBuf[i];
      e.applySlow(slowFactor, slowDuration);
      const dx = e.x - nx;
      const dy = e.y - ny;
      const len = Math.hypot(dx, dy) || 1;
      this.damageEnemy(e, damage, (dx / len) * 190, (dy / len) * 190, true, '#e879f9');
    }
    vfx.emit({ kind: 'blink_nova', x: nx, y: ny, fromX: ox, fromY: oy, radius, life: 0.42, color: '#c084fc' });
    camera.addShake(6, 0.18);
    audio.play('active');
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
    const spawnEnemyProj = (opts) => this.spawnProjectile(opts);
    enemies.forEachActive((e) => {
      e.update(dt, player, gameMap, spawnEnemyProj);
    });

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
        this.damageEnemy(enemy, proj.damage, (proj.vx / spd) * 70, (proj.vy / spd) * 70, false);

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
            const levels = Math.max(1, player.gainExp(player.nextLevelExp - player.exp));
            audio.play('levelup');
            if (onLevelUpQueued) onLevelUpQueued(levels);
          } else {
            const levels = player.gainExp(g.value);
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
    const { grid, vfx } = this.ctx;
    grid.queryCircle(x, y, radius, this._splashBuf);
    for (let i = 0; i < this._splashBuf.length; i++) {
      const e = this._splashBuf[i];
      if (!e.active || e.uid === skipEnemyUid) continue;
      this.damageEnemy(e, damage, 0, 0, false, '#f0abfc');
    }
    vfx.emit({ kind: 'explosion', x, y, radius, color, life: 0.26 });
    this.spawnParticleBurst(x, y, color, 8, 150);
  }
}
