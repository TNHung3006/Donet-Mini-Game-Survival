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
    this.frostAuraState = null;
  }

  addArrowRain(x, y, radius, duration, damagePerTick) {
    this.arrowRainZones.push({
      x,
      y,
      radius,
      life: duration,
      maxLife: duration,
      tickTimer: 0,
      tickInterval: 0.2,
      damage: damagePerTick
    });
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
          this.combat.damageEnemy(e, cfg.damage * player.damageMult, 0, 0, false, '#7dd3fc');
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
            this.combat.damageEnemy(best, cfg.damage * player.damageMult, 0, 0, true, '#fde047');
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
          this.combat.damageEnemy(e, cfg.damage * player.damageMult, (dx / len) * 140, (dy / len) * 140, true, '#fb923c');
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
          this.combat.damageEnemy(e, cfg.damage * player.damageMult, 0, 0, false, '#67e8f9');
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
            damage: cfg.damage * player.damageMult,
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
            damage: cfg.damage * player.damageMult,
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

    // 7. Crossbowman Arrow Rain active zones
    for (let i = this.arrowRainZones.length - 1; i >= 0; i--) {
      const zone = this.arrowRainZones[i];
      zone.life -= dt;
      zone.tickTimer -= dt;
      if (zone.tickTimer <= 0) {
        zone.tickTimer = zone.tickInterval;
        grid.queryCircle(zone.x, zone.y, zone.radius, this._queryBuf);
        for (let j = 0; j < this._queryBuf.length; j++) {
          const e = this._queryBuf[j];
          this.combat.damageEnemy(e, zone.damage, 0, 0, false, '#4ade80');
        }
        vfx.emit({ kind: 'arrow_rain_tick', x: zone.x, y: zone.y, radius: zone.radius, life: 0.22, color: '#4ade80' });
      }
      if (zone.life <= 0) {
        this.arrowRainZones.splice(i, 1);
      }
    }
  }

  getRenderState() {
    return {
      orbs: this.activeOrbs,
      activeZones: this.arrowRainZones,
      frostAura: this.frostAuraState
    };
  }
}
