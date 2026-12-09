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
