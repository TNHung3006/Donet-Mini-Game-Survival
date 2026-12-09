export const MAX_STAGE = 7;

export const STAGES = [
  {
    stage: 1,
    name: 'Đêm Trăng Khởi Đầu',
    subtitle: '4 loại quái cơ bản, Mini-Boss & Boss Cuối chuẩn.',
    normalHpMult: 1.0,
    normalDmgMult: 1.0,
    bossHpMult: 1.0,
    bossDmgMult: 1.0,
    spawnIntervalMult: 1.0,
    firstClearReward: 120,
    repeatReward: 60,
    features: {
      miniBossRing: false,
      acolyteSpread: false,
      bossRingCount: 12,
      bossMeteor: false,
      chargerNova: false,
      miniBossDash: false,
      bossSummon: false,
      bossDoubleRing: false,
      bossEnrage: false
    }
  },
  {
    stage: 2,
    name: 'Rừng Sâu Thức Giấc',
    subtitle: 'Mini-Boss mở Sóng Đạn 360° (8 tia cảnh báo đỏ).',
    normalHpMult: 1.18,
    normalDmgMult: 1.1,
    bossHpMult: 1.2,
    bossDmgMult: 1.1,
    spawnIntervalMult: 0.98,
    firstClearReward: 160,
    repeatReward: 80,
    features: {
      miniBossRing: true,
      acolyteSpread: false,
      bossRingCount: 12,
      bossMeteor: false,
      chargerNova: false,
      miniBossDash: false,
      bossSummon: false,
      bossDoubleRing: false,
      bossEnrage: false
    }
  },
  {
    stage: 3,
    name: 'Bóng Tối Cổ Ngữ',
    subtitle: 'Pháp Sư Xương bắn quạt 3 tia • Boss Cuối mở Vòng Đạn 16 tia.',
    normalHpMult: 1.38,
    normalDmgMult: 1.2,
    bossHpMult: 1.45,
    bossDmgMult: 1.2,
    spawnIntervalMult: 0.96,
    firstClearReward: 210,
    repeatReward: 105,
    features: {
      miniBossRing: true,
      acolyteSpread: true,
      bossRingCount: 16,
      bossMeteor: false,
      chargerNova: false,
      miniBossDash: false,
      bossSummon: false,
      bossDoubleRing: false,
      bossEnrage: false
    }
  },
  {
    stage: 4,
    name: 'Mưa Sao Huyết Nguyệt',
    subtitle: 'Boss Cuối mở Mưa Thiên Thạch Huyết Nguyệt (4 vùng nổ đỏ).',
    normalHpMult: 1.62,
    normalDmgMult: 1.32,
    bossHpMult: 1.75,
    bossDmgMult: 1.32,
    spawnIntervalMult: 0.94,
    firstClearReward: 270,
    repeatReward: 135,
    features: {
      miniBossRing: true,
      acolyteSpread: true,
      bossRingCount: 16,
      bossMeteor: true,
      chargerNova: false,
      miniBossDash: false,
      bossSummon: false,
      bossDoubleRing: false,
      bossEnrage: false
    }
  },
  {
    stage: 5,
    name: 'Cuồng Phong Hắc Ám',
    subtitle: 'Quỷ Lao nổ xung kích khi dừng lao • Mini-Boss thêm đòn lao cảnh báo.',
    normalHpMult: 1.9,
    normalDmgMult: 1.45,
    bossHpMult: 2.1,
    bossDmgMult: 1.45,
    spawnIntervalMult: 0.92,
    firstClearReward: 340,
    repeatReward: 170,
    features: {
      miniBossRing: true,
      acolyteSpread: true,
      bossRingCount: 16,
      bossMeteor: true,
      chargerNova: true,
      miniBossDash: true,
      bossSummon: false,
      bossDoubleRing: false,
      bossEnrage: false
    }
  },
  {
    stage: 6,
    name: 'Cận Vệ Trăng Đỏ',
    subtitle: 'Boss Cuối mở Triệu Hồi Cận Vệ & Vòng Đạn Kép xoắn 2 đợt.',
    normalHpMult: 2.25,
    normalDmgMult: 1.6,
    bossHpMult: 2.5,
    bossDmgMult: 1.6,
    spawnIntervalMult: 0.9,
    firstClearReward: 430,
    repeatReward: 215,
    features: {
      miniBossRing: true,
      acolyteSpread: true,
      bossRingCount: 16,
      bossMeteor: true,
      chargerNova: true,
      miniBossDash: true,
      bossSummon: true,
      bossDoubleRing: true,
      bossEnrage: false
    }
  },
  {
    stage: 7,
    name: 'Đêm Trăng Máu',
    subtitle: 'Boss Cuối Cuồng Nộ <50% HP: hồi chiêu -30%, 5 Thiên Thạch liên hoàn!',
    normalHpMult: 2.65,
    normalDmgMult: 1.75,
    bossHpMult: 3.0,
    bossDmgMult: 1.75,
    spawnIntervalMult: 0.88,
    firstClearReward: 600,
    repeatReward: 300,
    features: {
      miniBossRing: true,
      acolyteSpread: true,
      bossRingCount: 16,
      bossMeteor: true,
      chargerNova: true,
      miniBossDash: true,
      bossSummon: true,
      bossDoubleRing: true,
      bossEnrage: true
    }
  }
];

export function getStageConfig(stageNum) {
  const n = Number(stageNum);
  const clamped = Number.isFinite(n)
    ? Math.max(1, Math.min(MAX_STAGE, Math.floor(n)))
    : 1;
  return STAGES[clamped - 1];
}
