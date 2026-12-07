import { test, assert, assertEqual } from './harness.js';
import { GameMap } from '../src/world/GameMap.js';
import { Camera } from '../src/world/Camera.js';
import { WORLD_SIZE, SAFE_SPAWN_RADIUS } from '../src/config/maps.js';

test('GameMap keeps central 260px spawn plaza clear for all 3 biomes', () => {
  for (const id of ['moonlit_forest', 'ancient_ruins', 'volcanic_wasteland']) {
    const map = new GameMap(id, 42);
    assert(map.obstacles.length >= 12, `${id} generates meaningful obstacles (${map.obstacles.length})`);
    assertEqual(
      map.isBlockedGround(WORLD_SIZE / 2, WORLD_SIZE / 2, SAFE_SPAWN_RADIUS - 10),
      false,
      `${id} center clear`
    );
  }
});

test('tall obstacles block ground, projectiles, LOS, and raycast; low lava blocks ground only', () => {
  const map = new GameMap('volcanic_wasteland', 1);
  map.obstacles = [
    { id: 1, kind: 'obsidian_spire', shape: 'circle', x: 500, y: 500, radius: 40, height: 'tall' },
    { id: 2, kind: 'lava_pool', shape: 'circle', x: 800, y: 500, radius: 50, height: 'low' }
  ];
  assertEqual(map.isBlockedGround(500, 500, 10), true);
  assertEqual(map.isBlockedProjectile(500, 500, 5), true);
  assertEqual(map.hasLineOfSight(400, 500, 600, 500), false);
  const hitDist = map.raycastTallObstacle(400, 500, 1, 0, 300);
  assert(hitDist > 50 && hitDist <= 65, `raycast stops at tall edge, got ${hitDist}`);

  assertEqual(map.isBlockedGround(800, 500, 10), true, 'lava blocks ground');
  assertEqual(map.isBlockedProjectile(800, 500, 5), false, 'lava allows projectiles');
  assertEqual(map.hasLineOfSight(700, 500, 900, 500), true, 'lava allows LOS');
  assertEqual(map.raycastTallObstacle(700, 500, 1, 0, 250), 250, 'raycast ignores low obstacle');

  const out = { x: 0, y: 0 };
  map.resolveGroundMovement(440, 500, 30, 25, 18, out);
  assertEqual(map.isBlockedGround(out.x, out.y, 18), false, 'sliding resolution never overlaps obstacle');
});

test('GameMap bakes 16 OffscreenCanvas chunks and Camera computes visible chunk range and DPR cap', () => {
  const map = new GameMap('ancient_ruins', 7);
  map.bakeChunks();
  assertEqual(map.chunks.length, 16);
  assertEqual(map.chunks[0].width, 600);

  const cam = new Camera(1000, 700, WORLD_SIZE, WORLD_SIZE);
  assertEqual(cam.resize(1000, 700, 3), 2, 'caps DPR at 2');
  cam.snapTo(1200, 1200);
  const range = cam.getVisibleChunkRange();
  const visibleCount = (range.maxCol - range.minCol + 1) * (range.maxRow - range.minRow + 1);
  assert(visibleCount <= 9 && visibleCount >= 4, `culls chunks to viewport (${visibleCount})`);
  assertEqual(cam.isVisible(0, 0, 50), false);
  assertEqual(cam.isVisible(1200, 1200, 50), true);
});
