export class Projectile {
  constructor() {
    this.active = false;
    this._poolIndex = 0;
    this._acquireOrder = 0;
    this.x = 0;
    this.y = 0;
    this.prevX = 0;
    this.prevY = 0;
    this.vx = 0;
    this.vy = 0;
    this.speed = 400;
    this.damage = 20;
    this.radius = 6;
    this.pierceLeft = 0;
    this.splashRadius = 0;
    this.knockback = 70;
    this.owner = 'player'; // player | enemy
    this.kind = 'bullet';  // bullet | heavy_bullet | bolt | orb | homing | boomerang | enemy_bolt
    this.color = '#fde047';
    this.life = 2.0;
    this.maxLife = 2.0;
    this.spinAngle = 0;
    this.returning = false;
    this.hitIds = [];
  }

  clear() {
    this.hitIds.length = 0;
    this.returning = false;
    this.life = 0;
  }

  reset(opts) {
    this.x = opts.x;
    this.y = opts.y;
    this.prevX = opts.x;
    this.prevY = opts.y;
    this.vx = opts.vx;
    this.vy = opts.vy;
    this.speed = Math.hypot(opts.vx, opts.vy) || opts.speed || 400;
    this.damage = opts.damage ?? 20;
    this.radius = opts.radius ?? 6;
    this.pierceLeft = opts.pierce ?? 0;
    this.splashRadius = opts.splashRadius ?? 0;
    this.knockback = opts.knockback ?? 70;
    this.owner = opts.owner || 'player';
    this.kind = opts.kind || 'bullet';
    this.color = opts.color || '#fde047';
    this.maxLife = opts.life ?? (this.kind === 'boomerang' ? 1.8 : 2.2);
    this.life = this.maxLife;
    this.spinAngle = 0;
    this.returning = false;
    this.hitIds.length = 0;
  }

  hasHit(enemyUid) {
    for (let i = 0; i < this.hitIds.length; i++) {
      if (this.hitIds[i] === enemyUid) return true;
    }
    return false;
  }

  markHit(enemyUid) {
    this.hitIds.push(enemyUid);
    if (this.pierceLeft > 0) {
      this.pierceLeft--;
      return true; // keep flying
    }
    return false; // consume projectile
  }

  /**
   * Returns true while alive, false when expired or blocked by tall obstacle.
   */
  update(dt, gameMap, player, homingTarget = null) {
    this.life -= dt;
    if (this.life <= 0) return false;

    this.prevX = this.x;
    this.prevY = this.y;

    if (this.kind === 'homing' && homingTarget && homingTarget.active) {
      const tx = homingTarget.x - this.x;
      const ty = homingTarget.y - this.y;
      const len = Math.hypot(tx, ty) || 1;
      const desiredVx = (tx / len) * this.speed;
      const desiredVy = (ty / len) * this.speed;
      const turn = Math.min(1, dt * 6.5);
      this.vx += (desiredVx - this.vx) * turn;
      this.vy += (desiredVy - this.vy) * turn;
      const curSpd = Math.hypot(this.vx, this.vy) || 1;
      this.vx = (this.vx / curSpd) * this.speed;
      this.vy = (this.vy / curSpd) * this.speed;
    } else if (this.kind === 'boomerang' && player) {
      this.spinAngle += dt * 16;
      const elapsed = this.maxLife - this.life;
      if (!this.returning && elapsed >= this.maxLife * 0.42) {
        this.returning = true;
        this.hitIds.length = 0; // can slice again on return arc
      }
      if (this.returning) {
        const rx = player.x - this.x;
        const ry = player.y - this.y;
        const dist = Math.hypot(rx, ry);
        if (dist < player.radius + 14) return false;
        const inv = 1 / (dist || 1);
        this.vx = rx * inv * (this.speed * 1.15);
        this.vy = ry * inv * (this.speed * 1.15);
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Linear physical projectiles stop at tall obstacles; aerial magic (homing/boomerang) pass over
    const ignoresObstacles = this.kind === 'homing' || this.kind === 'boomerang';
    if (!ignoresObstacles && gameMap && gameMap.isBlockedProjectile(this.x, this.y, this.radius)) {
      return false;
    }
    if (gameMap && (this.x < -40 || this.x > gameMap.width + 40 || this.y < -40 || this.y > gameMap.height + 40)) {
      return false;
    }
    return true;
  }
}
