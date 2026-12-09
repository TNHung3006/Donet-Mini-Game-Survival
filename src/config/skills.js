export const MAX_SECONDARY_SLOTS = 4;
export const MAX_SKILL_LEVEL = 5;
export const MAX_ARMOR = 0.65;

export const SECONDARY_SKILLS = {
  orbiting_orbs: {
    id: 'orbiting_orbs',
    name: 'Cầu Năng Lượng Xoay',
    icon: '◉',
    color: '#38bdf8',
    summary: 'Các quả cầu phát sáng quay nhanh quanh nhân vật cắt xuyên quái.',
    levels: [
      { count: 2, radius: 90, speed: 3.2, damage: 22, desc: 'Triệu hồi 2 cầu năng lượng xoay rộng quanh người.' },
      { count: 3, radius: 98, speed: 3.6, damage: 30, desc: '+1 quả cầu, tăng sát thương & tốc xoay.' },
      { count: 4, radius: 106, speed: 4.0, damage: 40, desc: '+1 quả cầu, mở rộng vòng bảo vệ.' },
      { count: 5, radius: 115, speed: 4.4, damage: 50, desc: '+1 quả cầu, tăng mạnh sát thương.' },
      { count: 6, radius: 124, speed: 4.8, damage: 62, desc: 'Tối đa 6 cầu năng lượng xoay siêu tốc.' }
    ]
  },
  chain_lightning: {
    id: 'chain_lightning',
    name: 'Sét Liên Hoàn',
    icon: '⚡',
    color: '#fde047',
    summary: 'Giật tia sét sáng chói nhảy chuỗi cực nhanh giữa các quái.',
    levels: [
      { targets: 3, cooldown: 1.85, damage: 44, range: 420, desc: 'Giật sét đánh 3 mục tiêu liên tiếp tầm rộng.' },
      { targets: 4, cooldown: 1.6, damage: 58, range: 455, desc: 'Nhảy chuỗi 4 mục tiêu, hồi nhanh hơn.' },
      { targets: 5, cooldown: 1.38, damage: 74, range: 490, desc: 'Nhảy chuỗi 5 mục tiêu, sát thương cao.' },
      { targets: 6, cooldown: 1.18, damage: 94, range: 525, desc: 'Nhảy chuỗi 6 mục tiêu tầm siêu rộng.' },
      { targets: 8, cooldown: 1.0, damage: 118, range: 560, desc: 'Bão sét 8 mục tiêu giật liên hồi.' }
    ]
  },
  fire_nova: {
    id: 'fire_nova',
    name: 'Vòng Lửa Địa Ngục',
    icon: '🔥',
    color: '#fb923c',
    summary: 'Tỏa sóng lửa xung kích rộng thiêu đốt & đẩy lùi quái xung quanh.',
    levels: [
      { radius: 160, cooldown: 2.5, damage: 48, desc: 'Phát sóng lửa rộng 160px quanh người.' },
      { radius: 192, cooldown: 2.2, damage: 65, desc: 'Mở rộng 192px, hồi nhanh & sát thương cao.' },
      { radius: 225, cooldown: 1.9, damage: 84, desc: 'Sóng lửa 225px thiêu đốt đàn quái.' },
      { radius: 260, cooldown: 1.6, damage: 106, desc: 'Vòng lửa diện rộng 260px uy lực lớn.' },
      { radius: 295, cooldown: 1.35, damage: 130, desc: 'Địa ngục hỏa 295px bùng nổ liên tục.' }
    ]
  },
  frost_aura: {
    id: 'frost_aura',
    name: 'Vòng Băng Giá',
    icon: '❄',
    color: '#67e8f9',
    summary: 'Trường băng rộng làm chậm quái 40–60% và gây sát thương lạnh dày đặc.',
    levels: [
      { radius: 150, slow: 0.4, tickInterval: 0.6, damage: 15, desc: 'Trường băng 150px làm chậm 40% quái ở gần.' },
      { radius: 175, slow: 0.45, tickInterval: 0.54, damage: 22, desc: 'Mở rộng 175px, làm chậm 45%.' },
      { radius: 200, slow: 0.5, tickInterval: 0.48, damage: 30, desc: 'Làm chậm 50% và tăng mạnh sát thương băng.' },
      { radius: 225, slow: 0.55, tickInterval: 0.42, damage: 40, desc: 'Trường băng 225px làm chậm 55%.' },
      { radius: 250, slow: 0.6, tickInterval: 0.36, damage: 52, desc: 'Bão băng 250px làm chậm 60% liên hồi.' }
    ]
  },
  homing_starbolts: {
    id: 'homing_starbolts',
    name: 'Sao Băng Tầm Nhiệt',
    icon: '✦',
    color: '#f0abfc',
    summary: 'Phóng loạt tia sao uốn cong tự truy đuổi mục tiêu cực nhanh.',
    levels: [
      { count: 2, cooldown: 1.45, damage: 36, speed: 440, desc: 'Phóng 2 sao băng tầm nhiệt tự đuổi quái.' },
      { count: 3, cooldown: 1.3, damage: 46, speed: 475, desc: 'Phóng 3 sao băng tăng tốc độ bay.' },
      { count: 4, cooldown: 1.15, damage: 58, speed: 510, desc: 'Phóng 4 sao băng dồn sát thương mạnh.' },
      { count: 5, cooldown: 1.0, damage: 70, speed: 545, desc: 'Phóng 5 sao băng truy đuổi liên tục.' },
      { count: 6, cooldown: 0.85, damage: 84, speed: 580, desc: 'Mưa 6 sao băng tầm nhiệt siêu tốc.' }
    ]
  },
  boomerang_blades: {
    id: 'boomerang_blades',
    name: 'Lưỡi Dao Gió',
    icon: '☽',
    color: '#4ade80',
    summary: 'Ném loạt lưỡi dao xoáy bay xuyên quái rồi quay ngược trở về.',
    levels: [
      { count: 2, cooldown: 1.75, damage: 40, speed: 520, desc: 'Ném 2 lưỡi dao gió đối xứng xuyên quái.' },
      { count: 3, cooldown: 1.55, damage: 52, speed: 555, desc: 'Ném 3 lưỡi dao gió tăng sát thương.' },
      { count: 3, cooldown: 1.38, damage: 66, speed: 590, desc: 'Tăng mạnh sát thương & tốc độ xoáy.' },
      { count: 4, cooldown: 1.2, damage: 80, speed: 625, desc: 'Ném 4 lưỡi dao gió quét sạch vòng vây.' },
      { count: 5, cooldown: 1.05, damage: 96, speed: 660, desc: '5 lưỡi dao gió lốc xoáy liên hoàn.' }
    ]
  }
};

export const SECONDARY_SKILL_LIST = Object.values(SECONDARY_SKILLS);

export const CORE_UPGRADES = [
  {
    id: 'damage_up',
    name: 'Cường Hóa Sát Thương',
    icon: '⚔',
    color: '#f87171',
    maxStacks: 6,
    description: '+25% sát thương toàn bộ vũ khí & kỹ năng.',
    apply(player) {
      player.damageMult += 0.25;
    }
  },
  {
    id: 'attack_speed',
    name: 'Tăng Tốc Độ Đánh',
    icon: '≫',
    color: '#fbbf24',
    maxStacks: 5,
    description: '-16% thời gian hồi vũ khí chính.',
    isEligible(player) {
      return player.effectiveAttackCooldown > 0.145;
    },
    apply(player) {
      player.cooldownMult = Math.max(0.3, player.cooldownMult * 0.84);
    }
  },
  {
    id: 'multishot',
    name: 'Đa Tia / Mở Rộng Nhát Chém',
    icon: '✶',
    color: '#c084fc',
    maxStacks: 3,
    descriptionFor(player) {
      return player.classId === 'warrior'
        ? '+28px tầm chém & mở rộng góc quét Trọng Kiếm.'
        : '+1 viên đạn/tên cho mỗi loạt bắn vũ khí chính.';
    },
    apply(player) {
      if (player.classId === 'warrior') {
        player.meleeRangeBonus += 28;
        player.meleeArcBonus += 22;
      } else {
        player.bonusProjectiles += 1;
      }
    }
  },
  {
    id: 'speed_up',
    name: 'Giày Thần Tốc',
    icon: '➤',
    color: '#34d399',
    maxStacks: 5,
    description: '+26 tốc độ di chuyển.',
    apply(player) {
      player.speed += 26;
    }
  },
  {
    id: 'vitality',
    name: 'Sinh Lực Dồi Dào',
    icon: '♥',
    color: '#fb7185',
    maxStacks: 6,
    description: '+35 máu tối đa và hồi ngay 45 máu.',
    apply(player) {
      player.maxHp += 35;
      player.heal(45);
    }
  },
  {
    id: 'armor',
    name: 'Giáp Cường Hóa',
    icon: '🛡',
    color: '#94a3b8',
    maxStacks: 5,
    description: '+10% giảm sát thương nhận vào (tối đa 65%).',
    isEligible(player) {
      return player.armor < MAX_ARMOR - 1e-6;
    },
    apply(player) {
      player.armor = Math.min(MAX_ARMOR, player.armor + 0.1);
    }
  },
  {
    id: 'magnet',
    name: 'Nam Châm Hút Ngọc',
    icon: '◎',
    color: '#60a5fa',
    maxStacks: 4,
    description: '+55px phạm vi hút ngọc kinh nghiệm.',
    apply(player) {
      player.pickupRadius += 55;
    }
  }
];

export function getSecondarySkillConfig(id) {
  return SECONDARY_SKILLS[id] || null;
}
