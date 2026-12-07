import {
  SECONDARY_SKILL_LIST,
  CORE_UPGRADES,
  MAX_SECONDARY_SLOTS,
  MAX_SKILL_LEVEL
} from '../config/skills.js';

export class PowerUpSystem {
  /**
   * Builds eligible upgrade cards and draws up to `count` unique options.
   */
  rollOptions(player, count = 3, rng = Math.random) {
    const pool = [];
    const ownedCount = player.secondarySkills.size;

    // Eligible secondary skills (upgrade owned < Lv.5, or new skill if slots < 4)
    for (let i = 0; i < SECONDARY_SKILL_LIST.length; i++) {
      const skill = SECONDARY_SKILL_LIST[i];
      const curLv = player.secondarySkills.get(skill.id) || 0;
      if (curLv >= MAX_SKILL_LEVEL) continue;
      if (curLv === 0 && ownedCount >= MAX_SECONDARY_SLOTS) continue;

      const nextLv = curLv + 1;
      pool.push({
        id: skill.id,
        kind: 'secondary',
        name: skill.name,
        icon: skill.icon,
        color: skill.color,
        badge: curLv === 0 ? 'KỸ NĂNG MỚI' : `Lv.${curLv} → Lv.${nextLv}`,
        description: skill.levels[nextLv - 1].desc,
        nextLevel: nextLv
      });
    }

    // Eligible core weapon & stat upgrades
    for (let i = 0; i < CORE_UPGRADES.length; i++) {
      const up = CORE_UPGRADES[i];
      const curStacks = player.upgradeCounts.get(up.id) || 0;
      if (curStacks >= up.maxStacks) continue;
      if (up.isEligible && !up.isEligible(player)) continue;

      pool.push({
        id: up.id,
        kind: 'core',
        name: up.name,
        icon: up.icon,
        color: up.color,
        badge: `Nâng cấp ${curStacks + 1}/${up.maxStacks}`,
        description: up.descriptionFor ? up.descriptionFor(player) : up.description,
        _upgradeRef: up
      });
    }

    // Fallback emergency heal card if everything is maxed out
    if (pool.length === 0) {
      pool.push({
        id: 'emergency_heal',
        kind: 'fallback',
        name: 'Hồi Phục Toàn Phần',
        icon: '✚',
        color: '#4ade80',
        badge: 'Hồi phục',
        description: 'Hồi đầy 100% máu và tăng +10% sát thương.',
        _apply(p) {
          p.hp = p.maxHp;
          p.damageMult += 0.1;
        }
      });
    }

    // Fisher-Yates partial shuffle for unique picks
    const chosen = [];
    const n = Math.min(count, pool.length);
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(rng() * (pool.length - i));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
      chosen.push(pool[i]);
    }
    return chosen;
  }

  applyOption(player, card) {
    if (!card) return;
    if (card.kind === 'secondary') {
      const cur = player.secondarySkills.get(card.id) || 0;
      player.secondarySkills.set(card.id, Math.min(MAX_SKILL_LEVEL, cur + 1));
    } else if (card.kind === 'core' && card._upgradeRef) {
      card._upgradeRef.apply(player);
      const cur = player.upgradeCounts.get(card.id) || 0;
      player.upgradeCounts.set(card.id, cur + 1);
    } else if (card._apply) {
      card._apply(player);
    }
  }
}
