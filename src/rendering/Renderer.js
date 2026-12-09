import { CHUNK_COUNT, CHUNK_SIZE } from '../config/maps.js';

export class Renderer {
  constructor(canvas, spriteBaker, vfxRenderer) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.baker = spriteBaker;
    this.vfx = vfxRenderer;
    this._drawQueue = [];
    this._ambientSeeds = [];
    for (let i = 0; i < 42; i++) {
      this._ambientSeeds.push({
        x: Math.random(),
        y: Math.random(),
        speed: 14 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
        size: 1.8 + Math.random() * 2.4
      });
    }
  }

  render(state) {
    const { gameMap, camera, player, enemies, projectiles, gems, particles, damageTexts, skillRenderState, enemyHazards, time } = state;
    const ctx = this.ctx;
    const w = camera.width;
    const h = camera.height;

    ctx.save();
    ctx.setTransform(camera.dpr, 0, 0, camera.dpr, 0, 0);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    // World space transform
    const camX = Math.round(camera.x + camera.shakeOffsetX);
    const camY = Math.round(camera.y + camera.shakeOffsetY);
    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Visible baked map chunks (<= 4-9 blits for entire ground!)
    if (gameMap.chunks.length === CHUNK_COUNT * CHUNK_COUNT) {
      const range = camera.getVisibleChunkRange();
      for (let row = range.minRow; row <= range.maxRow; row++) {
        for (let col = range.minCol; col <= range.maxCol; col++) {
          const chunk = gameMap.chunks[row * CHUNK_COUNT + col];
          ctx.drawImage(chunk, col * CHUNK_SIZE, row * CHUNK_SIZE);
        }
      }
    }

    // 2. Low obstacles (lava pools) rendered beneath entities
    for (let i = 0; i < gameMap.obstacles.length; i++) {
      const obs = gameMap.obstacles[i];
      if (obs.height !== 'low') continue;
      if (!camera.isVisible(obs.cx, obs.cy, obs.boundRadius + 24)) continue;
      this._drawObstacle(ctx, obs, time);
    }

    // 3. Ground VFX (Frost Aura, Arrow Rain zones, Burn zones, Enemy hazards, Boss/Charger telegraphs)
    this.vfx.drawGroundLayer(ctx, skillRenderState, enemies, time, enemyHazards);

    // 4. Pickups (culled)
    for (let i = 0; i < gems.activeCount; i++) {
      const g = gems.items[i];
      if (!camera.isVisible(g.x, g.y, 24)) continue;
      const bob = Math.sin(g.bobPhase) * 2.5;
      const sprite = g.kind === 'chest'
        ? this.baker.pickups.chest
        : (g.kind === 'potion' ? this.baker.pickups.potion : this.baker.pickups[`gem_${g.tier}`]);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(g.x, g.y + 8, g.radius * 0.9, g.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      if (sprite) {
        ctx.drawImage(sprite, g.x - sprite.width * 0.5, g.y - sprite.height * 0.5 + bob);
      }
    }

    // 5. Y-sorted culled tall obstacles + enemies + player
    this._drawQueue.length = 0;
    for (let i = 0; i < gameMap.obstacles.length; i++) {
      const obs = gameMap.obstacles[i];
      if (obs.height !== 'tall') continue;
      if (!camera.isVisible(obs.cx, obs.cy, obs.boundRadius + 40)) continue;
      this._drawQueue.push({ kind: 'obs', y: obs.shape === 'rect' ? obs.y + obs.h : obs.y + obs.radius * 0.4, ref: obs });
    }
    for (let i = 0; i < enemies.activeCount; i++) {
      const e = enemies.items[i];
      if (!camera.isVisible(e.x, e.y, e.radius + 48)) continue;
      this._drawQueue.push({ kind: 'enemy', y: e.y, ref: e });
    }
    this._drawQueue.push({ kind: 'player', y: player.y, ref: player });
    this._drawQueue.sort((a, b) => a.y - b.y);

    for (let i = 0; i < this._drawQueue.length; i++) {
      const item = this._drawQueue[i];
      if (item.kind === 'obs') {
        this._drawObstacle(ctx, item.ref, time);
      } else if (item.kind === 'enemy') {
        this._drawEnemy(ctx, item.ref, time);
      } else {
        this._drawPlayer(ctx, item.ref, time);
      }
    }

    // 6. Projectiles (culled)
    for (let i = 0; i < projectiles.activeCount; i++) {
      const p = projectiles.items[i];
      if (!camera.isVisible(p.x, p.y, 28)) continue;
      this._drawProjectile(ctx, p);
    }

    // 7. Particles (culled)
    for (let i = 0; i < particles.activeCount; i++) {
      const pt = particles.items[i];
      if (!camera.isVisible(pt.x, pt.y, 16)) continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 8. Overlay VFX (Orbs, slashes, lightning, novas) & Floating Damage Numbers
    this.vfx.drawOverlayLayer(ctx, skillRenderState, damageTexts);

    ctx.restore(); // exit world space

    // 9. Screen-space biome ambient particles (fireflies / arcane dust / rising embers)
    this._drawAmbientParticles(ctx, gameMap.config, w, h, time);

    // 10. Subtle atmospheric vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, gameMap.config.vignetteColor);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 11. Live Minimap (top-right)
    this._drawMinimap(ctx, gameMap, player, enemies, w, time);

    ctx.restore();
  }

  _drawObstacle(ctx, obs, time) {
    ctx.save();
    if (obs.kind === 'lava_pool') {
      const glow = 0.75 + Math.sin(time * 3.2 + obs.id) * 0.25;
      ctx.fillStyle = `rgba(251, 146, 60, ${0.28 * glow})`;
      ctx.beginPath(); ctx.arc(obs.x, obs.y, obs.radius + 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c2410c';
      ctx.beginPath(); ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.arc(obs.x - 4, obs.y - 3, obs.radius * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(obs.x - 6, obs.y - 5, obs.radius * 0.32 * glow, 0, Math.PI * 2); ctx.fill();
    } else if (obs.kind === 'pine_tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(obs.x + 4, obs.y + 12, obs.radius * 1.05, obs.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.fillRect(obs.x - 6, obs.y - 4, 12, 18);
      ctx.fillStyle = '#064e3b';
      ctx.beginPath(); ctx.arc(obs.x, obs.y - 8, obs.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#047857';
      ctx.beginPath(); ctx.arc(obs.x - 4, obs.y - 16, obs.radius * 0.74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(obs.x - 6, obs.y - 22, obs.radius * 0.42, 0, Math.PI * 2); ctx.fill();
    } else if (obs.kind === 'moss_rock') {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(obs.x + 3, obs.y + 8, obs.radius, obs.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath(); ctx.arc(obs.x - 5, obs.y - 5, obs.radius * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(obs.x + 6, obs.y - 8, obs.radius * 0.34, 0, Math.PI * 2); ctx.fill();
    } else if (obs.kind === 'stone_pillar') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(obs.x + 4, obs.y + 10, obs.radius * 1.1, obs.radius * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(obs.x, obs.y - 10, obs.radius * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(obs.x, obs.y - 10, obs.radius * 0.45, 0, Math.PI * 2); ctx.stroke();
    } else if (obs.kind === 'ruin_wall') {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(obs.x + 5, obs.y + 8, obs.w, obs.h);
      ctx.fillStyle = '#334155';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(obs.x + 2, obs.y - 8, obs.w - 4, obs.h - 4);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(obs.x + 2, obs.y - 8, obs.w - 4, obs.h - 4);
    } else {
      // obsidian_spire
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(obs.x + 4, obs.y + 10, obs.radius * 1.1, obs.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(obs.x - obs.radius, obs.y + 8);
      ctx.lineTo(obs.x - obs.radius * 0.4, obs.y - obs.radius * 1.3);
      ctx.lineTo(obs.x + obs.radius * 0.5, obs.y - obs.radius * 0.9);
      ctx.lineTo(obs.x + obs.radius, obs.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPlayer(ctx, player, time = 0) {
    const sheet = this.baker.characters[player.classId] || this.baker.characters.gunner;
    const frameIdx = player.isMoving ? Math.floor(player.animTime * 9) % 4 : (Math.floor(player.animTime * 2) % 2) * 2;
    const sprite = player.hurtFlashTimer > 0 ? sheet.flashFrames[frameIdx] : sheet.frames[frameIdx];

    ctx.save();
    ctx.translate(player.x, player.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warrior radiant golden shield barrier when active
    if (player.tempShieldTimer > 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 3;
      const rot = time * 4;
      ctx.beginPath(); ctx.arc(0, 0, 29, rot, rot + Math.PI * 0.75); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 29, rot + Math.PI, rot + Math.PI * 1.75); ctx.stroke();
    }

    const scaleX = player.facingX < -0.05 ? -1 : 1;
    const punch = player.attackAnimTimer > 0 ? 1.08 : 1.0;
    ctx.scale(scaleX * punch, punch);
    ctx.drawImage(sprite, -sheet.size * 0.5, -sheet.size * 0.54);
    ctx.restore();
  }

  _drawEnemy(ctx, e, time = 0) {
    const sheet = this.baker.enemies[e.typeId] || this.baker.enemies.bat;
    const fps = e.typeId === 'bat' ? 12 : 7;
    const frameIdx = Math.floor(e.animTime * fps) % 4;
    const sprite = e.hitFlashTimer > 0 ? sheet.flashFrames[frameIdx] : sheet.frames[frameIdx];

    ctx.save();
    ctx.translate(e.x, e.y);

    // Stage 7 Enraged Boss pulsing crimson aura
    if (e.enraged) {
      const pulse = 1 + Math.sin(time * 12) * 0.1;
      const auraR = (e.radius + 14) * pulse;
      ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
      ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.stroke();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.85, e.radius * 0.9, e.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rooted emerald snare ring indicator
    if (e.rootTimer > 0) {
      const rSnare = e.radius + 5;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 4, rSnare, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#d1fae5';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5 + Math.PI * 0.25;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (rSnare - 4), 4 + Math.sin(a) * (rSnare - 4));
        ctx.lineTo(Math.cos(a) * (rSnare + 5), 4 + Math.sin(a) * (rSnare + 5));
        ctx.stroke();
      }
    } else if (e.slowTimer > 0) {
      // Chilled frost indicator
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, e.radius + 3, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.save();
    ctx.scale(e.facingX < 0 ? -1 : 1, 1);
    ctx.drawImage(sprite, -sheet.size * 0.5, -sheet.size * 0.54);
    ctx.restore();

    // Small overhead HP bar for damaged enemies / mini-boss
    if (e.hp < e.maxHp && e.tier !== 'boss') {
      const bw = e.tier === 'miniboss' ? 56 : 28;
      const bh = e.tier === 'miniboss' ? 6 : 4;
      const by = -e.radius - 12;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(-bw * 0.5, by, bw, bh);
      ctx.fillStyle = e.tier === 'miniboss' ? '#f43f5e' : '#ef4444';
      ctx.fillRect(-bw * 0.5, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    }

    ctx.restore();
  }

  _drawProjectile(ctx, p) {
    ctx.save();
    if (p.kind === 'boomerang') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spinAngle);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (p.kind === 'heavy_bullet') {
      // Energized Gunner Space repulsor shot
      ctx.strokeStyle = '#38bdf8';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = p.radius * 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.42, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'bolt') {
      const a = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
    } else {
      // Streak tail + glowing core
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = p.radius * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _drawAmbientParticles(ctx, mapCfg, w, h, time) {
    ctx.save();
    ctx.fillStyle = mapCfg.ambientColor;
    for (let i = 0; i < this._ambientSeeds.length; i++) {
      const s = this._ambientSeeds[i];
      let px = (s.x * w + Math.sin(time * 0.7 + s.phase) * 28 + w) % w;
      let py;
      if (mapCfg.ambientKind === 'ember') {
        py = (s.y * h - time * s.speed * 1.8) % h;
        if (py < 0) py += h;
      } else {
        py = (s.y * h + Math.cos(time * 0.6 + s.phase) * 24 + h) % h;
      }
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 3 + s.phase));
      ctx.beginPath();
      ctx.arc(px, py, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawMinimap(ctx, gameMap, player, enemies, viewWidth, time) {
    const size = 152;
    const pad = 16;
    const mx = viewWidth - size - pad;
    const my = 72;
    const scale = size / gameMap.width;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 28, 0.78)';
    ctx.strokeStyle = gameMap.config.themeColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(mx, my, size, size, 8);
    ctx.fill();
    ctx.stroke();

    // Obstacles
    for (let i = 0; i < gameMap.obstacles.length; i++) {
      const obs = gameMap.obstacles[i];
      ctx.fillStyle = obs.height === 'low' ? 'rgba(251, 146, 60, 0.55)' : 'rgba(148, 163, 184, 0.42)';
      if (obs.shape === 'rect') {
        ctx.fillRect(mx + obs.x * scale, my + obs.y * scale, Math.max(2, obs.w * scale), Math.max(2, obs.h * scale));
      } else {
        ctx.beginPath();
        ctx.arc(mx + obs.x * scale, my + obs.y * scale, Math.max(1.8, obs.radius * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Enemies & Boss markers
    for (let i = 0; i < enemies.activeCount; i++) {
      const e = enemies.items[i];
      const ex = mx + e.x * scale;
      const ey = my + e.y * scale;
      if (e.tier === 'boss' || e.tier === 'miniboss') {
        const pulse = 3.5 + Math.sin(time * 8) * 1.5;
        ctx.fillStyle = e.tier === 'boss' ? '#ec4899' : '#f43f5e';
        ctx.beginPath(); ctx.arc(ex, ey, pulse, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(248, 113, 113, 0.8)';
        ctx.fillRect(ex - 1, ey - 1, 2, 2);
      }
    }

    // Player marker
    const px = mx + player.x * scale;
    const py = my + player.y * scale;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
}
