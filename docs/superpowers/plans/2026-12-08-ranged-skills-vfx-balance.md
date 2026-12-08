# Mini-Survivors — Reworked Active Skills, VFX & Balance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework all 4 characters' `Space` active skills (removing dashes/blinks from all 3 ranged heroes in favor of distinct spacing/CC identities), upgrade VFX/SFX, buff hero base stats & level-up skills/healing, and rebalance Final Boss wave pacing so ranged kiting, level-up progression, and Boss fights feel strong and fair at 60 FPS.

**Architecture:** Extend `Enemy` with lightweight `root` and `pull` primitives (with Boss/Mini-Boss resistances) and `Projectile` with per-shot `knockback`, then build the 4 distinct active skills across `Player`, `CombatSystem`, and `SkillSystem` (zone-based Gravity Well & Pinning Arrow Rain, 360° Shockwave Repulsor + heavy fan burst, and 2-pulse Flaming Whirlwind). Tune config tables (`characters.js`, `skills.js`, `enemies.js`), add boss-escort throttling in `WaveDirector`, and render multi-layered 60-FPS VFX + procedural Web Audio SFX.

**Tech Stack:** HTML5 Canvas 2D, Vanilla JavaScript (ES Modules, zero dependencies), Web Audio API, Headless Edge/Chrome test runner via Node.js (`tests/run_tests.mjs`, mirroring `tests/run_tests.py`).

**Spec:** `docs/superpowers/specs/2026-12-08-ranged-skills-vfx-balance-design.md`

## Global Constraints

- Pure HTML5 Canvas 2D + Vanilla JS ES Modules + Web Audio API; 100% offline, zero external packages or build steps.
- Respect fixed `ObjectPool` caps (`enemies 250`, `projectiles 400`, `particles 500`, `gems 300`, `damageTexts 120`) and reuse scratch arrays/objects in hot update/render paths to sustain 60 FPS (`perf.test.js` avg `< 40ms`).
- Keep `WASD / Arrow` + `Space` auto-aim controls (no mouse aiming).
- Zero dashing or blinking on all 3 ranged heroes (`gunner`, `mage`, `crossbowman`); only `warrior` keeps a melee dash.
- All user-visible text (skill names, card descriptions, HUD labels) must use proper accented Vietnamese.
- Bosses/Mini-Bosses must never be stun-locked: immune to `root`, reduced `slow` (`0.5×` on `final_boss` with speed floor `0.65`, `0.7×` on `mini_boss`), `final_boss` immune to `pull`, `mini_boss` takes `0.2×` pull.

## Review Focus

1. **Ranged zone cast near map edges with no enemies in range:** Casting Mage `Gravity Well` or Crossbowman `Pinning Volley` while facing a map wall with zero enemies nearby must clamp the target center cleanly inside `[60, WORLD_SIZE - 60]`. *(Pinned in Task 3)*
2. **Gravity Well pulling ground enemies into solid obstacles:** `Enemy.applyPull()` must move ground enemies through `gameMap.resolveGroundMovement` so they stop/slide at `tall`/`low` obstacles instead of getting pulled inside and permanently trapped. *(Pinned in Task 2)*
3. **Delayed Warrior pulse & active zones on death or restart:** If Warrior dies during the `0.22s` dash, the pending 2nd whirlwind pulse must NOT fire; `startRun()` and `returnToCharacterSelect()` must clear all active gravity wells, arrow rain zones, and pending whirlwinds. *(Pinned in Tasks 4 & 5)*
4. **Dead player level-up heal & Gunner emergency i-frame:** `Player.gainExp()` must NOT resurrect a dead player (`hp <= 0`) via the `+12% maxHp` level-up heal; Gunner's `Space` grants `0.2s` i-frame immediately on cast. *(Pinned in Task 3)*
5. **Final Boss spawned when >28 normal enemies already exist:** `WaveDirector` must count only `tier === 'normal'` enemies (excluding Boss/Mini-Boss), pause normal spawns cleanly without crashing or deleting existing enemies while `normalCount >= 28`, and resume sparse escort spawns once count drops below `28`. *(Pinned in Task 4)*

---

## File Map

- Create: `tests/run_tests.mjs` — Node.js headless Edge/Chrome runner mirroring `tests/run_tests.py` (works on this machine where Node v24 is installed without Python 3).
- Modify: `src/config/characters.js` — Rebalanced base stats + new `activeSkill` specs for all 4 heroes.
- Modify: `src/config/skills.js` — Buffed 6 `SECONDARY_SKILLS` (Lv.1–Lv.5) & buffed `CORE_UPGRADES`.
- Modify: `src/config/enemies.js` — Boss base HP (`750` / `2100`), softened `90–150s` interval (`0.78s`), and `BOSS_ESCORT_WAVE`.
- Modify: `src/entities/Enemy.js` — `rootTimer`, `applyRoot()`, `applyPull()`, tiered `applySlow()`, Charger root interrupt, `final_boss` `raycastGroundObstacle` fix.
- Modify: `src/entities/Projectile.js` — Optional `knockback` field (default `70`).
- Modify: `src/entities/Player.js` — Level-up `12% maxHp` auto-heal + reworked `triggerActiveSkill()` callbacks.
- Modify: `src/systems/CombatSystem.js` — `triggerShockwave()`, custom `proj.knockback`, potion drop `5% / +35 HP`, remove unused `triggerBlinkNova()`.
- Modify: `src/systems/SkillSystem.js` — `gravityWells`, upgraded `arrowRainZones` (opening root + damage + slow ticks), `pendingWhirlwinds`, updated `getRenderState()`.
- Modify: `src/systems/WaveDirector.js` — Unscaled Boss HP/DMG (`hpScale = 1`, `dmgScale = 1`), normal scaling `0.90`, boss-escort throttling & `28` normal cap.
- Modify: `src/core/GameEngine.js` — Wire 4 new `Space` callbacks, level-up `+HP` floating text, clean `skills.reset()`.
- Modify: `src/rendering/VfxRenderer.js` — Layered ground/overlay VFX for `gravityWells`, upgraded `arrowRainZones`, `shockwave`, `gravity_detonate`, `arrow_rain_pin`, `whirlwind_fire`.
- Modify: `src/rendering/Renderer.js` — Emerald root ring on rooted enemies, `heavy_bullet` visual, upgraded Warrior shield aura.
- Modify: `src/audio/SoundManager.js` — 5 distinct Web Audio SFX (`shockwave`, `gravity_well`, `gravity_explode`, `arrow_rain`, `whirlwind`).
- Modify: `tests/config.test.js`, `tests/entities.test.js`, `tests/systems.test.js`, `tests/rendering_audio.test.js`, `tests/integration.test.js`.
- Modify: `README.md`, `GEMINI.md`.

---

### Task 1: Node Headless Test Runner & Rebalanced Configuration Catalogs

**Files:**
- Create: `tests/run_tests.mjs`
- Modify: `src/config/characters.js`
- Modify: `src/config/skills.js`
- Modify: `src/config/enemies.js`
- Test: `tests/config.test.js`

**Interfaces:**
- Produces:
  - CLI command: `node tests/run_tests.mjs <suite>` (prints `PASS (X/Y) [suite=...]` and exits 0, or prints failures and exits 1).
  - `CHARACTERS.{gunner,warrior,mage,crossbowman}` with updated base stats and `activeSkill`:
    - `gunner.activeSkill`: `{ id: 'shockwave_barrage', cooldown: 6, invulnDuration: 0.2, shockwaveRadius: 205, shockwaveDamageMult: 1.45, shockwaveKnockback: 460, slowFactor: 0.35, slowDuration: 1.2, burstCount: 9, burstSpread: 1.05, burstDamageMult: 1.0, burstKnockback: 220 }`
    - `mage.activeSkill`: `{ id: 'gravity_well', cooldown: 7.5, castRange: 520, fallbackDist: 220, duration: 2.4, radius: 175, pullRadius: 205, pullSpeed: 195, slowFactor: 0.55, tickInterval: 0.3, tickDamageMult: 0.42, detonateRadius: 205, detonateDamageMult: 2.2, detonateKnockback: 220 }`
    - `crossbowman.activeSkill`: `{ id: 'pinning_volley', cooldown: 6.5, castRange: 540, fallbackDist: 220, speedBoostDuration: 1.8, speedBoostMult: 1.42, rainDuration: 1.8, rainRadius: 175, rootDuration: 0.65, initialDamageMult: 0.9, tickInterval: 0.2, tickDamageMult: 0.65, slowFactor: 0.6, slowDuration: 0.55 }`
    - `warrior.activeSkill`: `{ id: 'whirlwind_charge', cooldown: 6.8, dashSpeed: 540, dashDuration: 0.22, whirlRadius: 185, pulse1DamageMult: 1.35, pulse1Knockback: 340, pulse2Delay: 0.22, pulse2DamageMult: 1.45, pulse2Knockback: 380, shieldDuration: 2.0 }`
  - `SECONDARY_SKILLS` & `CORE_UPGRADES` buffed values matching Spec §5.4.
  - `ENEMY_TYPES.mini_boss.hp = 750`, `ENEMY_TYPES.final_boss.hp = 2100`, `BOSS_ESCORT_WAVE = { interval: 1.85, batchMin: 1, batchMax: 2, maxNormalEnemies: 28, weights: { bat: 0.35, zombie: 0.25, acolyte: 0.2, charger: 0.2 } }`.

- [ ] **Step 1: Create `tests/run_tests.mjs` mirroring `tests/run_tests.py`**

Implement a zero-dependency Node.js script (`node:http`, `node:fs`, `node:path`, `node:child_process`) that serves the repo root on `127.0.0.1:0` with proper MIME types (`.html`, `.js`, `.mjs`, `.css`, `.json`), locates Microsoft Edge or Chrome from standard Windows paths, runs `--headless=new --disable-gpu --no-sandbox --autoplay-policy=no-user-gesture-required --virtual-time-budget=60000 --dump-dom http://127.0.0.1:<port>/tests/runner.html?suite=<suite>` (with `file:///` fallback just like `tests/run_tests.py`), parses `<script id="test-result" type="application/json">...</script>`, prints `PASS` / `FAIL`, and exits 0 or 1.

- [ ] **Step 2: Verify runner works on current baseline**

Run: `node tests/run_tests.mjs smoke`
Expected: `PASS (1/1) [suite=smoke]`

- [ ] **Step 3: Write failing config tests in `tests/config.test.js`**

Update the assertions in `tests/config.test.js` to pin Spec §5.2–§5.5:
```js
// In '4 character classes match spec stats and active skill cooldowns':
assertEqual(CHARACTERS.gunner.maxHp, 125);
assertEqual(CHARACTERS.gunner.speed, 250);
assertEqual(CHARACTERS.gunner.armor, 0.05);
assertEqual(CHARACTERS.gunner.weapon.damage, 30);
assertEqual(CHARACTERS.gunner.weapon.cooldown, 0.38);
assertEqual(CHARACTERS.gunner.activeSkill.id, 'shockwave_barrage');
assertEqual(CHARACTERS.gunner.activeSkill.cooldown, 6);

assertEqual(CHARACTERS.warrior.maxHp, 170);
assertEqual(CHARACTERS.warrior.speed, 232);
assertEqual(CHARACTERS.warrior.armor, 0.15);
assertEqual(CHARACTERS.warrior.weapon.damage, 48);
assertEqual(CHARACTERS.warrior.weapon.cooldown, 0.66);
assertEqual(CHARACTERS.warrior.weapon.meleeRange, 134);
assertEqual(CHARACTERS.warrior.activeSkill.id, 'whirlwind_charge');
assertEqual(CHARACTERS.warrior.activeSkill.cooldown, 6.8);

assertEqual(CHARACTERS.mage.maxHp, 115);
assertEqual(CHARACTERS.mage.speed, 240);
assertEqual(CHARACTERS.mage.armor, 0.05);
assertEqual(CHARACTERS.mage.weapon.damage, 46);
assertEqual(CHARACTERS.mage.weapon.cooldown, 0.78);
assertEqual(CHARACTERS.mage.weapon.splashRadius, 88);
assertEqual(CHARACTERS.mage.activeSkill.id, 'gravity_well');
assertEqual(CHARACTERS.mage.activeSkill.cooldown, 7.5);

assertEqual(CHARACTERS.crossbowman.maxHp, 115);
assertEqual(CHARACTERS.crossbowman.speed, 270);
assertEqual(CHARACTERS.crossbowman.armor, 0.05);
assertEqual(CHARACTERS.crossbowman.weapon.damage, 28);
assertEqual(CHARACTERS.crossbowman.weapon.cooldown, 0.33);
assertEqual(CHARACTERS.crossbowman.activeSkill.id, 'pinning_volley');
assertEqual(CHARACTERS.crossbowman.activeSkill.cooldown, 6.5);

// In skill catalog test:
assertEqual(SECONDARY_SKILLS.orbiting_orbs.levels[0].damage, 22);
assertEqual(SECONDARY_SKILLS.orbiting_orbs.levels[4].radius, 124);
assertEqual(SECONDARY_SKILLS.chain_lightning.levels[0].cooldown, 1.85);
assertEqual(SECONDARY_SKILLS.chain_lightning.levels[4].targets, 8);
assertEqual(SECONDARY_SKILLS.fire_nova.levels[0].radius, 160);
assertEqual(SECONDARY_SKILLS.fire_nova.levels[4].damage, 130);
assertEqual(SECONDARY_SKILLS.frost_aura.levels[0].slow, 0.4);
assertEqual(SECONDARY_SKILLS.frost_aura.levels[4].radius, 250);
assertEqual(SECONDARY_SKILLS.homing_starbolts.levels[0].count, 2);
assertEqual(SECONDARY_SKILLS.homing_starbolts.levels[4].count, 6);
assertEqual(SECONDARY_SKILLS.boomerang_blades.levels[0].count, 2);
assertEqual(SECONDARY_SKILLS.boomerang_blades.levels[4].count, 5);

// In enemy config test (also import BOSS_ESCORT_WAVE, WAVE_PHASES):
assertEqual(ENEMY_TYPES.mini_boss.hp, 750);
assertEqual(ENEMY_TYPES.final_boss.hp, 2100);
assertEqual(WAVE_PHASES[2].interval, 0.78);
assertEqual(BOSS_ESCORT_WAVE.interval, 1.85);
assertEqual(BOSS_ESCORT_WAVE.maxNormalEnemies, 28);
```

- [ ] **Step 4: Run config test to verify it fails**

Run: `node tests/run_tests.mjs config`
Expected: FAIL on old stat/skill/boss values.

- [ ] **Step 5: Update `src/config/characters.js`, `src/config/skills.js`, and `src/config/enemies.js`**

- In `src/config/characters.js`: apply the exact base stats, weapon stats, reworked `activeSkill` objects (matching Interfaces above), and updated Vietnamese `name`/`description` copy from Spec §5.2 & §5.3.
- In `src/config/skills.js`: update Lv.1–Lv.5 progressions for all 6 `SECONDARY_SKILLS` (smooth interpolation between Spec §5.4 Lv.1 and Lv.5 endpoints) and update `CORE_UPGRADES` (`damage_up +0.25`, `attack_speed * 0.84` floor `0.30`, `multishot` warrior `+28 / +22`, `vitality +35 maxHp / +45 heal`, `magnet +55px`) with matching Vietnamese descriptions.
- In `src/config/enemies.js`: set `mini_boss.hp = 750`, `final_boss.hp = 2100`, `WAVE_PHASES[2].interval = 0.78`, and export `BOSS_ESCORT_WAVE`.

- [ ] **Step 6: Run config test to verify it passes**

Run: `node tests/run_tests.mjs config`
Expected: `PASS (4/4) [suite=config]`

- [ ] **Step 7: Commit**

```bash
git add tests/run_tests.mjs tests/config.test.js src/config/characters.js src/config/skills.js src/config/enemies.js
git commit -m "feat: add Node test runner and rebalance character, skill, and boss configs"
```

---

### Task 2: Enemy CC Primitives (`root`, `pull`, Boss Resistances, Boss Raycast Fix) & Projectile Knockback

**Files:**
- Modify: `src/entities/Enemy.js`
- Modify: `src/entities/Projectile.js`
- Test: `tests/entities.test.js`

**Interfaces:**
- Consumes: `ENEMY_TYPES` (`src/config/enemies.js`), `GameMap.resolveGroundMovement` & `GameMap.raycastGroundObstacle` (`src/world/GameMap.js`).
- Produces:
  - `Enemy.rootTimer` (number, initialized `0`, reset in `clear()` and `reset()`).
  - `Enemy.applyRoot(duration: number): boolean` — returns `false` and no-ops for `mini_boss`/`final_boss`; sets `rootTimer = Math.max(rootTimer, duration)`, zeroes `knockVx`/`knockVy`, and if `behavior === 'charger'` in `windup`/`dash`, cancels attack (`aiState = 'chase'`, `telegraph.active = false`, `dashRemaining = 0`, `skillCooldown = config.dashCooldown`).
  - `Enemy.applyPull(cx: number, cy: number, pullSpeed: number, dt: number, gameMap: GameMap | null): boolean` — no-ops for `tier === 'boss'` or `aiState === 'windup' || aiState === 'dash'`; scales pull by `0.2` for `tier === 'miniboss'`; stops if distance `< 14`; moves ground enemies via `_move(dx, dy, gameMap)` (never clips into obstacles).
  - `Enemy.applySlow(slowFraction: number, duration: number): void` — scales `slowFraction` by `0.5` for `boss` (floor `0.65`), `0.7` for `miniboss` (floor `0.45`), `1.0` for `normal` (floor `0.30`).
  - `Projectile.knockback` (number, defaults to `70`, overridable via `reset({ knockback })`).

- [ ] **Step 1: Add failing tests in `tests/entities.test.js`**

Append 3 focused tests to `tests/entities.test.js`:
```js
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
```

- [ ] **Step 2: Run entities test to verify new tests fail**

Run: `node tests/run_tests.mjs entities`
Expected: FAIL (`applyRoot is not a function`, etc.).

- [ ] **Step 3: Implement CC primitives & boss raycast fix in `src/entities/Enemy.js` and `knockback` in `src/entities/Projectile.js`**

- In `src/entities/Enemy.js`:
  - Add `this.rootTimer = 0` in `constructor()`, `clear()`, and `reset()`.
  - Update `applySlow(slowFraction, duration)` with tier multipliers (`boss: 0.5, floor 0.65`; `miniboss: 0.7, floor 0.45`; `normal: 1.0, floor 0.30`).
  - Add `applyRoot(duration)` and `applyPull(cx, cy, pullSpeed, dt, gameMap)` per Interfaces above.
  - In `update(dt, player, gameMap, spawnEnemyProjectile)`: decrement `rootTimer`; when `rootTimer > 0`, zero `knockVx`/`knockVy` and pass `effSpeed = 0` (for `ranged`, allow shooting without moving; for `chase`/`charger`, skip movement and charger windup/dash).
  - In `_updateBoss`: replace `raycastTallObstacle` with `raycastGroundObstacle` on dash windup.
- In `src/entities/Projectile.js`: add `this.knockback = 70` in `constructor()` and `this.knockback = opts.knockback ?? 70` in `reset(opts)`.

- [ ] **Step 4: Run entities test to verify it passes**

Run: `node tests/run_tests.mjs entities`
Expected: `PASS (7/7) [suite=entities]`

- [ ] **Step 5: Commit**

```bash
git add src/entities/Enemy.js src/entities/Projectile.js tests/entities.test.js
git commit -m "feat: add enemy root/pull CC, boss resistances, and projectile knockback"
```

---

### Task 3: Player Level-Up Heal & 4 Reworked Active Skills (`Player.js`)

**Files:**
- Modify: `src/entities/Player.js`
- Test: `tests/entities.test.js`

**Interfaces:**
- Consumes: `CHARACTERS` (`src/config/characters.js`).
- Produces:
  - `Player.gainExp(amount: number): number` — heals `Math.round(this.maxHp * 0.12)` per level gained when `this.hp > 0` (never resurrects a dead player); also records `this.lastLevelHeal` (number) so `GameEngine` can display floating `+HP` text if desired.
  - `Player.triggerActiveSkill(gameMap, nearestEnemy, callbacks)` returns `boolean` and invokes:
    - `gunner`: sets `invulnTimer = Math.max(invulnTimer, skill.invulnDuration)` (no dash!), invokes `callbacks.onShockwave(x, y, radius, damage, knockback, slowFactor, slowDuration)`, and spawns `skill.burstCount` (`9`) `heavy_bullet` projectiles with `pierce: 1`, `knockback: skill.burstKnockback` (`220`) via `callbacks.spawnProjectile(...)`.
    - `mage`: no blink! Computes target `(tx, ty)` from `nearestEnemy` (within `skill.castRange`) or `player + facing * skill.fallbackDist` clamped to `[60, map.width - 60]` / `[60, map.height - 60]`, invokes `callbacks.onGravityWell(tx, ty, skill, this.effectiveDamage)`.
    - `crossbowman`: no dash! Applies `speedBoostTimer = skill.speedBoostDuration` & `speedBoostMult = skill.speedBoostMult`, computes clamped target `(tx, ty)` (same rule using `skill.castRange`/`fallbackDist`), invokes `callbacks.onPinningVolley(tx, ty, skill, this.effectiveDamage)`.
    - `warrior`: dashes forward (`dashSpeed`, `dashDuration`), grants `tempShieldTimer = skill.shieldDuration` (`2.0s`), invokes `callbacks.onWhirlwindCharge(skill, this.effectiveDamage, this.meleeRangeBonus)`.

- [ ] **Step 1: Update `tests/entities.test.js` with failing tests for reworked `Player` skills & level-up heal**

Replace the obsolete `'Mage Space blink clamps cleanly outside solid obstacles and map bounds'` test with:
```js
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
  assert(wellPos.tx >= 60 && wellPos.ty >= 60, 'gravity well fallback clamped inside arena');

  // Crossbowman near far corner: no dash, speed boost, pinning volley clamped
  const hunter = new Player('crossbowman', 2360, 2360);
  hunter.facingX = 1; hunter.facingY = 1;
  let rainPos = null;
  hunter.triggerActiveSkill(map, null, {
    onPinningVolley: (tx, ty) => { rainPos = { tx, ty }; }
  });
  assertEqual(hunter.dashTimer, 0, 'crossbowman does not dash');
  assert(hunter.speedBoostTimer >= 1.8 && hunter.speedBoostMult >= 1.4, 'kite speed boost applied');
  assert(rainPos.tx <= map.width - 60 && rainPos.ty <= map.height - 60, 'arrow rain fallback clamped inside arena');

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
```

- [ ] **Step 2: Run entities test to verify it fails**

Run: `node tests/run_tests.mjs entities`
Expected: FAIL on old Gunner dash / Mage blink / missing level-up heal.

- [ ] **Step 3: Implement level-up heal and reworked `triggerActiveSkill` in `src/entities/Player.js`**

- In `gainExp(amount)`: accumulate `levelsGained`; if `levelsGained > 0 && this.hp > 0`, heal `Math.round(this.maxHp * 0.12) * levelsGained` (capped at `this.maxHp`) and store the actual healed delta in `this.lastLevelHeal` (otherwise `0`).
- In `triggerActiveSkill(gameMap, nearestEnemy, callbacks)`: implement the 4 branches per Interfaces above using a small internal helper to clamp fallback target `(tx, ty)` to `[60, mapW - 60]` / `[60, mapH - 60]`.

- [ ] **Step 4: Run entities test to verify it passes**

Run: `node tests/run_tests.mjs entities`
Expected: `PASS (8/8) [suite=entities]`

- [ ] **Step 5: Commit**

```bash
git add src/entities/Player.js tests/entities.test.js
git commit -m "feat: add level-up heal and rework active skill dispatch for all 4 heroes"
```

---

### Task 4: CombatSystem, SkillSystem Zones/Pulses & Boss-Phase WaveDirector

**Files:**
- Modify: `src/systems/CombatSystem.js`
- Modify: `src/systems/SkillSystem.js`
- Modify: `src/systems/WaveDirector.js`
- Test: `tests/systems.test.js`

**Interfaces:**
- Consumes: `Enemy.applyRoot`, `Enemy.applyPull`, `Projectile.knockback` (Task 2); `BOSS_ESCORT_WAVE`, `CHARACTERS.*.activeSkill` (Task 1).
- Produces:
  - `CombatSystem.triggerShockwave(x, y, radius, damage, knockback, slowFactor, slowDuration): void` — damages, knocks radially outward, applies slow, emits `{ kind: 'shockwave', x, y, radius, life: 0.38, color: '#38bdf8' }`, shakes camera, plays `'shockwave'`.
  - `CombatSystem.triggerWhirlwind(x, y, radius, damage, knockback = 340, pulseIndex = 0): void` — damages & knocks back enemies, emits `{ kind: 'whirlwind_fire', x, y, radius, pulseIndex, life: 0.34, color: '#fb923c' }`, spawns ember particles, shakes camera, plays `'whirlwind'`.
  - `SkillSystem.addGravityWell(x, y, skillCfg, baseDamage): void`
  - `SkillSystem.addPinningVolley(x, y, skillCfg, baseDamage): void` — immediately applies opening root (`skillCfg.rootDuration`) & opening hit (`baseDamage * skillCfg.initialDamageMult`), emits initial VFX + plays `'arrow_rain'`, then ticks damage & `slowFactor` every `tickInterval`.
  - `SkillSystem.triggerWhirlwindCharge(skillCfg, baseDamage, meleeRangeBonus): void` — fires pulse 1 immediately via `combat.triggerWhirlwind(...)` and queues pulse 2 in `this.pendingWhirlwinds` after `skillCfg.pulse2Delay` (skipped if `player.hp <= 0`).
  - `SkillSystem.getRenderState()` returns `{ orbs, activeZones, gravityWells, frostAura }`.
  - `WaveDirector._countNormalEnemies(): number` and Boss-escort throttling (`BOSS_ESCORT_WAVE`) + `hpScale = 1, dmgScale = 1` for `mini_boss`/`final_boss`.

- [ ] **Step 1: Add failing tests in `tests/systems.test.js`**

Append 4 tests to `tests/systems.test.js`:
```js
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
});
```

- [ ] **Step 2: Run systems test to verify new tests fail**

Run: `node tests/run_tests.mjs systems`
Expected: FAIL (`triggerShockwave is not a function`, etc.).

- [ ] **Step 3: Implement updates in `src/systems/CombatSystem.js`, `src/systems/SkillSystem.js`, and `src/systems/WaveDirector.js`**

- In `src/systems/CombatSystem.js`:
  - Replace hardcoded `70` on projectile hit with `proj.knockback` (line ~310).
  - Update potion drop chance to `0.05` and value to `35`.
  - Add `triggerShockwave(x, y, radius, damage, knockback, slowFactor, slowDuration)` and update `triggerWhirlwind(x, y, radius, damage, knockback = 340, pulseIndex = 0)` per Interfaces; remove obsolete `triggerBlinkNova`.
- In `src/systems/SkillSystem.js`:
  - Add `this.gravityWells = []` and `this.pendingWhirlwinds = []` (both cleared in `reset()`).
  - Implement `addGravityWell` (pushes zone + plays `'gravity_well'` audio), `addPinningVolley`, and `triggerWhirlwindCharge` per Interfaces.
  - Update `update(dt)`: tick `gravityWells` (pull in `pullRadius`, slow, damage on `tickInterval`, detonate on `life <= 0` with `gravity_detonate` VFX + `'gravity_explode'` audio + camera shake), tick `arrowRainZones` (damage + `applySlow` + `arrow_rain_pin` VFX), and tick `pendingWhirlwinds` (skip if `player.hp <= 0`).
  - Include `gravityWells: this.gravityWells` in `getRenderState()`.
- In `src/systems/WaveDirector.js`:
  - Import `BOSS_ESCORT_WAVE` from `../config/enemies.js`.
  - In `_spawnEnemy(typeId)`: pass `hpScale = isBoss ? 1 : (1 + (this.elapsed / MATCH_DURATION) * 0.90)` and `dmgScale = isBoss ? 1 : (1 + (this.elapsed / MATCH_DURATION) * 0.45)`.
  - Add `_countNormalEnemies()` scanning `enemies.items[0..activeCount-1]` for `tier === 'normal'`.
  - In `update(dt)`: when `this.finalBossSpawned && this.finalBossRef && this.finalBossRef.active`, use `BOSS_ESCORT_WAVE` and skip spawning whenever `_countNormalEnemies() >= BOSS_ESCORT_WAVE.maxNormalEnemies`.

- [ ] **Step 4: Run systems test to verify it passes**

Run: `node tests/run_tests.mjs systems`
Expected: `PASS (9/9) [suite=systems]`

- [ ] **Step 5: Commit**

```bash
git add src/systems/CombatSystem.js src/systems/SkillSystem.js src/systems/WaveDirector.js tests/systems.test.js
git commit -m "feat: implement reworked skill systems and boss-phase wave throttling"
```

---

### Task 5: Engine Wiring, Layered VFX, Root/Shield Rendering & Distinct Procedural SFX

**Files:**
- Modify: `src/core/GameEngine.js`
- Modify: `src/rendering/VfxRenderer.js`
- Modify: `src/rendering/Renderer.js`
- Modify: `src/audio/SoundManager.js`
- Test: `tests/rendering_audio.test.js`
- Test: `tests/integration.test.js`

**Interfaces:**
- Consumes: Task 3 (`Player.triggerActiveSkill` callbacks & `Player.lastLevelHeal`) and Task 4 (`CombatSystem.triggerShockwave`, `SkillSystem.addGravityWell`, `SkillSystem.addPinningVolley`, `SkillSystem.triggerWhirlwindCharge`, `SkillSystem.getRenderState().gravityWells`).
- Produces:
  - `GameEngine.step()` Space handler wired to all 4 new active skills + `+HP` floating text when level-up heal occurs; `returnToCharacterSelect()` / `startRun()` cleanly resets `skills`.
  - `VfxRenderer` handles ground layer `gravityWells` + upgraded `arrowRainZones`, and overlay layer `shockwave`, `gravity_detonate`, `arrow_rain_pin`, `whirlwind_fire` (cap `maxEffects = 128`).
  - `Renderer` draws emerald snare ring under enemies with `e.rootTimer > 0`, thicker glowing streak for `heavy_bullet`, and enhanced radiant shield ring for Warrior (`tempShieldTimer > 0`).
  - `SoundManager.play()` supports `'shockwave'`, `'gravity_well'`, `'gravity_explode'`, `'arrow_rain'`, `'whirlwind'`.

- [ ] **Step 1: Add failing tests in `tests/rendering_audio.test.js` and `tests/integration.test.js`**

- In `tests/rendering_audio.test.js`: emit `'shockwave'`, `'gravity_detonate'`, `'arrow_rain_pin'`, `'whirlwind_fire'` into `vfx`, pass a `gravityWells` zone & an `activeZones` entry in `skillRenderState`, set `e.rootTimer = 0.5`, spawn a `heavy_bullet` projectile, call `renderer.render(...)`, and exercise `sound.play()` for `'shockwave'`, `'gravity_well'`, `'gravity_explode'`, `'arrow_rain'`, `'whirlwind'` (assert no throws and `vfx.effects.length > 0`).
- In `tests/integration.test.js`: add test:
```js
test('all 4 reworked Space active skills run end-to-end via GameEngine and clear cleanly on restart', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000; canvas.height = 700;
  const ui = makeStubUI();
  const engine = new GameEngine(canvas, ui, new SoundManager());
  engine.init();

  for (const classId of ['gunner', 'mage', 'crossbowman', 'warrior']) {
    engine.startRun(classId);
    for (let i = 0; i < 35; i++) engine.step(0.05);
    assertEqual(engine.state, 'Playing');
    const e = engine.enemies.acquire();
    e.reset('zombie', engine.player.x + 110, engine.player.y, 1, 1);
    engine.input.onKeyDown('Space');
    engine.step(0.05);
    assert(engine.player.activeCooldown > 0, `${classId} Space cast entered cooldown`);
    if (classId === 'mage') assertEqual(engine.skills.gravityWells.length, 1, 'mage spawned gravity well');
    if (classId === 'crossbowman') assertEqual(engine.skills.arrowRainZones.length, 1, 'crossbowman spawned pinning volley');
    if (classId === 'warrior') assertEqual(engine.skills.pendingWhirlwinds.length, 1, 'warrior queued pulse 2');
    engine.render();
  }

  // Restart clears all active skill zones and delayed pulses
  engine.startRun('gunner');
  assertEqual(engine.skills.gravityWells.length, 0);
  assertEqual(engine.skills.arrowRainZones.length, 0);
  assertEqual(engine.skills.pendingWhirlwinds.length, 0);
  engine.destroy();
});
```

- [ ] **Step 2: Run rendering_audio and integration tests to verify failure**

Run: `node tests/run_tests.mjs integration`
Expected: FAIL (`mage spawned gravity well` / `warrior queued pulse 2` fail before wiring).

- [ ] **Step 3: Wire `GameEngine.js` and implement VFX/Renderer/SFX in `VfxRenderer.js`, `Renderer.js`, `SoundManager.js`**

- In `src/core/GameEngine.js`:
  - Update the `Space` block in `step(rawDt)` to pass `onShockwave`, `onGravityWell`, `onPinningVolley`, `onWhirlwindCharge`, and `spawnProjectile` into `player.triggerActiveSkill(...)` (with `queryNearest(x, y, 540, (e) => e.active)`).
  - In `grantPlayerExp` / `CombatSystem` EXP collection (or a small helper `onLevelUpHeal`), emit green `+HP` floating text when `player.lastLevelHeal > 0` and reset `player.lastLevelHeal = 0`.
  - In `returnToCharacterSelect()`: call `if (this.skills) this.skills.reset();`.
- In `src/rendering/VfxRenderer.js`:
  - Bump default `maxEffects = 128`.
  - In `drawGroundLayer`: render `skillRenderState.gravityWells` (outer pulsing violet ring, 2 counter-rotating dashed arcane rune rings, inward spiral light streaks, glowing core) and upgraded `skillRenderState.activeZones` (emerald targeting crosshair + pulsing outer ring + inner glow).
  - In `drawOverlayLayer`: render `shockwave` (3 concentric expanding cyan/gold rings + radial electric arcs), `gravity_detonate` (collapsing core flash + expanding magenta/white shockwave), `arrow_rain_pin` (11 dense diagonal luminous emerald arrows + ground impact spark rings), and `whirlwind_fire` (2 staggered rotating flame-gold blade arcs + bright white core streak).
- In `src/rendering/Renderer.js`:
  - In `_drawEnemy`: when `e.rootTimer > 0`, draw a glowing emerald snare ring + cross-ticks beneath the enemy.
  - In `_drawProjectile`: draw `heavy_bullet` with a wider luminous cyan/gold trail and brighter core.
  - In `_drawPlayer`: enhance Warrior's `tempShieldTimer > 0` ring with dual rotating golden barrier arcs.
- In `src/audio/SoundManager.js`: add procedural synth patterns for `'shockwave'`, `'gravity_well'`, `'gravity_explode'`, `'arrow_rain'`, and `'whirlwind'`.

- [ ] **Step 4: Run rendering_audio and integration tests to verify they pass**

Run: `node tests/run_tests.mjs rendering_audio` and `node tests/run_tests.mjs integration`
Expected: Both `PASS`.

- [ ] **Step 5: Commit**

```bash
git add src/core/GameEngine.js src/rendering/VfxRenderer.js src/rendering/Renderer.js src/audio/SoundManager.js tests/rendering_audio.test.js tests/integration.test.js
git commit -m "feat: wire reworked active skills with layered VFX and procedural SFX"
```

---

### Task 6: Full Suite Verification, Performance Stress Check & Documentation Sync

**Files:**
- Modify: `README.md`
- Modify: `GEMINI.md`

**Interfaces:**
- Consumes: All completed changes from Tasks 1–5.
- Produces: Synchronized user & AI project docs and verified green full suite (`all`, including `perf`).

- [ ] **Step 1: Update `README.md` and `GEMINI.md`**

- Sync the 4 character base stats & reworked `Space` active skill names/descriptions in `README.md`.
- Note level-up healing (`+12% maxHp`), boss-escort wave pacing, and `node tests/run_tests.mjs all` alongside `python tests/run_tests.py all` in both `README.md` and `GEMINI.md` (and remove the old `final_boss` raycast caveat from `GEMINI.md` since Task 2 fixed it).

- [ ] **Step 2: Run full automated test suite (including 250-enemy stress test)**

Run: `node tests/run_tests.mjs all`
Expected: `PASS (N/N) [suite=all]` with `0` failures and `perf` average frame time `< 40ms`.

- [ ] **Step 3: Commit docs and verify clean git status**

```bash
git add README.md GEMINI.md docs/superpowers/specs/2026-12-08-ranged-skills-vfx-balance-design.md docs/superpowers/plans/2026-12-08-ranged-skills-vfx-balance.md
git commit -m "docs: sync reworked character skills, balance, and Node test runner"
git status --short
```
Expected: Clean working tree.
