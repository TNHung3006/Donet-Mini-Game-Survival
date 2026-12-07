/**
 * Fixed-capacity zero-allocation object pool.
 * Active elements reside densely in items[0 .. activeCount - 1].
 */
export class ObjectPool {
  /**
   * @param {number} capacity
   * @param {() => any} factoryFn
   * @param {(item: any) => void} [resetFn]
   */
  constructor(capacity, factoryFn, resetFn = null) {
    this.capacity = capacity;
    this.resetFn = resetFn;
    this.items = new Array(capacity);
    this.activeCount = 0;
    this._orderSeq = 0;

    for (let i = 0; i < capacity; i++) {
      const obj = factoryFn();
      obj.active = false;
      obj._poolIndex = i;
      obj._acquireOrder = 0;
      this.items[i] = obj;
    }
  }

  /**
   * Acquire an inactive item, or null if pool is at capacity.
   */
  acquire() {
    if (this.activeCount >= this.capacity) {
      return null;
    }
    const idx = this.activeCount++;
    const item = this.items[idx];
    item.active = true;
    item._poolIndex = idx;
    item._acquireOrder = ++this._orderSeq;
    if (this.resetFn) {
      this.resetFn(item);
    }
    return item;
  }

  /**
   * Acquire a free item, or recycle the oldest active item when full.
   */
  acquireOrRecycleOldest() {
    const free = this.acquire();
    if (free !== null) {
      return free;
    }
    let oldestIdx = 0;
    let minOrder = this.items[0]._acquireOrder;
    for (let i = 1; i < this.activeCount; i++) {
      const ord = this.items[i]._acquireOrder;
      if (ord < minOrder) {
        minOrder = ord;
        oldestIdx = i;
      }
    }
    const item = this.items[oldestIdx];
    item.active = true;
    item._acquireOrder = ++this._orderSeq;
    if (this.resetFn) {
      this.resetFn(item);
    }
    return item;
  }

  /**
   * Release item back into the free tail in O(1).
   */
  release(item) {
    if (!item || !item.active) return;
    this.releaseAt(item._poolIndex);
  }

  /**
   * Release active item at dense index in O(1).
   */
  releaseAt(index) {
    if (index < 0 || index >= this.activeCount) return;
    const lastIdx = this.activeCount - 1;
    const removed = this.items[index];
    const last = this.items[lastIdx];

    if (index !== lastIdx) {
      this.items[index] = last;
      last._poolIndex = index;
      this.items[lastIdx] = removed;
      removed._poolIndex = lastIdx;
    }

    removed.active = false;
    this.activeCount--;
    if (this.resetFn) {
      this.resetFn(removed);
    }
  }

  /**
   * Iterates active items back-to-front so callers may safely release during iteration.
   */
  forEachActive(callback) {
    for (let i = this.activeCount - 1; i >= 0; i--) {
      callback(this.items[i], i);
    }
  }

  clear() {
    for (let i = 0; i < this.activeCount; i++) {
      const item = this.items[i];
      item.active = false;
      item._poolIndex = i;
      if (this.resetFn) {
        this.resetFn(item);
      }
    }
    this.activeCount = 0;
  }
}
