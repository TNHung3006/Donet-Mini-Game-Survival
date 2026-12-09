import { MAX_STAGE, getStageConfig } from '../config/stages.js';
import {
  META_STAT_MAX_LEVEL,
  META_STAT_COSTS,
  META_STAT_UPGRADES,
  META_SKILL_MAX_LEVEL,
  META_SKILL_COSTS,
  computeHeroMetaMods
} from '../config/metaUpgrades.js';

export const META_STORAGE_KEY = 'mini_survivors_meta_v1';

const HERO_IDS = ['gunner', 'warrior', 'mage', 'crossbowman'];
const STAT_IDS = META_STAT_UPGRADES.map((u) => u.id);
const SKILL_SLOTS = ['passive', 'evolution'];

function clampInt(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function createDefaultHeroState() {
  return {
    unlockedStage: 1,
    clearedStages: [],
    stats: {
      maxHp: 0,
      damage: 0,
      attackSpeed: 0,
      activeCd: 0,
      moveSpeed: 0
    },
    skills: {
      passive: 0,
      evolution: 0
    }
  };
}

function normalizeHeroState(raw) {
  const state = createDefaultHeroState();
  if (!raw || typeof raw !== 'object') return state;

  state.unlockedStage = clampInt(raw.unlockedStage, 1, MAX_STAGE);

  if (Array.isArray(raw.clearedStages)) {
    const unique = new Set();
    for (const s of raw.clearedStages) {
      const n = Number(s);
      if (Number.isInteger(n) && n >= 1 && n <= MAX_STAGE) {
        unique.add(n);
      }
    }
    state.clearedStages = Array.from(unique).sort((a, b) => a - b);
    if (state.clearedStages.length > 0) {
      const maxCleared = state.clearedStages[state.clearedStages.length - 1];
      state.unlockedStage = Math.max(state.unlockedStage, Math.min(MAX_STAGE, maxCleared + 1));
    }
  }

  if (raw.stats && typeof raw.stats === 'object') {
    for (const id of STAT_IDS) {
      state.stats[id] = clampInt(raw.stats[id], 0, META_STAT_MAX_LEVEL);
    }
  }

  if (raw.skills && typeof raw.skills === 'object') {
    for (const slot of SKILL_SLOTS) {
      state.skills[slot] = clampInt(raw.skills[slot], 0, META_SKILL_MAX_LEVEL);
    }
  }

  return state;
}

function resolveDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class MetaProgression {
  constructor(storage = null) {
    this.storage = storage || resolveDefaultStorage();
    this.data = this._createDefaultData();
    this.load();
  }

  _createDefaultData() {
    const heroes = {};
    for (const id of HERO_IDS) {
      heroes[id] = createDefaultHeroState();
    }
    return {
      version: 1,
      crystals: 0,
      heroes
    };
  }

  _resolveClassId(classId) {
    return HERO_IDS.includes(classId) ? classId : 'gunner';
  }

  load() {
    this.data = this._createDefaultData();
    if (!this.storage) return;

    let rawText = null;
    try {
      rawText = this.storage.getItem(META_STORAGE_KEY);
    } catch {
      return;
    }
    if (!rawText || typeof rawText !== 'string') return;

    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') return;
      this.data.crystals = clampInt(parsed.crystals, 0, 999999999);
      const rawHeroes = parsed.heroes && typeof parsed.heroes === 'object' ? parsed.heroes : {};
      for (const id of HERO_IDS) {
        this.data.heroes[id] = normalizeHeroState(rawHeroes[id]);
      }
    } catch {
      this.data = this._createDefaultData();
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(META_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Safe in-memory fallback when storage quota or permissions fail
    }
  }

  getCrystals() {
    return this.data.crystals;
  }

  getHeroState(classId) {
    return this.data.heroes[this._resolveClassId(classId)];
  }

  getHeroModifiers(classId) {
    return computeHeroMetaMods(this.getHeroState(classId));
  }

  getStatUpgradeCost(classId, statId) {
    if (!STAT_IDS.includes(statId)) return null;
    const lv = this.getHeroState(classId).stats[statId];
    if (lv >= META_STAT_MAX_LEVEL) return null;
    return META_STAT_COSTS[lv];
  }

  getSkillUpgradeCost(classId, skillSlot) {
    if (!SKILL_SLOTS.includes(skillSlot)) return null;
    const lv = this.getHeroState(classId).skills[skillSlot];
    if (lv >= META_SKILL_MAX_LEVEL) return null;
    return META_SKILL_COSTS[lv];
  }

  upgradeStat(classId, statId) {
    const cost = this.getStatUpgradeCost(classId, statId);
    if (cost === null || this.data.crystals < cost) return false;
    const hero = this.getHeroState(classId);
    this.data.crystals -= cost;
    hero.stats[statId] += 1;
    this.save();
    return true;
  }

  upgradeSkill(classId, skillSlot) {
    const cost = this.getSkillUpgradeCost(classId, skillSlot);
    if (cost === null || this.data.crystals < cost) return false;
    const hero = this.getHeroState(classId);
    this.data.crystals -= cost;
    hero.skills[skillSlot] += 1;
    this.save();
    return true;
  }

  getHeroSpentCrystals(classId) {
    const hero = this.getHeroState(classId);
    let total = 0;
    for (const id of STAT_IDS) {
      const lv = hero.stats[id];
      for (let i = 0; i < lv; i++) total += META_STAT_COSTS[i];
    }
    for (const slot of SKILL_SLOTS) {
      const lv = hero.skills[slot];
      for (let i = 0; i < lv; i++) total += META_SKILL_COSTS[i];
    }
    return total;
  }

  resetHeroUpgrades(classId) {
    const refunded = this.getHeroSpentCrystals(classId);
    if (refunded <= 0) return 0;
    const hero = this.getHeroState(classId);
    for (const id of STAT_IDS) hero.stats[id] = 0;
    for (const slot of SKILL_SLOTS) hero.skills[slot] = 0;
    this.data.crystals += refunded;
    this.save();
    return refunded;
  }

  recordRunOutcome({ classId, stage, victory, elapsed = 0 }) {
    const stageCfg = getStageConfig(stage);
    const hero = this.getHeroState(classId);
    let crystalsEarned = 0;
    let firstClearBonus = 0;
    let unlockedNextStage = null;

    if (victory) {
      const isFirstClear = !hero.clearedStages.includes(stageCfg.stage);
      crystalsEarned = isFirstClear ? stageCfg.firstClearReward : stageCfg.repeatReward;
      firstClearBonus = isFirstClear
        ? Math.max(0, stageCfg.firstClearReward - stageCfg.repeatReward)
        : 0;
      if (isFirstClear) {
        hero.clearedStages.push(stageCfg.stage);
        hero.clearedStages.sort((a, b) => a - b);
      }
      const nextStage = Math.min(MAX_STAGE, stageCfg.stage + 1);
      if (nextStage > hero.unlockedStage) {
        hero.unlockedStage = nextStage;
        unlockedNextStage = nextStage;
      }
    } else {
      const safeElapsed = Math.max(0, Number(elapsed) || 0);
      const ratio = Math.min(0.6, (Math.min(safeElapsed, 180) / 180) * 0.65);
      crystalsEarned = Math.max(15, Math.round(stageCfg.repeatReward * ratio));
    }

    this.data.crystals += crystalsEarned;
    this.save();

    return {
      crystalsEarned,
      firstClearBonus,
      unlockedNextStage,
      totalCrystals: this.data.crystals
    };
  }
}
