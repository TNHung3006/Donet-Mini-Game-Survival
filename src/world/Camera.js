import { CHUNK_COUNT, CHUNK_SIZE } from '../config/maps.js';

export class Camera {
  constructor(viewportWidth, viewportHeight, worldWidth, worldHeight) {
    this.width = viewportWidth;
    this.height = viewportHeight;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.dpr = 1;
    this.x = Math.max(0, (worldWidth - viewportWidth) * 0.5);
    this.y = Math.max(0, (worldHeight - viewportHeight) * 0.5);
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this._chunkRange = { minCol: 0, maxCol: 0, minRow: 0, maxRow: 0 };
  }

  resize(width, height, rawDpr = 1) {
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);
    this.dpr = Math.min(2, Math.max(1, rawDpr || 1));
    this._clamp();
    return this.dpr;
  }

  snapTo(targetX, targetY) {
    this.x = targetX - this.width * 0.5;
    this.y = targetY - this.height * 0.5;
    this._clamp();
  }

  follow(targetX, targetY, dt) {
    const desiredX = targetX - this.width * 0.5;
    const desiredY = targetY - this.height * 0.5;
    const t = 1 - Math.exp(-10 * dt);
    this.x += (desiredX - this.x) * t;
    this.y += (desiredY - this.y) * t;
    this._clamp();

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime > 0 ? this.shakeIntensity * (this.shakeTime / 0.25) : 0;
      const mag = Math.min(this.shakeIntensity, decay);
      this.shakeOffsetX = (Math.random() * 2 - 1) * mag;
      this.shakeOffsetY = (Math.random() * 2 - 1) * mag;
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.shakeIntensity = 0;
    }
  }

  addShake(intensity = 6, duration = 0.18) {
    this.shakeIntensity = Math.min(14, Math.max(this.shakeIntensity, intensity));
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  _clamp() {
    const maxX = Math.max(0, this.worldWidth - this.width);
    const maxY = Math.max(0, this.worldHeight - this.height);
    this.x = Math.max(0, Math.min(maxX, this.x));
    this.y = Math.max(0, Math.min(maxY, this.y));
  }

  isVisible(worldX, worldY, margin = 64) {
    return (
      worldX + margin >= this.x &&
      worldX - margin <= this.x + this.width &&
      worldY + margin >= this.y &&
      worldY - margin <= this.y + this.height
    );
  }

  getVisibleChunkRange() {
    const minCol = Math.max(0, Math.floor(this.x / CHUNK_SIZE));
    const maxCol = Math.min(CHUNK_COUNT - 1, Math.floor((this.x + this.width) / CHUNK_SIZE));
    const minRow = Math.max(0, Math.floor(this.y / CHUNK_SIZE));
    const maxRow = Math.min(CHUNK_COUNT - 1, Math.floor((this.y + this.height) / CHUNK_SIZE));
    this._chunkRange.minCol = minCol;
    this._chunkRange.maxCol = maxCol;
    this._chunkRange.minRow = minRow;
    this._chunkRange.maxRow = maxRow;
    return this._chunkRange;
  }
}
