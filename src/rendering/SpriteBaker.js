function makeWhiteFlash(sourceCanvas) {
  const oc = new OffscreenCanvas(sourceCanvas.width, sourceCanvas.height);
  const ctx = oc.getContext('2d');
  ctx.drawImage(sourceCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, oc.width, oc.height);
  return oc;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export class SpriteBaker {
  constructor() {
    this.characters = {};
    this.enemies = {};
    this.pickups = {};
    this.baked = false;
  }

  bakeAll() {
    if (this.baked) return;
    for (const id of ['gunner', 'warrior', 'mage', 'crossbowman']) {
      const frames = [];
      const flashFrames = [];
      for (let f = 0; f < 4; f++) {
        const oc = new OffscreenCanvas(64, 64);
        const ctx = oc.getContext('2d');
        this._drawHeroFrame(ctx, id, f);
        frames.push(oc);
        flashFrames.push(makeWhiteFlash(oc));
      }
      this.characters[id] = { frames, flashFrames, size: 64 };
    }

    const enemySizes = {
      bat: 48,
      zombie: 56,
      acolyte: 56,
      charger: 58,
      mini_boss: 84,
      final_boss: 108
    };
    for (const [id, size] of Object.entries(enemySizes)) {
      const frames = [];
      const flashFrames = [];
      for (let f = 0; f < 4; f++) {
        const oc = new OffscreenCanvas(size, size);
        const ctx = oc.getContext('2d');
        this._drawEnemyFrame(ctx, id, f, size);
        frames.push(oc);
        flashFrames.push(makeWhiteFlash(oc));
      }
      this.enemies[id] = { frames, flashFrames, size };
    }

    this.pickups.gem_blue = this._bakeGem('#38bdf8', '#e0f2fe');
    this.pickups.gem_green = this._bakeGem('#4ade80', '#dcfce7');
    this.pickups.gem_gold = this._bakeGem('#fbbf24', '#fef9c3');
    this.pickups.potion = this._bakePotion();
    this.pickups.chest = this._bakeChest();
    this.baked = true;
  }

  _drawHeroFrame(ctx, classId, frame) {
    const cx = 32;
    const cy = 36;
    const stride = [0, 3, 0, -3][frame];
    const bob = [0, -2, 0, -2][frame];

    ctx.save();
    ctx.translate(cx, cy + bob);

    // Flowing cloak / cape behind body
    if (classId === 'warrior' || classId === 'mage' || classId === 'crossbowman') {
      ctx.fillStyle = classId === 'warrior' ? '#991b1b' : (classId === 'mage' ? '#581c87' : '#065f46');
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-16 - stride * 0.6, 14);
      ctx.lineTo(8, 12);
      ctx.closePath();
      ctx.fill();
    }

    // Animated boots / legs
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -8 + stride, 8, 6, 11, 2);
    drawRoundedRect(ctx, 2 - stride, 8, 6, 11, 2);

    // Torso / armor
    if (classId === 'gunner') {
      ctx.fillStyle = '#0284c7';
      drawRoundedRect(ctx, -11, -10, 22, 20, 5);
      ctx.fillStyle = '#38bdf8';
      drawRoundedRect(ctx, -7, -7, 14, 9, 3);
      // Helmet + glowing visor
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      drawRoundedRect(ctx, -2, -19, 11, 5, 2);
      // Heavy energy rifle
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, 4, -4, 20, 7, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(19, -3, 5, 4);
    } else if (classId === 'warrior') {
      ctx.fillStyle = '#b91c1c';
      drawRoundedRect(ctx, -12, -10, 24, 20, 5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-12, -10, 6, 6);
      ctx.fillRect(6, -10, 6, 6);
      ctx.fillRect(-10, 2, 20, 3);
      // Knight helmet + plume
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1, -18, 8, 3);
      ctx.fillStyle = '#ef4444';
      drawRoundedRect(ctx, -5, -28, 8, 6, 3);
      // Greatsword held ready
      ctx.save();
      ctx.translate(12, -2);
      ctx.rotate(-0.35 + stride * 0.04);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-2, -22, 5, 24);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-6, 0, 13, 4);
      ctx.restore();
    } else if (classId === 'mage') {
      ctx.fillStyle = '#6d28d9';
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.lineTo(-9, -10);
      ctx.lineTo(9, -10);
      ctx.lineTo(12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f0abfc';
      ctx.fillRect(-2, -9, 4, 20);
      // Face + pointed wizard hat
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(0, -15, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, -16, 2, 2);
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(14, -18);
      ctx.lineTo(-2, -33);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(-12, -20, 24, 3);
      // Glowing crystal staff
      ctx.fillStyle = '#78350f';
      ctx.fillRect(13, -18, 3, 28);
      ctx.fillStyle = '#e879f9';
      ctx.beginPath(); ctx.arc(14.5, -20, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(14.5, -20, 2.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Crossbowman
      ctx.fillStyle = '#047857';
      drawRoundedRect(ctx, -10, -10, 20, 20, 5);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-9, 1, 18, 4);
      // Ranger hood + glowing eyes
      ctx.fillStyle = '#065f46';
      ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(2, -15, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(2, -17, 3, 2);
      ctx.fillRect(6, -17, 2, 2);
      // Crossbow
      ctx.fillStyle = '#92400e';
      ctx.fillRect(6, -3, 17, 4);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(16, -12);
      ctx.quadraticCurveTo(23, -1, 16, 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawEnemyFrame(ctx, id, frame, size) {
    const cx = size * 0.5;
    const cy = size * 0.54;
    const stride = [0, 3, 0, -3][frame];
    const wing = [-8, 2, 9, 2][frame];

    ctx.save();
    ctx.translate(cx, cy);

    if (id === 'bat') {
      // Flapping dark-violet bat
      ctx.fillStyle = '#6b21a8';
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(-19, -6 + wing);
      ctx.lineTo(-12, 8 + wing * 0.4);
      ctx.lineTo(0, 4);
      ctx.lineTo(12, 8 + wing * 0.4);
      ctx.lineTo(19, -6 + wing);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3b0764';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-4, -2, 3, 3);
      ctx.fillRect(2, -2, 3, 3);
    } else if (id === 'zombie') {
      ctx.fillStyle = '#14532d';
      drawRoundedRect(ctx, -9 + stride, 8, 6, 10, 2);
      drawRoundedRect(ctx, 3 - stride, 8, 6, 10, 2);
      ctx.fillStyle = '#166534';
      drawRoundedRect(ctx, -12, -10, 24, 20, 5);
      // Outstretched arms
      ctx.fillStyle = '#4ade80';
      drawRoundedRect(ctx, 8, -7, 13, 5, 2);
      ctx.beginPath(); ctx.arc(0, -15, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(2, -17, 3, 3);
      ctx.fillRect(6, -17, 2, 3);
    } else if (id === 'acolyte') {
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.moveTo(-12, 14);
      ctx.lineTo(-8, -10);
      ctx.lineTo(8, -10);
      ctx.lineTo(12, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(0, -14, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(1, -16, 3, 3);
      ctx.fillRect(5, -16, 2, 3);
      // Glowing staff
      ctx.fillStyle = '#475569';
      ctx.fillRect(11, -16, 3, 26);
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(12.5, -17, 5 + (frame % 2), 0, Math.PI * 2); ctx.fill();
    } else if (id === 'charger') {
      ctx.fillStyle = '#7c2d12';
      drawRoundedRect(ctx, -10 + stride, 7, 7, 10, 2);
      drawRoundedRect(ctx, 3 - stride, 7, 7, 10, 2);
      ctx.fillStyle = '#ea580c';
      drawRoundedRect(ctx, -14, -9, 28, 19, 6);
      // Horns
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-14, -24); ctx.lineTo(-1, -17); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(17, -23); ctx.lineTo(9, -16); ctx.fill();
      ctx.fillStyle = '#9a3412';
      ctx.beginPath(); ctx.arc(2, -11, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(4, -13, 4, 3);
    } else if (id === 'mini_boss') {
      // Dark Armored Knight
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, -14 + stride, 14, 10, 14, 3);
      drawRoundedRect(ctx, 4 - stride, 14, 10, 14, 3);
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, -20, -14, 40, 32, 8);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-18, -12, 36, 5);
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(0, -22, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-6, -24, 14, 4);
      // Heavy crimson axe/blade
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(18, -32, 7, 46);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(22, -30, 8, 22);
    } else {
      // Final Boss: Blood Moon Overlord
      ctx.fillStyle = 'rgba(236, 72, 153, 0.24)';
      ctx.beginPath(); ctx.arc(0, -2, 46, 0, Math.PI * 2); ctx.fill();
      // Spectral wings
      ctx.fillStyle = '#831843';
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(-46, -24 + wing);
      ctx.lineTo(-34, 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -10);
      ctx.lineTo(46, -24 + wing);
      ctx.lineTo(34, 14);
      ctx.closePath();
      ctx.fill();
      // Armored body
      ctx.fillStyle = '#31103f';
      drawRoundedRect(ctx, -24, -18, 48, 42, 10);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-10, -10, 20, 24);
      // Crowned head
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.arc(0, -26, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-14, -36);
      ctx.lineTo(-10, -48);
      ctx.lineTo(-3, -38);
      ctx.lineTo(0, -50);
      ctx.lineTo(3, -38);
      ctx.lineTo(10, -48);
      ctx.lineTo(14, -36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-8, -28, 5, 4);
      ctx.fillRect(3, -28, 5, 4);
    }

    ctx.restore();
  }

  _bakeGem(color, highlight) {
    const oc = new OffscreenCanvas(20, 20);
    const ctx = oc.getContext('2d');
    ctx.translate(10, 10);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(3, -1);
    ctx.lineTo(0, 1);
    ctx.lineTo(-3, -1);
    ctx.closePath();
    ctx.fill();
    return oc;
  }

  _bakePotion() {
    const oc = new OffscreenCanvas(24, 24);
    const ctx = oc.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(9, 3, 6, 4);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(12, 14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath(); ctx.arc(10, 12, 2.5, 0, Math.PI * 2); ctx.fill();
    return oc;
  }

  _bakeChest() {
    const oc = new OffscreenCanvas(32, 32);
    const ctx = oc.getContext('2d');
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, 4, 9, 24, 17, 3);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(4, 15, 24, 3);
    ctx.fillRect(13, 13, 6, 7);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, 9, 24, 17);
    return oc;
  }

  drawCharacterPreview(ctx, classId, timeSec, width, height) {
    if (!this.baked) this.bakeAll();
    const sheet = this.characters[classId] || this.characters.gunner;
    const frameIdx = Math.floor(timeSec * 6) % 4;
    ctx.clearRect(0, 0, width, height);

    // Subtle glowing pedestal
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.62, 6, width * 0.5, height * 0.62, width * 0.42);
    grad.addColorStop(0, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const drawSize = Math.min(width, height) * 0.86;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet.frames[frameIdx], (width - drawSize) * 0.5, (height - drawSize) * 0.48, drawSize, drawSize);
  }
}
