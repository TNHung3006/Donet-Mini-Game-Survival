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
