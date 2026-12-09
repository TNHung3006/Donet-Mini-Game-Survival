import { ENEMY_TYPES } from '../config/enemies.js';

let enemyUidSeq = 1;

export class Enemy {
  constructor() {
    this.active = false;
    this._poolIndex = 0;
    this._acquireOrder = 0;
    this._gridStamp = 0;
    this.uid = 0;
    this.typeId = 'bat';
    this.config = ENEMY_TYPES.bat;

    this.x = 0;
    this.y = 0;
    this.radius = 14;
    this.hp = 20;
    this.maxHp = 20;
    this.speed = 100;
    this.damage = 10;
    this.dmgScale = 1;
    this.stageFeatures = {};
    this.exp = 10;
    this.flying = false;
    this.tier = 'normal';

    this.facingX = 1;
    this.animTime = 0;
    this.hitFlashTimer = 0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.slowFactor = 1;
    this.slowTimer = 0;
    this.rootTimer = 0;

    // AI state machine
    this.aiState = 'chase'; // chase | windup | dash | charge_ring | charge_meteor | charge_summon
    this.aiTimer = 0;
    this.skillCooldown = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashRemaining = 0;
    this.bossPatternToggle = 0;
    this.bossPatternIndex = 0;
    this.miniBossPatternToggle = 0;
    this.secondRingTimer = 0;
    this.secondRingOffset = 0;
    this.enraged = false;

    this.telegraph = {
      active: false,
      kind: 'lane', // lane | ring
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      radius: 0,
      progress: 0
    };
    this._moveScratch = { x: 0, y: 0 };
  }

  clear() {
    this.uid = 0;
    this.dmgScale = 1;
    this.stageFeatures = {};
    this.hitFlashTimer = 0;
    this.slowFactor = 1;
    this.slowTimer = 0;
    this.rootTimer = 0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.aiState = 'chase';
    this.aiTimer = 0;
    this.skillCooldown = 0;
    this.bossPatternIndex = 0;
    this.miniBossPatternToggle = 0;
    this.secondRingTimer = 0;
    this.secondRingOffset = 0;
    this.enraged = false;
    this.telegraph.active = false;
  }

  reset(typeId, x, y, hpScale = 1, dmgScale = 1, stageFeatures = null) {
    const cfg = ENEMY_TYPES[typeId] || ENEMY_TYPES.bat;
    this.uid = enemyUidSeq++;
    this.typeId = cfg.id;
    this.config = cfg;
    this.tier = cfg.tier;
    this.flying = Boolean(cfg.flying);

    this.x = x;
    this.y = y;
    this.radius = cfg.radius;
    this.maxHp = Math.round(cfg.hp * hpScale);
    this.hp = this.maxHp;
    this.speed = cfg.speed;
    this.dmgScale = dmgScale;
    this.stageFeatures = stageFeatures || {};
    this.damage = cfg.damage * dmgScale;
    this.exp = cfg.exp;

    this.facingX = 1;
    this.animTime = Math.random() * 4;
    this.hitFlashTimer = 0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.slowFactor = 1;
    this.slowTimer = 0;
    this.rootTimer = 0;

    this.aiState = 'chase';
    this.aiTimer = 0;
    this.skillCooldown = cfg.behavior === 'charger' ? 0 : (cfg.behavior === 'ranged' ? 1.2 : 2.2);
    this.dashRemaining = 0;
    this.bossPatternToggle = 0;
    this.bossPatternIndex = 0;
    this.miniBossPatternToggle = 0;
    this.secondRingTimer = 0;
    this.secondRingOffset = 0;
    this.enraged = false;
    this.telegraph.active = false;
  }

  applySlow(slowFraction, duration) {
    const mult = this.tier === 'boss' ? 0.5 : (this.tier === 'miniboss' ? 0.7 : 1.0);
    const floor = this.tier === 'boss' ? 0.65 : (this.tier === 'miniboss' ? 0.45 : 0.3);
    const factor = Math.max(floor, 1 - slowFraction * mult);
    if (factor < this.slowFactor || duration > this.slowTimer) {
      this.slowFactor = Math.min(this.slowFactor, factor);
      this.slowTimer = Math.max(this.slowTimer, duration);
    }
  }

  applyRoot(duration) {
    if (this.tier === 'boss' || this.tier === 'miniboss') return false;
    this.rootTimer = Math.max(this.rootTimer, duration);
    this.knockVx = 0;
    this.knockVy = 0;
    if (this.config.behavior === 'charger' && (this.aiState === 'windup' || this.aiState === 'dash')) {
      this.aiState = 'chase';
      this.aiTimer = 0;
      this.dashRemaining = 0;
      this.telegraph.active = false;
      this.skillCooldown = Math.max(this.skillCooldown, this.config.dashCooldown);
    }
    return true;
  }

  applyPull(cx, cy, pullSpeed, dt, gameMap) {
    if (this.tier === 'boss' || this.aiState === 'windup' || this.aiState === 'dash') {
      return false;
    }
    const scale = this.tier === 'miniboss' ? 0.2 : 1.0;
    const dx = cx - this.x;
    const dy = cy - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 14) return false;
    const step = Math.min(dist - 12, pullSpeed * scale * dt);
    if (step <= 0) return false;
    this._move((dx / dist) * step, (dy / dist) * step, gameMap);
    return true;
  }

  takeDamage(amount, knockX = 0, knockY = 0) {
    this.hp -= amount;
    this.hitFlashTimer = 0.095;
    const resist = this.tier === 'boss' ? 0.12 : (this.tier === 'miniboss' ? 0.3 : 1.0);
    this.knockVx += knockX * resist;
    this.knockVy += knockY * resist;
    return this.hp <= 0;
  }

  _move(dx, dy, gameMap) {
    if (this.flying || !gameMap) {
      this.x = Math.max(24, Math.min(2376, this.x + dx));
      this.y = Math.max(24, Math.min(2376, this.y + dy));
      return true;
    }
    const prevX = this.x;
    const prevY = this.y;
    gameMap.resolveGroundMovement(this.x, this.y, dx, dy, this.radius, this._moveScratch);
    this.x = this._moveScratch.x;
    this.y = this._moveScratch.y;
    return Math.hypot(this.x - prevX, this.y - prevY) > 0.1;
  }

  update(dt, player, gameMap, enemyCallbacks) {
    this.animTime += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer === 0) this.slowFactor = 1;
    }
    if (this.rootTimer > 0) {
      this.rootTimer = Math.max(0, this.rootTimer - dt);
    }
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - dt);

    // Apply decaying knockback (suppressed during windup/dash or root)
    if (this.aiState === 'windup' || this.aiState === 'dash' || this.rootTimer > 0) {
      this.knockVx = 0;
      this.knockVy = 0;
    } else if (Math.abs(this.knockVx) > 2 || Math.abs(this.knockVy) > 2) {
      this._move(this.knockVx * dt, this.knockVy * dt, gameMap);
      const damp = Math.exp(-10 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;
    }

    const cb = typeof enemyCallbacks === 'function'
      ? { spawnProjectile: enemyCallbacks }
      : (enemyCallbacks || {});

    const toX = player.x - this.x;
    const toY = player.y - this.y;
    const dist = Math.hypot(toX, toY) || 1;
    const dirX = toX / dist;
    const dirY = toY / dist;
    if (Math.abs(dirX) > 0.05) this.facingX = dirX >= 0 ? 1 : -1;

    const effSpeed = this.rootTimer > 0 ? 0 : this.speed * this.slowFactor;
    const behavior = this.config.behavior;

    if (behavior === 'ranged') {
      this._updateRanged(dt, dirX, dirY, dist, effSpeed, gameMap, cb);
    } else if (this.rootTimer > 0) {
      this.telegraph.active = false;
    } else if (behavior === 'charger') {
      this._updateCharger(dt, dirX, dirY, dist, effSpeed, gameMap, cb);
    } else if (behavior === 'boss') {
      this._updateBoss(dt, player, dirX, dirY, dist, effSpeed, gameMap, cb);
    } else if (this.tier === 'miniboss' && (this.stageFeatures.miniBossRing || this.stageFeatures.miniBossDash)) {
      this._updateMiniBoss(dt, dirX, dirY, dist, effSpeed, gameMap, cb);
    } else {
      // chase or Stage 1 miniboss
      this.telegraph.active = false;
      this._chaseStep(dirX, dirY, effSpeed * dt, gameMap);
    }
  }

  _chaseStep(dirX, dirY, step, gameMap) {
    if (this.flying || !gameMap) {
      this._move(dirX * step, dirY * step, null);
      return;
    }
    const moved = this._move(dirX * step, dirY * step, gameMap);
    if (!moved) {
      // Slide around obstacle edge smoothly
      this._move(-dirY * step * 0.85, dirX * step * 0.85, gameMap);
    }
  }

  _updateRanged(dt, dirX, dirY, dist, effSpeed, gameMap, cb) {
    const pref = this.config.preferredRange;
    if (dist > pref + 40) {
      this._chaseStep(dirX, dirY, effSpeed * dt, gameMap);
    } else if (dist < pref - 75) {
      this._chaseStep(-dirX, -dirY, effSpeed * 0.75 * dt, gameMap);
    }
    if (this.skillCooldown <= 0 && dist < 480) {
      this.skillCooldown = this.config.shootCooldown;
      if (cb.spawnProjectile) {
        const baseAngle = Math.atan2(dirY, dirX);
        const offsets = this.stageFeatures.acolyteSpread ? [-0.22, 0, 0.22] : [0];
        const dmg = this.config.projectileDamage * this.dmgScale;
        for (let i = 0; i < offsets.length; i++) {
          const a = baseAngle + offsets[i];
          const vx = Math.cos(a) * this.config.projectileSpeed;
          const vy = Math.sin(a) * this.config.projectileSpeed;
          cb.spawnProjectile({
            x: this.x + Math.cos(a) * (this.radius + 6),
            y: this.y + Math.sin(a) * (this.radius + 6),
            vx,
            vy,
            damage: dmg,
            radius: 7,
            owner: 'enemy',
            kind: 'enemy_bolt',
            color: '#fb7185'
          });
        }
      }
    }
  }

  _updateCharger(dt, dirX, dirY, dist, effSpeed, gameMap, cb) {
    if (this.aiState === 'chase') {
      if (this.skillCooldown <= 0 && dist <= this.config.dashRange + 40) {
        this.aiState = 'windup';
        this.aiTimer = this.config.windupDuration;
        this.dashDirX = dirX;
        this.dashDirY = dirY;
        const maxTravel = gameMap
          ? gameMap.raycastGroundObstacle(this.x, this.y, dirX, dirY, this.config.dashRange, this.radius)
          : this.config.dashRange;
        this.dashRemaining = maxTravel;
        this.telegraph.active = true;
        this.telegraph.kind = 'lane';
        this.telegraph.x1 = this.x;
        this.telegraph.y1 = this.y;
        this.telegraph.x2 = this.x + dirX * maxTravel;
        this.telegraph.y2 = this.y + dirY * maxTravel;
        this.telegraph.radius = this.radius * 1.1;
        this.telegraph.progress = 0;
      } else {
        this.telegraph.active = false;
        this._chaseStep(dirX, dirY, effSpeed * dt, gameMap);
      }
    } else if (this.aiState === 'windup') {
      this.aiTimer -= dt;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / this.config.windupDuration);
      if (this.aiTimer <= 0) {
        this.aiState = 'dash';
        this.telegraph.active = false;
      }
    } else if (this.aiState === 'dash') {
      const step = Math.min(this.dashRemaining, this.config.dashSpeed * dt);
      const nextX = this.x + this.dashDirX * step;
      const nextY = this.y + this.dashDirY * step;
      if (gameMap && gameMap.isBlockedGround(nextX, nextY, this.radius)) {
        this.dashRemaining = 0;
      } else {
        this.x = nextX;
        this.y = nextY;
        this.dashRemaining -= step;
      }
      if (this.dashRemaining <= 1) {
        this.aiState = 'chase';
        this.skillCooldown = this.config.dashCooldown;
        if (this.stageFeatures.chargerNova && cb.spawnHazard) {
          cb.spawnHazard({
            kind: 'charger_nova',
            x: this.x,
            y: this.y,
            radius: 78,
            delay: 0.15,
            damage: 16 * this.dmgScale,
            color: '#fb923c'
          });
        }
      }
    }
  }

  _updateMiniBoss(dt, dirX, dirY, dist, effSpeed, gameMap, cb) {
    if (this.aiState === 'chase') {
      this.telegraph.active = false;
      this._chaseStep(dirX, dirY, effSpeed * dt, gameMap);
      if (this.skillCooldown <= 0) {
        let doDash = false;
        if (this.stageFeatures.miniBossDash) {
          this.miniBossPatternToggle = (this.miniBossPatternToggle + 1) % 2;
          doDash = this.miniBossPatternToggle === 0;
        }
        if (doDash) {
          const dashRange = 280;
          this.aiState = 'windup';
          this.aiTimer = 0.65;
          this.dashDirX = dirX;
          this.dashDirY = dirY;
          const maxTravel = gameMap
            ? gameMap.raycastGroundObstacle(this.x, this.y, dirX, dirY, dashRange, this.radius)
            : dashRange;
          this.dashRemaining = maxTravel;
          this.telegraph.active = true;
          this.telegraph.kind = 'lane';
          this.telegraph.x1 = this.x;
          this.telegraph.y1 = this.y;
          this.telegraph.x2 = this.x + dirX * maxTravel;
          this.telegraph.y2 = this.y + dirY * maxTravel;
          this.telegraph.radius = this.radius * 1.1;
          this.telegraph.progress = 0;
        } else {
          this.aiState = 'charge_ring';
          this.aiTimer = 0.55;
          this.telegraph.active = true;
          this.telegraph.kind = 'ring';
          this.telegraph.x1 = this.x;
          this.telegraph.y1 = this.y;
          this.telegraph.radius = this.radius + 44;
          this.telegraph.progress = 0;
        }
      }
    } else if (this.aiState === 'charge_ring') {
      this.aiTimer -= dt;
      this.telegraph.x1 = this.x;
      this.telegraph.y1 = this.y;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / 0.55);
      if (this.aiTimer <= 0) {
        this.telegraph.active = false;
        this.aiState = 'chase';
        this.skillCooldown = 4.2;
        if (cb.spawnProjectile) {
          const count = 8;
          const offset = this.animTime * 0.5;
          const dmg = 14 * this.dmgScale;
          for (let i = 0; i < count; i++) {
            const a = offset + (i / count) * Math.PI * 2;
            cb.spawnProjectile({
              x: this.x + Math.cos(a) * (this.radius + 6),
              y: this.y + Math.sin(a) * (this.radius + 6),
              vx: Math.cos(a) * 220,
              vy: Math.sin(a) * 220,
              damage: dmg,
              radius: 7,
              owner: 'enemy',
              kind: 'enemy_bolt',
              color: '#fb7185'
            });
          }
        }
      }
    } else if (this.aiState === 'windup') {
      this.aiTimer -= dt;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / 0.65);
      if (this.aiTimer <= 0) {
        this.aiState = 'dash';
        this.telegraph.active = false;
      }
    } else if (this.aiState === 'dash') {
      const step = Math.min(this.dashRemaining, 440 * dt);
      const nextX = this.x + this.dashDirX * step;
      const nextY = this.y + this.dashDirY * step;
      if (gameMap && gameMap.isBlockedGround(nextX, nextY, this.radius)) {
        this.dashRemaining = 0;
      } else {
        this.x = nextX;
        this.y = nextY;
        this.dashRemaining -= step;
      }
      if (this.dashRemaining <= 1) {
        this.aiState = 'chase';
        this.skillCooldown = 4.2;
      }
    }
    void dist;
  }

  _getBossCooldown() {
    return this.config.skillCooldown * (this.enraged ? 0.7 : 1);
  }

  _fireBossRing(cb, angleOffset) {
    if (!cb.spawnProjectile) return;
    const count = this.stageFeatures.bossRingCount || this.config.ringCount;
    const dmg = this.config.ringProjectileDamage * this.dmgScale;
    for (let i = 0; i < count; i++) {
      const a = angleOffset + (i / count) * Math.PI * 2;
      cb.spawnProjectile({
        x: this.x + Math.cos(a) * (this.radius + 8),
        y: this.y + Math.sin(a) * (this.radius + 8),
        vx: Math.cos(a) * this.config.ringProjectileSpeed,
        vy: Math.sin(a) * this.config.ringProjectileSpeed,
        damage: dmg,
        radius: 8,
        owner: 'enemy',
        kind: 'enemy_bolt',
        color: this.enraged ? '#ef4444' : '#f472b6'
      });
    }
  }

  _updateBoss(dt, player, dirX, dirY, dist, effSpeed, gameMap, cb) {
    // Stage 7 Enrage trigger (< 50% HP, one-time)
    if (this.stageFeatures.bossEnrage && !this.enraged && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
      this.enraged = true;
      this.skillCooldown = Math.min(this.skillCooldown, this._getBossCooldown());
      if (cb.onBossEnraged) cb.onBossEnraged(this);
    }

    // Stage 6+ Double Ring delayed second volley
    if (this.secondRingTimer > 0) {
      this.secondRingTimer -= dt;
      if (this.secondRingTimer <= 0) {
        const count = this.stageFeatures.bossRingCount || this.config.ringCount;
        this._fireBossRing(cb, this.secondRingOffset + Math.PI / count);
      }
    }

    if (this.aiState === 'chase') {
      this.telegraph.active = false;
      this._chaseStep(dirX, dirY, effSpeed * dt, gameMap);
      if (this.skillCooldown <= 0) {
        let pattern = 'ring';
        if (!this.stageFeatures.bossMeteor && !this.stageFeatures.bossSummon) {
          this.bossPatternToggle = (this.bossPatternToggle + 1) % 2;
          pattern = this.bossPatternToggle === 1 ? 'ring' : 'dash';
        } else {
          const cycle = this.stageFeatures.bossSummon
            ? ['ring', 'meteor', 'dash', 'summon']
            : ['ring', 'meteor', 'dash'];
          pattern = cycle[this.bossPatternIndex % cycle.length];
          this.bossPatternIndex = (this.bossPatternIndex + 1) % cycle.length;
        }

        if (pattern === 'ring') {
          this.aiState = 'charge_ring';
          this.aiTimer = this.config.ringChargeDuration;
          this.telegraph.active = true;
          this.telegraph.kind = 'ring';
          this.telegraph.x1 = this.x;
          this.telegraph.y1 = this.y;
          this.telegraph.radius = this.radius + 54;
          this.telegraph.progress = 0;
        } else if (pattern === 'meteor') {
          this.aiState = 'charge_meteor';
          this.aiTimer = 0.35;
          this.telegraph.active = true;
          this.telegraph.kind = 'ring';
          this.telegraph.x1 = this.x;
          this.telegraph.y1 = this.y;
          this.telegraph.radius = this.radius + 48;
          this.telegraph.progress = 0;
        } else if (pattern === 'summon') {
          this.aiState = 'charge_summon';
          this.aiTimer = 0.5;
          this.telegraph.active = true;
          this.telegraph.kind = 'ring';
          this.telegraph.x1 = this.x;
          this.telegraph.y1 = this.y;
          this.telegraph.radius = this.radius + 60;
          this.telegraph.progress = 0;
        } else {
          // Telegraphed Dash clamped to ground obstacles
          this.aiState = 'windup';
          this.aiTimer = this.config.dashWindupDuration;
          this.dashDirX = dirX;
          this.dashDirY = dirY;
          const maxTravel = gameMap
            ? gameMap.raycastGroundObstacle(this.x, this.y, dirX, dirY, this.config.dashRange, this.radius)
            : this.config.dashRange;
          this.dashRemaining = maxTravel;
          this.telegraph.active = true;
          this.telegraph.kind = 'lane';
          this.telegraph.x1 = this.x;
          this.telegraph.y1 = this.y;
          this.telegraph.x2 = this.x + dirX * maxTravel;
          this.telegraph.y2 = this.y + dirY * maxTravel;
          this.telegraph.radius = this.radius * 1.15;
          this.telegraph.progress = 0;
        }
      }
    } else if (this.aiState === 'charge_ring') {
      this.aiTimer -= dt;
      this.telegraph.x1 = this.x;
      this.telegraph.y1 = this.y;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / this.config.ringChargeDuration);
      if (this.aiTimer <= 0) {
        this.telegraph.active = false;
        this.aiState = 'chase';
        this.skillCooldown = this._getBossCooldown();
        const angleOffset = this.animTime * 0.7;
        this._fireBossRing(cb, angleOffset);
        if (this.stageFeatures.bossDoubleRing) {
          this.secondRingTimer = 0.35;
          this.secondRingOffset = angleOffset;
        }
      }
    } else if (this.aiState === 'charge_meteor') {
      this.aiTimer -= dt;
      this.telegraph.x1 = this.x;
      this.telegraph.y1 = this.y;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / 0.35);
      if (this.aiTimer <= 0) {
        this.telegraph.active = false;
        this.aiState = 'chase';
        this.skillCooldown = this._getBossCooldown();
        if (cb.spawnHazard) {
          const count = this.enraged ? 5 : 4;
          const mapW = gameMap ? gameMap.width : 2400;
          const mapH = gameMap ? gameMap.height : 2400;
          const baseA = this.animTime * 1.3;
          const dmg = 22 * this.dmgScale;
          for (let i = 0; i < count; i++) {
            const distOffset = i === 0 ? 18 : 85 + (i % 2) * 55;
            const angle = baseA + (i / count) * Math.PI * 2;
            const mx = Math.max(60, Math.min(mapW - 60, player.x + Math.cos(angle) * distOffset));
            const my = Math.max(60, Math.min(mapH - 60, player.y + Math.sin(angle) * distOffset));
            cb.spawnHazard({
              kind: 'meteor',
              x: mx,
              y: my,
              radius: 62,
              delay: 0.85,
              damage: dmg,
              color: '#ef4444'
            });
          }
        }
      }
    } else if (this.aiState === 'charge_summon') {
      this.aiTimer -= dt;
      this.telegraph.x1 = this.x;
      this.telegraph.y1 = this.y;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / 0.5);
      if (this.aiTimer <= 0) {
        this.telegraph.active = false;
        this.aiState = 'chase';
        this.skillCooldown = this._getBossCooldown();
        if (cb.summonMinions) {
          cb.summonMinions(this.x, this.y);
        }
      }
    } else if (this.aiState === 'windup') {
      this.aiTimer -= dt;
      this.telegraph.progress = Math.min(1, 1 - this.aiTimer / this.config.dashWindupDuration);
      if (this.aiTimer <= 0) {
        this.aiState = 'dash';
        this.telegraph.active = false;
      }
    } else if (this.aiState === 'dash') {
      const step = Math.min(this.dashRemaining, this.config.dashSpeed * dt);
      const nextX = this.x + this.dashDirX * step;
      const nextY = this.y + this.dashDirY * step;
      if (gameMap && gameMap.isBlockedGround(nextX, nextY, this.radius)) {
        this.dashRemaining = 0;
      } else {
        this.x = nextX;
        this.y = nextY;
        this.dashRemaining -= step;
      }
      if (this.dashRemaining <= 1) {
        this.aiState = 'chase';
        this.skillCooldown = this._getBossCooldown();
      }
    }
    void dist;
  }
}
