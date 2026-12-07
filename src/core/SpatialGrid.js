/**
 * Uniform spatial hash grid with pre-allocated buckets for O(n) collision & targeting.
 * Zero array allocations during gameplay frames.
 */
export class SpatialGrid {
  constructor(worldWidth, worldHeight, cellSize = 96) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.cellSize = cellSize;
    this.invCellSize = 1 / cellSize;
    this.cols = Math.ceil(worldWidth / cellSize);
    this.rows = Math.ceil(worldHeight / cellSize);
    const total = this.cols * this.rows;

    this.buckets = new Array(total);
    for (let i = 0; i < total; i++) {
      this.buckets[i] = [];
    }
    this.dirtyIndices = [];
    this.dirtyFlags = new Uint8Array(total);
    this._queryStamp = 0;
  }

  clear() {
    for (let i = 0; i < this.dirtyIndices.length; i++) {
      const idx = this.dirtyIndices[i];
      this.buckets[idx].length = 0;
      this.dirtyFlags[idx] = 0;
    }
    this.dirtyIndices.length = 0;
  }

  insert(entity, x, y, radius = 0) {
    const minCol = Math.max(0, Math.floor((x - radius) * this.invCellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((x + radius) * this.invCellSize));
    const minRow = Math.max(0, Math.floor((y - radius) * this.invCellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((y + radius) * this.invCellSize));

    for (let row = minRow; row <= maxRow; row++) {
      const rowOffset = row * this.cols;
      for (let col = minCol; col <= maxCol; col++) {
        const idx = rowOffset + col;
        if (this.dirtyFlags[idx] === 0) {
          this.dirtyFlags[idx] = 1;
          this.dirtyIndices.push(idx);
        }
        this.buckets[idx].push(entity);
      }
    }
  }

  /**
   * Populates outArray with unique entities whose cells intersect the query circle
   * and whose distance is within radius + entity.radius.
   */
  queryCircle(x, y, radius, outArray) {
    outArray.length = 0;
    const stamp = ++this._queryStamp;
    const minCol = Math.max(0, Math.floor((x - radius) * this.invCellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((x + radius) * this.invCellSize));
    const minRow = Math.max(0, Math.floor((y - radius) * this.invCellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((y + radius) * this.invCellSize));

    for (let row = minRow; row <= maxRow; row++) {
      const rowOffset = row * this.cols;
      for (let col = minCol; col <= maxCol; col++) {
        const bucket = this.buckets[rowOffset + col];
        for (let i = 0; i < bucket.length; i++) {
          const ent = bucket[i];
          if (ent._gridStamp === stamp) continue;
          ent._gridStamp = stamp;
          const dx = ent.x - x;
          const dy = ent.y - y;
          const maxR = radius + (ent.radius || 0);
          if (dx * dx + dy * dy <= maxR * maxR) {
            outArray.push(ent);
          }
        }
      }
    }
    return outArray;
  }

  /**
   * Finds nearest entity within maxRadius matching optional predicateFn.
   */
  queryNearest(x, y, maxRadius, predicateFn = null) {
    const stamp = ++this._queryStamp;
    const minCol = Math.max(0, Math.floor((x - maxRadius) * this.invCellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((x + maxRadius) * this.invCellSize));
    const minRow = Math.max(0, Math.floor((y - maxRadius) * this.invCellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((y + maxRadius) * this.invCellSize));

    let best = null;
    let bestDistSq = maxRadius * maxRadius;

    for (let row = minRow; row <= maxRow; row++) {
      const rowOffset = row * this.cols;
      for (let col = minCol; col <= maxCol; col++) {
        const bucket = this.buckets[rowOffset + col];
        for (let i = 0; i < bucket.length; i++) {
          const ent = bucket[i];
          if (ent._gridStamp === stamp) continue;
          ent._gridStamp = stamp;
          const dx = ent.x - x;
          const dy = ent.y - y;
          const distSq = dx * dx + dy * dy;
          if (distSq <= bestDistSq) {
            if (!predicateFn || predicateFn(ent)) {
              bestDistSq = distSq;
              best = ent;
            }
          }
        }
      }
    }
    return best;
  }
}
