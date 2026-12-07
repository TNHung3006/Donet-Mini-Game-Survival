export class ExperienceGem {
  constructor() {
    this.active = false;
    this._poolIndex = 0;
    this._acquireOrder = 0;
    this.x = 0;
    this.y = 0;
    this.radius = 8;
    this.value = 10;
    this.kind = 'gem'; // gem | potion | chest
    this.tier = 'blue'; // blue | green | gold
    this.attractSpeed = 0;
    this.bobPhase = 0;
  }

  clear() {
    this.attractSpeed = 0;
    this.value = 0;
    this.kind = 'gem';
  }

  reset(x, y, value = 10, kind = 'gem') {
    this.x = x;
    this.y = y;
    this.value = value;
    this.kind = kind;
    this.radius = kind === 'chest' ? 14 : (kind === 'potion' ? 10 : 8);
    this.tier = value >= 40 ? 'gold' : (value >= 16 ? 'green' : 'blue');
    this.attractSpeed = 0;
    this.bobPhase = Math.random() * Math.PI * 2;
  }

  update(dt, player) {
    this.bobPhase += dt * 4.5;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distSq = dx * dx + dy * dy;
    const collectR = player.radius + this.radius + 4;
    if (distSq <= collectR * collectR) {
      return 'collected';
    }

    const attractR = this.kind === 'chest' ? player.pickupRadius * 1.25 : player.pickupRadius;
    if (distSq <= attractR * attractR) {
      const dist = Math.sqrt(distSq) || 1;
      this.attractSpeed = Math.min(620, this.attractSpeed + 1100 * dt);
      this.x += (dx / dist) * this.attractSpeed * dt;
      this.y += (dy / dist) * this.attractSpeed * dt;
    } else {
      this.attractSpeed = 0;
    }
    return 'none';
  }
}

/**
 * Merges the two farthest standard EXP gems from the player into one gem
 * so reaching the 300-gem pool cap never discards player EXP.
 */
export function mergeDistantGems(pool, playerX, playerY) {
  let far1 = null;
  let far2 = null;
  let d1 = -1;
  let d2 = -1;

  for (let i = 0; i < pool.activeCount; i++) {
    const g = pool.items[i];
    if (g.kind !== 'gem') continue;
    const dx = g.x - playerX;
    const dy = g.y - playerY;
    const distSq = dx * dx + dy * dy;
    if (distSq > d1) {
      d2 = d1; far2 = far1;
      d1 = distSq; far1 = g;
    } else if (distSq > d2) {
      d2 = distSq; far2 = g;
    }
  }

  if (far1 && far2) {
    far1.value += far2.value;
    far1.tier = far1.value >= 40 ? 'gold' : (far1.value >= 16 ? 'green' : 'blue');
    pool.release(far2);
    return true;
  }
  return false;
}
