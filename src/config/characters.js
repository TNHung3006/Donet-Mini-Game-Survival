export const CHARACTERS = {
  gunner: {
    id: 'gunner',
    name: 'Xạ Thủ',
    subtitle: 'Gunner',
    role: 'Cân bằng • Bắn nhanh',
    description: 'Chiến binh tầm xa cơ động với Súng Năng Lượng tốc độ cao và khả năng lăn né xả đạn.',
    primaryColor: '#38bdf8',
    accentColor: '#bae6fd',
    maxHp: 110,
    speed: 245,
    armor: 0.05,
    pickupRadius: 130,
    weapon: {
      name: 'Súng Năng Lượng',
      kind: 'bullet',
      damage: 24,
      cooldown: 0.42,
      projectileSpeed: 640,
      projectileRadius: 6,
      pierce: 0,
      splashRadius: 0,
      color: '#fde047',
      range: 540
    },
    activeSkill: {
      id: 'tactical_roll',
      name: 'Lăn Né Xả Đạn',
      description: 'Lướt né bất tử ngắn và bắn quạt 7 viên đạn tỏa phía trước.',
      cooldown: 6,
      dashSpeed: 640,
      dashDuration: 0.28,
      burstCount: 7,
      burstDamageMult: 0.85
    }
  },
  warrior: {
    id: 'warrior',
    name: 'Chiến Binh',
    subtitle: 'Warrior',
    role: 'Trâu bò • Cận chiến',
    description: 'Hiệp sĩ giáp nặng vung Trọng Kiếm chém quét rộng, đẩy lùi và càn quét vòng vây.',
    primaryColor: '#f87171',
    accentColor: '#fde68a',
    maxHp: 150,
    speed: 225,
    armor: 0.15,
    pickupRadius: 135,
    weapon: {
      name: 'Trọng Kiếm',
      kind: 'melee',
      damage: 42,
      cooldown: 0.72,
      meleeRange: 122,
      arcDegrees: 130,
      knockback: 185,
      color: '#fbbf24',
      range: 220
    },
    activeSkill: {
      id: 'whirlwind_charge',
      name: 'Xoáy Kiếm Xung Kích',
      description: 'Lao ngắn tới trước và chém xoáy 360° rực lửa đẩy văng toàn bộ quái xung quanh.',
      cooldown: 7,
      dashSpeed: 540,
      dashDuration: 0.22,
      whirlRadius: 165,
      whirlDamageMult: 1.85,
      shieldDuration: 1.5
    }
  },
  mage: {
    id: 'mage',
    name: 'Pháp Sư',
    subtitle: 'Mage',
    role: 'Bùng nổ • Diện rộng',
    description: 'Triệu hồi Cầu Ma Thuật nổ lan diện rộng và dịch chuyển tức thời để thoát vây.',
    primaryColor: '#c084fc',
    accentColor: '#f0abfc',
    maxHp: 90,
    speed: 235,
    armor: 0,
    pickupRadius: 145,
    weapon: {
      name: 'Cầu Ma Thuật',
      kind: 'orb',
      damage: 38,
      cooldown: 0.92,
      projectileSpeed: 400,
      projectileRadius: 11,
      pierce: 0,
      splashRadius: 72,
      color: '#d946ef',
      range: 520
    },
    activeSkill: {
      id: 'arcane_blink',
      name: 'Dịch Chuyển Bùng Nổ',
      description: 'Dịch chuyển tức thời theo hướng di chuyển và kích nổ vòng ma thuật làm chậm quái.',
      cooldown: 8,
      blinkDistance: 210,
      novaRadius: 175,
      novaDamageMult: 1.9,
      slowFactor: 0.45,
      slowDuration: 2.5
    }
  },
  crossbowman: {
    id: 'crossbowman',
    name: 'Thợ Săn',
    subtitle: 'Crossbowman',
    role: 'Cơ động • Xuyên giáp',
    description: 'Xạ thủ tốc độ cao với Nỏ Liên Thanh bắn tên xuyên mục tiêu và trút Mưa Tên.',
    primaryColor: '#34d399',
    accentColor: '#a7f3d0',
    maxHp: 100,
    speed: 265,
    armor: 0.05,
    pickupRadius: 135,
    weapon: {
      name: 'Nỏ Liên Thanh',
      kind: 'bolt',
      damage: 21,
      cooldown: 0.36,
      projectileSpeed: 760,
      projectileRadius: 5,
      pierce: 1,
      splashRadius: 0,
      color: '#4ade80',
      range: 580
    },
    activeSkill: {
      id: 'arrow_rain',
      name: 'Mưa Tên Liên Hoàn',
      description: 'Tăng tốc chạy ngắn đồng thời trút mưa tên ánh sáng xuống cụm quái gần nhất trong 1.2s.',
      cooldown: 6.5,
      speedBoostDuration: 1.4,
      speedBoostMult: 1.38,
      rainDuration: 1.2,
      rainRadius: 145,
      rainDamagePerTick: 22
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
