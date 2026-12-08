import { test, assert, assertEqual } from './harness.js';
import { Player } from '../src/entities/Player.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { ExperienceGem, mergeDistantGems } from '../src/entities/ExperienceGem.js';
import { Particle, FloatingText } from '../src/entities/Particle.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { GameMap } from '../src/world/GameMap.js';

test('Mage Space blink clamps cleanly outside solid obstacles and map bounds', () => {
  const map = new GameMap('ancient_ruins', 1);
  map.obstacles = [{ id: 1, kind: 'stone_pillar', shape: 'circle', x: 600, y: 500, radius: 50, height: 'tall' }];
  const mage = new Player('mage', 480, 500);
  mage.facingX = 1;
  mage.facingY = 0;
  let novaFired = false;
  assertEqual(
    mage.triggerActiveSkill(map, null, {
      onBlinkNova: () => { novaFired = true; }
    }),
    true
  );
  assert(novaFired, 'triggers arcane blink nova');
  assertEqual(map.isBlockedGround(mage.x, mage.y, mage.radius), false, 'Mage never lands inside obstacle');

  // Blink toward map edge stays inside world
  mage.x = 50; mage.y = 50; mage.facingX = -1; mage.facingY = 0; mage.activeCooldown = 0;
  mage.triggerActiveSkill(map, null, { onBlinkNova: () => {} });
  assertEqual(map.isBlockedGround(mage.x, mage.y, mage.radius), false, 'Mage never blinks out of bounds');
});

test('Bat flies over tall/low obstacles while Charger telegraph raycast clamps at tall wall', () => {
  const map = new GameMap('volcanic_wasteland', 1);
  map.obstacles = [{ id: 1, kind: 'obsidian_spire', shape: 'circle', x: 500, y: 500, radius: 40, height: 'tall' }];
  const player = new Player('gunner', 650, 500);

  const bat = new Enemy();
  bat.reset('bat', 450, 500, 1, 1);
  for (let i = 0; i < 20; i++) bat.update(0.05, player, map, () => {});
  assert(bat.x > 500, 'flying bat passes over tall obstacle');

  const charger = new Enemy();
  charger.reset('charger', 380, 500, 1, 1);
  charger.update(0.05, player, map, () => {});
  assert(charger.telegraph.active, 'charger enters telegraph windup');
  assert(charger.telegraph.x2 <= 465, `telegraph lane clamped before tall wall, got ${charger.telegraph.x2}`);
});

test('regression: Charger dash telegraph clamps at low lava pool and resists knockback drift during windup', () => {
  const map = new GameMap('volcanic_wasteland', 1);
  map.obstacles = [{ id: 1, kind: 'lava_pool', shape: 'circle', x: 500, y: 500, radius: 45, height: 'low' }];
  const player = new Player('gunner', 680, 500);
  const charger = new Enemy();
  charger.reset('charger', 380, 500, 1, 1);
  charger.update(0.05, player, map, () => {});
  assert(charger.telegraph.active, 'charger enters windup');
  assert(charger.telegraph.x2 <= 460, `telegraph lane clamped before lava pool edge, got ${charger.telegraph.x2}`);

  const startX = charger.x;
  charger.takeDamage(10, -300, 0);
  charger.update(0.05, player, map, () => {});
  assertEqual(charger.x, startX, 'windup resists knockback displacement off telegraph lane');
});

test('Piercing bolt tracks hit enemy IDs without double-hitting and distant gem merge preserves EXP', () => {
  const proj = new Projectile();
  proj.reset({ x: 100, y: 100, vx: 400, vy: 0, damage: 20, radius: 5, pierce: 1, owner: 'player', kind: 'bolt' });
  assertEqual(proj.hasHit(7), false);
  proj.markHit(7);
  assertEqual(proj.hasHit(7), true);
  assertEqual(proj.pierceLeft, 0);

  const pool = new ObjectPool(4, () => new ExperienceGem(), (g) => g.clear());
  const g1 = pool.acquire(); g1.reset(2000, 2000, 10, 'gem');
  const g2 = pool.acquire(); g2.reset(2050, 2020, 15, 'gem');
  const g3 = pool.acquire(); g3.reset(2100, 2040, 20, 'gem');
  const g4 = pool.acquire(); g4.reset(500, 500, 5, 'gem');
  mergeDistantGems(pool, 500, 500);
  let total = 0;
  pool.forEachActive((g) => { total += g.value; });
  assertEqual(total, 50, 'total EXP preserved after merge');
  assert(pool.activeCount < 4, 'freed pool slot');

  const p = new Particle();
  p.reset(10, 20, 50, -30, 4, '#fff', 0.5);
  assertEqual(p.update(0.1), true);
  assertEqual(p.update(0.6), false);

  const ft = new FloatingText();
  ft.reset(10, 20, '42', '#ff0', 1, 0.5);
  assertEqual(ft.update(0.1), true);
  assertEqual(ft.update(0.6), false);
});

test('Enemy root stops movement, suppresses knockback, interrupts Charger windup/dash, and bosses are immune', () => {
  const map = new GameMap('moonlit_forest', 1);
  map.obstacles = [];
  const player = new Player('crossbowman', 700, 500);

  const charger = new Enemy();
  charger.reset('charger', 500, 500, 1, 1);
  charger.update(0.05, player, map, () => {});
  assertEqual(charger.aiState, 'windup');
  assertEqual(charger.applyRoot(0.65), true);
  assertEqual(charger.aiState, 'chase', 'root cancels charger windup');
  assertEqual(charger.telegraph.active, false, 'root clears red telegraph');
  assert(charger.skillCooldown > 0, 'root starts dash cooldown');

  const rx = charger.x;
  charger.takeDamage(10, -240, 0);
  charger.update(0.05, player, map, () => {});
  assertEqual(charger.x, rx, 'rooted enemy neither moves nor slides from knockback');

  const boss = new Enemy();
  boss.reset('final_boss', 500, 500, 1, 1);
  assertEqual(boss.applyRoot(1.0), false, 'final boss is immune to root');
  assertEqual(boss.rootTimer, 0);
  boss.applySlow(0.6, 1.0);
  assert(boss.slowFactor >= 0.65 - 1e-6, `final boss slow capped (got ${boss.slowFactor})`);
});

test('Enemy pull draws normal enemies without clipping obstacles, resists on miniboss, and ignores final boss', () => {
  const map = new GameMap('ancient_ruins', 1);
  map.obstacles = [{ id: 1, kind: 'stone_pillar', shape: 'circle', x: 560, y: 500, radius: 40, height: 'tall' }];

  const zombie = new Enemy();
  zombie.reset('zombie', 480, 500, 1, 1);
  for (let i = 0; i < 12; i++) zombie.applyPull(640, 500, 200, 0.05, map);
  assertEqual(map.isBlockedGround(zombie.x, zombie.y, zombie.radius), false, 'pulled ground enemy never clips into obstacle');

  const openZombie = new Enemy();
  openZombie.reset('zombie', 300, 300, 1, 1);
  openZombie.applyPull(420, 300, 200, 0.1, map);
  assert(openZombie.x > 315, 'normal enemy pulled toward well center');

  const mb = new Enemy();
  mb.reset('mini_boss', 300, 300, 1, 1);
  mb.applyPull(420, 300, 200, 0.1, map);
  assert(mb.x > 300 && mb.x < 308, `mini_boss takes 0.2x pull (x=${mb.x})`);

  const boss = new Enemy();
  boss.reset('final_boss', 300, 300, 1, 1);
  assertEqual(boss.applyPull(420, 300, 200, 0.1, map), false);
  assertEqual(boss.x, 300, 'final_boss immune to pull');
});

test('Final Boss dash telegraph clamps at low lava pool and Projectile preserves custom knockback', () => {
  const map = new GameMap('volcanic_wasteland', 1);
  map.obstacles = [{ id: 1, kind: 'lava_pool', shape: 'circle', x: 520, y: 500, radius: 45, height: 'low' }];
  const player = new Player('gunner', 760, 500);
  const boss = new Enemy();
  boss.reset('final_boss', 340, 500, 1, 1);
  boss.skillCooldown = 0;
  boss.bossPatternToggle = 1; // next toggle => 0 (dash)
  boss.update(0.05, player, map, () => {});
  assertEqual(boss.aiState, 'windup');
  assert(boss.telegraph.x2 <= 440, `final boss dash telegraph clamped before lava pool (got ${boss.telegraph.x2})`);

  const pDefault = new Projectile();
  pDefault.reset({ x: 0, y: 0, vx: 100, vy: 0 });
  assertEqual(pDefault.knockback, 70);
  const pHeavy = new Projectile();
  pHeavy.reset({ x: 0, y: 0, vx: 100, vy: 0, knockback: 220, kind: 'heavy_bullet' });
  assertEqual(pHeavy.knockback, 220);
});
