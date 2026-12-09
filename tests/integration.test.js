import { test, assert, assertEqual } from './harness.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { SoundManager } from '../src/audio/SoundManager.js';

function makeStubUI() {
  return {
    stateChanges: [],
    mapReveals: [],
    levelUpCalls: 0,
    lastOptions: null,
    lastSummary: null,
    bossNotices: [],
    setState(s, payload) { this.stateChanges.push({ s, payload }); },
    showMapReveal(mapCfg) { this.mapReveals.push(mapCfg.id); },
    showBossNotice(text) { this.bossNotices.push(text); },
    updateHud() {},
    showLevelUp(options) { this.levelUpCalls++; this.lastOptions = options; },
    showEndSummary(summary) { this.lastSummary = summary; }
  };
}

test('full run lifecycle: random map non-repeat, dt=5.0 clamp, multi-level burst, pause, boss victory, and clean retry', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 700;
  const ui = makeStubUI();
  const engine = new GameEngine(canvas, ui, new SoundManager());
  engine.init();
  assertEqual(engine.state, 'CharacterSelect');

  engine.startRun('warrior');
  const firstMap = engine.gameMap.id;
  assertEqual(engine.state, 'MapReveal');
  assertEqual(ui.mapReveals[0], firstMap);

  // Tab-switch dt=5.0s must clamp to <= 0.05s and never skip the match
  engine.step(5.0);
  assert(engine.waveDirector.elapsed <= 0.1, `dt clamped safely, elapsed=${engine.waveDirector.elapsed}`);

  // Advance past 1.5s MapReveal banner into Playing
  for (let i = 0; i < 40; i++) engine.step(0.05);
  assertEqual(engine.state, 'Playing');

  // Multi-level EXP burst queues two consecutive LevelUp modals without dropping the second
  engine.grantPlayerExp(220);
  assertEqual(engine.state, 'LevelUp');
  assert(ui.lastOptions && ui.lastOptions.length === 3, '3 upgrade cards shown');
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
  assert(engine.waveDirector.finalBossRef && engine.waveDirector.finalBossRef.active, 'final boss spawned');
  engine.enemies.release(engine.waveDirector.finalBossRef);
  engine.step(0.05);
  assertEqual(engine.state, 'Victory');
  assert(ui.lastSummary && ui.lastSummary.mapName, 'summary includes map name');

  // Retry rolls a different map and resets pools cleanly
  engine.startRun('mage');
  assert(engine.gameMap.id !== firstMap, 'retry rolls different random map');
  assertEqual(engine.enemies.activeCount, 0);
  assertEqual(engine.projectiles.activeCount, 0);
  assertEqual(engine.gems.activeCount, 0);

  // GameOver when player HP drops to 0
  for (let i = 0; i < 40; i++) engine.step(0.05);
  engine.player.hp = 0;
  engine.step(0.05);
  assertEqual(engine.state, 'GameOver');
  engine.destroy();
});

test('regression: stray keys do not leak across state transitions, Digit2 syncs UI class, dead player cannot heal, and Victory is not overridden by same-frame damage', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 700;
  const ui = makeStubUI();
  ui.syncedClass = 'gunner';
  ui.setSelectedClass = (id) => { ui.syncedClass = id; };
  const engine = new GameEngine(canvas, ui, new SoundManager());
  engine.init();

  // #2: Keyboard Digit2 in CharacterSelect selects 'warrior', then Enter starts the run
  engine.input.onKeyDown('Digit2');
  engine.step(0.05);
  engine.input.onKeyUp('Digit2');
  assertEqual(engine.state, 'CharacterSelect', 'Digit2 selects hero without auto-starting');
  assertEqual(engine.selectedClassId, 'warrior');
  assertEqual(ui.syncedClass, 'warrior', 'UI selectedClassId synced on keyboard select');
  engine.input.onKeyDown('Enter');
  engine.step(0.05);
  engine.input.onKeyUp('Enter');
  assertEqual(engine.state, 'MapReveal', 'Enter starts the selected hero run');
  assertEqual(engine.player.classId, 'warrior');

  // Advance into Playing
  for (let i = 0; i < 35; i++) engine.step(0.05);
  assertEqual(engine.state, 'Playing');

  // #1: Stray Digit1 pressed during Playing must NOT auto-select upgrade when LevelUp opens
  engine.input.onKeyDown('Digit1');
  engine.step(0.05);
  engine.grantPlayerExp(100);
  assertEqual(engine.state, 'LevelUp');
  engine.step(0.05);
  assertEqual(engine.state, 'LevelUp', 'stray Digit1 did not auto-consume LevelUp modal');
  engine.selectUpgrade(0);
  assertEqual(engine.state, 'Playing');

  // #1b: Space pressed while Paused must NOT trigger active skill upon resume
  engine.togglePause();
  engine.input.onKeyDown('Space');
  engine.step(0.05);
  engine.togglePause();
  engine.step(0.05);
  assertEqual(engine.player.activeCooldown, 0, 'queued Space during pause did not fire on resume');

  // #3a: Dead player cannot be resurrected by heal()
  engine.player.hp = 0;
  engine.player.heal(25);
  assertEqual(engine.player.hp, 0, 'heal does not resurrect dead player');

  // #3b: Past 180s with Final Boss alive stays Playing (overtime); killing Final Boss wins without same-frame lethal override
  engine.player.hp = 100;
  engine.waveDirector.elapsed = 149.95;
  engine.step(0.05);
  assert(engine.waveDirector.finalBossRef && engine.waveDirector.finalBossRef.active, 'final boss spawned');
  engine.waveDirector.elapsed = 181;
  engine.step(0.05);
  assertEqual(engine.state, 'Playing', 'overtime stays Playing while Final Boss is alive');
  assertEqual(engine.waveDirector.isOvertime, true);

  engine.player.hp = 1;
  engine.player.invulnTimer = 0;
  const e = engine.enemies.acquire();
  e.reset('zombie', engine.player.x, engine.player.y, 1, 1);
  engine.enemies.release(engine.waveDirector.finalBossRef);
  engine.step(0.05);
  assertEqual(engine.state, 'Victory', 'killing Final Boss wins immediately without same-frame lethal override');
  engine.destroy();
});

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
    engine.input.onKeyUp('Space');
    assert(engine.player.activeCooldown > 0, `${classId} Space cast entered cooldown`);
    if (classId === 'gunner') assert(engine.projectiles.activeCount >= 9, 'gunner spawned 9-bullet fan');
    if (classId === 'mage') assertEqual(engine.skills.gravityWells.length, 1, 'mage spawned gravity well');
    if (classId === 'crossbowman') assertEqual(engine.skills.arrowRainZones.length, 1, 'crossbowman spawned pinning volley');
    if (classId === 'warrior') assertEqual(engine.skills.pendingWhirlwinds.length, 1, 'warrior queued pulse 2');
    engine.render();
  }

  // Restart and returnToCharacterSelect clear all active zones and delayed pulses
  engine.returnToCharacterSelect();
  assertEqual(engine.skills.gravityWells.length, 0);
  assertEqual(engine.skills.arrowRainZones.length, 0);
  assertEqual(engine.skills.pendingWhirlwinds.length, 0);
  engine.startRun('gunner');
  assertEqual(engine.skills.gravityWells.length, 0);
  assertEqual(engine.skills.arrowRainZones.length, 0);
  assertEqual(engine.skills.pendingWhirlwinds.length, 0);
  engine.destroy();
});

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
  let syncedStage = 1;
  ui.syncMetaLobby = (snap) => { syncedStage = snap.selectedStage; };
  engine.startRun('mage', 2);
  assertEqual(engine.selectedStage, 2, 'Stage 2 unlocked and launched');
  assertEqual(syncedStage, 2, 'startRun syncs selectedStage back to UI so Pause -> Restart stays on Stage 2');
  assertEqual(engine.player.maxHp, 115 + 18, 'meta maxHp applied to Player');
  assertEqual(engine.combat.enemyHazards.length, 0, 'hazards cleared on restart');
  assertEqual(engine.skills.burnZones.length, 0, 'burn zones cleared on restart');
  engine.destroy();
});
