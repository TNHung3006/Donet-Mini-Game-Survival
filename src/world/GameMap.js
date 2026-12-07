import {
  MAPS,
  WORLD_SIZE,
  TILE_SIZE,
  CHUNK_COUNT,
  CHUNK_SIZE,
  SAFE_SPAWN_RADIUS
} from '../config/maps.js';

function createRng(seed) {
  let a = (seed >>> 0) || 1337;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function circleIntersectsRect(cx, cy, r, rx, ry, rw, rh) {
  const nearestX = Math.max(rx, Math.min(cx, rx + rw));
  const nearestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

function segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) {
    const px = x1 - cx;
    const py = y1 - cy;
    return px * px + py * py <= r * r;
  }
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const nx = x1 + t * dx;
  const ny = y1 + t * dy;
  const distX = nx - cx;
  const distY = ny - cy;
  return distX * distX + distY * distY <= r * r;
}

function segmentIntersectsRect(x1, y1, x2, y2, rx, ry, rw, rh) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (x1 < rx || x1 > rx + rw) return false;
  } else {
    let tx1 = (rx - x1) / dx;
    let tx2 = (rx + rw - x1) / dx;
    if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
    tMin = Math.max(tMin, tx1);
    tMax = Math.min(tMax, tx2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-8) {
    if (y1 < ry || y1 > ry + rh) return false;
  } else {
    let ty1 = (ry - y1) / dy;
    let ty2 = (ry + rh - y1) / dy;
    if (ty1 > ty2) { const tmp = ty1; ty1 = ty2; ty2 = tmp; }
    tMin = Math.max(tMin, ty1);
    tMax = Math.min(tMax, ty2);
    if (tMin > tMax) return false;
  }
  return true;
}

function rayCircleDist(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return Infinity;
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) * 0.5;
  if (t1 >= 0) return t1;
  const t2 = (-b + sqrtDisc) * 0.5;
  return t2 >= 0 ? 0 : Infinity;
}

function rayRectDist(ox, oy, dx, dy, rx, ry, rw, rh) {
  let tMin = -Infinity;
  let tMax = Infinity;
  if (Math.abs(dx) < 1e-8) {
    if (ox < rx || ox > rx + rw) return Infinity;
  } else {
    let tx1 = (rx - ox) / dx;
    let tx2 = (rx + rw - ox) / dx;
    if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
    tMin = Math.max(tMin, tx1);
    tMax = Math.min(tMax, tx2);
  }
  if (Math.abs(dy) < 1e-8) {
    if (oy < ry || oy > ry + rh) return Infinity;
  } else {
    let ty1 = (ry - oy) / dy;
    let ty2 = (ry + rh - oy) / dy;
    if (ty1 > ty2) { const tmp = ty1; ty1 = ty2; ty2 = tmp; }
    tMin = Math.max(tMin, ty1);
    tMax = Math.min(tMax, ty2);
  }
  if (tMax < 0 || tMin > tMax) return Infinity;
  return tMin >= 0 ? tMin : 0;
}

export class GameMap {
  constructor(mapId = 'moonlit_forest', seed = Date.now()) {
    this.config = MAPS[mapId] || MAPS.moonlit_forest;
    this.id = this.config.id;
    this.seed = seed >>> 0;
    this.width = WORLD_SIZE;
    this.height = WORLD_SIZE;
    this.tileSize = TILE_SIZE;
    this.chunkCount = CHUNK_COUNT;
    this.chunkSize = CHUNK_SIZE;
    this.obstacles = [];
    this.chunks = [];
    this.decorSpots = [];

    this._generateLayout();
  }

  _generateLayout() {
    const rng = createRng(this.seed);
    const center = this.width * 0.5;
    const borderMargin = 105;
    const types = this.config.obstacleTypes;
    const minClearance = this.config.minClearance || 130;
    const targetCount = this.config.obstacleTargetCount || 24;

    let nextId = 1;
    let attempts = 0;
    const maxAttempts = targetCount * 35;

    while (this.obstacles.length < targetCount && attempts < maxAttempts) {
      attempts++;
      const roll = rng();
      let chosen = types[0];
      let acc = 0;
      for (let i = 0; i < types.length; i++) {
        acc += types[i].weight;
        if (roll <= acc) {
          chosen = types[i];
          break;
        }
      }

      let obs;
      if (chosen.shape === 'rect') {
        const w = Math.round(chosen.wMin + rng() * (chosen.wMax - chosen.wMin));
        const h = Math.round(chosen.hMin + rng() * (chosen.hMax - chosen.hMin));
        const horizontal = rng() > 0.5;
        const rw = horizontal ? w : h;
        const rh = horizontal ? h : w;
        const x = borderMargin + rng() * (this.width - borderMargin * 2 - rw);
        const y = borderMargin + rng() * (this.height - borderMargin * 2 - rh);
        obs = {
          id: nextId,
          kind: chosen.kind,
          shape: 'rect',
          x,
          y,
          w: rw,
          h: rh,
          cx: x + rw * 0.5,
          cy: y + rh * 0.5,
          boundRadius: Math.hypot(rw * 0.5, rh * 0.5),
          height: chosen.height
        };
      } else {
        const radius = Math.round(chosen.radiusMin + rng() * (chosen.radiusMax - chosen.radiusMin));
        const x = borderMargin + radius + rng() * (this.width - (borderMargin + radius) * 2);
        const y = borderMargin + radius + rng() * (this.height - (borderMargin + radius) * 2);
        obs = {
          id: nextId,
          kind: chosen.kind,
          shape: 'circle',
          x,
          y,
          cx: x,
          cy: y,
          radius,
          boundRadius: radius,
          height: chosen.height
        };
      }

      // Keep central spawn plaza strictly clear
      const distCenter = Math.hypot(obs.cx - center, obs.cy - center);
      if (distCenter < SAFE_SPAWN_RADIUS + obs.boundRadius + 16) continue;

      // Keep comfortable corridors between all obstacles
      let overlaps = false;
      for (let i = 0; i < this.obstacles.length; i++) {
        const other = this.obstacles[i];
        const minDist = obs.boundRadius + other.boundRadius + minClearance;
        const dx = obs.cx - other.cx;
        const dy = obs.cy - other.cy;
        if (dx * dx + dy * dy < minDist * minDist) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      this.obstacles.push(obs);
      nextId++;
    }

    // Generate subtle non-blocking ground decor spots for baking
    for (let i = 0; i < 90; i++) {
      this.decorSpots.push({
        x: 40 + rng() * (this.width - 80),
        y: 40 + rng() * (this.height - 80),
        r: 12 + rng() * 34,
        variant: Math.floor(rng() * 3)
      });
    }
  }

  _hitsObstacle(obs, x, y, radius) {
    if (obs.shape === 'rect') {
      return circleIntersectsRect(x, y, radius, obs.x, obs.y, obs.w, obs.h);
    }
    const dx = x - obs.x;
    const dy = y - obs.y;
    const sum = radius + obs.radius;
    return dx * dx + dy * dy < sum * sum;
  }

  /**
   * Checks map boundary + all solid ground obstacles (both tall and low).
   */
  isBlockedGround(x, y, radius = 0) {
    if (x - radius < 24 || x + radius > this.width - 24 || y - radius < 24 || y + radius > this.height - 24) {
      return true;
    }
    for (let i = 0; i < this.obstacles.length; i++) {
      if (this._hitsObstacle(this.obstacles[i], x, y, radius)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Checks tall obstacles only (low lava pools allow projectiles to fly over).
   */
  isBlockedProjectile(x, y, radius = 0) {
    if (x < 0 || x > this.width || y < 0 || y > this.height) {
      return true;
    }
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.height !== 'tall') continue;
      if (this._hitsObstacle(obs, x, y, radius)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Resolves ground movement with independent axis sliding and map clamping.
   */
  resolveGroundMovement(x, y, dx, dy, radius, outPos) {
    let nx = x;
    let ny = y;
    const tryX = Math.max(24 + radius, Math.min(this.width - 24 - radius, nx + dx));
    if (!this.isBlockedGround(tryX, ny, radius)) {
      nx = tryX;
    }
    const tryY = Math.max(24 + radius, Math.min(this.height - 24 - radius, ny + dy));
    if (!this.isBlockedGround(nx, tryY, radius)) {
      ny = tryY;
    }
    outPos.x = nx;
    outPos.y = ny;
    return outPos;
  }

  /**
   * Line-of-sight test against tall obstacles only (low lava pools do not block LOS).
   */
  hasLineOfSight(x1, y1, x2, y2) {
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.height !== 'tall') continue;
      if (obs.shape === 'rect') {
        if (segmentIntersectsRect(x1, y1, x2, y2, obs.x, obs.y, obs.w, obs.h)) return false;
      } else {
        if (segmentIntersectsCircle(x1, y1, x2, y2, obs.x, obs.y, obs.radius)) return false;
      }
    }
    return true;
  }

  /**
   * Raycasts against tall obstacles & map borders; returns clamped travel distance [0, maxDist].
   */
  raycastTallObstacle(x, y, dirX, dirY, maxDist, padRadius = 0) {
    return this._raycastObstacles(x, y, dirX, dirY, maxDist, padRadius, true);
  }

  /**
   * Raycasts against ALL ground-blocking obstacles (tall + low lava pools) & map borders.
   */
  raycastGroundObstacle(x, y, dirX, dirY, maxDist, padRadius = 0) {
    return this._raycastObstacles(x, y, dirX, dirY, maxDist, padRadius, false);
  }

  _raycastObstacles(x, y, dirX, dirY, maxDist, padRadius, tallOnly) {
    const len = Math.hypot(dirX, dirY);
    if (len < 1e-6) return 0;
    const nx = dirX / len;
    const ny = dirY / len;
    let best = maxDist;

    // Clamp to inner map bounds
    const minB = 24 + padRadius;
    const maxB = this.width - 24 - padRadius;
    if (nx < -1e-6) best = Math.min(best, (minB - x) / nx);
    else if (nx > 1e-6) best = Math.min(best, (maxB - x) / nx);
    if (ny < -1e-6) best = Math.min(best, (minB - y) / ny);
    else if (ny > 1e-6) best = Math.min(best, (maxB - y) / ny);

    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (tallOnly && obs.height !== 'tall') continue;
      let d;
      if (obs.shape === 'rect') {
        d = rayRectDist(
          x, y, nx, ny,
          obs.x - padRadius, obs.y - padRadius,
          obs.w + padRadius * 2, obs.h + padRadius * 2
        );
      } else {
        d = rayCircleDist(x, y, nx, ny, obs.x, obs.y, obs.radius + padRadius);
      }
      if (d < best) {
        best = d;
      }
    }
    return Math.max(0, best);
  }

  /**
   * Finds the farthest valid ground position along a target segment, or spirals out locally if blocked.
   */
  findNearestOpenGround(startX, startY, targetX, targetY, radius, outPos) {
    const clampedX = Math.max(24 + radius, Math.min(this.width - 24 - radius, targetX));
    const clampedY = Math.max(24 + radius, Math.min(this.height - 24 - radius, targetY));

    if (!this.isBlockedGround(clampedX, clampedY, radius)) {
      outPos.x = clampedX;
      outPos.y = clampedY;
      return outPos;
    }

    // Step backward from desired destination toward start to find farthest safe spot
    const steps = 16;
    for (let i = steps - 1; i >= 1; i--) {
      const t = i / steps;
      const sx = startX + (clampedX - startX) * t;
      const sy = startY + (clampedY - startY) * t;
      if (!this.isBlockedGround(sx, sy, radius)) {
        outPos.x = sx;
        outPos.y = sy;
        return outPos;
      }
    }

    outPos.x = startX;
    outPos.y = startY;
    return outPos;
  }

  /**
   * Bakes static terrain tiles, subtle biome paths, cracks, rune circles, and borders
   * once per match into 4x4 (16) 600x600 OffscreenCanvas chunks.
   */
  bakeChunks() {
    this.chunks.length = 0;
    const cfg = this.config;
    const rng = createRng(this.seed ^ 0x9e3779b9);

    for (let row = 0; row < this.chunkCount; row++) {
      for (let col = 0; col < this.chunkCount; col++) {
        const oc = new OffscreenCanvas(this.chunkSize, this.chunkSize);
        const ctx = oc.getContext('2d');
        const originX = col * this.chunkSize;
        const originY = row * this.chunkSize;

        // Base tiled ground
        ctx.fillStyle = cfg.groundBase;
        ctx.fillRect(0, 0, this.chunkSize, this.chunkSize);

        const tilesPerChunk = this.chunkSize / this.tileSize;
        for (let ty = 0; ty < tilesPerChunk; ty++) {
          for (let tx = 0; tx < tilesPerChunk; tx++) {
            const gx = col * tilesPerChunk + tx;
            const gy = row * tilesPerChunk + ty;
            const hash = ((gx * 73856093) ^ (gy * 19349663) ^ this.seed) >>> 0;
            const lx = tx * this.tileSize;
            const ly = ty * this.tileSize;

            if ((gx + gy) % 2 === 0) {
              ctx.fillStyle = cfg.groundAlt;
              ctx.fillRect(lx, ly, this.tileSize, this.tileSize);
            }

            // Subtle biome floor texture
            if (hash % 5 === 0) {
              ctx.fillStyle = cfg.groundAccent;
              ctx.fillRect(lx + 4, ly + 4, this.tileSize - 8, this.tileSize - 8);
            }

            if (this.id === 'ancient_ruins') {
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
              ctx.lineWidth = 1;
              ctx.strokeRect(lx + 0.5, ly + 0.5, this.tileSize - 1, this.tileSize - 1);
            } else if (this.id === 'moonlit_forest' && hash % 4 === 1) {
              ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
              const px = lx + 10 + (hash % 24);
              const py = ly + 10 + ((hash >>> 4) % 24);
              ctx.fillRect(px, py, 3, 7);
              ctx.fillRect(px + 4, py + 2, 2, 5);
            } else if (this.id === 'volcanic_wasteland' && hash % 7 === 0) {
              ctx.strokeStyle = 'rgba(251, 146, 60, 0.22)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(lx + 6, ly + 12);
              ctx.lineTo(lx + 24, ly + 22);
              ctx.lineTo(lx + 38, ly + 36);
              ctx.stroke();
            }
          }
        }

        // Crossroad / central plaza landmark
        ctx.save();
        ctx.translate(-originX, -originY);
        const center = this.width * 0.5;
        ctx.fillStyle = cfg.pathColor;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(center, center, 210, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = cfg.themeColor;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(center, center, 195, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(center, center, 120, 0, Math.PI * 2);
        ctx.stroke();

        // Decor spots intersecting this chunk
        for (let i = 0; i < this.decorSpots.length; i++) {
          const d = this.decorSpots[i];
          if (
            d.x + d.r < originX || d.x - d.r > originX + this.chunkSize ||
            d.y + d.r < originY || d.y - d.r > originY + this.chunkSize
          ) continue;

          if (this.id === 'ancient_ruins' && d.variant === 0) {
            ctx.strokeStyle = cfg.runeColor;
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = cfg.groundAccent;
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Outer map stone border frame
        ctx.globalAlpha = 1;
        ctx.strokeStyle = cfg.themeColor;
        ctx.lineWidth = 6;
        ctx.strokeRect(21, 21, this.width - 42, this.height - 42);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(0, 0, this.width, 18);
        ctx.fillRect(0, this.height - 18, this.width, 18);
        ctx.fillRect(0, 0, 18, this.height);
        ctx.fillRect(this.width - 18, 0, 18, this.height);

        ctx.restore();
        void rng;
        this.chunks.push(oc);
      }
    }
    return this.chunks;
  }
}
