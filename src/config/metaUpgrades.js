export const META_STAT_MAX_LEVEL = 5;
export const META_STAT_COSTS = [50, 90, 150, 230, 340];

export const META_SKILL_MAX_LEVEL = 3;
export const META_SKILL_COSTS = [120, 220, 360];

export const META_STAT_UPGRADES = [
  {
    id: 'maxHp',
    name: 'Sinh Lực',
    icon: '♥',
    color: '#fb7185',
    perLevel: 18,
    unit: 'HP',
    desc: '+18 HP tối đa mỗi cấp (tối đa +90 HP).'
  },
  {
    id: 'damage',
    name: 'Hỏa Lực',
    icon: '⚔',
    color: '#f87171',
    perLevel: 0.1,
    unit: '%',
    desc: '+10% sát thương tổng mỗi cấp (tối đa +50%).'
  },
  {
    id: 'attackSpeed',
    name: 'Tốc Đánh',
    icon: '≫',
    color: '#fbbf24',
    perLevel: 0.06,
    unit: '%',
    desc: '-6% thời gian hồi vũ khí chính mỗi cấp (tối đa -30%).'
  },
  {
    id: 'activeCd',
    name: 'Tinh Thông Chiêu',
    icon: '✦',
    color: '#38bdf8',
    perLevel: 0.07,
    unit: '%',
    desc: '-7% hồi chiêu Space mỗi cấp (tối đa -35%, sàn 2.5s).'
  },
  {
    id: 'moveSpeed',
    name: 'Thân Pháp',
    icon: '➤',
    color: '#34d399',
    perLevel: 10,
    unit: 'tốc',
    desc: '+10 tốc độ di chuyển mỗi cấp (tối đa +50).'
  }
];

export const HERO_META_SKILLS = {
  gunner: {
    passive: {
      id: 'arc_ammo',
      name: 'Đạn Hồ Quang',
      icon: '⚡',
      color: '#38bdf8',
      levels: [
        'Mỗi loạt bắn chính thứ 4 phóng sét hồ quang nhảy 2 mục tiêu (0.55× ST).',
        'Sét hồ quang nhảy 3 mục tiêu trong 240px (0.75× ST).',
        'Sét hồ quang nhảy 4 mục tiêu trong 240px (1.0× ST).'
      ]
    },
    evolution: {
      id: 'shockwave_aftershock',
      name: 'Dư Chấn Xung Kích',
      icon: '◎',
      color: '#7dd3fc',
      levels: [
        'Space +25px bán kính, 11 viên quạt đạn & nổ sóng dư chấn lần 2 (0.65× ST).',
        'Space +45px bán kính, 11 viên quạt đạn & nổ sóng dư chấn lần 2 (0.85× ST).',
        'Space +70px bán kính, 13 viên quạt đạn & nổ sóng dư chấn lần 2 (1.1× ST).'
      ]
    }
  },
  warrior: {
    passive: {
      id: 'blood_frenzy',
      name: 'Huyết Chiến',
      icon: '🩸',
      color: '#fb7185',
      levels: [
        'Hạ quái hồi 2 HP (ICD 0.25s); dưới 50% máu tăng +15% sát thương.',
        'Hạ quái hồi 3 HP (ICD 0.25s); dưới 50% máu tăng +25% sát thương.',
        'Hạ quái hồi 4 HP (ICD 0.25s); dưới 50% máu tăng +35% sát thương.'
      ]
    },
    evolution: {
      id: 'fire_dragon_triple',
      name: 'Hỏa Long Tam Tuyệt',
      icon: '🔥',
      color: '#fb923c',
      levels: [
        'Space thêm nhịp xoáy thứ 3 (+35px, 1.55× ST) & khiên giáp +0.5s.',
        'Space thêm nhịp xoáy thứ 3 (+55px, 1.85× ST) & khiên giáp +0.9s.',
        'Space thêm nhịp xoáy thứ 3 (+75px, 2.2× ST) & khiên giáp +1.3s.'
      ]
    }
  },
  mage: {
    passive: {
      id: 'scorch_sigil',
      name: 'Ấn Ký Thiêu Đốt',
      icon: '❖',
      color: '#e879f9',
      levels: [
        'Cầu Ma Thuật để lại vùng lửa 68px (2.0s), đốt 0.22× ST/0.4s & làm chậm 25%.',
        'Vùng lửa rộng 80px (tối đa 5 vùng), đốt 0.30× ST/0.4s & làm chậm 25%.',
        'Vùng lửa rộng 92px (tối đa 5 vùng), đốt 0.40× ST/0.4s & làm chậm 25%.'
      ]
    },
    evolution: {
      id: 'twin_gravity_well',
      name: 'Song Xoáy Trọng Lực',
      icon: '◉',
      color: '#c084fc',
      levels: [
        'Space +25% ST & +25px nổ cuối, kèm dư chấn nổ lần 2 (0.55× ST).',
        'Space +50% ST & +40px nổ cuối, kèm dư chấn nổ lần 2 (0.70× ST).',
        'Space +80% ST & +55px nổ cuối, kèm dư chấn nổ lần 2 (0.90× ST).'
      ]
    }
  },
  crossbowman: {
    passive: {
      id: 'frost_pierce_bolts',
      name: 'Tên Băng Giáp',
      icon: '❄',
      color: '#34d399',
      levels: [
        'Tên nỏ làm chậm 25% (1.6s) & +25% chí mạng lên quái đang chậm/bị trói.',
        'Tên nỏ làm chậm 30% (1.6s) & +40% chí mạng lên quái đang chậm/bị trói.',
        'Tên nỏ làm chậm 35% (1.6s) & +60% chí mạng lên quái đang chậm/bị trói.'
      ]
    },
    evolution: {
      id: 'lockdown_arrowstorm',
      name: 'Bão Tên Khóa Chết',
      icon: '➶',
      color: '#6ee7b7',
      levels: [
        'Space +30px vùng mưa tên, +0.25s trói & bắn thêm 2 tên tầm nhiệt/0.4s.',
        'Space +50px vùng mưa tên, +0.45s trói & bắn thêm 3 tên tầm nhiệt/0.4s.',
        'Space +70px vùng mưa tên, +0.65s trói & bắn thêm 4 tên tầm nhiệt/0.4s.'
      ]
    }
  }
};

function clampInt(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function computeHeroMetaMods(heroState = null) {
  const stats = heroState && heroState.stats ? heroState.stats : {};
  const skills = heroState && heroState.skills ? heroState.skills : {};

  const maxHpLv = clampInt(stats.maxHp, 0, META_STAT_MAX_LEVEL);
  const damageLv = clampInt(stats.damage, 0, META_STAT_MAX_LEVEL);
  const attackSpeedLv = clampInt(stats.attackSpeed, 0, META_STAT_MAX_LEVEL);
  const activeCdLv = clampInt(stats.activeCd, 0, META_STAT_MAX_LEVEL);
  const moveSpeedLv = clampInt(stats.moveSpeed, 0, META_STAT_MAX_LEVEL);

  const passiveLevel = clampInt(skills.passive, 0, META_SKILL_MAX_LEVEL);
  const evolutionLevel = clampInt(skills.evolution, 0, META_SKILL_MAX_LEVEL);

  return {
    maxHpBonus: maxHpLv * 18,
    damageBonus: Number((damageLv * 0.1).toFixed(4)),
    attackSpeedMult: Number(Math.max(0.5, 1 - attackSpeedLv * 0.06).toFixed(4)),
    activeCdMult: Number(Math.max(0.5, 1 - activeCdLv * 0.07).toFixed(4)),
    moveSpeedBonus: moveSpeedLv * 10,
    passiveLevel,
    evolutionLevel
  };
}
