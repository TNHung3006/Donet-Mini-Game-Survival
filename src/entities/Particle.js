export class Particle {
  constructor() {
    this.active = false;
    this._poolIndex = 0;
    this._acquireOrder = 0;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 3;
    this.color = '#ffffff';
    this.life = 0;
    this.maxLife = 0.4;
    this.drag = 4;
  }

  clear() {
    this.life = 0;
  }

  reset(x, y, vx, vy, size = 3, color = '#ffffff', life = 0.4, drag = 4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.drag = drag;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) return false;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const damp = Math.exp(-this.drag * dt);
    this.vx *= damp;
    this.vy *= damp;
    return true;
  }
}

export class FloatingText {
  constructor() {
    this.active = false;
    this._poolIndex = 0;
    this._acquireOrder = 0;
    this.x = 0;
    this.y = 0;
    this.vy = -48;
    this.text = '';
    this.color = '#ffffff';
    this.scale = 1;
    this.life = 0;
    this.maxLife = 0.65;
  }

  clear() {
    this.life = 0;
    this.text = '';
  }

  reset(x, y, text, color = '#ffffff', scale = 1, life = 0.65) {
    this.x = x;
    this.y = y;
    this.vy = -48;
    this.text = text;
    this.color = color;
    this.scale = scale;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) return false;
    this.y += this.vy * dt;
    this.vy *= Math.exp(-2.8 * dt);
    return true;
  }
}
