export class VfxRenderer {
  constructor(maxEffects = 128) {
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

  drawGroundLayer(ctx, skillRenderState, enemies, time, enemyHazards = null) {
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

    // Mage Gravity Well zones (counter-rotating arcane rune rings + inward spiral vortex)
    if (skillRenderState && skillRenderState.gravityWells) {
      for (let i = 0; i < skillRenderState.gravityWells.length; i++) {
        const w = skillRenderState.gravityWells[i];
        const ratio = Math.max(0, Math.min(1, w.life / (w.maxLife || 1)));
        const charge = 1 - ratio;
        ctx.save();
        ctx.translate(w.x, w.y);

        // Dark arcane gravity field fill
        ctx.fillStyle = `rgba(126, 34, 206, ${0.16 + charge * 0.14})`;
        ctx.beginPath();
        ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
        ctx.fill();

        // Outer rotating rune ring
        ctx.save();
        ctx.rotate(time * 2.2);
        ctx.strokeStyle = `rgba(216, 180, 254, ${0.55 + charge * 0.35})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, w.radius * 0.94, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner counter-rotating ring
        ctx.save();
        ctx.rotate(-time * 3.4);
        ctx.strokeStyle = 'rgba(240, 171, 252, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, w.radius * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 6 inward-pulling vortex streaks
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.65)';
        ctx.lineWidth = 2;
        for (let s = 0; s < 6; s++) {
          const phase = (time * 1.8 + s / 6) % 1;
          const rOuter = w.radius * (1 - phase * 0.72);
          const rInner = Math.max(12, rOuter - 28);
          const a = (s / 6) * Math.PI * 2 + time * 2.8 + phase * 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
          ctx.lineTo(Math.cos(a + 0.35) * rInner, Math.sin(a + 0.35) * rInner);
          ctx.stroke();
        }

        // Collapsing glowing singularity core
        const coreR = 16 + charge * 18 + Math.sin(time * 14) * 3;
        ctx.fillStyle = 'rgba(240, 171, 252, 0.45)';
        ctx.beginPath(); ctx.arc(0, 0, coreR + 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3b0764';
        ctx.beginPath(); ctx.arc(0, 0, coreR * 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, coreR * 0.75, 0, Math.PI * 2); ctx.stroke();

        ctx.restore();
      }
    }

    // Crossbowman Pinning Arrow Rain target zones
    if (skillRenderState && skillRenderState.activeZones) {
      for (let i = 0; i < skillRenderState.activeZones.length; i++) {
        const z = skillRenderState.activeZones[i];
        const pulse = 0.94 + Math.sin(time * 9) * 0.06;
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.rotate(time * 1.4);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, z.radius * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner reticle ring + 4 cardinal lock ticks
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius * 0.52, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (z.radius - 16), Math.sin(a) * (z.radius - 16));
          ctx.lineTo(Math.cos(a) * (z.radius + 6), Math.sin(a) * (z.radius + 6));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Mage Scorch Sigil burn zones
    if (skillRenderState && skillRenderState.burnZones) {
      for (let i = 0; i < skillRenderState.burnZones.length; i++) {
        const bz = skillRenderState.burnZones[i];
        const fade = Math.min(1, bz.life / 0.45);
        const pulse = 0.92 + Math.sin(time * 10 + i) * 0.08;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(bz.x, bz.y);
        ctx.fillStyle = 'rgba(232, 121, 249, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, bz.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, bz.radius * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(240, 171, 252, 0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, bz.radius * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Telegraphed enemy hazards (Boss Meteor Rain & Charger End-Dash Nova)
    if (enemyHazards && enemyHazards.length > 0) {
      for (let i = 0; i < enemyHazards.length; i++) {
        const h = enemyHazards[i];
        const progress = Math.max(0, Math.min(1, 1 - h.delay / (h.maxDelay || 1)));
        const isNova = h.kind === 'charger_nova';
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.fillStyle = isNova
          ? `rgba(251, 146, 60, ${0.14 + progress * 0.24})`
          : `rgba(239, 68, 68, ${0.12 + progress * 0.24})`;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isNova
          ? `rgba(253, 186, 116, ${0.55 + progress * 0.45})`
          : `rgba(248, 113, 113, ${0.55 + progress * 0.45})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Expanding inner countdown fill showing exact detonation timing
        ctx.fillStyle = isNova
          ? `rgba(234, 88, 12, ${0.22 + progress * 0.3})`
          : `rgba(220, 38, 38, ${0.2 + progress * 0.34})`;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, h.radius * progress), 0, Math.PI * 2);
        ctx.fill();

        if (!isNova) {
          ctx.strokeStyle = 'rgba(254, 202, 202, 0.72)';
          ctx.lineWidth = 1.6;
          const cross = Math.min(14, h.radius * 0.28);
          ctx.beginPath();
          ctx.moveTo(-cross, 0); ctx.lineTo(cross, 0);
          ctx.moveTo(0, -cross); ctx.lineTo(0, cross);
          ctx.stroke();
        }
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
      } else if (fx.kind === 'shockwave') {
        // Gunner multi-ring electric shockwave + radial arc spokes
        const rOuter = fx.radius * (0.22 + progress * 0.82);
        const rMid = fx.radius * (0.12 + progress * 0.65);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath(); ctx.arc(fx.x, fx.y, rOuter, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 10 * alpha + 2;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, rOuter, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4 * alpha + 1.5;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, rMid, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + progress * 0.6;
          const r0 = rMid * 0.45;
          const midR = (r0 + rOuter) * 0.5;
          const bend = (k % 2 === 0 ? 1 : -1) * 0.14;
          ctx.beginPath();
          ctx.moveTo(fx.x + Math.cos(a) * r0, fx.y + Math.sin(a) * r0);
          ctx.lineTo(fx.x + Math.cos(a + bend) * midR, fx.y + Math.sin(a + bend) * midR);
          ctx.lineTo(fx.x + Math.cos(a) * rOuter, fx.y + Math.sin(a) * rOuter);
          ctx.stroke();
        }
      } else if (fx.kind === 'gravity_detonate') {
        // Mage singularity final burst
        const r = fx.radius * (0.2 + progress * 0.86);
        ctx.fillStyle = 'rgba(232, 121, 249, 0.28)';
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 14 * alpha + 3;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(fx.x + Math.cos(a) * (r * 0.3), fx.y + Math.sin(a) * (r * 0.3));
          ctx.lineTo(fx.x + Math.cos(a) * (r * 1.06), fx.y + Math.sin(a) * (r * 1.06));
          ctx.stroke();
        }
      } else if (fx.kind === 'whirlwind_fire') {
        // Warrior 2-layer flaming dragon whirlwind
        const phase = (fx.pulseIndex || 0) * Math.PI + progress * Math.PI * 2.4;
        const r = fx.radius * (0.78 + progress * 0.22);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();

        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 16 * alpha + 4;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, phase, phase + Math.PI * 1.45);
        ctx.stroke();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 10 * alpha + 2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r * 0.82, phase + Math.PI * 0.85, phase + Math.PI * 2.25);
        ctx.stroke();

        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 3.5 * alpha;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r * 0.92, phase + 0.15, phase + Math.PI * 1.2);
        ctx.stroke();
      } else if (fx.kind === 'arrow_rain_pin' || fx.kind === 'arrow_rain_tick') {
        const count = fx.isOpening ? 12 : 9;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + progress * 2.6;
          const ringFrac = ((k % 3) + 1) / 3.2;
          const d = fx.radius * ringFrac;
          const ax = fx.x + Math.cos(a) * d;
          const ay = fx.y + Math.sin(a) * d;
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(ax + 14, ay - 46);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          ctx.strokeStyle = '#ecfccb';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ax + 10, ay - 34);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          if (fx.isOpening) {
            ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ax, ay, 8 + progress * 10, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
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
      } else if (fx.kind === 'meteor_impact') {
        const r = fx.radius * (0.35 + progress * 0.75);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 10 * alpha + 2;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.moveTo(fx.x + 26 * alpha, fx.y - 110 * alpha);
        ctx.lineTo(fx.x, fx.y);
        ctx.stroke();
      } else if (fx.kind === 'charger_nova_burst') {
        const r = fx.radius * (0.4 + progress * 0.65);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.24)';
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 8 * alpha + 2;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.kind === 'boss_enrage_burst') {
        const r = fx.radius * (0.2 + progress * 0.85);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 14 * alpha + 3;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 5 * alpha + 1;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, r * 0.68, 0, Math.PI * 2); ctx.stroke();
      } else if ((fx.kind === 'lightning' || fx.kind === 'arc_lightning') && fx.points && fx.points.length > 1) {
        ctx.strokeStyle = fx.kind === 'arc_lightning' ? '#38bdf8' : fx.color;
        ctx.lineWidth = fx.kind === 'arc_lightning' ? 6 : 5;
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
        ctx.strokeStyle = fx.kind === 'arc_lightning' ? '#e0f2fe' : '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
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
