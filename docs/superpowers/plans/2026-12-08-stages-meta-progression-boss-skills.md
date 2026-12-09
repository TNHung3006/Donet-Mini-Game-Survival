# Mini-Survivors — 7-Stage Progression, Meta-Upgrades & High-Stage Boss Skills Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 7-stage per-character campaign (`Stage 1 → 7`, mandatory Final Boss kill with `HẠ BOSS!` overtime), `localStorage` Crystal economy & per-hero permanent upgrade workshop (5 stats + 2 unique unlockable skills per hero), and escalating high-stage enemy & Boss skills with full VFX/SFX and automated test coverage.

**Architecture:** Isolate stage definitions (`src/config/stages.js`), permanent upgrade definitions (`src/config/metaUpgrades.js`), and persistence/economy logic (`src/systems/MetaProgression.js`) from the 60-FPS loop. Inject `metaMods` into `Player` (via unified `effectiveDamageMult`) and `stageConfig` into `WaveDirector`/`Enemy`, add a bounded `enemyHazards` array in `CombatSystem` and `burnZones`/`pendingAftershocks` in `SkillSystem`, and extend the lobby/upgrade/end UI in `index.html`, `styles/main.css`, and `UIManager.js`.

**Tech Stack:** HTML5 Canvas 2D, Vanilla JavaScript (ES Modules, zero dependencies), CSS3, Web Audio API, `localStorage`, Node.js headless Edge/Chrome test runner (`node tests/run_tests.mjs <suite>`).

**Spec:** `docs/superpowers/specs/2026-12-08-stages-meta-progression-boss-skills-design.md`

## Global Constraints

- Pure HTML5 Canvas 2D + Vanilla JS ES Modules + Web Audio API; 100% offline, zero external dependencies.
- Preserve fixed `ObjectPool` caps (`enemies 250`, `projectiles 400`, `particles 500`, `gems 300`, `damageTexts 120`), bound `burnZones <= 5` and `enemyHazards <= 24`, and keep `perf` stress test avg `< 40ms`.
- Keep `WASD / Arrow` + `Space` auto-aim controls (no mouse aiming, no second active button).
- Storage key `'mini_survivors_meta_v1'` with safe in-memory fallback on unavailable/corrupt `localStorage`; never break `'mini_survivors_best_v1'`.
- Keep Random Map (1 of 3 biomes, non-repeating) across all 7 stages; mandatory Final Boss kill for Victory (`HẠ BOSS!` overtime past `180s`).
- All UI copy in accented Vietnamese; every high-stage enemy/Boss attack shows a red telegraph before dealing damage.

## Review Focus

1. **Corrupted or blocked `localStorage` (`SecurityError` / malformed JSON / partial old schema):** `MetaProgression` must recover cleanly to defaults without throwing on init or save. *(Pinned in Task 2)*
2. **Starting a locked stage or invalid upgrade purchase:** `startRun(classId, stageNum)` must clamp `stageNum` to `[1, unlockedStage]`; `upgradeStat`/`upgradeSkill` must reject insufficient crystals or max-level purchases without mutating state. *(Pinned in Tasks 2 & 6)*
3. **Overtime victory & consolation reward / time-ramp capping (`elapsed > 180s`):** Killing Final Boss at `elapsed = 210s` must win cleanly; dying at `elapsed = 210s` must cap consolation crystals at `60%` of `repeatReward`; normal enemy `timeRamp` must cap at `180s`. *(Pinned in Tasks 2 & 4)*
4. **Reset/restart mid-run while `burnZones`, `pendingAftershocks`, or `enemyHazards` are active:** `startRun()` and `returnToCharacterSelect()` must clear all zones, aftershocks, and enemy hazards so stale explosions never carry into the next run. *(Pinned in Tasks 4 & 6)*
5. **Boss `bossSummon` at `>= 28` normal enemies & `bossMeteor` near map corners:** Summon must respect the `28` normal-enemy cap without deleting the Boss or crashing; meteor hazard targets must clamp inside `[60, WORLD_SIZE - 60]`. *(Pinned in Task 4)*

---

## File Map

- Create: `src/config/stages.js` — 7-stage catalog (`MAX_STAGE`, `STAGES`, `getStageConfig`).
- Create: `src/config/metaUpgrades.js` — 5 permanent stat definitions, 4×2 unique hero skill definitions, cost tables, `computeHeroMetaMods`.
- Create: `src/systems/MetaProgression.js` — Storage-safe economy, stage unlock, per-hero stat/skill purchase & 100% refund, run reward calculation.
- Create: `tests/meta.test.js` — Unit tests for `MetaProgression` & `metaUpgrades`.
- Modify: `tests/runner.html` — Register `meta` test suite (and include in `all`).
- Modify: `src/config/skills.js` — Add `isEligible` cooldown-floor check (`> 0.145s`) on `attack_speed`.
- Modify: `src/entities/Player.js` — Accept `metaMods`, compute `effectiveDamageMult`, apply permanent stat bonuses, expose `primaryShotCount`, `lifeStealCooldown`, `passiveLevel`, `evolutionLevel`, and evolved `Space` parameters.
- Modify: `src/entities/Enemy.js` — Persist `dmgScale` & `stageFeatures`, add Mini-Boss 360° wave (Stage 2+) & dash (Stage 5+), Acolyte 3-bolt spread (Stage 3+), Charger end-dash nova (Stage 5+), Boss 16-ring (Stage 3+), Meteor Rain (Stage 4+), Double Ring & Summon Minions (Stage 6+), `<50% HP` Enrage (Stage 7).
- Modify: `src/systems/CombatSystem.js` — Add `enemyHazards` (cap 24), Gunner `Đạn Hồ Quang` passive, Warrior `Huyết Chiến` heal, Mage `Ấn Ký Thiêu Đốt` hook, Crossbowman `Tên Băng Giáp` slow/crit, and rich callback object for `enemy.update`.
- Modify: `src/systems/SkillSystem.js` — Switch all 6 secondary skills to `player.effectiveDamageMult`, add `burnZones` (cap 5), `pendingAftershocks` (Gunner 2nd shockwave & Mage 2nd gravity blast), Warrior 3rd whirlwind pulse, Crossbowman bonus homing bolts.
- Modify: `src/systems/WaveDirector.js` — Stage multipliers & features, `180s` time-ramp cap, mandatory Boss-kill victory (`isOvertime`), `summonEscortMinions`.
- Modify: `src/rendering/VfxRenderer.js` — Render `burnZones`, `enemyHazards`, `meteor_impact`, `charger_nova_burst`, `arc_lightning`, `boss_enrage_burst`.
- Modify: `src/rendering/Renderer.js` — Render `e.enraged` crimson aura and pass `enemyHazards` to `vfx.drawGroundLayer`.
- Modify: `src/audio/SoundManager.js` — Add `'meteor'`, `'summon'`, `'enrage'`, `'upgrade'` SFX.
- Modify: `src/core/GameEngine.js` — Integrate `MetaProgression`, stage selection, `HẠ BOSS!` HUD state, new lobby shortcuts (`Digit1-4` select hero, `Enter` start), end-screen rewards & next-stage button support.
- Modify: `index.html`, `styles/main.css`, `src/ui/UIManager.js`, `src/main.js` — Crystal balance, 7-stage picker, Upgrade Modal, HUD stage label & `HẠ BOSS!` timer, End-screen rewards & `Sang Màn X+1`.
- Modify: `tests/config.test.js`, `tests/entities.test.js`, `tests/systems.test.js`, `tests/rendering_audio.test.js`, `tests/integration.test.js`, `README.md`, `GEMINI.md`.

---

### Task 1: Stage Catalog, Meta-Upgrade Catalog & Attack-Speed Eligibility Guard

**Files:**
- Create: `src/config/stages.js`
- Create: `src/config/metaUpgrades.js`
- Modify: `src/config/skills.js`
- Test: `tests/config.test.js`

**Interfaces:**
- Produces:
  - `src/config/stages.js`:
    - `MAX_STAGE = 7`
    - `STAGES`: 7 entries (`stage: 1..7`, `name`, `subtitle`, `normalHpMult`, `normalDmgMult`, `bossHpMult`, `bossDmgMult`, `spawnIntervalMult`, `firstClearReward`, `repeatReward`, `features: { miniBossRing, acolyteSpread, bossRingCount, bossMeteor, chargerNova, miniBossDash, bossSummon, bossDoubleRing, bossEnrage }`) matching Spec §5.1 verbatim.
    - `getStageConfig(stageNum: number)` — clamps `1..7`.
  - `src/config/metaUpgrades.js`:
    - `META_STAT_MAX_LEVEL = 5`, `META_STAT_COSTS = [50, 90, 150, 230, 340]`
    - `META_SKILL_MAX_LEVEL = 3`, `META_SKILL_COSTS = [120, 220, 360]`
    - `META_STAT_UPGRADES` (5 entries: `maxHp`, `damage`, `attackSpeed`, `activeCd`, `moveSpeed`)
    - `HERO_META_SKILLS` keyed by `'gunner' | 'warrior' | 'mage' | 'crossbowman'`, each `{ passive: { id, name, icon, color, levels: [desc1, desc2, desc3] }, evolution: { id, name, icon, color, levels: [desc1, desc2, desc3] } }`
    - `computeHeroMetaMods(heroState)` returning `{ maxHpBonus, damageBonus, attackSpeedMult, activeCdMult, moveSpeedBonus, passiveLevel, evolutionLevel }`.
  - `src/config/skills.js`: `attack_speed` upgrade defines `isEligible(player) { return player.effectiveAttackCooldown > 0.145; }`.

- [ ] **Step 1: Add failing config tests in `tests/config.test.js`**

Import `MAX_STAGE`, `STAGES`, `getStageConfig` from `../src/config/stages.js` and `META_STAT_UPGRADES`, `META_STAT_COSTS`, `HERO_META_SKILLS`, `META_SKILL_COSTS`, `computeHeroMetaMods` from `../src/config/metaUpgrades.js`, and append:
```js
test('7 stage configs escalate multipliers, rewards, and cumulative Boss/enemy features', () => {
  assertEqual(MAX_STAGE, 7);
  assertEqual(STAGES.length, 7);
  assertEqual(getStageConfig(0).stage, 1);
  assertEqual(getStageConfig(99).stage, 7);

  assertEqual(STAGES[0].normalHpMult, 1.0);
  assertEqual(STAGES[0].firstClearReward, 120);
  assertEqual(STAGES[1].features.miniBossRing, true);
  assertEqual(STAGES[2].features.acolyteSpread, true);
  assertEqual(STAGES[2].features.bossRingCount, 16);
  assertEqual(STAGES[3].features.bossMeteor, true);
  assertEqual(STAGES[4].features.chargerNova, true);
  assertEqual(STAGES[4].features.miniBossDash, true);
  assertEqual(STAGES[5].features.bossSummon, true);
  assertEqual(STAGES[5].features.bossDoubleRing, true);
  assertEqual(STAGES[6].bossHpMult, 3.0);
  assertEqual(STAGES[6].features.bossEnrage, true);
  assertEqual(STAGES[6].firstClearReward, 600);
});

test('meta upgrade catalog defines 5 stats, 2 unique skills per hero, and computes modifiers', () => {
  assertEqual(META_STAT_UPGRADES.length, 5);
  assertEqual(META_STAT_COSTS.length, 5);
  assertEqual(META_SKILL_COSTS.length, 3);
  for (const id of ['gunner', 'warrior', 'mage', 'crossbowman']) {
    assert(HERO_META_SKILLS[id].passive.levels.length === 3, `${id} passive has 3 levels`);
    assert(HERO_META_SKILLS[id].evolution.levels.length === 3, `${id} evolution has 3 levels`);
  }
  const mods = computeHeroMetaMods({
    stats: { maxHp: 5, damage: 5, attackSpeed: 5, activeCd: 5, moveSpeed: 5 },
    skills: { passive: 2, evolution: 3 }
  });
  assertEqual(mods.maxHpBonus, 90);
  assertClose(mods.damageBonus, 0.5, 1e-6);
  assertClose(mods.attackSpeedMult, 0.7, 1e-6);
  assertClose(mods.activeCdMult, 0.65, 1e-6);
  assertEqual(mods.moveSpeedBonus, 50);
  assertEqual(mods.passiveLevel, 2);
  assertEqual(mods.evolutionLevel, 3);

  const atkUp = CORE_UPGRADES.find((u) => u.id === 'attack_speed');
  assertEqual(atkUp.isEligible({ effectiveAttackCooldown: 0.14 }), false, 'hides attack_speed at 0.14s floor');
  assertEqual(atkUp.isEligible({ effectiveAttackCooldown: 0.25 }), true);
});
```
*(Also import `assertClose` from `./harness.js`.)*

- [ ] **Step 2: Run config test to verify RED**

Run: `node tests/run_tests.mjs config`
Expected: FAIL (`stages.js` / `metaUpgrades.js` not found).

- [ ] **Step 3: Create `src/config/stages.js`, `src/config/metaUpgrades.js`, and update `src/config/skills.js`**

Implement all 3 files with exact spec values (Spec §5.1 & §5.2) and accented Vietnamese labels/descriptions.

- [ ] **Step 4: Run config test to verify GREEN**

Run: `node tests/run_tests.mjs config`
Expected: `PASS (6/6) [suite=config]`

- [ ] **Step 5: Commit**

```bash
git add src/config/stages.js src/config/metaUpgrades.js src/config/skills.js tests/config.test.js
git commit -m "feat: add 7-stage and per-hero meta-upgrade configuration catalogs"
```

---

### Task 2: MetaProgression Storage, Economy & Stage Unlock System

**Files:**
- Create: `src/systems/MetaProgression.js`
- Create: `tests/meta.test.js`
- Modify: `tests/runner.html`

**Interfaces:**
- Consumes: `MAX_STAGE`, `getStageConfig` (`src/config/stages.js`), `META_STAT_MAX_LEVEL`, `META_STAT_COSTS`, `META_SKILL_MAX_LEVEL`, `META_SKILL_COSTS`, `computeHeroMetaMods` (`src/config/metaUpgrades.js`).
- Produces:
  - `export const META_STORAGE_KEY = 'mini_survivors_meta_v1'`
  - `export class MetaProgression`:
    - `constructor(storage = null)` — uses `storage` if provided, else safe `window.localStorage`, else in-memory fallback.
    - `load(): void`, `save(): void`
    - `getCrystals(): number`
    - `getHeroState(classId: string)` -> `{ unlockedStage, clearedStages, stats, skills }`
    - `getHeroModifiers(classId: string)` -> `computeHeroMetaMods(heroState)`
    - `getStatUpgradeCost(classId, statId): number | null`
    - `getSkillUpgradeCost(classId, skillSlot): number | null`
    - `upgradeStat(classId, statId): boolean`
    - `upgradeSkill(classId, skillSlot): boolean`
    - `getHeroSpentCrystals(classId): number`
    - `resetHeroUpgrades(classId): number` — refunds 100% spent crystals, resets hero `stats` & `skills` to `0`, keeps `unlockedStage` & `clearedStages`.
    - `recordRunOutcome({ classId, stage, victory, elapsed }): { crystalsEarned, firstClearBonus, unlockedNextStage, totalCrystals }`

- [ ] **Step 1: Register `meta` in `tests/runner.html` and write failing `tests/meta.test.js`**

Add `meta: ['./meta.test.js']` to `SUITES` and `'./meta.test.js'` to `SUITES.all` in `tests/runner.html`, then create `tests/meta.test.js`:
```js
import { test, assert, assertEqual } from './harness.js';
import { MetaProgression, META_STORAGE_KEY } from '../src/systems/MetaProgression.js';

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); }
  };
}

test('MetaProgression recovers from corrupt or throwing storage safely', () => {
  const corrupt = makeMemoryStorage({ [META_STORAGE_KEY]: '{broken json' });
  const m1 = new MetaProgression(corrupt);
  assertEqual(m1.getCrystals(), 0);
  assertEqual(m1.getHeroState('mage').unlockedStage, 1);

  const throwingStorage = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceeded'); }
  };
  const m2 = new MetaProgression(throwingStorage);
  const res = m2.recordRunOutcome({ classId: 'mage', stage: 1, victory: true, elapsed: 170 });
  assertEqual(res.crystalsEarned, 120);
  assertEqual(m2.getHeroState('mage').unlockedStage, 2);
});

test('MetaProgression unlocks stages per hero, grants first-clear vs repeat vs overtime consolation rewards', () => {
  const store = makeMemoryStorage();
  const meta = new MetaProgression(store);

  // First clear Stage 1 as Mage => 120 crystals, unlocks Stage 2 for Mage only
  const r1 = meta.recordRunOutcome({ classId: 'mage', stage: 1, victory: true, elapsed: 165 });
  assertEqual(r1.crystalsEarned, 120);
  assertEqual(r1.firstClearBonus, 60);
  assertEqual(r1.unlockedNextStage, 2);
  assertEqual(meta.getHeroState('mage').unlockedStage, 2);
  assertEqual(meta.getHeroState('gunner').unlockedStage, 1, 'unlock is isolated per hero');

  // Repeat clear Stage 1 as Mage => 60 crystals, no new unlock
  const r2 = meta.recordRunOutcome({ classId: 'mage', stage: 1, victory: true, elapsed: 170 });
  assertEqual(r2.crystalsEarned, 60);
  assertEqual(r2.firstClearBonus, 0);
  assertEqual(r2.unlockedNextStage, null);

  // Defeat during overtime (elapsed=210s) on Stage 2 caps consolation at 60% of repeatReward (80 * 0.6 = 48)
  const r3 = meta.recordRunOutcome({ classId: 'mage', stage: 2, victory: false, elapsed: 210 });
  assertEqual(r3.crystalsEarned, 48);
  assertEqual(meta.getHeroState('mage').unlockedStage, 2);

  // Persistence survives reload
  const reloaded = new MetaProgression(store);
  assertEqual(reloaded.getCrystals(), 228);
  assertEqual(reloaded.getHeroState('mage').unlockedStage, 2);
});

test('MetaProgression buys per-hero stats/skills, rejects unaffordable/maxed, and refunds 100% keeping stage progress', () => {
  const store = makeMemoryStorage();
  const meta = new MetaProgression(store);
  meta.recordRunOutcome({ classId: 'gunner', stage: 1, victory: true, elapsed: 170 }); // 120 crystals
  meta.recordRunOutcome({ classId: 'gunner', stage: 2, victory: true, elapsed: 170 }); // +160 => 280

  assertEqual(meta.upgradeStat('gunner', 'maxHp'), true); // -50 => 230
  assertEqual(meta.upgradeSkill('gunner', 'passive'), true); // -120 => 110
  assertEqual(meta.upgradeSkill('gunner', 'passive'), false, 'cannot afford Lv.2 (220)');
  assertEqual(meta.getCrystals(), 110);
  assertEqual(meta.getHeroState('warrior').stats.maxHp, 0, 'upgrades stay per hero');

  const refunded = meta.resetHeroUpgrades('gunner');
  assertEqual(refunded, 170);
  assertEqual(meta.getCrystals(), 280);
  assertEqual(meta.getHeroState('gunner').stats.maxHp, 0);
  assertEqual(meta.getHeroState('gunner').skills.passive, 0);
  assertEqual(meta.getHeroState('gunner').unlockedStage, 3, 'refund preserves unlocked stages');
});
```

- [ ] **Step 2: Run meta test to verify RED**

Run: `node tests/run_tests.mjs meta`
Expected: FAIL (`MetaProgression.js` not found).

- [ ] **Step 3: Implement `src/systems/MetaProgression.js`**

Implement `MetaProgression` matching the Interfaces above, validating/normalizing all loaded hero fields so partial or corrupt JSON never throws, and computing `firstClearBonus = stageCfg.firstClearReward - stageCfg.repeatReward` when `!clearedStages.includes(stage)`.

- [ ] **Step 4: Run meta test to verify GREEN**

Run: `node tests/run_tests.mjs meta`
Expected: `PASS (3/3) [suite=meta]`

- [ ] **Step 5: Commit**

```bash
git add src/systems/MetaProgression.js tests/meta.test.js tests/runner.html
git commit -m "feat: add MetaProgression persistence, crystal economy, and per-hero upgrades"
```

---

### Task 3: Player Meta-Modifiers, 4 Hero Passives & 4 `Space` Skill Evolutions

**Files:**
- Modify: `src/entities/Player.js`
- Modify: `src/systems/CombatSystem.js`
- Modify: `src/systems/SkillSystem.js`
- Test: `tests/entities.test.js`
- Test: `tests/systems.test.js`

**Interfaces:**
- Consumes: `computeHeroMetaMods` (`src/config/metaUpgrades.js`).
- Produces:
  - `new Player(classId = 'gunner', startX = 1200, startY = 1200, metaMods = null)`:
    - Properties: `metaDamageBonus`, `metaAttackSpeedMult`, `activeMaxCooldown` (floor `2.5s`), `passiveLevel`, `evolutionLevel`, `primaryShotCount`, `lifeStealCooldown`.
    - Getter `effectiveDamageMult`: `(1 + this.metaDamageBonus) * this.damageMult * warriorLowHpMult` (Warrior `passiveLevel 1/2/3` => `+0.15 / +0.25 / +0.35` when `this.hp < this.maxHp * 0.5`).
    - Getter `effectiveAttackCooldown`: `Math.max(0.14, this.config.weapon.cooldown * this.metaAttackSpeedMult * this.cooldownMult)`.
    - `triggerActiveSkill` passes `this.evolutionLevel` into `onShockwave`, `onWhirlwindCharge`, `onGravityWell`, `onPinningVolley`, and scales Gunner fan count (`9` -> `11/11/13`) & Warrior shield duration (`+0.5 / +0.9 / +1.3s`).
  - `SkillSystem`:
    - `burnZones` (cap `5`, replaces oldest), `pendingAftershocks` (cleared in `reset()`), `addBurnZone(x, y, passiveLevel, baseDamage)`, updated `addGravityWell`/`addPinningVolley`/`triggerWhirlwindCharge` taking optional `evolutionLevel = 0`, `queueGunnerAftershock(x, y, radius, damage, knockback, slowFactor, slowDuration, delay)`, and `getRenderState()` exposing `burnZones`.
  - `CombatSystem`:
    - Gunner `passive`: triggers `arc_lightning` once per 4th primary volley (`primaryShotCount % 4 === 0`).
    - Warrior `passive`: heals `2/3/4 HP` on kill (gated by `lifeStealCooldown <= 0`, sets `0.25s`).
    - Mage `passive`: calls `ctx.onSpawnBurnZone(x, y, player.passiveLevel, player.effectiveDamage)` in `_explodeSplash`.
    - Crossbowman `passive`: `kind === 'bolt'` applies `25/30/35%` slow (`1.6s`) and deals `+25/40/60%` heavy crit damage against enemies with `slowTimer > 0 || rootTimer > 0`.

- [ ] **Step 1: Add failing tests in `tests/entities.test.js` and `tests/systems.test.js`**

- In `tests/entities.test.js`: test `Player` applying `metaMods` (HP, speed, `activeMaxCooldown` floor `2.5s`, `effectiveDamageMult` with Warrior `<50% HP` passive, Gunner evolved `11/13` fan count & Warrior extended shield).
- In `tests/systems.test.js`: test all 4 passives (`Gunner` 4th-volley arc lightning once per volley even with `bonusProjectiles=2`, `Warrior` on-kill heal with `0.25s` ICD, `Mage` burn zone cap `<= 5` + slow/burn tick, `Crossbowman` bolt slow + bonus crit on slowed/rooted enemy) and all 4 evolutions (`Gunner` 2nd shockwave aftershock, `Warrior` 3rd whirlwind pulse, `Mage` 2nd gravity detonation, `Crossbowman` wider/longer root + bonus homing bolts), plus `PowerUpSystem` hiding `attack_speed` once cooldown hits `0.14s`.

- [ ] **Step 2: Run entities and systems tests to verify RED**

Run: `node tests/run_tests.mjs entities` and `node tests/run_tests.mjs systems`
Expected: FAIL on missing `metaMods`, `effectiveDamageMult`, `burnZones`, and passive/evolution behaviors.

- [ ] **Step 3: Implement updates in `src/entities/Player.js`, `src/systems/CombatSystem.js`, and `src/systems/SkillSystem.js`**

Implement all interfaces per Spec §5.2 cleanly, ensuring all 6 secondary skills in `SkillSystem.js` multiply by `player.effectiveDamageMult`, and ensuring `pendingAftershocks` checks `player.hp > 0` before firing and clears in `reset()`.

- [ ] **Step 4: Run entities and systems tests to verify GREEN**

Run: `node tests/run_tests.mjs entities` and `node tests/run_tests.mjs systems`
Expected: Both `PASS`.

- [ ] **Step 5: Commit**

```bash
git add src/entities/Player.js src/systems/CombatSystem.js src/systems/SkillSystem.js tests/entities.test.js tests/systems.test.js
git commit -m "feat: implement per-hero meta modifiers, 4 passives, and 4 Space evolutions"
```

---

### Task 4: High-Stage Enemy & Boss Skills, `enemyHazards` & Boss-Kill `WaveDirector`

**Files:**
- Modify: `src/entities/Enemy.js`
- Modify: `src/systems/CombatSystem.js`
- Modify: `src/systems/WaveDirector.js`
- Test: `tests/entities.test.js`
- Test: `tests/systems.test.js`

**Interfaces:**
- Consumes: `getStageConfig`, `STAGES` (`src/config/stages.js`).
- Produces:
  - `Enemy.reset(typeId, x, y, hpScale = 1, dmgScale = 1, stageFeatures = null)` — persists `this.dmgScale`, `this.stageFeatures`, `this.secondRingTimer = 0`, `this.enraged = false`, `this.bossPatternIndex = 0`.
  - `Enemy.update(dt, player, gameMap, enemyCallbacks)` — accepts either legacy `spawnEnemyProjectile` function OR `{ spawnProjectile, spawnHazard, summonMinions, onBossEnraged }`.
  - `CombatSystem.enemyHazards` (array, cap `24`, cleared in `clearHazards()`), `spawnEnemyHazard(opts)`.
  - `WaveDirector(context, stageConfig = getStageConfig(1))`:
    - Getter `isOvertime`: `this.elapsed >= MATCH_DURATION && Boolean(this.finalBossSpawned && this.finalBossRef && this.finalBossRef.active)`.
    - `update(dt)`: returns `'victory'` ONLY when `this.finalBossSpawned && this.finalBossRef && !this.finalBossRef.active` (never auto-wins at `180s` while Boss lives!). Caps `timeRamp` at `Math.min(this.elapsed, MATCH_DURATION)`.
    - `summonEscortMinions(bossX, bossY)`: spawns up to `3` bats + `1` acolyte while respecting `maxNormalEnemies = 28` and pool capacity.

- [ ] **Step 1: Add failing tests in `tests/entities.test.js` and `tests/systems.test.js`**

- In `tests/entities.test.js`:
  - Stage 2+ Mini-Boss charges & fires 8-shot 360° wave scaled by `dmgScale`; Stage 5+ Mini-Boss alternates clamped dash.
  - Stage 3+ Acolyte fires 3-bolt spread scaled by `dmgScale`.
  - Stage 5+ Charger emits `charger_nova` hazard at end of dash.
  - Stage 4+/6+/7 Final Boss: triggers `bossMeteor` (clamped inside `[60, 2340]` when player is in corner), `bossDoubleRing` (`secondRingTimer` fires 2nd ring), `bossSummon`, and `<50% HP` `enraged = true` reducing cooldown & spawning 5 meteors.
- In `tests/systems.test.js`:
  - `WaveDirector` at `elapsed = 185s` with living Final Boss returns `'playing'` (NOT `'victory'`), `isOvertime === true`, normal enemy `timeRamp` caps at `180s`, and killing Final Boss at `210s` returns `'victory'`.
  - `WaveDirector.summonEscortMinions` respects `28` normal-enemy cap without deleting the Boss.
  - `CombatSystem.enemyHazards` damages player on expiry (respects `invulnTimer`), caps at `24`, and clears cleanly via `clearHazards()`.

- [ ] **Step 2: Run entities and systems tests to verify RED**

Run: `node tests/run_tests.mjs entities` and `node tests/run_tests.mjs systems`
Expected: FAIL on missing stage skills, hazards, and overtime Boss-kill rule.

- [ ] **Step 3: Implement high-stage AI in `src/entities/Enemy.js`, `enemyHazards` in `src/systems/CombatSystem.js`, and stage/overtime logic in `src/systems/WaveDirector.js`**

Implement all 5 high-stage mechanics cleanly (Spec §5.3), ensuring `Enemy._updateMiniBoss` & `Enemy._updateBoss` reuse `this.telegraph` with zero per-frame allocations and clamp meteor hazard coordinates to `[60, gameMap.width - 60]` × `[60, gameMap.height - 60]`.

- [ ] **Step 4: Run entities and systems tests to verify GREEN**

Run: `node tests/run_tests.mjs entities` and `node tests/run_tests.mjs systems`
Expected: Both `PASS`.

- [ ] **Step 5: Commit**

```bash
git add src/entities/Enemy.js src/systems/CombatSystem.js src/systems/WaveDirector.js tests/entities.test.js tests/systems.test.js
git commit -m "feat: add high-stage enemy/boss skills, hazards, and boss-kill victory flow"
```

---

### Task 5: Layered VFX for New Passives, Enemy Hazards, Boss Enrage & Procedural SFX

**Files:**
- Modify: `src/rendering/VfxRenderer.js`
- Modify: `src/rendering/Renderer.js`
- Modify: `src/audio/SoundManager.js`
- Test: `tests/rendering_audio.test.js`

**Interfaces:**
- Consumes: `skillRenderState.burnZones` (Task 3), `combat.enemyHazards` & `enemy.enraged` (Task 4).
- Produces:
  - `VfxRenderer.drawGroundLayer(ctx, skillRenderState, enemies, time, enemyHazards = null)` — draws Mage `burnZones` (glowing magenta-orange ground runes) and red contracting telegraph circles for `enemyHazards` (`meteor` & `charger_nova`).
  - `VfxRenderer.drawOverlayLayer` — draws `meteor_impact`, `charger_nova_burst`, `arc_lightning` (cyan jagged chain), `boss_enrage_burst`.
  - `Renderer.render(state)` — accepts optional `state.enemyHazards`, draws pulsing crimson rage aura around `e.enraged` Boss in `_drawEnemy`.
  - `SoundManager.play()` — supports `'meteor'`, `'summon'`, `'enrage'`, `'upgrade'`.

- [ ] **Step 1: Add failing test assertions in `tests/rendering_audio.test.js`**

Emit `meteor_impact`, `charger_nova_burst`, `arc_lightning`, `boss_enrage_burst`, pass `burnZones` in `skillRenderState`, pass `enemyHazards` with `meteor` and `charger_nova` to `renderer.render(...)`, set `e.enraged = true`, and verify `sound.play()` handles `'meteor'`, `'summon'`, `'enrage'`, `'upgrade'`. Also assert `VfxRenderer.drawGroundLayer.length >= 4` / renders cleanly without errors.

- [ ] **Step 2: Run rendering_audio test to verify RED/baseline**

Run: `node tests/run_tests.mjs rendering_audio`
*(Ensure the test includes an explicit behavioral assertion on new `SoundManager` / `VfxRenderer` support — e.g., `SoundManager.SUPPORTED_SFX` or verifying `vfx` handles new events — so RED fails before implementation.)*

- [ ] **Step 3: Implement VFX, Boss rage aura, and SFX in `src/rendering/VfxRenderer.js`, `src/rendering/Renderer.js`, and `src/audio/SoundManager.js`**

Keep all drawing calls zero-allocation and crisp for 60 FPS.

- [ ] **Step 4: Run rendering_audio test to verify GREEN**

Run: `node tests/run_tests.mjs rendering_audio`
Expected: `PASS (2/2) [suite=rendering_audio]`

- [ ] **Step 5: Commit**

```bash
git add src/rendering/VfxRenderer.js src/rendering/Renderer.js src/audio/SoundManager.js tests/rendering_audio.test.js
git commit -m "feat: add VFX for passives, enemy hazards, boss enrage, and procedural SFX"
```

---

### Task 6: GameEngine Integration, 7-Stage Lobby UI, Upgrade Modal & End-Screen Flow

**Files:**
- Modify: `src/core/GameEngine.js`
- Modify: `src/ui/UIManager.js`
- Modify: `src/main.js`
- Modify: `index.html`
- Modify: `styles/main.css`
- Test: `tests/integration.test.js`

**Interfaces:**
- Consumes: `MetaProgression` (Task 2), `getStageConfig` (Task 1), `Player(classId, x, y, metaMods)` (Task 3), `WaveDirector(ctx, stageConfig)` & `CombatSystem.enemyHazards` (Task 4).
- Produces:
  - `GameEngine`:
    - `this.meta = new MetaProgression(storage)` (optional 4th constructor arg `metaStorage = null` for deterministic tests!)
    - `selectClass(classId)`, `selectStage(stageNum)`, `startRun(classId, stageNum)` (clamps `stageNum` to `[1, unlockedStage]`)
    - `upgradeHeroStat(classId, statId)`, `upgradeHeroSkill(classId, skillSlot)`, `resetHeroUpgrades(classId)`
    - `CharacterSelect` shortcuts: `Digit1–4` select hero (sync UI & stage picker), `Enter` starts selected hero + stage.
    - `_finishRun(victory)` records crystals/unlocks via `this.meta.recordRunOutcome(...)` and passes full reward summary to `ui.showEndSummary`.
  - `UIManager`:
    - `syncMetaLobby(metaSnapshot)` — updates Crystal badge, per-card `Màn X/7` & meta-boosted stats, 7-stage button bar (`1–7`, `✓`, `🔒`), stage preview text, `BẮT ĐẦU MÀN X`, and Upgrade Modal rows.
    - `openUpgradeModal()` / `closeUpgradeModal()`.
    - `updateHud` displays `Màn X • <mapName>` and switches timer to `'HẠ BOSS!'` when `d.isOvertime` is true.
    - `showEndSummary` displays crystals earned, `Đã mở khóa Màn X+1!` badge, and `Sang Màn X+1` / `Chơi lại Màn X` / `Nâng cấp nhân vật` / `Về sảnh` buttons.

- [ ] **Step 1: Update & add failing tests in `tests/integration.test.js`**

- Update the existing regression test in `tests/integration.test.js` for the two approved spec changes:
  1. `Digit2` in `CharacterSelect` selects `'warrior'` and `Enter` starts the run.
  2. Reaching `180s` with Final Boss still alive stays in `'Playing'` (`isOvertime === true`) rather than auto-winning; defeating Final Boss wins immediately and unlocks Stage 2.
- Add new integration test:
```js
test('7-stage progression & meta upgrades end-to-end: locked stage clamp, boss kill unlocks Stage 2, upgrade boosts Player HP, and restart clears hazards/burnZones', () => {
  const storeMap = new Map();
  const memStorage = { getItem: (k) => storeMap.get(k) ?? null, setItem: (k, v) => storeMap.set(k, v) };
  const canvas = document.createElement('canvas');
  canvas.width = 1000; canvas.height = 700;
  const ui = makeStubUI();
  const engine = new GameEngine(canvas, ui, new SoundManager(), memStorage);
  engine.init();

  // Attempting to launch locked Stage 5 clamps to Stage 1
  engine.startRun('mage', 5);
  assertEqual(engine.selectedStage, 1, 'locked stage clamped to 1');
  for (let i = 0; i < 35; i++) engine.step(0.05);

  // Spawn hazard & burn zone, then kill Final Boss during overtime (elapsed = 195s)
  engine.combat.spawnEnemyHazard({ kind: 'meteor', x: 1000, y: 1000, radius: 60, delay: 0.8, damage: 20 });
  engine.skills.addBurnZone(1100, 1100, 1, 40);
  engine.waveDirector.elapsed = 149.95;
  engine.step(0.05);
  engine.waveDirector.elapsed = 195;
  engine.step(0.05);
  assertEqual(engine.state, 'Playing', 'overtime stays Playing while Final Boss is alive');
  engine.enemies.release(engine.waveDirector.finalBossRef);
  engine.step(0.05);
  assertEqual(engine.state, 'Victory', 'killing Final Boss in overtime wins');
  assertEqual(ui.lastSummary.crystalsEarned, 120);
  assertEqual(ui.lastSummary.unlockedNextStage, 2);

  // Spend 50 crystals on Mage maxHp Lv.1 (+18 HP) and start Stage 2
  assertEqual(engine.upgradeHeroStat('mage', 'maxHp'), true);
  engine.startRun('mage', 2);
  assertEqual(engine.selectedStage, 2, 'Stage 2 unlocked and launched');
  assertEqual(engine.player.maxHp, 115 + 18, 'meta maxHp applied to Player');
  assertEqual(engine.combat.enemyHazards.length, 0, 'hazards cleared on restart');
  assertEqual(engine.skills.burnZones.length, 0, 'burn zones cleared on restart');
  engine.destroy();
});
```

- [ ] **Step 2: Run integration test to verify RED**

Run: `node tests/run_tests.mjs integration`
Expected: FAIL on missing `MetaProgression` wiring & overtime victory.

- [ ] **Step 3: Implement `src/core/GameEngine.js`, `src/ui/UIManager.js`, `src/main.js`, `index.html`, and `styles/main.css`**

Wire all callbacks cleanly, keep HUD dirty-checked, ensure `#screen-char-select` and `#screen-upgrade` fit cleanly at `1280×720` with responsive scroll fallback, and support clicking "Nâng cấp nhân vật" from both the lobby and the end screen.

- [ ] **Step 4: Run integration test to verify GREEN**

Run: `node tests/run_tests.mjs integration`
Expected: `PASS (4/4) [suite=integration]`

- [ ] **Step 5: Commit**

```bash
git add src/core/GameEngine.js src/ui/UIManager.js src/main.js index.html styles/main.css tests/integration.test.js
git commit -m "feat: integrate 7-stage lobby, permanent upgrade workshop, and boss-kill victory"
```

---

### Task 7: Full Suite Verification, Stress Performance Check & Docs Sync

**Files:**
- Modify: `README.md`
- Modify: `GEMINI.md`

**Interfaces:**
- Consumes: All completed changes from Tasks 1–6.
- Produces: Synchronized user & AI project docs and verified green full suite (`all`, including `meta` and `perf`).

- [ ] **Step 1: Update `README.md` and `GEMINI.md`**

Document the 7-stage campaign per character, mandatory Boss-kill victory (`HẠ BOSS!` overtime), Crystal rewards & per-hero permanent upgrade workshop (5 stats + 4 passives + 4 `Space` evolutions + 100% free refund), and high-stage Boss/enemy skills (`Stage 2–7`). Update `GEMINI.md` file tree with `stages.js`, `metaUpgrades.js`, `MetaProgression.js`, and move meta-progression from backlog to completed features.

- [ ] **Step 2: Run full automated test suite (all 10 suites including `meta` & `perf`)**

Run: `node tests/run_tests.mjs all`
Expected: `PASS (N/N) [suite=all]` with `0` failures and `perf` average frame time `< 40ms`.

- [ ] **Step 3: Commit docs and verify clean git status**

```bash
git add README.md GEMINI.md docs/superpowers/specs/2026-12-08-stages-meta-progression-boss-skills-design.md docs/superpowers/plans/2026-12-08-stages-meta-progression-boss-skills.md
git commit -m "docs: document 7-stage progression, permanent upgrades, and high-stage boss skills"
git status --short
```
Expected: Clean working tree.
