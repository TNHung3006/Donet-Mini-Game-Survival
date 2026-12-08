export const CHARACTERS = {
  gunner: {
    id: 'gunner',
    name: 'Xạ Thủ',
    subtitle: 'Gunner',
    role: 'Tầm xa • Phá vòng vây',
    description: 'Chiến binh tầm xa hỏa lực cao, đẩy văng quái áp sát bằng Sóng Xung Kích và loạt đạn áp chế.',
    primaryColor: '#38bdf8',
    accentColor: '#bae6fd',
    maxHp: 125,
    speed: 250,
    armor: 0.05,
    pickupRadius: 135,
    weapon: {
      name: 'Súng Năng Lượng',
      kind: 'bullet',
      damage: 30,
      cooldown: 0.38,
      projectileSpeed: 640,
      projectileRadius: 6,
      pierce: 0,
      splashRadius: 0,
      color: '#fde047',
      range: 540
    },
    activeSkill: {
      id: 'shockwave_barrage',
      name: 'Sóng Xung Kích Áp Chế',
      description: 'Nổ sóng xung kích 360° hất văng & làm chậm quái áp sát, đồng thời bắn quạt 9 viên đạn xung kích đẩy lùi mạnh.',
      cooldown: 6,
      invulnDuration: 0.2,
      shockwaveRadius: 205,
      shockwaveDamageMult: 1.45,
      shockwaveKnockback: 460,
      slowFactor: 0.35,
      slowDuration: 1.2,
      burstCount: 9,
      burstSpread: 1.05,
      burstDamageMult: 1.0,
      burstKnockback: 220
    }
  },
  warrior: {
    id: 'warrior',
    name: 'Chiến Binh',
    subtitle: 'Warrior',
    role: 'Trâu bò • Cận chiến',
    description: 'Hiệp sĩ giáp nặng vung Trọng Kiếm chém quét rộng và tung Xoáy Kiếm Hỏa Long càn quét vòng vây.',
    primaryColor: '#f87171',
    accentColor: '#fde68a',
    maxHp: 170,
    speed: 232,
    armor: 0.15,
    pickupRadius: 140,
    weapon: {
      name: 'Trọng Kiếm',
      kind: 'melee',
      damage: 48,
      cooldown: 0.66,
      meleeRange: 134,
      arcDegrees: 135,
      knockback: 195,
      color: '#fbbf24',
      range: 230
    },
    activeSkill: {
      id: 'whirlwind_charge',
      name: 'Xoáy Kiếm Hỏa Long',
      description: 'Lao ngắn tới trước, tung xoáy kiếm lửa 2 nhịp hất văng toàn bộ quái quanh người và tạo khiên giảm sát thương.',
      cooldown: 6.8,
      dashSpeed: 540,
      dashDuration: 0.22,
      whirlRadius: 185,
      pulse1DamageMult: 1.35,
      pulse1Knockback: 340,
      pulse2Delay: 0.22,
      pulse2DamageMult: 1.45,
      pulse2Knockback: 380,
      shieldDuration: 2.0
    }
  },
  mage: {
    id: 'mage',
    name: 'Pháp Sư',
    subtitle: 'Mage',
    role: 'Khống chế • Diện rộng',
    description: 'Triệu hồi Cầu Ma Thuật nổ lan và Xoáy Trọng Lực hút gom, làm chậm quái ở tầm xa rồi phát nổ.',
    primaryColor: '#c084fc',
    accentColor: '#f0abfc',
    maxHp: 115,
    speed: 240,
    armor: 0.05,
    pickupRadius: 145,
    weapon: {
      name: 'Cầu Ma Thuật',
      kind: 'orb',
      damage: 46,
      cooldown: 0.78,
      projectileSpeed: 420,
      projectileRadius: 11,
      pierce: 0,
      splashRadius: 88,
      color: '#d946ef',
      range: 530
    },
    activeSkill: {
      id: 'gravity_well',
      name: 'Xoáy Trọng Lực',
      description: 'Triệu hồi hố đen ma thuật hút gom, làm chậm nặng quái ở tầm xa rồi kích nổ diện rộng cực mạnh.',
      cooldown: 7.5,
      castRange: 520,
      fallbackDist: 220,
      duration: 2.4,
      radius: 175,
      pullRadius: 205,
      pullSpeed: 195,
      slowFactor: 0.55,
      tickInterval: 0.3,
      tickDamageMult: 0.42,
      detonateRadius: 205,
      detonateDamageMult: 2.2,
      detonateKnockback: 220
    }
  },
  crossbowman: {
    id: 'crossbowman',
    name: 'Thợ Săn',
    subtitle: 'Crossbowman',
    role: 'Thả diều • Xuyên giáp',
    description: 'Xạ thủ cơ động với Nỏ Liên Thanh xuyên mục tiêu và Mưa Tên Ghim Chân khóa chặt đàn quái.',
    primaryColor: '#34d399',
    accentColor: '#a7f3d0',
    maxHp: 115,
    speed: 270,
    armor: 0.05,
    pickupRadius: 140,
    weapon: {
      name: 'Nỏ Liên Thanh',
      kind: 'bolt',
      damage: 28,
      cooldown: 0.33,
      projectileSpeed: 760,
      projectileRadius: 5,
      pierce: 1,
      splashRadius: 0,
      color: '#4ade80',
      range: 580
    },
    activeSkill: {
      id: 'pinning_volley',
      name: 'Mưa Tên Ghim Chân',
      description: 'Tăng tốc chạy thả diều và trút mưa tên khóa chân, làm chậm nặng cụm quái gần nhất trong 1.8s.',
      cooldown: 6.5,
      castRange: 540,
      fallbackDist: 220,
      speedBoostDuration: 1.8,
      speedBoostMult: 1.42,
      rainDuration: 1.8,
      rainRadius: 175,
      rootDuration: 0.65,
      initialDamageMult: 0.9,
      tickInterval: 0.2,
      tickDamageMult: 0.65,
      slowFactor: 0.6,
      slowDuration: 0.55
    }
  }
};

export const CHARACTER_LIST = [
  CHARACTERS.gunner,
  CHARACTERS.warrior,
  CHARACTERS.mage,
  CHARACTERS.crossbowman
];

export function getCharacterConfig(id) {
  return CHARACTERS[id] || CHARACTERS.gunner;
}
