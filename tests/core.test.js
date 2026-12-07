import { test, assert, assertEqual, assertClose } from './harness.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { SpatialGrid } from '../src/core/SpatialGrid.js';
import { InputManager } from '../src/core/InputManager.js';

test('ObjectPool pre-allocates, acquires, releases, and recycles oldest at capacity', () => {
  let created = 0;
  const pool = new ObjectPool(
    3,
    () => ({ id: ++created, active: false, seq: 0 }),
    (o) => { o.seq = 0; }
  );
  assertEqual(created, 3, 'pre-allocated exactly capacity items');
  const a = pool.acquire(); a.seq = 1;
  const b = pool.acquire(); b.seq = 2;
  const c = pool.acquire(); c.seq = 3;
  assertEqual(pool.activeCount, 3);
  assertEqual(pool.acquire(), null, 'acquire returns null when full');

  const recycled = pool.acquireOrRecycleOldest();
  assert(recycled === a, 'recycles oldest active object');
  assertEqual(recycled.seq, 0, 'resetFn ran on recycled object');
  assertEqual(pool.activeCount, 3);
  assertEqual(created, 3, 'zero new allocations');

  let visited = 0;
  pool.forEachActive(() => { visited++; });
  assertEqual(visited, 3, 'forEachActive visits all active items');

  pool.release(b);
  assertEqual(pool.activeCount, 2);
  pool.clear();
  assertEqual(pool.activeCount, 0);
});

test('SpatialGrid queries circle and nearest entity while reusing buckets', () => {
  const grid = new SpatialGrid(2400, 2400, 96);
  const e1 = { id: 1, x: 100, y: 100, radius: 12 };
  const e2 = { id: 2, x: 180, y: 100, radius: 12 };
  const e3 = { id: 3, x: 900, y: 900, radius: 12 };
  grid.insert(e1, e1.x, e1.y, e1.radius);
  grid.insert(e2, e2.x, e2.y, e2.radius);
  grid.insert(e3, e3.x, e3.y, e3.radius);

  const out = [];
  grid.queryCircle(120, 100, 90, out);
  assertEqual(out.length, 2, 'returns only nearby entities without duplicates');

  const nearest = grid.queryNearest(170, 100, 300, (e) => e.id !== 2);
  assertEqual(nearest.id, 1, 'honors predicate filter');

  grid.clear();
  out.length = 0;
  grid.queryCircle(120, 100, 200, out);
  assertEqual(out.length, 0, 'cleared cleanly');
});

test('InputManager normalizes diagonal WASD/Arrow movement and consumes one-shot keys', () => {
  const input = new InputManager();
  input.onKeyDown('KeyW');
  input.onKeyDown('KeyD');
  const v = { x: 0, y: 0 };
  input.getMoveVector(v);
  assertClose(Math.hypot(v.x, v.y), 1, 1e-5, 'diagonal movement normalized');
  assert(v.x > 0 && v.y < 0, 'W+D moves up-right');

  input.onKeyDown('Space');
  assertEqual(input.consumeKeyPress('Space'), true);
  assertEqual(input.consumeKeyPress('Space'), false, 'consumed once');

  input.onKeyUp('KeyW');
  input.onKeyUp('KeyD');
  input.getMoveVector(v);
  assertEqual(v.x, 0);
  assertEqual(v.y, 0);
});
