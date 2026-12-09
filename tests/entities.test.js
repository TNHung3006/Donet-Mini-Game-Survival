import { test, assert, assertEqual, assertClose } from './harness.js';
import { Player } from '../src/entities/Player.js';
import { computeHeroMetaMods } from '../src/config/metaUpgrades.js';
import { getStageConfig } from '../src/config/stages.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { ExperienceGem, mergeDistantGems } from '../src/entities/ExperienceGem.js';
import { Particle, FloatingText } from '../src/entities/Particle.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { GameMap } from '../src/world/GameMap.js';

test('Ranged Space skills never dash/blink, clamp fallback targets in bounds, and Gunner grants emergency i-frame', () => {
  const map = new GameMap('ancient_ruins', 1);
  map.obstacles = [];

  // Gunner: no dash, 0.2s i-frame, shockwave + 9 heavy bullets with knockback 220
  const gunner = new Player('gunner', 500, 500);
  let shockwaveArgs = null;
  const bullets = [];
  assertEqual(
    gunner.triggerActiveSkill(map, null, {
      onShockwave: (...args) => { shockwaveArgs = args; },
      spawnProjectile: (opts) => bullets.push(opts)
    }),
    true
  );
  assertEqual(gunner.dashTimer, 0, 'gunner no longer dashes');
  assert(gunner.invulnTimer >= 0.2, 'gunner gets emergency i-frame');
  assert(shockwaveArgs && shockwaveArgs[2] === 205, 'shockwave radius 205');
  assertEqual(bullets.length, 9, 'gunner fires 9-bullet fan');
  assertEqual(bullets[0].knockback, 220, 'fan bullets carry heavy knockback');

  // Mage near corner facing outside: no blink, gravity well target clamped inside [60, width-60]
  const mage = new Player('mage', 40, 40);
  mage.facingX = -1; mage.facingY = -1;
  let wellPos = null;
  mage.triggerActiveSkill(map, null, {
    onGravityWell: (tx, ty) => { wellPos = { tx, ty }; }
  });
  assertEqual(mage.x, 40, 'mage stays in place (no blink)');
  assertEqual(mage.y, 40);
  assert(wellPos && wellPos.tx >= 60 && wellPos.ty >= 60, 'gravity well fallback clamped inside arena');

  // Crossbowman near far corner: no dash, speed boost, pinning volley clamped
  const hunter = new Player('crossbowman', 2360, 2360);
  hunter.facingX = 1; hunter.facingY = 1;
  let rainPos = null;
  hunter.triggerActiveSkill(map, null, {
    onPinningVolley: (tx, ty) => { rainPos = { tx, ty }; }
  });
  assertEqual(hunter.dashTimer, 0, 'crossbowman does not dash');
  assert(hunter.speedBoostTimer >= 1.8 && hunter.speedBoostMult >= 1.4, 'kite speed boost applied');
  assert(rainPos && rainPos.tx <= map.width - 60 && rainPos.ty <= map.height - 60, 'arrow rain fallback clamped inside arena');

  // Warrior keeps melee dash + 2.0s shield + whirlwind charge callback
  const warrior = new Player('warrior', 500, 500);
  let whirlFired = false;
  warrior.triggerActiveSkill(map, null, {
    onWhirlwindCharge: () => { whirlFired = true; }
  });
  assert(warrior.dashTimer > 0, 'warrior keeps short melee dash');
  assertEqual(warrior.tempShieldTimer, 2.0, 'warrior shield lasts 2.0s');
  assert(whirlFired, 'warrior dispatches whirlwind charge');
});

test('Player level-up heals 12% maxHp when alive and never resurrects when dead', () => {
  const p = new Player('mage', 1200, 1200);
  p.hp = 50;
  const levels = p.gainExp(60);
  assertEqual(levels, 1);
  assertEqual(p.hp, 50 + Math.round(p.maxHp * 0.12), 'heals 12% maxHp on level up');

  p.hp = 0;
  p.gainExp(200);
  assertEqual(p.hp, 0, 'dead player never resurrected by level-up heal');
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

test('Player applies metaMods, activeCd floor, Warrior low-HP effectiveDamageMult, and evolved Space parameters', () => {
  const map = new GameMap('ancient_ruins', 1);
  map.obstacles = [];

  const maxMods = computeHeroMetaMods({
    stats: { maxHp: 5, damage: 5, attackSpeed: 5, activeCd: 5, moveSpeed: 5 },
    skills: { passive: 3, evolution: 3 }
  });

  // Warrior with max meta + low HP (<50%): +90 HP, +50 speed, effectiveDamageMult = 1.5 * 1.35 = 2.025
  const warrior = new Player('warrior', 500, 500, maxMods);
  assertEqual(warrior.maxHp, 170 + 90);
  assertEqual(warrior.speed, 232 + 50);
  assertClose(warrior.activeMaxCooldown, 6.8 * 0.65, 1e-4);
  assertClose(warrior.effectiveDamageMult, 1.5, 1e-6);
  warrior.hp = warrior.maxHp * 0.4;
  assertClose(warrior.effectiveDamageMult, 1.5 * 1.35, 1e-6, 'Warrior passive Lv.3 boosts damage +35% under 50% HP');

  let warriorEvoArg = -1;
  warrior.triggerActiveSkill(map, null, {
    onWhirlwindCharge: (_cfg, _dmg, _rangeBonus, evoLv) => { warriorEvoArg = evoLv; }
  });
  assertEqual(warriorEvoArg, 3);
  assertClose(warrior.tempShieldTimer, 2.0 + 1.3, 1e-6, 'Warrior evolution Lv.3 extends shield +1.3s');

  // Gunner evolution Lv.3: +70 shockwave radius & 13-bullet fan, activeCd floor >= 2.5s
  const gunner = new Player('gunner', 500, 500, { ...maxMods, activeCdMult: 0.2 });
  assertEqual(gunner.activeMaxCooldown, 2.5, 'activeMaxCooldown floors at 2.5s');
  let swRadius = 0;
  let swEvo = -1;
  const bullets = [];
  gunner.triggerActiveSkill(map, null, {
    onShockwave: (_x, _y, r, _d, _kb, _sf, _sd, evoLv) => { swRadius = r; swEvo = evoLv; },
    spawnProjectile: (opts) => bullets.push(opts)
  });
  assertEqual(swRadius, 205 + 70, 'Gunner evolution Lv.3 adds +70px shockwave radius');
  assertEqual(swEvo, 3);
  assertEqual(bullets.length, 13, 'Gunner evolution Lv.3 fires 13-bullet fan');
});

test('High-stage enemy & Boss skills: Mini-Boss ring/dash, Acolyte 3-fan, Charger nova, Boss meteor clamp, double ring, summon & enrage', () => {
  const map = new GameMap('ancient_ruins', 1);
  map.obstacles = [];

  // Stage 2 Mini-Boss 8-shot 360 ring scaled by dmgScale
  const st2 = getStageConfig(2);
  const p = new Player('gunner', 600, 500);
  const mb = new Enemy();
  mb.reset('mini_boss', 480, 500, st2.bossHpMult, st2.bossDmgMult, st2.features);
  mb.skillCooldown = 0;
  const mbProjs = [];
  for (let i = 0; i < 16; i++) mb.update(0.05, p, map, { spawnProjectile: (o) => mbProjs.push(o) });
  assertEqual(mbProjs.length, 8, 'Stage 2 Mini-Boss fires 8-shot 360 ring');
  assertClose(mbProjs[0].damage, 14 * st2.bossDmgMult, 1e-4, 'Mini-Boss ring damage scaled by dmgScale');

  // Stage 5 Mini-Boss alternates telegraphed dash
  const st5 = getStageConfig(5);
  const mb5 = new Enemy();
  mb5.reset('mini_boss', 480, 500, st5.bossHpMult, st5.bossDmgMult, st5.features);
  mb5.skillCooldown = 0;
  mb5.miniBossPatternToggle = 1; // next toggle => 0 (dash)
  mb5.update(0.05, p, map, {});
  assertEqual(mb5.aiState, 'windup', 'Stage 5 Mini-Boss enters dash windup');
  assertEqual(mb5.telegraph.kind, 'lane');

  // Stage 3 Acolyte 3-bolt fan scaled by dmgScale
  const st3 = getStageConfig(3);
  const ac = new Enemy();
  ac.reset('acolyte', 420, 500, st3.normalHpMult, st3.normalDmgMult, st3.features);
  ac.skillCooldown = 0;
  const acProjs = [];
  ac.update(0.05, p, map, { spawnProjectile: (o) => acProjs.push(o) });
  assertEqual(acProjs.length, 3, 'Stage 3 Acolyte fires 3-bolt fan');
  assertClose(acProjs[0].damage, ac.config.projectileDamage * st3.normalDmgMult, 1e-4);

  // Stage 5 Charger emits charger_nova hazard at end of dash
  const ch = new Enemy();
  ch.reset('charger', 480, 500, st5.normalHpMult, st5.normalDmgMult, st5.features);
  ch.aiState = 'dash';
  ch.dashDirX = 1; ch.dashDirY = 0;
  ch.dashRemaining = 10;
  const hazards = [];
  ch.update(0.1, p, map, { spawnHazard: (h) => hazards.push(h) });
  assertEqual(hazards.length, 1, 'Stage 5 Charger spawns nova hazard on dash end');
  assertEqual(hazards[0].kind, 'charger_nova');
  assertClose(hazards[0].damage, 16 * st5.normalDmgMult, 1e-4);

  // Stage 7 Boss: enrage <50% HP, 5 clamped meteors near corner, double ring (2x16), summon callback
  const st7 = getStageConfig(7);
  const cornerPlayer = new Player('gunner', 30, 30);
  const boss = new Enemy();
  boss.reset('final_boss', 220, 220, st7.bossHpMult, st7.bossDmgMult, st7.features);
  boss.hp = boss.maxHp * 0.45; // below 50%
  boss.skillCooldown = 0;
  boss.bossPatternIndex = 1; // meteor pattern
  let enragedCalled = false;
  const bossHazards = [];
  const bossProjs = [];
  let summonCalled = false;
  const cbs = {
    spawnProjectile: (o) => bossProjs.push(o),
    spawnHazard: (h) => bossHazards.push(h),
    summonMinions: () => { summonCalled = true; },
    onBossEnraged: () => { enragedCalled = true; }
  };
  for (let i = 0; i < 10; i++) boss.update(0.05, cornerPlayer, map, cbs);
  assertEqual(boss.enraged, true, 'Stage 7 Boss enrages below 50% HP');
  assertEqual(enragedCalled, true);
  assertEqual(bossHazards.length, 5, 'Enraged Boss spawns 5 meteors');
  for (const h of bossHazards) {
    assert(h.x >= 60 && h.x <= map.width - 60 && h.y >= 60 && h.y <= map.height - 60, `meteor clamped inside arena (${h.x},${h.y})`);
  }

  // Double ring (Stage 6+): 16 + 16 = 32 projectiles
  boss.aiState = 'chase';
  boss.skillCooldown = 0;
  boss.bossPatternIndex = 0; // ring pattern
  for (let i = 0; i < 30; i++) boss.update(0.05, cornerPlayer, map, cbs);
  assertEqual(bossProjs.length, 32, 'Stage 6+ Boss fires double 16-shot ring (32 bolts)');

  // Summon pattern
  boss.aiState = 'chase';
  boss.skillCooldown = 0;
  boss.bossPatternIndex = 3; // summon pattern
  for (let i = 0; i < 14; i++) boss.update(0.05, cornerPlayer, map, cbs);
  assertEqual(summonCalled, true, 'Stage 6+ Boss triggers summonMinions callback');
});
