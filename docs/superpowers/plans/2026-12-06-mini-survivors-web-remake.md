# Mini-Survivors (Web Edition) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Mini-Survivors from scratch as a polished, 60 FPS zero-install Web game (HTML5 Canvas 2D + CSS + native ES Modules + Web Audio API) featuring 4 animated classes with active `Space` skills, 6 roguelike visual secondary skills, 3 large random scrollable maps with 2-layer obstacles, 4 enemy archetypes + Mini-Boss + Final Boss, and a comprehensive Vietnamese `README.md`.

**Architecture:** Clean modular ES-module engine running directly in modern browsers via a lightweight Python 3.12 local HTTP server (`run-game.bat`) and compatible with static web hosting. Performance under heavy bullet-heaven swarms relies on fixed-capacity `ObjectPool` instances (zero per-frame GC churn), a bucket-reusing `SpatialGrid` (`cellSize = 96px`) for `O(n)` collision & targeting, `4×4` chunked `OffscreenCanvas` map baking (`600×600px` chunks), pre-baked multi-frame sprite sheets with pre-baked white hit-flash variants, camera frustum culling, and dirty-checked DOM HUD updates.

**Tech Stack:** HTML5 Canvas 2D, `OffscreenCanvas`, CSS3, Vanilla JavaScript (ES2022 Modules + JSDoc), Web Audio API, Python 3.12 (`http.server` launcher & headless Edge/Chrome test runner).

**Spec:** [docs/superpowers/specs/2026-12-06-mini-survivors-web-remake-design.md](../specs/2026-12-06-mini-survivors-web-remake-design.md)

## Global Constraints

- Zero Node.js / npm / external build steps; must run via Python 3.12 (`run-game.bat`) and standard browser ES Modules.
- 100% offline: no external CDN fonts, icons, audio files, or JS libraries; Vietnamese UI uses `'Segoe UI', system-ui, -apple-system, sans-serif`.
- Delete all legacy C# / build / outdated doc files (`*.cs`, `mini-survivors.csproj`, `bin/`, `obj/`, `README_VI.md`, `STEPS.md`).
- World dimensions: `2400×2400 px`, tile `48×48 px` (`50×50` tiles), `4×4` baked chunks (`600×600 px`), central safe spawn radius `260 px`.
- Random map only: players choose only their character; map is rolled randomly at run start (never repeating the immediately previous map on retry).
- Pool capacities: Enemies `250`, Projectiles `400`, Particles `500`, Gems/Pickups `300`, Floating Damage Texts `120`; `SpatialGrid` cell size `96 px`.
- Frame safety: clamp `dt <= 0.05s`; cap `devicePixelRatio <= 2`.
- 2-layer obstacles: `tall` blocks ground movement + linear projectiles + Charger/Boss dashes (raycast-clamped red telegraph) while Bats & aerial/magic skills pass over; `low` (Map 3 lava pools) blocks ground movement only while projectiles & Bats pass over.
- 4 character classes (`gunner`, `warrior`, `mage`, `crossbowman`), 6 secondary skills (max Lv.5, max 4 equipped simultaneously), armor cap `65%`, 3-minute (`180s`) survival run (Mini-Boss at `90s`, Final Boss at `150s`, Victory on `180s` survival or early Final Boss defeat).

## Review Focus

- **Tab-switch `dt` spike (`dt = 5.0s`):** Clamping `dt <= 0.05s` prevents enemies/projectiles from tunneling through obstacles or draining player HP in one frame (pinned in Task 8 `tests/integration.test.js`).
- **Mage `Space` Blink toward walls/lava/edges:** Blink must clamp to the farthest unobstructed ground position so the player can never get trapped inside an obstacle or outside `[0, 2400]` (pinned in Task 5 `tests/entities.test.js`).
- **Multi-level EXP burst (e.g. Mini-Boss chest + nearby gems in one frame):** Level-up triggers must preserve surplus EXP and queue subsequent level-up modals cleanly without losing cards or stalling state transitions (pinned in Task 8 `tests/integration.test.js`).
- **Retry / restart state hygiene & non-repeating random map:** Restarting after GameOver/Victory must reset every pool, timer, Boss HUD, and skill state cleanly and roll a different map from the immediately previous run (pinned in Task 3 `tests/config.test.js` & Task 8 `tests/integration.test.js`).
- **Pool saturation at 250 enemies / 300 gems / 500 particles:** Reaching pool capacity must recycle particles/texts gracefully and merge distant EXP gems without losing total EXP or throwing exceptions (pinned in Task 5 `tests/entities.test.js` & Task 9 `tests/perf.test.js`).

---

## File Map

| File | Responsibility |
|---|---|
| `index.html` | Application shell, Canvas mount, Vietnamese UI overlays (Character Select, Map Reveal, HUD, LevelUp, Pause, End) |
| `styles/main.css` | Dark gothic-fantasy UI styling, responsive layout, GPU-friendly transitions |
| `run-game.bat` | One-click Windows launcher using Python 3.12 `http.server` and opening default browser |
| `.gitignore` | Ignores temp/cache/IDE files |
| `README.md` | Full Vietnamese documentation of gameplay, controls, characters, skills, maps, enemies, architecture, and running/testing |
| `src/main.js` | Entry point wiring `GameEngine`, `UIManager`, `SoundManager`, and `requestAnimationFrame` |
| `src/core/ObjectPool.js` | Fixed-capacity object pool with `acquire`, `release`, `recycleOldest`, zero-GC iteration |
| `src/core/SpatialGrid.js` | Uniform `96px` spatial hash grid with bucket reuse for `O(n)` queries |
| `src/core/InputManager.js` | Keyboard (`WASD`/Arrows, `Space`, `P`/`Esc`, `M`, `1–4`) & mouse state with normalized movement vector |
| `src/core/GameEngine.js` | Fixed/clamped-timestep orchestration, game state machine, run stats, `localStorage` best record |
| `src/config/characters.js` | 4 character classes (`gunner`, `warrior`, `mage`, `crossbowman`) stats, weapons, active skills |
| `src/config/skills.js` | 6 secondary skills (Lv.1–5 scaling) & 7 core weapon/stat upgrades |
| `src/config/maps.js` | 3 biomes (`moonlit_forest`, `ancient_ruins`, `volcanic_wasteland`), palettes, obstacle rules, `pickRandomMapId` |
| `src/config/enemies.js` | 4 regular enemies, Mini-Boss, Final Boss configs & wave schedule |
| `src/world/GameMap.js` | Seeded map generation, 2-layer collision (`tall`/`low`), slide resolution, LOS, raycast, `4×4` `OffscreenCanvas` chunk baking |
| `src/world/Camera.js` | Smooth follow, edge clamping, screen shake, DPR cap, frustum & chunk culling |
| `src/entities/Player.js` | Player stats, movement, primary attack timing, 4 active `Space` skills, animation state |
| `src/entities/Enemy.js` | Pooled enemy entity, 4 archetype AIs, Mini-Boss & Final Boss telegraphed attack state machine |
| `src/entities/Projectile.js` | Pooled linear/piercing/AoE/homing/boomerang/enemy projectiles |
| `src/entities/ExperienceGem.js` | Pooled tiered EXP gems, HP potions, Mini-Boss chest, magnet pull, distant-gem merge |
| `src/entities/Particle.js` | Pooled visual particles & floating damage numbers |
| `src/systems/CombatSystem.js` | SpatialGrid LOS-first auto-aim, Warrior cleave, collisions, knockback, hit-flash, drops |
| `src/systems/SkillSystem.js` | Execution & VFX descriptors for all 6 secondary skills + frost slow |
| `src/systems/WaveDirector.js` | 180s wave pacing, spawn positioning, Mini-Boss (`90s`) & Final Boss (`150s`), victory triggers |
| `src/systems/PowerUpSystem.js` | Unique 3-card roguelike roll respecting 4-skill slot cap, Lv.5 cap, 65% armor cap |
| `src/rendering/SpriteBaker.js` | Procedural multi-frame pixel/stylized sprite sheets + hit-flash variants baked once on `OffscreenCanvas` |
| `src/rendering/VfxRenderer.js` | Slash arcs, lightning chains, fire/frost rings, arrow rain, blink nova, boss telegraphs, damage numbers |
| `src/rendering/Renderer.js` | Layered Canvas 2D renderer (baked chunks, shadows, Y-sorted culled entities, ambient particles, vignette, minimap) |
| `src/audio/SoundManager.js` | Procedural Web Audio API SFX synthesizer + mute toggle |
| `src/ui/UIManager.js` | Dirty-checked DOM HUD, animated character select cards, map reveal banner, modals |
| `tests/run_tests.py` | Ephemeral Python HTTP server + headless Edge/Chrome DOM test runner |
| `tests/runner.html`, `tests/harness.js` | Browser ES-module test runner writing JSON report to `#test-result` |

---

### Task 1: Legacy Cleanup, Project Scaffolding & Headless Test Harness

**Files:**
- Delete: `Boss.cs`, `CharacterClass.cs`, `CharacterClassType.cs`, `Enemy.cs`, `Entity.cs`, `ExperienceGem.cs`, `GameState.cs`, `Map.cs`, `Player.cs`, `PowerUp.cs`, `PowerUpManager.cs`, `Program.cs`, `Projectile.cs`, `mini-survivors.csproj`, `README_VI.md`, `STEPS.md`, `bin/`, `obj/`
- Create: `.gitignore`, `run-game.bat`, `tests/run_tests.py`, `tests/runner.html`, `tests/harness.js`, `tests/smoke.test.js`

**Interfaces:**
- Consumes: Python 3.12 (`http.server`), Microsoft Edge or Google Chrome (`--headless=new --dump-dom`).
- Produces:
  - `tests/harness.js`: exports `test(name, fn)`, `assert(cond, msg)`, `assertEqual(actual, expected, msg)`, `assertClose(actual, expected, eps, msg)`, `runAllTests()` returning `Promise<{ passed: number, failed: number, failures: Array<{ name: string, error: string }> }>`.
  - `tests/run_tests.py`: CLI `python tests/run_tests.py <suite|all>` exits `0` on full pass, `1` on any failure, printing failing test names & errors.

- [ ] **Step 1: Delete legacy C# files, build artifacts, and outdated docs**

Remove all `*.cs`, `mini-survivors.csproj`, `README_VI.md`, `STEPS.md`, `bin/`, and `obj/` from workspace root (keep `docs/`). Create `.gitignore` ignoring `__pycache__/`, `*.pyc`, `.DS_Store`, `Thumbs.db`, `.vscode/`, `.superpowers/`.

- [ ] **Step 2: Write `tests/smoke.test.js` (failing test before harness exists)**

```js
import { test, assertEqual } from './harness.js';

test('smoke: harness runs async tests and OffscreenCanvas is available', async () => {
  const oc = new OffscreenCanvas(32, 32);
  assertEqual(oc.width, 32, 'OffscreenCanvas width');
  assertEqual(typeof oc.getContext('2d'), 'object', '2d context available');
});
```

- [ ] **Step 3: Implement `tests/harness.js`, `tests/runner.html`, and `tests/run_tests.py`**

- `tests/harness.js`: Collects registered `test(name, fn)` callbacks, runs sequentially with `try/catch`, writes JSON result to `<script id="test-result" type="application/json">` in `tests/runner.html`.
- `tests/runner.html`: Reads `?suite=<name>` query param, maps suite names (`smoke`, `core`, `config`, `world`, `entities`, `systems`, `rendering_audio`, `integration`, `perf`, or `all`) to dynamic `import('./<name>.test.js')`, invokes `runAllTests()`, sets `document.body.dataset.testsDone = 'true'`.
- `tests/run_tests.py`: Starts `ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)` serving repo root on an ephemeral port in a daemon thread, detects Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`) or Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`), runs `--headless=new --disable-gpu --virtual-time-budget=15000 --dump-dom http://127.0.0.1:<port>/tests/runner.html?suite=<suite>`, parses `<script id="test-result">`, shuts down server, prints summary and exits `0`/`1`.

- [ ] **Step 4: Write `run-game.bat`**

Launches `python -m http.server 8080` in repo root (checking `python --version` first with clear Vietnamese error if missing) and opens `http://localhost:8080/index.html` in the user's default browser.

- [ ] **Step 5: Run smoke test to verify test harness passes**

Run: `python tests/run_tests.py smoke`
Expected: `PASS (1/1)` and exit code `0`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: remove legacy C# files and add web project scaffolding with headless test harness"
```

---

### Task 2: Core Performance Primitives (`ObjectPool`, `SpatialGrid`, `InputManager`)

**Files:**
- Create: `src/core/ObjectPool.js`, `src/core/SpatialGrid.js`, `src/core/InputManager.js`
- Test: `tests/core.test.js`

**Interfaces:**
- Consumes: none.
- Produces:
  - `ObjectPool(capacity, factoryFn, resetFn)`: `.capacity`, `.activeCount`, `.items` (internal pre-allocated array), `.acquire()`, `.acquireOrRecycleOldest()`, `.release(item)`, `.releaseAt(activeIndex)`, `.forEachActive(callback)`, `.clear()`.
  - `SpatialGrid(worldWidth, worldHeight, cellSize = 96)`: `.clear()`, `.insert(entity, x, y, radius = 0)`, `.queryCircle(x, y, radius, outArray)`, `.queryNearest(x, y, maxRadius, predicateFn)`.
  - `InputManager()`: `.attach(targetWindow)`, `.detach()`, `.keys` (`Set`), `.getMoveVector(outVec)`, `.consumeKeyPress(code)`, `.isKeyDown(code)`, `.clear()`.

- [ ] **Step 1: Write failing tests in `tests/core.test.js`**

```js
import { test, assert, assertEqual, assertClose } from './harness.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { SpatialGrid } from '../src/core/SpatialGrid.js';
import { InputManager } from '../src/core/InputManager.js';

test('ObjectPool pre-allocates, acquires, releases, and recycles oldest at capacity', () => {
  let created = 0;
  const pool = new ObjectPool(3, () => ({ id: ++created, active: false, seq: 0 }), (o) => { o.seq = 0; });
  assertEqual(created, 3, 'pre-allocated exactly capacity items');
  const a = pool.acquire(); a.seq = 1;
  const b = pool.acquire(); b.seq = 2;
  const c = pool.acquire(); c.seq = 3;
  assertEqual(pool.activeCount, 3);
  assertEqual(pool.acquire(), null, 'acquire returns null when full');
  const recycled = pool.acquireOrRecycleOldest();
  assert(recycled === a, 'recycles oldest active object');
  assertEqual(pool.activeCount, 3);
  assertEqual(created, 3, 'zero new allocations');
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py core`
Expected: FAIL (modules do not exist).

- [ ] **Step 3: Implement `ObjectPool`, `SpatialGrid`, and `InputManager`**

- `src/core/ObjectPool.js`: Keep a dense active prefix (`activeList`) plus a free stack (`freeList`) or ring-order tracking so `acquire()`, `release()` (swap-remove in O(1)), and `acquireOrRecycleOldest()` (tracks insertion stamp/order) do zero allocations during gameplay.
- `src/core/SpatialGrid.js`: Pre-allocate `cols * rows` bucket arrays (`cols = Math.ceil(2400 / 96) = 25`, `rows = 25`, 625 flat buckets); maintain `dirtyBuckets` list so `clear()` only resets `.length = 0` on touched buckets; use a monotonically increasing `queryStamp` property (`entity._gridStamp`) to deduplicate multi-cell entities in `queryCircle` without allocating a `Set`.
- `src/core/InputManager.js`: Track held keys (`Set`) and newly pressed keys (`Set`) ignoring `e.repeat`; support both `WASD` and `Arrow*` keys; expose `onKeyDown(code)` / `onKeyUp(code)` for deterministic unit testing and `attach(win)` / `detach()` for browser events (preventing page scroll on `Space` and Arrow keys).

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py core`
Expected: `PASS (3/3)`.

- [ ] **Step 5: Commit**

```bash
git add src/core/ObjectPool.js src/core/SpatialGrid.js src/core/InputManager.js tests/core.test.js
git commit -m "feat: add ObjectPool, SpatialGrid, and InputManager core primitives"
```

---

### Task 3: Game Configuration Catalogs (`characters`, `skills`, `maps`, `enemies`)

**Files:**
- Create: `src/config/characters.js`, `src/config/skills.js`, `src/config/maps.js`, `src/config/enemies.js`
- Test: `tests/config.test.js`

**Interfaces:**
- Consumes: none.
- Produces:
  - `src/config/characters.js`: `CHARACTER_LIST` (ordered 4 classes), `CHARACTERS` map (`gunner`, `warrior`, `mage`, `crossbowman`), `getCharacterConfig(id)`.
  - `src/config/skills.js`: `MAX_SECONDARY_SLOTS = 4`, `MAX_SKILL_LEVEL = 5`, `MAX_ARMOR = 0.65`, `SECONDARY_SKILLS` (6 items), `CORE_UPGRADES` (7 items), `getSecondarySkillConfig(id)`.
  - `src/config/maps.js`: `WORLD_SIZE = 2400`, `TILE_SIZE = 48`, `CHUNK_COUNT = 4`, `CHUNK_SIZE = 600`, `SAFE_SPAWN_RADIUS = 260`, `MAPS` (`moonlit_forest`, `ancient_ruins`, `volcanic_wasteland`), `MAP_IDS`, `pickRandomMapId(lastMapId, rng = Math.random)`.
  - `src/config/enemies.js`: `MATCH_DURATION = 180`, `MINI_BOSS_TIME = 90`, `FINAL_BOSS_TIME = 150`, `ENEMY_TYPES` (`bat`, `zombie`, `acolyte`, `charger`, `mini_boss`, `final_boss`), `WAVE_PHASES`.

- [ ] **Step 1: Write failing tests in `tests/config.test.js`**

```js
import { test, assert, assertEqual } from './harness.js';
import { CHARACTER_LIST, CHARACTERS } from '../src/config/characters.js';
import { SECONDARY_SKILLS, CORE_UPGRADES, MAX_SECONDARY_SLOTS, MAX_SKILL_LEVEL, MAX_ARMOR } from '../src/config/skills.js';
import { MAPS, MAP_IDS, WORLD_SIZE, CHUNK_SIZE, SAFE_SPAWN_RADIUS, pickRandomMapId } from '../src/config/maps.js';
import { ENEMY_TYPES, MATCH_DURATION, MINI_BOSS_TIME, FINAL_BOSS_TIME } from '../src/config/enemies.js';

test('4 character classes match spec stats and active skill cooldowns', () => {
  assertEqual(CHARACTER_LIST.length, 4);
  assertEqual(CHARACTERS.gunner.maxHp, 110);
  assertEqual(CHARACTERS.gunner.activeSkill.cooldown, 6);
  assertEqual(CHARACTERS.warrior.maxHp, 150);
  assertEqual(CHARACTERS.warrior.armor, 0.15);
  assertEqual(CHARACTERS.warrior.activeSkill.cooldown, 7);
  assertEqual(CHARACTERS.mage.maxHp, 90);
  assertEqual(CHARACTERS.mage.activeSkill.cooldown, 8);
  assertEqual(CHARACTERS.crossbowman.speed, 265);
  assertEqual(CHARACTERS.crossbowman.activeSkill.cooldown, 6.5);
});

test('skill catalog defines 6 secondary skills, 7 core upgrades, and caps', () => {
  assertEqual(Object.keys(SECONDARY_SKILLS).length, 6);
  assertEqual(CORE_UPGRADES.length, 7);
  assertEqual(MAX_SECONDARY_SLOTS, 4);
  assertEqual(MAX_SKILL_LEVEL, 5);
  assertEqual(MAX_ARMOR, 0.65);
});

test('map configs cover 3 biomes, lava is low obstacle, and random picker never repeats immediately', () => {
  assertEqual(MAP_IDS.length, 3);
  assertEqual(WORLD_SIZE, 2400);
  assertEqual(CHUNK_SIZE, 600);
  assertEqual(SAFE_SPAWN_RADIUS, 260);
  assert(MAPS.volcanic_wasteland.obstacleTypes.some((o) => o.kind === 'lava_pool' && o.height === 'low'), 'lava pool has low height');
  for (const prev of MAP_IDS) {
    for (let i = 0; i < 30; i++) {
      const next = pickRandomMapId(prev);
      assert(next !== prev, `did not repeat ${prev}`);
    }
  }
});

test('enemy configs define 4 regular archetypes + mini_boss + final_boss and 180s milestones', () => {
  assertEqual(ENEMY_TYPES.bat.flying, true);
  assertEqual(ENEMY_TYPES.zombie.flying, false);
  assertEqual(ENEMY_TYPES.acolyte.behavior, 'ranged');
  assertEqual(ENEMY_TYPES.charger.behavior, 'charger');
  assertEqual(ENEMY_TYPES.mini_boss.tier, 'miniboss');
  assertEqual(ENEMY_TYPES.final_boss.tier, 'boss');
  assertEqual(MATCH_DURATION, 180);
  assertEqual(MINI_BOSS_TIME, 90);
  assertEqual(FINAL_BOSS_TIME, 150);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py config`
Expected: FAIL.

- [ ] **Step 3: Implement the 4 config modules**

Populate exact Vietnamese names, descriptions, color palettes, stat curves, Lv.1–5 secondary skill scaling tables, 3 biome obstacle blueprints (`tall` trees/rocks/pillars/walls/obsidian spires; `low` lava pools), and enemy/boss stat tables from Spec Sections 5.2–5.5.

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py config`
Expected: `PASS (4/4)`.

- [ ] **Step 5: Commit**

```bash
git add src/config/ tests/config.test.js
git commit -m "feat: add character, skill, map, and enemy configuration catalogs"
```

---

### Task 4: World System (`GameMap` with 2-Layer Obstacles & Raycast + `Camera`)

**Files:**
- Create: `src/world/GameMap.js`, `src/world/Camera.js`
- Test: `tests/world.test.js`

**Interfaces:**
- Consumes: `src/config/maps.js` (`MAPS`, `WORLD_SIZE`, `TILE_SIZE`, `CHUNK_COUNT`, `CHUNK_SIZE`, `SAFE_SPAWN_RADIUS`).
- Produces:
  - `GameMap(mapId, seed)`:
    - `.id`, `.config`, `.width`, `.height`, `.obstacles` (`Array<{ id, kind, shape: 'circle'|'rect', x, y, radius?, w?, h?, height: 'tall'|'low' }>`), `.chunks` (16 `OffscreenCanvas` after `bakeChunks()`).
    - `.isBlockedGround(x, y, radius)` -> `boolean` (checks world bounds + all `tall` and `low` obstacles).
    - `.isBlockedProjectile(x, y, radius)` -> `boolean` (checks `tall` obstacles only).
    - `.resolveGroundMovement(x, y, dx, dy, radius, outPos)` -> `outPos` (independent X/Y axis sliding + clamping inside map bounds).
    - `.hasLineOfSight(x1, y1, x2, y2)` -> `boolean` (segment vs `tall` obstacles only).
    - `.raycastTallObstacle(x, y, dirX, dirY, maxDist)` -> `number` (distance `[0, maxDist]` clamped to first `tall` obstacle or map border).
    - `.findNearestOpenGround(x, y, radius, outPos)` -> `outPos` (for safe teleport/blink clamping).
    - `.bakeChunks()` -> creates `4×4` `600×600` `OffscreenCanvas` static terrain tiles (ground textures, cracks, paths, rune circles, static shadows).
  - `Camera(viewportWidth, viewportHeight, worldWidth, worldHeight)`:
    - `.x`, `.y`, `.width`, `.height`, `.shakeOffsetX`, `.shakeOffsetY`.
    - `.resize(width, height, dpr)` (caps DPR `<= 2`).
    - `.follow(targetX, targetY, dt)`, `.snapTo(targetX, targetY)`, `.addShake(intensity)`.
    - `.isVisible(x, y, margin)` -> `boolean`.
    - `.getVisibleChunkRange()` -> `{ minCol, maxCol, minRow, maxRow }`.

- [ ] **Step 1: Write failing tests in `tests/world.test.js`**

```js
import { test, assert, assertEqual } from './harness.js';
import { GameMap } from '../src/world/GameMap.js';
import { Camera } from '../src/world/Camera.js';
import { WORLD_SIZE, SAFE_SPAWN_RADIUS } from '../src/config/maps.js';

test('GameMap keeps central 260px spawn plaza clear for all 3 biomes', () => {
  for (const id of ['moonlit_forest', 'ancient_ruins', 'volcanic_wasteland']) {
    const map = new GameMap(id, 42);
    assert(map.obstacles.length >= 12, `${id} generates meaningful obstacles`);
    assertEqual(map.isBlockedGround(WORLD_SIZE / 2, WORLD_SIZE / 2, SAFE_SPAWN_RADIUS - 10), false, `${id} center clear`);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py world`
Expected: FAIL.

- [ ] **Step 3: Implement `src/world/GameMap.js` and `src/world/Camera.js`**

- `GameMap`: Use Mulberry32 deterministic PRNG (`seed`); place biome-appropriate obstacles with minimum clearance (`>= 120px` between obstacle edges so paths stay walkable and Map 2 walls stay breathable for ranged classes) outside `SAFE_SPAWN_RADIUS = 260px` and away from `90px` map border. Implement analytic circle-circle, circle-rect, segment-circle, and segment-rect intersection helpers (zero allocations). Implement `bakeChunks()` drawing rich biome ground tiles, stone/moss/lava details, and rune circles onto `16` `OffscreenCanvas(600, 600)` instances.
- `Camera`: Exponential smoothing `1 - Math.exp(-10 * dt)` toward target, clamped to `[0, worldWidth - width]` / `[0, worldHeight - height]`, damped screen-shake offset, and `getVisibleChunkRange()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py world`
Expected: `PASS (3/3)`.

- [ ] **Step 5: Commit**

```bash
git add src/world/GameMap.js src/world/Camera.js tests/world.test.js
git commit -m "feat: add GameMap with 2-layer obstacles, raycasting, chunk baking, and Camera"
```

---

### Task 5: Pooled Entities (`Player`, `Enemy`, `Projectile`, `ExperienceGem`, `Particle`)

**Files:**
- Create: `src/entities/Player.js`, `src/entities/Enemy.js`, `src/entities/Projectile.js`, `src/entities/ExperienceGem.js`, `src/entities/Particle.js`
- Test: `tests/entities.test.js`

**Interfaces:**
- Consumes: `src/config/characters.js`, `src/config/enemies.js`, `src/config/skills.js`, `src/world/GameMap.js`, `src/core/ObjectPool.js`.
- Produces:
  - `Player(classId, startX, startY)`:
    - Properties: `x`, `y`, `radius` (`18`), `hp`, `maxHp`, `speed`, `armor`, `damageMult`, `cooldownMult`, `bonusProjectiles`, `meleeRangeBonus`, `pickupRadius`, `level`, `exp`, `nextLevelExp`, `facingX`, `facingY`, `invulnTimer`, `hurtFlashTimer`, `activeCooldown`, `activeMaxCooldown`, `animTime`, `isMoving`, `attackAnimTimer`, `secondarySkills` (`Map<id, level>`), `upgradeCounts` (`Map<id, count>`).
    - Methods: `update(dt, moveX, moveY, gameMap)`, `takeDamage(rawDamage)` -> `number` (actual damage applied), `heal(amount)`, `gainExp(amount)` -> `number` (number of level-ups triggered), `canCastActive()` -> `boolean`, `triggerActiveSkill(gameMap, nearestEnemy, callbacks)` -> `boolean` (callbacks: `spawnProjectile`, `onWhirlwind`, `onBlinkNova`, `onArrowRain`, `onVfx`).
  - `Enemy`: pooled struct-like class with `reset(typeId, x, y, hpScale, dmgScale)`, `update(dt, player, gameMap, spawnEnemyProjectile, onTelegraph)`, `applySlow(factor, duration)`, `takeDamage(amount, knockX, knockY)` -> `boolean` (died). Exposes `telegraph` object (`active, kind: 'lane'|'ring', x1, y1, x2, y2, radius, progress`) for `VfxRenderer`.
  - `Projectile`: pooled class with `reset(opts)` supporting `owner: 'player'|'enemy'`, `kind: 'bullet'|'bolt'|'orb'|'homing'|'boomerang'|'enemy_bolt'`, `pierceLeft`, `splashRadius`, `hitSet` (small reusable array cleared on reset, zero allocations), `update(dt, gameMap, targetPos)`.
  - `ExperienceGem`: pooled class with `reset(x, y, value, kind: 'gem'|'potion'|'chest')`, `update(dt, player)` -> `'collected'|'none'`; static helper `mergeDistantGems(pool, playerX, playerY)` when pool is full so total EXP is preserved.
  - `Particle` & `FloatingText`: pooled visual particle (`reset(x, y, vx, vy, size, color, life, gravity)`) and damage text (`reset(x, y, text, color, scale, life)`).

- [ ] **Step 1: Write failing tests in `tests/entities.test.js`**

```js
import { test, assert, assertEqual } from './harness.js';
import { Player } from '../src/entities/Player.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { ExperienceGem, mergeDistantGems } from '../src/entities/ExperienceGem.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { GameMap } from '../src/world/GameMap.js';

test('Mage Space blink clamps cleanly outside solid obstacles and map bounds', () => {
  const map = new GameMap('ancient_ruins', 1);
  map.obstacles = [{ id: 1, kind: 'pillar', shape: 'circle', x: 600, y: 500, radius: 50, height: 'tall' }];
  const mage = new Player('mage', 480, 500);
  mage.facingX = 1; mage.facingY = 0;
  let novaFired = false;
  assertEqual(mage.triggerActiveSkill(map, null, { onBlinkNova: () => { novaFired = true; } }), true);
  assert(novaFired, 'triggers arcane blink nova');
  assertEqual(map.isBlockedGround(mage.x, mage.y, mage.radius), false, 'Mage never lands inside obstacle');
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py entities`
Expected: FAIL.

- [ ] **Step 3: Implement the 5 entity modules**

- `Player.js`: Implement all 4 active skills (Gunner invulnerable roll + 7-shot fan; Warrior lunge + 360° whirlwind shockwave + brief damage reduction; Mage safe blink using `raycast`/`findNearestOpenGround` + slowing arcane nova; Crossbowman speed burst + Arrow Rain trigger). `gainExp` handles multi-level bursts in a `while (this.exp >= this.nextLevelExp)` loop returning integer level count.
- `Enemy.js`: Implement `bat` (aerial direct chase), `zombie` (ground obstacle-sliding chase), `acolyte` (maintains ~260–340px distance, shoots telegraphed `enemy_bolt`), `charger` (pauses 0.55s with raycast-clamped red lane, dashes stopping cleanly on tall obstacle), `mini_boss` (high-HP elite with pulsing aura), `final_boss` (alternates Radial Bullet Ring with 0.6s glow charge and Telegraphed Dash with 0.8s raycast-clamped lane).
- `Projectile.js`, `ExperienceGem.js`, `Particle.js`: Zero-allocation reset methods (`hitIds.length = 0`), boomerang return phase, homing turn rate, gem tiers (`<15` blue, `<40` green, `>=40` gold), and `mergeDistantGems`.

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py entities`
Expected: `PASS (3/3)`.

- [ ] **Step 5: Commit**

```bash
git add src/entities/ tests/entities.test.js
git commit -m "feat: add pooled Player, Enemy, Projectile, ExperienceGem, and Particle entities"
```

---

### Task 6: Gameplay Systems (`CombatSystem`, `SkillSystem`, `WaveDirector`, `PowerUpSystem`)

**Files:**
- Create: `src/systems/CombatSystem.js`, `src/systems/SkillSystem.js`, `src/systems/WaveDirector.js`, `src/systems/PowerUpSystem.js`
- Test: `tests/systems.test.js`

**Interfaces:**
- Consumes: `SpatialGrid`, `ObjectPool`, `GameMap`, `Player`, `Enemy`, `Projectile`, `ExperienceGem`, `Particle`, configs.
- Produces:
  - `CombatSystem(context)`:
    - `.findAutoAimTarget(player, grid, gameMap, maxRange = 520)` -> `Enemy | null` (prefers `gameMap.hasLineOfSight` targets first, falls back to nearest).
    - `.firePrimaryAttack(player, target)` -> triggers Gunner/Mage/Crossbowman projectiles (with `bonusProjectiles` spread) or Warrior 130° cleave + knockback.
    - `.update(dt)` -> rebuilds `SpatialGrid`, resolves projectile-vs-enemy (pierce + Mage splash AoE), enemy-projectile-vs-player, enemy-vs-player contact damage, gem/potion/chest collection, and enemy death drops.
  - `SkillSystem(context)`:
    - `.update(dt)` -> updates all equipped secondary skills on `player.secondarySkills`: Orbiting Orbs (`orbs` array for renderer), Chain Lightning (emits bolt chains), Fire Nova (expanding rings), Frost Aura (pulsing slow field 35–55%), Homing Starbolts (spawns homing projectiles), Boomerang Blades (spawns returning piercing blades), plus Crossbowman Arrow Rain active zones.
    - `.getRenderState()` -> `{ orbs, activeZones, frostAura }` for `VfxRenderer`.
  - `WaveDirector(context)`:
    - `.elapsed`, `.remaining`, `.miniBossSpawned`, `.finalBossSpawned`, `.finalBossRef`.
    - `.reset()`, `.update(dt)` -> spawns waves by phase, triggers Mini-Boss at `90s`, Final Boss at `150s`, returns `'playing' | 'victory'` (victory at `elapsed >= 180` OR `finalBossSpawned && !finalBossRef.active`).
  - `PowerUpSystem()`:
    - `.rollOptions(player, count = 3, rng = Math.random)` -> `Array<UpgradeCard>` (no duplicates, respects `MAX_SECONDARY_SLOTS = 4`, `MAX_SKILL_LEVEL = 5`, `MAX_ARMOR = 0.65`).
    - `.applyOption(player, card)`.

- [ ] **Step 1: Write failing tests in `tests/systems.test.js`**

```js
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
  gameMap.obstacles = [{ id: 1, kind: 'pillar', shape: 'circle', x: 500, y: 500, radius: 40, height: 'tall' }];
  const player = new Player(classId, 420, 500);
  const grid = new SpatialGrid(2400, 2400, 96);
  const enemies = new ObjectPool(250, () => new Enemy(), (e) => e.clear());
  const projectiles = new ObjectPool(400, () => new Projectile(), (p) => p.clear());
  const gems = new ObjectPool(300, () => new ExperienceGem(), (g) => g.clear());
  const particles = new ObjectPool(500, () => new Particle(), (p) => p.clear());
  const damageTexts = new ObjectPool(120, () => new FloatingText(), (t) => t.clear());
  const events = [];
  return {
    gameMap, player, grid, enemies, projectiles, gems, particles, damageTexts,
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
  const blocked = ctx.enemies.acquire(); blocked.reset('zombie', 580, 500, 1, 1); // dist 160, behind pillar at 500
  const clear = ctx.enemies.acquire(); clear.reset('zombie', 420, 720, 1, 1);     // dist 220, clear LOS
  ctx.grid.insert(blocked, blocked.x, blocked.y, blocked.radius);
  ctx.grid.insert(clear, clear.x, clear.y, clear.radius);
  const target = combat.findAutoAimTarget(ctx.player, ctx.grid, ctx.gameMap, 520);
  assert(target === clear, 'selects clear-LOS target over closer obstructed target');
});

test('SkillSystem executes Frost Aura slow and Fire Nova AoE damage', () => {
  const ctx = makeContext('mage');
  ctx.player.secondarySkills.set('frost_aura', 2);
  ctx.player.secondarySkills.set('fire_nova', 1);
  const e = ctx.enemies.acquire(); e.reset('zombie', 470, 500, 1, 1);
  const startHp = e.hp;
  ctx.grid.insert(e, e.x, e.y, e.radius);
  const skills = new SkillSystem(ctx);
  for (let i = 0; i < 80; i++) skills.update(0.05);
  assert(e.hp < startHp, 'secondary skills damaged nearby enemy');
  assert(e.slowFactor < 0.7, 'frost aura slowed nearby enemy');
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py systems`
Expected: FAIL.

- [ ] **Step 3: Implement `CombatSystem`, `SkillSystem`, `WaveDirector`, and `PowerUpSystem`**

- Keep zero per-frame array allocations by keeping reusable scratch arrays (`this._queryBuf = []`) inside `CombatSystem` and `SkillSystem`.
- Ensure Warrior's 130° cleave uses `dot >= Math.cos(65 * Math.PI / 180)`, emits slash VFX, and applies knockback.
- Ensure `WaveDirector` spawns enemies slightly outside the camera viewport yet clamped inside `[60, 2340]` and not inside solid ground obstacles (except flying Bats).

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py systems`
Expected: `PASS (4/4)`.

- [ ] **Step 5: Commit**

```bash
git add src/systems/ tests/systems.test.js
git commit -m "feat: add CombatSystem, SkillSystem, WaveDirector, and PowerUpSystem"
```

---

### Task 7: Rendering & Audio (`SpriteBaker`, `VfxRenderer`, `Renderer`, `SoundManager`)

**Files:**
- Create: `src/rendering/SpriteBaker.js`, `src/rendering/VfxRenderer.js`, `src/rendering/Renderer.js`, `src/audio/SoundManager.js`
- Test: `tests/rendering_audio.test.js`

**Interfaces:**
- Consumes: `src/config/*`, `src/world/GameMap.js`, `src/world/Camera.js`, pooled entities, `SkillSystem.getRenderState()`.
- Produces:
  - `SpriteBaker()`:
    - `.bakeAll()` -> populates `this.characters[classId]` (`{ frames: OffscreenCanvas[], flashFrames: OffscreenCanvas[] }`, 4 walk/idle frames each), `this.enemies[typeId]` (4 frames + flash frames), `this.pickups` (`gem_blue`, `gem_green`, `gem_gold`, `potion`, `chest`), `this.obstacles[kind]`.
    - `.drawCharacterPreview(ctx, classId, timeSec, width, height)` -> renders animated character with weapon & ambient glow onto Character Select preview canvas.
  - `VfxRenderer()`:
    - `.emit(event)` (pooled VFX ring buffer for `slash`, `whirlwind`, `lightning`, `fire_nova`, `blink_nova`, `arrow_rain`, `muzzle`, `explosion`), `.update(dt)`, `.clear()`, `.drawGroundLayer(ctx, skillRenderState, enemies)`, `.drawOverlayLayer(ctx, damageTexts)`.
  - `Renderer(canvas, spriteBaker, vfxRenderer)`:
    - `.render(state)` -> draws visible map chunks (<=4 blits), ground VFX & Boss/Charger red telegraphs, shadows, frustum-culled Y-sorted obstacles/gems/enemies/player, projectiles, particles, overlay VFX & damage texts, biome ambient particles, subtle vignette, and top-right live Minimap.
  - `SoundManager()`:
    - `.muted`, `.unlock()`, `.toggleMute()` -> `boolean`, `.play(name)` (`shoot`, `slash`, `magic`, `crossbow`, `hit`, `gem`, `levelup`, `active`, `boss`, `victory`, `gameover`).

- [ ] **Step 1: Write failing tests in `tests/rendering_audio.test.js`**

```js
import { test, assert, assertEqual } from './harness.js';
import { SpriteBaker } from '../src/rendering/SpriteBaker.js';
import { VfxRenderer } from '../src/rendering/VfxRenderer.js';
import { Renderer } from '../src/rendering/Renderer.js';
import { SoundManager } from '../src/audio/SoundManager.js';
import { GameMap } from '../src/world/GameMap.js';
import { Camera } from '../src/world/Camera.js';
import { Player } from '../src/entities/Player.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { ExperienceGem } from '../src/entities/ExperienceGem.js';
import { Particle, FloatingText } from '../src/entities/Particle.js';

test('SpriteBaker bakes 4-frame sprites + white hit-flash variants for all classes and enemies', () => {
  const baker = new SpriteBaker();
  baker.bakeAll();
  for (const id of ['gunner', 'warrior', 'mage', 'crossbowman']) {
    assertEqual(baker.characters[id].frames.length, 4, `${id} 4 frames`);
    assertEqual(baker.characters[id].flashFrames.length, 4, `${id} 4 flash frames`);
  }
  for (const id of ['bat', 'zombie', 'acolyte', 'charger', 'mini_boss', 'final_boss']) {
    assertEqual(baker.enemies[id].frames.length, 4, `${id} 4 frames`);
    assertEqual(baker.enemies[id].flashFrames.length, 4, `${id} 4 flash frames`);
  }
});

test('Renderer draws full scene with minimap and SoundManager plays/mutes safely', () => {
  const baker = new SpriteBaker();
  baker.bakeAll();
  const vfx = new VfxRenderer();
  const canvas = document.createElement('canvas');
  canvas.width = 1000; canvas.height = 700;
  const renderer = new Renderer(canvas, baker, vfx);
  const gameMap = new GameMap('moonlit_forest', 12);
  gameMap.bakeChunks();
  const camera = new Camera(1000, 700, 2400, 2400);
  camera.snapTo(1200, 1200);
  const player = new Player('warrior', 1200, 1200);
  const enemies = new ObjectPool(10, () => new Enemy(), (e) => e.clear());
  const e = enemies.acquire(); e.reset('final_boss', 1300, 1200, 1, 1);
  renderer.render({
    gameMap, camera, player, enemies,
    projectiles: new ObjectPool(10, () => new Projectile(), (p) => p.clear()),
    gems: new ObjectPool(10, () => new ExperienceGem(), (g) => g.clear()),
    particles: new ObjectPool(10, () => new Particle(), (p) => p.clear()),
    damageTexts: new ObjectPool(10, () => new FloatingText(), (t) => t.clear()),
    skillRenderState: { orbs: [], activeZones: [], frostAura: null },
    time: 1.5
  });

  const sound = new SoundManager();
  assertEqual(sound.toggleMute(), true);
  sound.play('shoot');
  sound.play('boss');
  assertEqual(sound.toggleMute(), false);
  sound.play('gem');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py rendering_audio`
Expected: FAIL.

- [ ] **Step 3: Implement `SpriteBaker`, `VfxRenderer`, `Renderer`, and `SoundManager`**

- `SpriteBaker`: Draw crisp, recognizable multi-part pixel/stylized sprites (`48×48` for heroes/regular enemies, `72×72` Mini-Boss, `96×96` Final Boss) with distinct silhouettes (Gunner visor + tactical rifle; Warrior crimson cape + helmet + greatsword; Mage pointed hat + violet robe + crystal staff; Crossbowman ranger hood + emerald cloak + crossbow; Bat flapping wings; Zombie hulking arms; Acolyte glowing hood + staff; Charger horned beast; Mini-Boss armored dark knight; Final Boss crowned blood-moon overlord). Bake white silhouette `flashFrames` using `source-in` once at startup so runtime hit-flash is a single `drawImage`.
- `Renderer`: Reuse a single `renderQueue` array (`.length = 0`) for Y-sorting culled obstacles + entities; draw live minimap (`156×156px`, top-right) showing obstacles, enemy dots, pulsing Boss dot, and player dot.
- `SoundManager`: Lazily instantiate `AudioContext` on first gesture; synthesize punchy low-CPU oscillator + filtered noise bursts for each event; pitch-shift consecutive `gem` pickups smoothly.

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py rendering_audio`
Expected: `PASS (2/2)`.

- [ ] **Step 5: Commit**

```bash
git add src/rendering/ src/audio/ tests/rendering_audio.test.js
git commit -m "feat: add SpriteBaker, VfxRenderer, layered Renderer with minimap, and procedural SoundManager"
```

---

### Task 8: Game Engine, Vietnamese UI & Application Shell

**Files:**
- Create: `src/core/GameEngine.js`, `src/ui/UIManager.js`, `src/main.js`, `index.html`, `styles/main.css`
- Test: `tests/integration.test.js`

**Interfaces:**
- Consumes: All modules from Tasks 2–7.
- Produces:
  - `GameEngine(canvas, uiManager, soundManager)`:
    - States: `'CharacterSelect' | 'MapReveal' | 'Playing' | 'LevelUp' | 'Paused' | 'Victory' | 'GameOver'`.
    - Methods: `.init()`, `.startRun(classId)`, `.step(rawDt)` (clamps `dt <= 0.05s`), `.grantPlayerExp(amount)`, `.selectUpgrade(index)`, `.togglePause()`, `.returnToCharacterSelect()`, `.destroy()`, `.getSnapshot()` (for UI & tests).
  - `UIManager(rootDoc, spriteBaker, callbacks)`:
    - Renders Character Select cards with animated canvas previews + random-map badge (explicitly NO map selector), Map Reveal Banner (`~1.5s`), dirty-checked HUD (HP/EXP bars, Level, `MM:SS` timer, Kills, `Space` active skill cooldown bar, 4 secondary skill slot badges, Boss HP bar, Pause/Mute buttons), 3-card Level-Up modal (`1–3` / click), Pause modal, Victory/GameOver summary with stats (`mapName`, `className`, `timeSurvived`, `level`, `kills`, `damageDealt`).

- [ ] **Step 1: Write failing end-to-end integration tests in `tests/integration.test.js`**

```js
import { test, assert, assertEqual } from './harness.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { SoundManager } from '../src/audio/SoundManager.js';

function makeStubUI() {
  return {
    stateChanges: [],
    mapReveals: [],
    levelUpCalls: 0,
    setState(s, payload) { this.stateChanges.push({ s, payload }); },
    showMapReveal(mapCfg) { this.mapReveals.push(mapCfg.id); },
    updateHud() {},
    showLevelUp(options) { this.levelUpCalls++; this.lastOptions = options; },
    showEndSummary(summary) { this.lastSummary = summary; }
  };
}

test('full run lifecycle: random map non-repeat, dt=5.0 clamp, multi-level burst, pause, boss victory, and clean retry', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000; canvas.height = 700;
  const ui = makeStubUI();
  const engine = new GameEngine(canvas, ui, new SoundManager());
  engine.init();
  assertEqual(engine.state, 'CharacterSelect');

  engine.startRun('warrior');
  const firstMap = engine.gameMap.id;
  assertEqual(ui.mapReveals[0], firstMap);

  // Tab-switch dt=5.0s must clamp to <=0.05s and not skip the entire 180s match
  engine.step(5.0);
  assert(engine.waveDirector.elapsed <= 0.1, `dt clamped safely, elapsed=${engine.waveDirector.elapsed}`);

  // Advance past 1.5s MapReveal banner into active Playing
  for (let i = 0; i < 40; i++) engine.step(0.05);
  assertEqual(engine.state, 'Playing');

  // Multi-level EXP burst queues two consecutive LevelUp modals without dropping the second
  engine.grantPlayerExp(500);
  assertEqual(engine.state, 'LevelUp');
  engine.selectUpgrade(0);
  assertEqual(engine.state, 'LevelUp', 'queued second level-up opens immediately');
  engine.selectUpgrade(0);
  assertEqual(engine.state, 'Playing');

  // Pause & Resume
  engine.togglePause();
  assertEqual(engine.state, 'Paused');
  engine.togglePause();
  assertEqual(engine.state, 'Playing');

  // Early Victory when Final Boss is killed
  engine.waveDirector.elapsed = 149.95;
  engine.step(0.05);
  engine.enemies.release(engine.waveDirector.finalBossRef);
  engine.step(0.05);
  assertEqual(engine.state, 'Victory');
  assert(ui.lastSummary && ui.lastSummary.mapName, 'summary includes map name');

  // Retry rolls a different map and clears pools
  engine.startRun('mage');
  assert(engine.gameMap.id !== firstMap, 'retry rolls different random map');
  assertEqual(engine.enemies.activeCount, 0);
  assertEqual(engine.projectiles.activeCount, 0);
  engine.destroy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python tests/run_tests.py integration`
Expected: FAIL.

- [ ] **Step 3: Implement `GameEngine.js`, `UIManager.js`, `src/main.js`, `index.html`, and `styles/main.css`**

- `GameEngine`: Implement clean state transitions, `pendingLevelUps` counter so multi-level EXP bursts always present every earned card one by one, `dt = Math.min(rawDt, 0.05)`, and automatic pause on `visibilitychange` (`document.hidden`) during `Playing` so players aren't ambushed when returning to the tab.
- `index.html` & `styles/main.css`: Craft a rich dark gothic-moonlit UI in crisp Vietnamese with full diacritics, subtle glassmorphism panels, responsive full-viewport Canvas, animated 4-character selection grid with live sprite previews & "Bản đồ: Ngẫu nhiên mỗi trận" pill, clear skill cooldown bar for `Space`, compact 4-slot secondary skill bar, Boss HP bar, and polished Victory/GameOver stat cards.

- [ ] **Step 4: Run test to verify it passes**

Run: `python tests/run_tests.py integration`
Expected: `PASS (1/1)`.

- [ ] **Step 5: Commit**

```bash
git add index.html styles/main.css src/core/GameEngine.js src/ui/UIManager.js src/main.js tests/integration.test.js
git commit -m "feat: wire GameEngine, Vietnamese UIManager, and web application shell"
```

---

### Task 9: Stress Performance Test, Comprehensive `README.md` & Final Verification

**Files:**
- Create: `tests/perf.test.js`, `README.md`

**Interfaces:**
- Consumes: `GameEngine`, all systems & pools.
- Produces: Stress benchmark test verifying pool caps & frame stability under peak swarm load; complete Vietnamese `README.md`.

- [ ] **Step 1: Write `tests/perf.test.js` stress test**

```js
import { test, assert, assertEqual } from './harness.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { SoundManager } from '../src/audio/SoundManager.js';

test('stress: 250 enemies + 300 projectiles + 400 particles + 250 gems stays within pool caps and runs 60 frames cleanly', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000; canvas.height = 700;
  const stubUI = { setState() {}, showMapReveal() {}, updateHud() {}, showLevelUp() {}, showEndSummary() {} };
  const engine = new GameEngine(canvas, stubUI, new SoundManager());
  engine.init();
  engine.startRun('crossbowman');
  engine.state = 'Playing';
  engine.player.secondarySkills.set('orbiting_orbs', 5);
  engine.player.secondarySkills.set('chain_lightning', 5);
  engine.player.secondarySkills.set('fire_nova', 5);
  engine.player.secondarySkills.set('frost_aura', 5);

  for (let i = 0; i < 250; i++) {
    const e = engine.enemies.acquire();
    if (e) e.reset(['bat', 'zombie', 'acolyte', 'charger'][i % 4], 900 + (i % 25) * 24, 900 + Math.floor(i / 25) * 24, 1, 1);
  }
  for (let i = 0; i < 250; i++) {
    const g = engine.gems.acquire();
    if (g) g.reset(800 + (i % 20) * 40, 800 + Math.floor(i / 20) * 40, 10, 'gem');
  }
  const t0 = performance.now();
  for (let f = 0; f < 60; f++) {
    engine.step(1 / 60);
    if (engine.state === 'LevelUp') engine.selectUpgrade(0);
    if (engine.state === 'GameOver') { engine.player.hp = engine.player.maxHp; engine.state = 'Playing'; }
  }
  const avgMs = (performance.now() - t0) / 60;
  assert(engine.enemies.activeCount <= 250, 'enemies within pool cap');
  assert(engine.projectiles.activeCount <= 400, 'projectiles within pool cap');
  assert(engine.particles.activeCount <= 500, 'particles within pool cap');
  assert(engine.gems.activeCount <= 300, 'gems within pool cap');
  assert(avgMs < 25, `average frame under max swarm stays smooth (${avgMs.toFixed(2)}ms)`);
  engine.destroy();
});
```

- [ ] **Step 2: Run full test suite (`all`)**

Run: `python tests/run_tests.py all`
Expected: All 8 test suites (`smoke`, `core`, `config`, `world`, `entities`, `systems`, `rendering_audio`, `integration`, `perf`) PASS with 0 failures.

- [ ] **Step 3: Write comprehensive Vietnamese `README.md`**

Include clear sections:
1. Giới thiệu & điểm nổi bật của Mini-Survivors (Web Edition)
2. Cách chơi & khởi chạy nhanh (`run-game.bat`, lệnh `python -m http.server 8080`, triển khai web tĩnh GitHub Pages / itch.io)
3. Hướng dẫn điều khiển đầy đủ (`WASD`/Mũi tên, `Space`, `P`/`Esc`, `M`, `1–4`, `1–3`)
4. Chi tiết 4 lớp nhân vật & kỹ năng chủ động (`Space`)
5. Hệ thống 6 kỹ năng phụ Roguelike & nâng cấp chỉ số (kèm luật giới hạn 4 slot, Lv.5, trần giáp 65%)
6. Hệ thống 3 bản đồ rộng ngẫu nhiên (Random Map) & quy tắc va chạm 2 lớp (`tall`/`low`)
7. Hệ thống 4 loại quái vật, Mini-Boss & Boss Cuối (tiến độ 3 phút)
8. Kiến trúc thư mục & các kỹ thuật tối ưu tài nguyên (Object Pooling, Spatial Hash Grid, Chunked OffscreenCanvas Baking, Pre-baked Sprite Sheets, Frustum Culling, Dirty-checked DOM HUD)
9. Hướng dẫn chạy bộ kiểm thử tự động (`python tests/run_tests.py all`)

- [ ] **Step 4: Final repo & browser verification**

1. Verify zero legacy `.cs`, `.csproj`, `bin/`, `obj/`, `README_VI.md`, `STEPS.md` remain.
2. Run `python tests/run_tests.py all` and confirm 100% PASS.
3. Launch `index.html` via headless Edge/Chrome over ephemeral Python HTTP server and verify zero console/page errors and rendered Character Select DOM.

- [ ] **Step 5: Commit**

```bash
git add README.md tests/perf.test.js
git commit -m "docs: add comprehensive Vietnamese README and stress performance verification"
```
