import { SECONDARY_SKILLS } from '../config/skills.js';

export class SkillSystem {
  constructor(context, combatSystem) {
    this.ctx = context;
    this.combat = combatSystem;
    this.orbAngle = 0;
    this.orbHitTimers = new Map();
    this.timers = {
      chain_lightning: 0.6,
      fire_nova: 1.0,
      frost_aura: 0.25,
      homing_starbolts: 0.7,
      boomerang_blades: 0.9
    };
    this.activeOrbs = [];
    this.arrowRainZones = [];
    this.gravityWells = [];
    this.burnZones = [];
    this.pendingWhirlwinds = [];
    this.pendingAftershocks = [];
    this.frostAuraState = null;
    this._queryBuf = [];
    this._chainVisited = new Set();
  }

  reset() {
    this.orbAngle = 0;
    this.orbHitTimers.clear();
    this.timers.chain_lightning = 0.6;
    this.timers.fire_nova = 1.0;
    this.timers.frost_aura = 0.25;
    this.timers.homing_starbolts = 0.7;
    this.timers.boomerang_blades = 0.9;
    this.activeOrbs.length = 0;
    this.arrowRainZones.length = 0;
    this.gravityWells.length = 0;
    this.burnZones.length = 0;
    this.pendingWhirlwinds.length = 0;
    this.pendingAftershocks.length = 0;
    this.frostAuraState = null;
  }

  addBurnZone(x, y, passiveLevel, baseDamage) {
    if (!passiveLevel || passiveLevel <= 0) return;
    const radii = [0, 68, 80, 92];
    const mults = [0, 0.22, 0.3, 0.4];
    if (this.burnZones.length >= 5) {
      this.burnZones.shift();
    }
    this.burnZones.push({
      x,
      y,
      radius: radii[passiveLevel] || 68,
      life: 2.0,
      maxLife: 2.0,
      tickTimer: 0.4,
      tickInterval: 0.4,
      damage: baseDamage * (mults[passiveLevel] || 0.22),
      slowFactor: 0.25
    });
  }

  queueGunnerAftershock(x, y, radius, damage, knockback, slowFactor = 0.35, slowDuration = 1.2, delay = 0.28) {
    this.pendingAftershocks.push({
      kind: 'gunner_shockwave',
      x,
      y,
      radius,
      damage,
      knockback,
      slowFactor,
      slowDuration,
      timer: delay
    });
  }

  addGravityWell(x, y, skillCfg, baseDamage, evolutionLevel = 0) {
    const detDmgBonus = [0, 0.25, 0.5, 0.8][evolutionLevel] || 0;
    const detRadBonus = [0, 25, 40, 55][evolutionLevel] || 0;
    const aftershockMult = [0, 0.55, 0.7, 0.9][evolutionLevel] || 0;
    this.gravityWells.push({
      x,
      y,
      radius: skillCfg.radius,
      pullRadius: skillCfg.pullRadius,
      pullSpeed: skillCfg.pullSpeed,
      slowFactor: skillCfg.slowFactor,
      life: skillCfg.duration,
      maxLife: skillCfg.duration,
      tickTimer: 0.15,
      tickInterval: skillCfg.tickInterval,
      tickDamage: baseDamage * skillCfg.tickDamageMult,
      detonateRadius: skillCfg.detonateRadius + detRadBonus,
      detonateDamage: baseDamage * skillCfg.detonateDamageMult * (1 + detDmgBonus),
      detonateKnockback: skillCfg.detonateKnockback,
      aftershockMult
    });
    this.ctx.audio.play('gravity_well');
    this.combat.spawnParticleBurst(x, y, '#c084fc', 10, 120);
  }

  addPinningVolley(x, y, skillCfg, baseDamage, evolutionLevel = 0) {
    const { grid, vfx, audio, camera } = this.ctx;
    const radBonus = [0, 30, 50, 70][evolutionLevel] || 0;
    const rootBonus = [0, 0.25, 0.45, 0.65][evolutionLevel] || 0;
    const homingCount = [0, 2, 3, 4][evolutionLevel] || 0;
    const rainRadius = skillCfg.rainRadius + radBonus;
    const rootDuration = skillCfg.rootDuration + rootBonus;

    this.arrowRainZones.push({
      x,
      y,
      radius: rainRadius,
      life: skillCfg.rainDuration,
      maxLife: skillCfg.rainDuration,
      tickTimer: skillCfg.tickInterval,
      tickInterval: skillCfg.tickInterval,
      damage: baseDamage * skillCfg.tickDamageMult,
      slowFactor: skillCfg.slowFactor,
      slowDuration: skillCfg.slowDuration,
      homingCount,
      homingTimer: 0.4,
      homingInterval: 0.4,
      homingDamage: baseDamage * 0.55
    });

    // Opening volley: root normal enemies + immediate burst damage + slow
    grid.queryCircle(x, y, rainRadius, this._queryBuf);
    const openDmg = baseDamage * skillCfg.initialDamageMult;
    for (let i = 0; i < this._queryBuf.length; i++) {
      const e = this._queryBuf[i];
      if (!e.active) continue;
      e.applyRoot(rootDuration);
      e.applySlow(skillCfg.slowFactor, skillCfg.slowDuration);
      this.combat.damageEnemy(e, openDmg, 0, 0, true, '#34d399');
    }
    vfx.emit({ kind: 'arrow_rain_pin', x, y, radius: rainRadius, life: 0.28, color: '#34d399', isOpening: true });
    camera.addShake(4, 0.14);
    audio.play('arrow_rain');
  }

  triggerWhirlwindCharge(skillCfg, baseDamage, meleeRangeBonus = 0, evolutionLevel = 0) {
    const { player } = this.ctx;
    const radius = skillCfg.whirlRadius + meleeRangeBonus * 0.65;
    this.combat.triggerWhirlwind(
      player.x,
      player.y,
      radius,
      baseDamage * skillCfg.pulse1DamageMult,
      skillCfg.pulse1Knockback,
      0
    );
    this.pendingWhirlwinds.push({
      timer: skillCfg.pulse2Delay,
      radius,
      damage: baseDamage * skillCfg.pulse2DamageMult,
      knockback: skillCfg.pulse2Knockback,
      pulseIndex: 1
    });
    if (evolutionLevel > 0) {
      const extraRadius = [0, 35, 55, 75][evolutionLevel] || 0;
      const pulse3Mult = [0, 1.55, 1.85, 2.2][evolutionLevel] || 1.55;
      this.pendingWhirlwinds.push({
        timer: 0.44,
        radius: radius + extraRadius,
        damage: baseDamage * pulse3Mult,
        knockback: (skillCfg.pulse2Knockback || 380) + 60,
        pulseIndex: 2
      });
    }
  }

  update(dt) {
    const { player, grid, vfx, audio } = this.ctx;
    const skills = player.secondarySkills;

    // 1. Orbiting Orbs
    this.activeOrbs.length = 0;
    const orbLv = skills.get('orbiting_orbs') || 0;
    if (orbLv > 0) {
      const cfg = SECONDARY_SKILLS.orbiting_orbs.levels[orbLv - 1];
      this.orbAngle += cfg.speed * dt;
      // Decay per-enemy orb hit cooldowns
      for (const [uid, t] of this.orbHitTimers) {
        if (t - dt <= 0) this.orbHitTimers.delete(uid);
        else this.orbHitTimers.set(uid, t - dt);
      }

      for (let i = 0; i < cfg.count; i++) {
        const a = this.orbAngle + (i / cfg.count) * Math.PI * 2;
        const ox = player.x + Math.cos(a) * cfg.radius;
        const oy = player.y + Math.sin(a) * cfg.radius;
        this.activeOrbs.push({ x: ox, y: oy, radius: 11, color: '#38bdf8' });

        grid.queryCircle(ox, oy, 14, this._queryBuf);
        for (let j = 0; j < this._queryBuf.length; j++) {
          const e = this._queryBuf[j];
          if (!e.active || this.orbHitTimers.has(e.uid)) continue;
          this.orbHitTimers.set(e.uid, 0.28);
          this.combat.damageEnemy(e, cfg.damage * player.effectiveDamageMult, 0, 0, false, '#7dd3fc');
        }
      }
    }

    // 2. Chain Lightning
    const boltLv = skills.get('chain_lightning') || 0;
    if (boltLv > 0) {
      const cfg = SECONDARY_SKILLS.chain_lightning.levels[boltLv - 1];
      this.timers.chain_lightning -= dt;
      if (this.timers.chain_lightning <= 0) {
        grid.queryCircle(player.x, player.y, cfg.range, this._queryBuf);
        if (this._queryBuf.length > 0) {
          this.timers.chain_lightning = cfg.cooldown;
          this._chainVisited.clear();
          const points = [{ x: player.x, y: player.y - 10 }];
          let curX = player.x;
          let curY = player.y;

          for (let step = 0; step < cfg.targets; step++) {
            let best = null;
            let bestD = Infinity;
            for (let i = 0; i < this._queryBuf.length; i++) {
              const e = this._queryBuf[i];
              if (!e.active || this._chainVisited.has(e.uid)) continue;
              const d = Math.hypot(e.x - curX, e.y - curY);
              if (d < bestD && (step === 0 || d <= 240)) {
                bestD = d;
                best = e;
              }
            }
            if (!best) break;
            this._chainVisited.add(best.uid);
            points.push({ x: best.x, y: best.y });
            curX = best.x;
            curY = best.y;
            this.combat.damageEnemy(best, cfg.damage * player.effectiveDamageMult, 0, 0, true, '#fde047');
          }

          if (points.length > 1) {
            vfx.emit({ kind: 'lightning', points, life: 0.24, color: '#fde047' });
            audio.play('magic');
          }
        }
      }
    }

    // 3. Fire Nova
    const fireLv = skills.get('fire_nova') || 0;
    if (fireLv > 0) {
      const cfg = SECONDARY_SKILLS.fire_nova.levels[fireLv - 1];
      this.timers.fire_nova -= dt;
      if (this.timers.fire_nova <= 0) {
        this.timers.fire_nova = cfg.cooldown;
        grid.queryCircle(player.x, player.y, cfg.radius, this._queryBuf);
        for (let i = 0; i < this._queryBuf.length; i++) {
          const e = this._queryBuf[i];
          const dx = e.x - player.x;
          const dy = e.y - player.y;
          const len = Math.hypot(dx, dy) || 1;
          this.combat.damageEnemy(e, cfg.damage * player.effectiveDamageMult, (dx / len) * 140, (dy / len) * 140, true, '#fb923c');
        }
        vfx.emit({ kind: 'fire_nova', x: player.x, y: player.y, radius: cfg.radius, life: 0.36, color: '#fb923c' });
        audio.play('active');
      }
    }

    // 4. Frost Aura (continuous slow + periodic frost damage)
    const frostLv = skills.get('frost_aura') || 0;
    if (frostLv > 0) {
      const cfg = SECONDARY_SKILLS.frost_aura.levels[frostLv - 1];
      this.frostAuraState = { x: player.x, y: player.y, radius: cfg.radius, level: frostLv };
      this.timers.frost_aura -= dt;
      const shouldTickDamage = this.timers.frost_aura <= 0;
      if (shouldTickDamage) {
        this.timers.frost_aura = cfg.tickInterval;
      }
      grid.queryCircle(player.x, player.y, cfg.radius, this._queryBuf);
      for (let i = 0; i < this._queryBuf.length; i++) {
        const e = this._queryBuf[i];
        e.applySlow(cfg.slow, 0.35);
        if (shouldTickDamage) {
          this.combat.damageEnemy(e, cfg.damage * player.effectiveDamageMult, 0, 0, false, '#67e8f9');
        }
      }
    } else {
      this.frostAuraState = null;
    }

    // 5. Homing Starbolts
    const starLv = skills.get('homing_starbolts') || 0;
    if (starLv > 0) {
      const cfg = SECONDARY_SKILLS.homing_starbolts.levels[starLv - 1];
      this.timers.homing_starbolts -= dt;
      if (this.timers.homing_starbolts <= 0 && this.ctx.enemies.activeCount > 0) {
        this.timers.homing_starbolts = cfg.cooldown;
        for (let i = 0; i < cfg.count; i++) {
          const a = (i / cfg.count) * Math.PI * 2 + player.animTime;
          this.combat.spawnProjectile({
            x: player.x + Math.cos(a) * 18,
            y: player.y + Math.sin(a) * 18,
            vx: Math.cos(a) * cfg.speed,
            vy: Math.sin(a) * cfg.speed,
            speed: cfg.speed,
            damage: cfg.damage * player.effectiveDamageMult,
            radius: 7,
            pierce: 0,
            owner: 'player',
            kind: 'homing',
            color: '#f0abfc',
            life: 2.6
          });
        }
        audio.play('magic');
      }
    }

    // 6. Boomerang Blades
    const boomLv = skills.get('boomerang_blades') || 0;
    if (boomLv > 0) {
      const cfg = SECONDARY_SKILLS.boomerang_blades.levels[boomLv - 1];
      this.timers.boomerang_blades -= dt;
      if (this.timers.boomerang_blades <= 0) {
        this.timers.boomerang_blades = cfg.cooldown;
        const baseAngle = Math.atan2(player.facingY, player.facingX);
        for (let i = 0; i < cfg.count; i++) {
          const a = baseAngle + (i / cfg.count) * Math.PI * 2;
          this.combat.spawnProjectile({
            x: player.x,
            y: player.y,
            vx: Math.cos(a) * cfg.speed,
            vy: Math.sin(a) * cfg.speed,
            speed: cfg.speed,
            damage: cfg.damage * player.effectiveDamageMult,
            radius: 13,
            pierce: 99,
            owner: 'player',
            kind: 'boomerang',
            color: '#4ade80',
            life: 1.85
          });
        }
        audio.play('slash');
      }
    }

    // 7. Crossbowman Pinning Arrow Rain active zones
    for (let i = this.arrowRainZones.length - 1; i >= 0; i--) {
      const zone = this.arrowRainZones[i];
      zone.life -= dt;
      zone.tickTimer -= dt;
      if (zone.tickTimer <= 0) {
        zone.tickTimer = zone.tickInterval;
        grid.queryCircle(zone.x, zone.y, zone.radius, this._queryBuf);
        for (let j = 0; j < this._queryBuf.length; j++) {
          const e = this._queryBuf[j];
          if (!e.active) continue;
          if (zone.slowFactor) {
            e.applySlow(zone.slowFactor, zone.slowDuration || 0.55);
          }
          this.combat.damageEnemy(e, zone.damage, 0, 0, false, '#4ade80');
        }
        vfx.emit({ kind: 'arrow_rain_pin', x: zone.x, y: zone.y, radius: zone.radius, life: 0.22, color: '#4ade80', isOpening: false });
      }
      if (zone.homingCount > 0) {
        zone.homingTimer -= dt;
        if (zone.homingTimer <= 0 && this.ctx.enemies.activeCount > 0) {
          zone.homingTimer = zone.homingInterval;
          for (let h = 0; h < zone.homingCount; h++) {
            const a = (h / zone.homingCount) * Math.PI * 2 + player.animTime;
            this.combat.spawnProjectile({
              x: zone.x + Math.cos(a) * 14,
              y: zone.y + Math.sin(a) * 14,
              vx: Math.cos(a) * 520,
              vy: Math.sin(a) * 520,
              speed: 520,
              damage: zone.homingDamage,
              radius: 6,
              pierce: 0,
              owner: 'player',
              kind: 'homing',
              color: '#34d399',
              life: 2.0
            });
          }
        }
      }
      if (zone.life <= 0) {
        this.arrowRainZones.splice(i, 1);
      }
    }

    // 8. Mage Gravity Well active zones (pull + slow + periodic tick + final detonation)
    const { gameMap, camera } = this.ctx;
    for (let i = this.gravityWells.length - 1; i >= 0; i--) {
      const well = this.gravityWells[i];
      well.life -= dt;
      well.tickTimer -= dt;

      grid.queryCircle(well.x, well.y, well.pullRadius, this._queryBuf);
      for (let j = 0; j < this._queryBuf.length; j++) {
        const e = this._queryBuf[j];
        if (!e.active) continue;
        e.applyPull(well.x, well.y, well.pullSpeed, dt, gameMap);
        e.applySlow(well.slowFactor, 0.4);
      }

      if (well.tickTimer <= 0 && well.life > 0) {
        well.tickTimer = well.tickInterval;
        grid.queryCircle(well.x, well.y, well.radius, this._queryBuf);
        for (let j = 0; j < this._queryBuf.length; j++) {
          const e = this._queryBuf[j];
          if (!e.active) continue;
          this.combat.damageEnemy(e, well.tickDamage, 0, 0, false, '#e879f9');
        }
      }

      if (well.life <= 0) {
        this._detonateGravityBlast(well.x, well.y, well.detonateRadius, well.detonateDamage, well.detonateKnockback);
        if (well.aftershockMult > 0) {
          this.pendingAftershocks.push({
            kind: 'mage_detonate',
            x: well.x,
            y: well.y,
            radius: well.detonateRadius,
            damage: well.detonateDamage * well.aftershockMult,
            knockback: well.detonateKnockback * 0.85,
            timer: 0.35
          });
        }
        this.gravityWells.splice(i, 1);
      }
    }

    // 9. Mage Scorch Sigil burn zones (cap 5, periodic burn + 25% slow)
    for (let i = this.burnZones.length - 1; i >= 0; i--) {
      const bz = this.burnZones[i];
      bz.life -= dt;
      bz.tickTimer -= dt;
      const shouldTick = bz.tickTimer <= 0;
      if (shouldTick) bz.tickTimer = bz.tickInterval;

      grid.queryCircle(bz.x, bz.y, bz.radius, this._queryBuf);
      for (let j = 0; j < this._queryBuf.length; j++) {
        const e = this._queryBuf[j];
        if (!e.active) continue;
        e.applySlow(bz.slowFactor, 0.45);
        if (shouldTick) {
          this.combat.damageEnemy(e, bz.damage, 0, 0, false, '#e879f9');
        }
      }
      if (bz.life <= 0) {
        this.burnZones.splice(i, 1);
      }
    }

    // 10. Warrior delayed whirlwind pulses (2nd & evolved 3rd)
    for (let i = this.pendingWhirlwinds.length - 1; i >= 0; i--) {
      const pw = this.pendingWhirlwinds[i];
      pw.timer -= dt;
      if (pw.timer <= 0) {
        if (player.hp > 0) {
          this.combat.triggerWhirlwind(player.x, player.y, pw.radius, pw.damage, pw.knockback, pw.pulseIndex ?? 1);
        }
        this.pendingWhirlwinds.splice(i, 1);
      }
    }

    // 11. Evolved Space delayed aftershocks (Gunner 2nd shockwave & Mage 2nd gravity blast)
    for (let i = this.pendingAftershocks.length - 1; i >= 0; i--) {
      const aft = this.pendingAftershocks[i];
      aft.timer -= dt;
      if (aft.timer <= 0) {
        if (player.hp > 0) {
          if (aft.kind === 'gunner_shockwave') {
            this.combat.triggerShockwave(
              aft.x,
              aft.y,
              aft.radius,
              aft.damage,
              aft.knockback,
              aft.slowFactor,
              aft.slowDuration
            );
          } else if (aft.kind === 'mage_detonate') {
            this._detonateGravityBlast(aft.x, aft.y, aft.radius, aft.damage, aft.knockback);
          }
        }
        this.pendingAftershocks.splice(i, 1);
      }
    }
    void camera;
  }

  _detonateGravityBlast(x, y, radius, damage, knockback) {
    const { grid, vfx, camera, audio } = this.ctx;
    grid.queryCircle(x, y, radius, this._queryBuf);
    for (let j = 0; j < this._queryBuf.length; j++) {
      const e = this._queryBuf[j];
      if (!e.active) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const len = Math.hypot(dx, dy) || 1;
      this.combat.damageEnemy(
        e,
        damage,
        (dx / len) * knockback,
        (dy / len) * knockback,
        true,
        '#f0abfc'
      );
    }
    vfx.emit({ kind: 'gravity_detonate', x, y, radius, life: 0.42, color: '#e879f9' });
    this.combat.spawnParticleBurst(x, y, '#f0abfc', 18, 220);
    camera.addShake(8, 0.22);
    audio.play('gravity_explode');
  }

  getRenderState() {
    return {
      orbs: this.activeOrbs,
      activeZones: this.arrowRainZones,
      gravityWells: this.gravityWells,
      burnZones: this.burnZones,
      frostAura: this.frostAuraState
    };
  }
}
