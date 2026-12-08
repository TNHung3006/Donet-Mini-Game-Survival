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

test('CombatSystem triggerShockwave knocks back and slows nearby enemies, and uses Projectile.knockback', () => {
  const ctx = makeContext('gunner');
  ctx.gameMap.obstacles = [];
  const combat = new CombatSystem(ctx);
  const e = ctx.enemies.acquire();
  e.reset('zombie', 490, 500, 1, 1);
  ctx.grid.insert(e, e.x, e.y, e.radius);

  combat.triggerShockwave(420, 500, 205, 45, 460, 0.35, 1.2);
  assert(e.hp < e.maxHp, 'shockwave dealt damage');
  assert(e.knockVx > 300, `shockwave knocked enemy outward (knockVx=${e.knockVx})`);
  assert(e.slowTimer >= 1.1, 'shockwave applied brief slow');
  assert(ctx.events.some((ev) => ev.kind === 'shockwave'), 'emitted shockwave VFX');

  const e2 = ctx.enemies.acquire();
  e2.reset('zombie', 460, 500, 1, 1);
  ctx.grid.insert(e2, e2.x, e2.y, e2.radius);
  combat.spawnProjectile({ x: 455, y: 500, vx: 300, vy: 0, damage: 10, radius: 10, knockback: 220, owner: 'player', kind: 'heavy_bullet' });
  combat.update(0.01);
  assert(e2.knockVx >= 200, `heavy projectile applied 220 knockback (got ${e2.knockVx})`);
});

test('SkillSystem Gravity Well pulls, slows, ticks, and detonates; Pinning Volley roots immediately and slows on ticks', () => {
  const ctx = makeContext('mage');
  ctx.gameMap.obstacles = [];
  const combat = new CombatSystem(ctx);
  const skills = new SkillSystem(ctx, combat);

  const e = ctx.enemies.acquire();
  e.reset('zombie', 620, 500, 1, 1);
  e.hp = 500; e.maxHp = 500;
  ctx.grid.insert(e, e.x, e.y, e.radius);

  skills.addGravityWell(500, 500, {
    duration: 0.6, radius: 175, pullRadius: 205, pullSpeed: 195,
    slowFactor: 0.55, tickInterval: 0.3, tickDamageMult: 0.42,
    detonateRadius: 205, detonateDamageMult: 2.2, detonateKnockback: 220
  }, 50);

  for (let i = 0; i < 10; i++) {
    combat.rebuildSpatialGrid();
    skills.update(0.05);
  }
  assert(e.x < 570, `gravity well pulled enemy inward (x=${e.x})`);
  assert(e.slowFactor < 0.6, 'gravity well slowed enemy');
  const hpBeforeDetonate = e.hp;
  for (let i = 0; i < 4; i++) {
    combat.rebuildSpatialGrid();
    skills.update(0.05);
  }
  assert(e.hp < hpBeforeDetonate - 80, 'gravity well detonated for burst damage on expiry');
  assert(ctx.events.some((ev) => ev.kind === 'gravity_detonate'), 'emitted detonation VFX');

  // Pinning Volley opening root + ongoing slow
  const e2 = ctx.enemies.acquire();
  e2.reset('zombie', 520, 500, 1, 1);
  e2.hp = 500; e2.maxHp = 500;
  combat.rebuildSpatialGrid();
  skills.addPinningVolley(500, 500, {
    rainDuration: 0.6, rainRadius: 175, rootDuration: 0.65,
    initialDamageMult: 0.9, tickInterval: 0.2, tickDamageMult: 0.65,
    slowFactor: 0.6, slowDuration: 0.55
  }, 40);
  assert(e2.rootTimer >= 0.6, 'opening volley rooted enemy');
  assert(e2.hp < 500, 'opening volley dealt immediate damage');
  skills.update(0.22);
  assert(e2.slowFactor <= 0.45, 'subsequent tick applied heavy 60% slow');
});

test('SkillSystem Warrior 2-pulse whirlwind fires pulse 2 at new position and aborts if player dies', () => {
  const ctx = makeContext('warrior');
  ctx.gameMap.obstacles = [];
  const combat = new CombatSystem(ctx);
  const skills = new SkillSystem(ctx, combat);
  const cfg = { whirlRadius: 185, pulse1DamageMult: 1.35, pulse1Knockback: 340, pulse2Delay: 0.22, pulse2DamageMult: 1.45, pulse2Knockback: 380 };

  skills.triggerWhirlwindCharge(cfg, 50, 0);
  assertEqual(ctx.events.filter((e) => e.kind === 'whirlwind_fire').length, 1);
  ctx.player.x = 540;
  skills.update(0.25);
  const fires = ctx.events.filter((e) => e.kind === 'whirlwind_fire');
  assertEqual(fires.length, 2, 'pulse 2 fired after delay');
  assertEqual(fires[1].x, 540, 'pulse 2 centered at post-dash player position');

  // Abort pulse 2 if player dies mid-dash
  ctx.events.length = 0;
  skills.triggerWhirlwindCharge(cfg, 50, 0);
  ctx.player.hp = 0;
  skills.update(0.25);
  assertEqual(ctx.events.filter((e) => e.kind === 'whirlwind_fire').length, 1, 'pulse 2 suppressed after player death');
});

test('WaveDirector spawns unscaled Boss HP and throttles normal enemies to <= 28 while Final Boss is alive', () => {
  const ctx = makeContext('gunner');
  ctx.gameMap.obstacles = [];
  const director = new WaveDirector(ctx);

  director.elapsed = 89.95;
  director.update(0.1);
  let mb = null;
  ctx.enemies.forEachActive((e) => { if (e.tier === 'miniboss') mb = e; });
  assertEqual(mb.maxHp, 750, 'Mini-Boss spawns with fixed 750 HP');

  // Pre-fill 30 normal enemies before Final Boss spawns
  for (let i = 0; i < 30; i++) {
    const e = ctx.enemies.acquire();
    if (e) e.reset('bat', 900 + i * 10, 900, 1, 1);
  }
  director.elapsed = 149.95;
  director.update(0.1);
  assertEqual(director.finalBossRef.maxHp, 2100, 'Final Boss spawns with fixed 2100 HP');
  const countBefore = ctx.enemies.activeCount;
  for (let i = 0; i < 40; i++) director.update(0.1); // 4s elapsed while >28 normal enemies exist
  assertEqual(ctx.enemies.activeCount, countBefore, 'no new normal enemies spawned while >= 28 normal enemies active');

  // Reduce normal enemies to 27 (while Mini-Boss + Final Boss are also active => 29 total)
  let removed = 0;
  ctx.enemies.forEachActive((e) => {
    if (e.tier === 'normal' && removed < 3) {
      ctx.enemies.release(e);
      removed++;
    }
  });
  assertEqual(director._countNormalEnemies(), 27, '27 normal enemies remain');
  director.spawnTimer = 0.01;
  director.update(0.05);
  assertEqual(director._countNormalEnemies(), 28, 'escort resumes and caps normal count at 28 excluding bosses');
});

test('regression: floating text renders string labels without NaN and Mini-Boss chest heals exactly 30% maxHp', () => {
  const ctx = makeContext('gunner');
  ctx.gameMap.obstacles = [];
  const combat = new CombatSystem(ctx);

  combat.spawnDamageText(100, 100, 42.6);
  combat.spawnDamageText(100, 100, '+15 HP', false, '#4ade80');
  combat.spawnDamageText(100, 100, 'RƯƠNG KHO BÁU!', true, '#fde047');

  const texts = [];
  ctx.damageTexts.forEachActive((ft) => texts.push(ft.text));
  assert(texts.includes('43'), 'numeric damage rounded cleanly');
  assert(texts.includes('+15 HP'), 'string heal text preserved (not NaN)');
  assert(texts.includes('RƯƠNG KHO BÁU!'), 'chest text preserved (not NaN)');
  assert(!texts.includes('NaN'), 'no NaN floating text emitted');

  // Mini-Boss chest should heal 30% maxHp total (no extra 12% level-up double-heal)
  ctx.player.hp = 40;
  const chest = ctx.gems.acquire();
  chest.reset(ctx.player.x, ctx.player.y, 0, 'chest');
  combat.update(0.01);
  assertEqual(ctx.player.level, 2, 'chest grants 1 level');
  assertEqual(ctx.player.hp, 40 + Math.round(ctx.player.maxHp * 0.3), 'chest heals 30% maxHp without double-healing');
});
