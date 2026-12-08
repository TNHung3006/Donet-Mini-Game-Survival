export const MATCH_DURATION = 180;
export const MINI_BOSS_TIME = 90;
export const FINAL_BOSS_TIME = 150;

export const ENEMY_TYPES = {
  bat: {
    id: 'bat',
    name: 'Dơi Bóng Đêm',
    tier: 'normal',
    behavior: 'chase',
    flying: true,
    radius: 13,
    hp: 26,
    speed: 148,
    damage: 8,
    exp: 10,
    color: '#a855f7'
  },
  zombie: {
    id: 'zombie',
    name: 'Thây Ma Rừng',
    tier: 'normal',
    behavior: 'chase',
    flying: false,
    radius: 18,
    hp: 72,
    speed: 82,
    damage: 14,
    exp: 18,
    color: '#4ade80'
  },
  acolyte: {
    id: 'acolyte',
    name: 'Pháp Sư Xương',
    tier: 'normal',
    behavior: 'ranged',
    flying: false,
    radius: 16,
    hp: 52,
    speed: 96,
    damage: 10,
    projectileDamage: 12,
    projectileSpeed: 235,
    shootCooldown: 2.6,
    preferredRange: 300,
    exp: 22,
    color: '#f43f5e'
  },
  charger: {
    id: 'charger',
    name: 'Quỷ Lao',
    tier: 'normal',
    behavior: 'charger',
    flying: false,
    radius: 17,
    hp: 68,
    speed: 102,
    damage: 18,
    dashSpeed: 420,
    dashRange: 270,
    windupDuration: 0.55,
    dashCooldown: 3.4,
    exp: 25,
    color: '#f97316'
  },
  mini_boss: {
    id: 'mini_boss',
    name: 'Kỵ Sĩ Hắc Ám',
    tier: 'miniboss',
    behavior: 'miniboss',
    flying: false,
    radius: 30,
    hp: 750,
    speed: 98,
    damage: 24,
    exp: 0, // drops Mini-Boss Chest instead
    color: '#f43f5e'
  },
  final_boss: {
    id: 'final_boss',
    name: 'Chúa Tể Trăng Đỏ',
    tier: 'boss',
    behavior: 'boss',
    flying: false,
    radius: 40,
    hp: 2100,
    speed: 92,
    damage: 30,
    ringCount: 12,
    ringChargeDuration: 0.6,
    ringProjectileSpeed: 250,
    ringProjectileDamage: 16,
    dashWindupDuration: 0.8,
    dashSpeed: 510,
    dashRange: 420,
    skillCooldown: 3.6,
    exp: 150,
    color: '#ec4899'
  }
};

export const WAVE_PHASES = [
  { start: 0, end: 45, interval: 1.05, batchMin: 1, batchMax: 2, weights: { bat: 0.6, zombie: 0.4 } },
  { start: 45, end: 90, interval: 0.85, batchMin: 2, batchMax: 3, weights: { bat: 0.42, zombie: 0.36, acolyte: 0.22 } },
  { start: 90, end: 150, interval: 0.78, batchMin: 2, batchMax: 4, weights: { bat: 0.3, zombie: 0.28, acolyte: 0.22, charger: 0.2 } },
  { start: 150, end: 180, interval: 0.65, batchMin: 2, batchMax: 4, weights: { bat: 0.3, zombie: 0.25, acolyte: 0.23, charger: 0.22 } }
];

export const BOSS_ESCORT_WAVE = {
  interval: 1.85,
  batchMin: 1,
  batchMax: 2,
  maxNormalEnemies: 28,
  weights: { bat: 0.35, zombie: 0.25, acolyte: 0.2, charger: 0.2 }
};
