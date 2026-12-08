import { test, assert, assertEqual } from './harness.js';
import { CHARACTER_LIST, CHARACTERS, getCharacterConfig } from '../src/config/characters.js';
import {
  SECONDARY_SKILLS,
  CORE_UPGRADES,
  MAX_SECONDARY_SLOTS,
  MAX_SKILL_LEVEL,
  MAX_ARMOR
} from '../src/config/skills.js';
import {
  MAPS,
  MAP_IDS,
  WORLD_SIZE,
  TILE_SIZE,
  CHUNK_SIZE,
  CHUNK_COUNT,
  SAFE_SPAWN_RADIUS,
  pickRandomMapId
} from '../src/config/maps.js';
import {
  ENEMY_TYPES,
  WAVE_PHASES,
  BOSS_ESCORT_WAVE,
  MATCH_DURATION,
  MINI_BOSS_TIME,
  FINAL_BOSS_TIME
} from '../src/config/enemies.js';

test('4 character classes match spec stats and active skill cooldowns', () => {
  assertEqual(CHARACTER_LIST.length, 4);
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
  assertEqual(getCharacterConfig('unknown').id, 'gunner');
});

test('skill catalog defines 6 secondary skills, 7 core upgrades, and spec caps', () => {
  assertEqual(Object.keys(SECONDARY_SKILLS).length, 6);
  assertEqual(CORE_UPGRADES.length, 7);
  assertEqual(MAX_SECONDARY_SLOTS, 4);
  assertEqual(MAX_SKILL_LEVEL, 5);
  assertEqual(MAX_ARMOR, 0.65);
  for (const skill of Object.values(SECONDARY_SKILLS)) {
    assertEqual(skill.levels.length, 5, `${skill.id} has 5 levels`);
  }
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
});

test('map configs cover 3 biomes, lava is low obstacle, and random picker never repeats immediately', () => {
  assertEqual(MAP_IDS.length, 3);
  assertEqual(WORLD_SIZE, 2400);
  assertEqual(TILE_SIZE, 48);
  assertEqual(CHUNK_COUNT, 4);
  assertEqual(CHUNK_SIZE, 600);
  assertEqual(SAFE_SPAWN_RADIUS, 260);
  assert(
    MAPS.volcanic_wasteland.obstacleTypes.some((o) => o.kind === 'lava_pool' && o.height === 'low'),
    'lava pool has low height'
  );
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
  assertEqual(ENEMY_TYPES.mini_boss.hp, 750);
  assertEqual(ENEMY_TYPES.final_boss.tier, 'boss');
  assertEqual(ENEMY_TYPES.final_boss.hp, 2100);
  assertEqual(WAVE_PHASES[2].interval, 0.78);
  assertEqual(BOSS_ESCORT_WAVE.interval, 1.85);
  assertEqual(BOSS_ESCORT_WAVE.maxNormalEnemies, 28);
  assertEqual(MATCH_DURATION, 180);
  assertEqual(MINI_BOSS_TIME, 90);
  assertEqual(FINAL_BOSS_TIME, 150);
});
