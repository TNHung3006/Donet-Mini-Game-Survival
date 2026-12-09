import { getCharacterConfig } from '../config/characters.js';
import { MAX_ARMOR } from '../config/skills.js';
import { computeHeroMetaMods } from '../config/metaUpgrades.js';

export class Player {
  constructor(classId = 'gunner', startX = 1200, startY = 1200, metaMods = null) {
    this.config = getCharacterConfig(classId);
    this.classId = this.config.id;
    const mods = metaMods || computeHeroMetaMods(null);
    this.x = startX;
    this.y = startY;
    this.radius = 18;

    this.metaDamageBonus = mods.damageBonus || 0;
    this.metaAttackSpeedMult = mods.attackSpeedMult || 1;
    this.passiveLevel = mods.passiveLevel || 0;
    this.evolutionLevel = mods.evolutionLevel || 0;

    this.maxHp = this.config.maxHp + (mods.maxHpBonus || 0);
    this.hp = this.maxHp;
    this.speed = this.config.speed + (mods.moveSpeedBonus || 0);
    this.armor = this.config.armor;
    this.pickupRadius = this.config.pickupRadius;

    this.damageMult = 1.0;
    this.cooldownMult = 1.0;
    this.bonusProjectiles = 0;
    this.meleeRangeBonus = 0;
    this.meleeArcBonus = 0;
    this.primaryShotCount = 0;
    this.lifeStealCooldown = 0;

    this.level = 1;
    this.exp = 0;
    this.nextLevelExp = 60;
    this.lastLevelHeal = 0;

    this.facingX = 1;
    this.facingY = 0;
    this.isMoving = false;
    this.animTime = 0;
    this.attackTimer = 0;
    this.attackAnimTimer = 0;
    this.invulnTimer = 0;
    this.hurtFlashTimer = 0;

    this.activeMaxCooldown = Math.max(
      2.5,
      Number((this.config.activeSkill.cooldown * (mods.activeCdMult || 1)).toFixed(4))
    );
    this.activeCooldown = 0;
    this.dashTimer = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashSpeed = 0;
    this.tempShieldTimer = 0;
    this.speedBoostTimer = 0;
    this.speedBoostMult = 1;

    this.secondarySkills = new Map();
    this.upgradeCounts = new Map();
    this._moveScratch = { x: 0, y: 0 };
  }

  get effectiveAttackCooldown() {
    return Math.max(0.14, this.config.weapon.cooldown * this.metaAttackSpeedMult * this.cooldownMult);
  }

  get effectiveDamageMult() {
    let warriorLowHpMult = 1;
    if (this.classId === 'warrior' && this.passiveLevel > 0 && this.hp < this.maxHp * 0.5) {
      const bonuses = [0, 0.15, 0.25, 0.35];
      warriorLowHpMult += bonuses[this.passiveLevel] || 0;
    }
    return (1 + this.metaDamageBonus) * this.damageMult * warriorLowHpMult;
  }

  get effectiveDamage() {
    return this.config.weapon.damage * this.effectiveDamageMult;
  }

  get effectiveArmor() {
    const bonus = this.tempShieldTimer > 0 ? 0.3 : 0;
    return Math.min(0.85, Math.min(MAX_ARMOR, this.armor) + bonus);
  }

  update(dt, moveX, moveY, gameMap) {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    if (this.activeCooldown > 0) this.activeCooldown = Math.max(0, this.activeCooldown - dt);
    if (this.lifeStealCooldown > 0) this.lifeStealCooldown = Math.max(0, this.lifeStealCooldown - dt);
    if (this.tempShieldTimer > 0) this.tempShieldTimer = Math.max(0, this.tempShieldTimer - dt);
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
      if (this.speedBoostTimer === 0) this.speedBoostMult = 1;
    }

    let dx = 0;
    let dy = 0;
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      dx = this.dashDirX * this.dashSpeed * dt;
      dy = this.dashDirY * this.dashSpeed * dt;
      this.isMoving = true;
    } else if (moveX !== 0 || moveY !== 0) {
      const spd = this.speed * this.speedBoostMult;
      dx = moveX * spd * dt;
      dy = moveY * spd * dt;
      this.facingX = moveX;
      this.facingY = moveY;
      this.isMoving = true;
    } else {
      this.isMoving = false;
    }

    if (dx !== 0 || dy !== 0) {
      if (gameMap) {
        gameMap.resolveGroundMovement(this.x, this.y, dx, dy, this.radius, this._moveScratch);
        this.x = this._moveScratch.x;
        this.y = this._moveScratch.y;
      } else {
        this.x += dx;
        this.y += dy;
      }
    }
  }

  takeDamage(rawDamage) {
    if (this.invulnTimer > 0 || this.hp <= 0) return 0;
    const actual = Math.max(1, rawDamage * (1 - this.effectiveArmor));
    this.hp = Math.max(0, this.hp - actual);
    this.invulnTimer = 0.42;
    this.hurtFlashTimer = 0.14;
    return actual;
  }

  heal(amount) {
    if (this.hp <= 0) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  gainExp(amount, grantLevelHeal = true) {
    this.exp += amount;
    let levelsGained = 0;
    while (this.exp >= this.nextLevelExp) {
      this.exp -= this.nextLevelExp;
      this.level++;
      levelsGained++;
      this.nextLevelExp = Math.round(60 + (this.level - 1) * 38 + Math.pow(this.level - 1, 1.35) * 8);
    }
    this.lastLevelHeal = 0;
    if (grantLevelHeal && levelsGained > 0 && this.hp > 0) {
      const prevHp = this.hp;
      this.heal(Math.round(this.maxHp * 0.12) * levelsGained);
      this.lastLevelHeal = Math.round(this.hp - prevHp);
    }
    return levelsGained;
  }

  canCastActive() {
    return this.activeCooldown <= 0;
  }

  _resolveZoneTarget(gameMap, nearestEnemy, aimX, aimY, castRange, fallbackDist) {
    let tx = this.x + aimX * fallbackDist;
    let ty = this.y + aimY * fallbackDist;
    if (nearestEnemy) {
      const dist = Math.hypot(nearestEnemy.x - this.x, nearestEnemy.y - this.y);
      if (dist <= castRange) {
        tx = nearestEnemy.x;
        ty = nearestEnemy.y;
      }
    }
    if (gameMap) {
      tx = Math.max(60, Math.min(gameMap.width - 60, tx));
      ty = Math.max(60, Math.min(gameMap.height - 60, ty));
    }
    return { x: tx, y: ty };
  }

  triggerActiveSkill(gameMap, nearestEnemy, callbacks = {}) {
    if (!this.canCastActive()) return false;
    const skill = this.config.activeSkill;
    const evoLv = this.evolutionLevel || 0;
    this.activeCooldown = this.activeMaxCooldown;
    this.attackAnimTimer = 0.28;

    let aimX = this.facingX;
    let aimY = this.facingY;
    if (aimX === 0 && aimY === 0) aimX = 1;
    const aimLen = Math.hypot(aimX, aimY) || 1;
    aimX /= aimLen;
    aimY /= aimLen;

    if (this.classId === 'gunner') {
      this.invulnTimer = Math.max(this.invulnTimer, skill.invulnDuration);
      const radiusBonus = [0, 25, 45, 70][evoLv] || 0;
      const shockRadius = skill.shockwaveRadius + radiusBonus;
      if (callbacks.onShockwave) {
        callbacks.onShockwave(
          this.x,
          this.y,
          shockRadius,
          this.effectiveDamage * skill.shockwaveDamageMult,
          skill.shockwaveKnockback,
          skill.slowFactor,
          skill.slowDuration,
          evoLv
        );
      }

      let fireX = aimX;
      let fireY = aimY;
      if (nearestEnemy) {
        const dx = nearestEnemy.x - this.x;
        const dy = nearestEnemy.y - this.y;
        const len = Math.hypot(dx, dy);
        if (len > 1) { fireX = dx / len; fireY = dy / len; }
      }
      const baseAngle = Math.atan2(fireY, fireX);
      const fanCounts = [skill.burstCount, 11, 11, 13];
      const count = fanCounts[evoLv] || skill.burstCount;
      const spread = skill.burstSpread;
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + ((i / (count - 1)) - 0.5) * spread;
        if (callbacks.spawnProjectile) {
          callbacks.spawnProjectile({
            x: this.x + Math.cos(angle) * 18,
            y: this.y + Math.sin(angle) * 18,
            vx: Math.cos(angle) * (this.config.weapon.projectileSpeed * 1.12),
            vy: Math.sin(angle) * (this.config.weapon.projectileSpeed * 1.12),
            damage: this.effectiveDamage * skill.burstDamageMult,
            radius: 7,
            pierce: 1,
            knockback: skill.burstKnockback,
            owner: 'player',
            kind: 'heavy_bullet',
            color: '#38bdf8'
          });
        }
      }
    } else if (this.classId === 'warrior') {
      this.dashDirX = aimX;
      this.dashDirY = aimY;
      this.dashSpeed = skill.dashSpeed;
      this.dashTimer = skill.dashDuration;
      const shieldBonus = [0, 0.5, 0.9, 1.3][evoLv] || 0;
      this.tempShieldTimer = skill.shieldDuration + shieldBonus;
      if (callbacks.onWhirlwindCharge) {
        callbacks.onWhirlwindCharge(skill, this.effectiveDamage, this.meleeRangeBonus, evoLv);
      }
    } else if (this.classId === 'mage') {
      const target = this._resolveZoneTarget(
        gameMap, nearestEnemy, aimX, aimY, skill.castRange, skill.fallbackDist
      );
      if (callbacks.onGravityWell) {
        callbacks.onGravityWell(target.x, target.y, skill, this.effectiveDamage, evoLv);
      }
    } else if (this.classId === 'crossbowman') {
      this.speedBoostTimer = skill.speedBoostDuration;
      this.speedBoostMult = skill.speedBoostMult;
      const target = this._resolveZoneTarget(
        gameMap, nearestEnemy, aimX, aimY, skill.castRange, skill.fallbackDist
      );
      if (callbacks.onPinningVolley) {
        callbacks.onPinningVolley(target.x, target.y, skill, this.effectiveDamage, evoLv);
      }
    }

    if (callbacks.onVfx) {
      callbacks.onVfx({ kind: 'active_cast', classId: this.classId, x: this.x, y: this.y });
    }
    return true;
  }
}
