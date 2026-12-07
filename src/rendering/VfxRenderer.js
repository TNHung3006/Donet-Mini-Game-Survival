export class VfxRenderer {
  constructor(maxEffects = 96) {
    this.maxEffects = maxEffects;
    this.effects = [];
  }

  clear() {
    this.effects.length = 0;
  }

  emit(event) {
    if (this.effects.length >= this.maxEffects) {
      this.effects.shift();
    }
    this.effects.push({
      ...event,
      maxLife: event.life || 0.25,
      life: event.life || 0.25
    });
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) {
        this.effects.splice(i, 1);
      }
    }
  }

  drawGroundLayer(ctx, skillRenderState, enemies, time) {
    // Frost Aura ground ring
    if (skillRenderState && skillRenderState.frostAura) {
      const fa = skillRenderState.frostAura;
      const pulse = 0.88 + Math.sin(time * 5) * 0.12;
      ctx.save();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.11)';
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fa.x, fa.y, fa.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Crossbowman Arrow Rain target zones
    if (skillRenderState && skillRenderState.activeZones) {
      for (let i = 0; i < skillRenderState.activeZones.length; i++) {
        const z = skillRenderState.activeZones[i];
        ctx.save();
        ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Charger & Final Boss red warning telegraphs
    if (enemies) {
      for (let i = 0; i < enemies.activeCount; i++) {
        const e = enemies.items[i];
        const tg = e.telegraph;
        if (!tg || !tg.active) continue;
        ctx.save();
        if (tg.kind === 'lane') {
          ctx.lineCap = 'round';
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.22 + tg.progress * 0.25})`;
          ctx.lineWidth = tg.radius * 2;
          ctx.beginPath();
          ctx.moveTo(tg.x1, tg.y1);
          ctx.lineTo(tg.x2, tg.y2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(254, 202, 202, ${0.5 + tg.progress * 0.5})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.moveTo(tg.x1, tg.y1);
          ctx.lineTo(tg.x2, tg.y2);
          ctx.stroke();
        } else if (tg.kind === 'ring') {
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.35 + tg.progress * 0.55})`;
          ctx.fillStyle = `rgba(244, 63, 94, ${0.08 + tg.progress * 0.16})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(tg.x1, tg.y1, tg.radius * (0.45 + tg.progress * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  drawOverlayLayer(ctx, skillRenderState, damageTexts) {
    // Orbiting Orbs
    if (skillRenderState && skillRenderState.orbs) {
      for (let i = 0; i < skillRenderState.orbs.length; i++) {
        const orb = skillRenderState.orbs[i];
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.radius + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = orb.color;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(orb.x - 2, orb.y - 2, orb.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Transient VFX events
    for (let i = 0; i < this.effects.length; i++) {
      const fx = this.effects[i];
      const alpha = Math.max(0, fx.life / fx.maxLife);
      const progress = 1 - alpha;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.kind === 'slash') {
        const startA = fx.angle - fx.arcRad * 0.5;
        const endA = fx.angle + fx.arcRad * 0.5;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 18 * alpha + 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius * (0.82 + progress * 0.18), startA, endA);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5 * alpha;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius * (0.85 + progress * 0.16), startA + 0.12, endA - 0.12);
        ctx.stroke();
      } else if (fx.kind === 'whirlwind' || fx.kind === 'fire_nova' || fx.kind === 'blink_nova' || fx.kind === 'explosion') {
        const r = fx.radius * (0.3 + progress * 0.72);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = fx.kind === 'explosion' ? 6 : 12 * alpha + 3;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = fx.color;
        ctx.globalAlpha = alpha * 0.22;
        ctx.fill();

        if (fx.kind === 'blink_nova' && fx.fromX !== undefined) {
          ctx.globalAlpha = alpha * 0.65;
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(fx.fromX, fx.fromY);
          ctx.lineTo(fx.x, fx.y);
          ctx.stroke();
        }
      } else if (fx.kind === 'lightning' && fx.points && fx.points.length > 1) {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(fx.points[0].x, fx.points[0].y);
        for (let p = 1; p < fx.points.length; p++) {
          const prev = fx.points[p - 1];
          const cur = fx.points[p];
          const midX = (prev.x + cur.x) * 0.5 + (Math.random() - 0.5) * 26;
          const midY = (prev.y + cur.y) * 0.5 + (Math.random() - 0.5) * 26;
          ctx.lineTo(midX, midY);
          ctx.lineTo(cur.x, cur.y);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (fx.kind === 'arrow_rain_tick') {
        ctx.strokeStyle = '#bbf7d0';
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + progress * 3;
          const d = (k % 3) * (fx.radius * 0.32) + 14;
          const ax = fx.x + Math.cos(a) * d;
          const ay = fx.y + Math.sin(a) * d;
          ctx.beginPath();
          ctx.moveTo(ax + 10, ay - 36);
          ctx.lineTo(ax, ay);
          ctx.stroke();
        }
      } else if (fx.kind === 'muzzle') {
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, 9 * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating Damage Numbers
    if (damageTexts && damageTexts.activeCount > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < damageTexts.activeCount; i++) {
        const ft = damageTexts.items[i];
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.globalAlpha = alpha;
        const fontSize = Math.round(14 * ft.scale);
        ctx.font = `700 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }
  }
}
