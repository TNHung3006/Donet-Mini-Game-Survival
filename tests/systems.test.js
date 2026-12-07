import { test, assert, assertEqual } from './harness.js';
import { CombatSystem } from '../src/systems/CombatSystem.js';
import { SkillSystem } from '../src/systems/SkillSystem.js';
import { WaveDirector } from '../src/systems/WaveDirector.js';
import { PowerUpSystem } from '../src/systems/PowerUpSystem.js';
import { SpatialGrid } from '../src/core/SpatialGrid.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { GameMap } from '../src/world/GameMap.js';
import { Player } from '../src/entities/Player.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { ExperienceGem } from '../src/entities/ExperienceGem.js';
import { Particle, FloatingText } from '../src/entities/Particle.js';

function makeContext(classId = 'gunner') {
  const gameMap = new GameMap('ancient_ruins', 3);
  gameMap.obstacles = [{ id: 1, kind: 'stone_pillar', shape: 'circle', x: 500, y: 500, radius: 40, height: 'tall' }];
  const player = new Player(classId, 420, 500);
  const grid = new SpatialGrid(2400, 2400, 96);
  const enemies = new ObjectPool(250, () => new Enemy(), (e) => e.clear());
  const projectiles = new ObjectPool(400, () => new Projectile(), (p) => p.clear());
  const gems = new ObjectPool(300, () => new ExperienceGem(), (g) => g.clear());
  const particles = new ObjectPool(500, () => new Particle(), (p) => p.clear());
  const damageTexts = new ObjectPool(120, () => new FloatingText(), (t) => t.clear());
  const events = [];
  return {
    gameMap,
    player,
    grid,
    enemies,
    projectiles,
    gems,
    particles,
    damageTexts,
    vfx: { emit: (e) => events.push(e) },
    audio: { play: () => {} },
    camera: { addShake: () => {}, x: 0, y: 0, width: 1000, height: 700 },
    stats: { kills: 0, damageDealt: 0 },
    onLevelUpQueued: () => {},
    onBossSpawned: () => {},
    events
  };
}

test('CombatSystem auto-aim prefers visible enemy over closer enemy behind tall wall', () => {
  const ctx = makeContext('gunner');
  const combat = new CombatSystem(ctx);
  const blocked = ctx.enemies.acquire();
  blocked.reset('zombie', 580, 500, 1, 1); // dist 160, behind pillar at x=500
  const clear = ctx.enemies.acquire();
  clear.reset('zombie', 420, 720, 1, 1);   // dist 220, clear LOS
  ctx.grid.insert(blocked, blocked.x, blocked.y, blocked.radius);
  ctx.grid.insert(clear, clear.x, clear.y, clear.radius);
  const target = combat.findAutoAimTarget(ctx.player, ctx.grid, ctx.gameMap, 520);
  assert(target === clear, 'selects clear-LOS target over closer obstructed target');
});

test('SkillSystem executes Frost Aura slow and Fire Nova AoE damage', () => {
  const ctx = makeContext('mage');
  ctx.player.secondarySkills.set('frost_aura', 2);
  ctx.player.secondarySkills.set('fire_nova', 1);
  const e = ctx.enemies.acquire();
  e.reset('zombie', 470, 500, 1, 1);
  const startHp = e.hp;
  ctx.grid.insert(e, e.x, e.y, e.radius);
  const combat = new CombatSystem(ctx);
  const skills = new SkillSystem(ctx, combat);
  for (let i = 0; i < 80; i++) skills.update(0.05);
  assert(e.hp < startHp, 'secondary skills damaged nearby enemy');
  assert(e.slowFactor < 0.7, `frost aura slowed nearby enemy (${e.slowFactor})`);
});

test('WaveDirector spawns Mini-Boss at 90s, Final Boss at 150s, and triggers early Victory on Boss death', () => {
  const ctx = makeContext('warrior');
  const director = new WaveDirector(ctx);
  director.elapsed = 89.95;
  director.update(0.1);
  assertEqual(director.miniBossSpawned, true);
  director.elapsed = 149.95;
  director.update(0.1);
  assertEqual(director.finalBossSpawned, true);
  assert(director.finalBossRef && director.finalBossRef.active, 'boss spawned');
  ctx.enemies.release(director.finalBossRef);
  assertEqual(director.update(0.05), 'victory', 'killing Final Boss wins immediately');
});

test('PowerUpSystem enforces unique 3-card rolls, 4-slot secondary limit, Lv.5 cap, and 65% armor cap', () => {
  const pu = new PowerUpSystem();
  const p = new Player('warrior', 1200, 1200);
  p.secondarySkills.set('orbiting_orbs', 5);
  p.secondarySkills.set('chain_lightning', 5);
  p.secondarySkills.set('fire_nova', 5);
  p.secondarySkills.set('frost_aura', 5);
  p.armor = 0.65;
  const cards = pu.rollOptions(p, 3);
  assertEqual(cards.length, 3);
  const ids = new Set(cards.map((c) => c.id));
  assertEqual(ids.size, 3, 'no duplicate cards');
  assert(cards.every((c) => c.kind !== 'secondary'), 'no new secondary skill offered when 4 slots maxed');
  assert(cards.every((c) => c.id !== 'armor'), 'armor upgrade hidden at 65% cap');
});

test('regression: piercing splash projectile does not corrupt _queryBuf and homing ignores inactive enemies', () => {
  const ctx = makeContext('mage');
  ctx.gameMap.obstacles = [];
  const combat = new CombatSystem(ctx);
  const e1 = ctx.enemies.acquire(); e1.reset('zombie', 450, 500, 1, 1);
  const e2 = ctx.enemies.acquire(); e2.reset('zombie', 455, 500, 1, 1);
  const e3 = ctx.enemies.acquire(); e3.reset('zombie', 510, 500, 1, 1);
  const dead = ctx.enemies.acquire(); dead.reset('bat', 430, 500, 1, 1);
  ctx.enemies.release(dead); // inactive enemy still sitting in grid before rebuild
  ctx.grid.insert(dead, 430, 500, dead.radius);
  ctx.grid.insert(e1, e1.x, e1.y, e1.radius);
  ctx.grid.insert(e2, e2.x, e2.y, e2.radius);
  ctx.grid.insert(e3, e3.x, e3.y, e3.radius);

  // Spawn piercing splash projectile hitting e1 & e2 on same frame
  const p = combat.spawnProjectile({
    x: 450, y: 500, vx: 100, vy: 0, damage: 10, radius: 14,
    pierce: 2, splashRadius: 80, owner: 'player', kind: 'orb', color: '#d946ef'
  });
  combat.update(0.01);
  assert(e1.hp < e1.maxHp && e2.hp < e2.maxHp && e3.hp < e3.maxHp, 'all enemies hit cleanly without _queryBuf corruption');
  void p;

  // Homing projectile ignores inactive enemy in grid
  const nearestLiving = ctx.grid.queryNearest(425, 500, 460, (e) => e.active);
  assert(nearestLiving && nearestLiving.active, 'predicate skips inactive enemy');
});
