export const MAX_SECONDARY_SLOTS = 4;
export const MAX_SKILL_LEVEL = 5;
export const MAX_ARMOR = 0.65;

export const SECONDARY_SKILLS = {
  orbiting_orbs: {
    id: 'orbiting_orbs',
    name: 'Cầu Năng Lượng Xoay',
    icon: '◉',
    color: '#38bdf8',
    summary: 'Các quả cầu phát sáng quay quanh nhân vật cắt xuyên quái.',
    levels: [
      { count: 2, radius: 78, speed: 2.8, damage: 16, desc: 'Triệu hồi 2 quả cầu xoay quanh người.' },
      { count: 3, radius: 84, speed: 3.1, damage: 22, desc: '+1 quả cầu, tăng sát thương & tốc xoay.' },
      { count: 4, radius: 90, speed: 3.4, damage: 28, desc: '+1 quả cầu, mở rộng vòng bảo vệ.' },
      { count: 5, radius: 96, speed: 3.8, damage: 36, desc: '+1 quả cầu, tăng mạnh sát thương.' },
      { count: 6, radius: 104, speed: 4.3, damage: 46, desc: 'Tối đa 6 cầu năng lượng xoay siêu tốc.' }
    ]
  },
  chain_lightning: {
    id: 'chain_lightning',
    name: 'Sét Liên Hoàn',
    icon: '⚡',
    color: '#fde047',
    summary: 'Giật tia sét sáng chói nhảy chuỗi giữa các quái gần.',
    levels: [
      { targets: 2, cooldown: 2.4, damage: 34, range: 360, desc: 'Giật sét đánh 2 mục tiêu liên tiếp.' },
      { targets: 3, cooldown: 2.1, damage: 44, range: 390, desc: 'Nhảy chuỗi 3 mục tiêu, giảm hồi chiêu.' },
      { targets: 4, cooldown: 1.85, damage: 56, range: 420, desc: 'Nhảy chuỗi 4 mục tiêu, tăng sát thương.' },
      { targets: 5, cooldown: 1.6, damage: 70, range: 450, desc: 'Nhảy chuỗi 5 mục tiêu tầm rộng.' },
      { targets: 7, cooldown: 1.35, damage: 88, range: 490, desc: 'Bão sét đánh 7 mục tiêu cực nhanh.' }
    ]
  },
  fire_nova: {
    id: 'fire_nova',
    name: 'Vòng Lửa Địa Ngục',
    icon: '🔥',
    color: '#fb923c',
    summary: 'Tỏa sóng lửa xung kích đốt cháy toàn bộ quái xung quanh.',
    levels: [
      { radius: 130, cooldown: 3.2, damage: 36, desc: 'Phát sóng lửa bán kính 130px quanh người.' },
      { radius: 155, cooldown: 2.85, damage: 48, desc: 'Tăng bán kính 155px và sát thương lửa.' },
      { radius: 180, cooldown: 2.5, damage: 62, desc: 'Tăng bán kính 180px, hồi nhanh hơn.' },
      { radius: 210, cooldown: 2.15, damage: 78, desc: 'Sóng lửa diện rộng 210px thiêu đốt.' },
      { radius: 245, cooldown: 1.8, damage: 98, desc: 'Địa ngục hỏa 245px liên tục cực mạnh.' }
    ]
  },
  frost_aura: {
    id: 'frost_aura',
    name: 'Vòng Băng Giá',
    icon: '❄',
    color: '#67e8f9',
    summary: 'Trường băng làm chậm quái 35–55% và gây sát thương lạnh theo nhịp.',
    levels: [
      { radius: 125, slow: 0.35, tickInterval: 0.75, damage: 10, desc: 'Vòng băng làm chậm 35% quái ở gần.' },
      { radius: 145, slow: 0.40, tickInterval: 0.68, damage: 15, desc: 'Mở rộng trường băng, làm chậm 40%.' },
      { radius: 165, slow: 0.45, tickInterval: 0.60, damage: 21, desc: 'Làm chậm 45% và tăng sát thương băng.' },
      { radius: 185, slow: 0.50, tickInterval: 0.54, damage: 28, desc: 'Làm chậm 50% diện rộng.' },
      { radius: 210, slow: 0.55, tickInterval: 0.46, damage: 38, desc: 'Bão băng vĩnh cửu làm chậm 55%.' }
    ]
  },
  homing_starbolts: {
    id: 'homing_starbolts',
    name: 'Sao Băng Tầm Nhiệt',
    icon: '✦',
    color: '#f0abfc',
    summary: 'Phóng tia sao uốn cong tự truy đuổi mục tiêu.',
    levels: [
      { count: 1, cooldown: 1.9, damage: 28, speed: 390, desc: 'Phóng 1 sao băng tự đuổi theo quái.' },
      { count: 2, cooldown: 1.7, damage: 34, speed: 420, desc: 'Phóng 2 sao băng tầm nhiệt.' },
      { count: 3, cooldown: 1.5, damage: 42, speed: 450, desc: 'Phóng 3 sao băng tăng tốc độ.' },
      { count: 4, cooldown: 1.3, damage: 52, speed: 480, desc: 'Phóng 4 sao băng dồn sát thương.' },
      { count: 5, cooldown: 1.1, damage: 64, speed: 520, desc: 'Loạt 5 sao băng truy đuổi liên hồi.' }
    ]
  },
  boomerang_blades: {
    id: 'boomerang_blades',
    name: 'Lưỡi Dao Gió',
    icon: '☽',
    color: '#4ade80',
    summary: 'Ném lưỡi dao xoáy bay xuyên quái rồi quay ngược trở về.',
    levels: [
      { count: 1, cooldown: 2.3, damage: 30, speed: 470, desc: 'Ném 1 lưỡi dao gió xuyên quái và quay về.' },
      { count: 2, cooldown: 2.05, damage: 38, speed: 500, desc: 'Ném 2 lưỡi dao gió đối xứng.' },
      { count: 2, cooldown: 1.8, damage: 48, speed: 540, desc: 'Tăng mạnh sát thương & tốc độ xoáy.' },
      { count: 3, cooldown: 1.6, damage: 58, speed: 570, desc: 'Ném 3 lưỡi dao gió quét sạch đàn quái.' },
      { count: 4, cooldown: 1.35, damage: 72, speed: 610, desc: '4 lưỡi dao gió lốc xoáy liên hoàn.' }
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
    description: '+20% sát thương toàn bộ vũ khí & kỹ năng.',
    apply(player) {
      player.damageMult += 0.2;
    }
  },
  {
    id: 'attack_speed',
    name: 'Tăng Tốc Độ Đánh',
    icon: '≫',
    color: '#fbbf24',
    maxStacks: 5,
    description: '-14% thời gian hồi vũ khí chính.',
    apply(player) {
      player.cooldownMult = Math.max(0.35, player.cooldownMult * 0.86);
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
        ? '+22px tầm chém & mở rộng góc quét Trọng Kiếm.'
        : '+1 viên đạn/tên cho mỗi loạt bắn vũ khí chính.';
    },
    apply(player) {
      if (player.classId === 'warrior') {
        player.meleeRangeBonus += 22;
        player.meleeArcBonus += 18;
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
    description: '+30 máu tối đa và hồi ngay 35 máu.',
    apply(player) {
      player.maxHp += 30;
      player.heal(35);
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
    description: '+45px phạm vi hút ngọc kinh nghiệm.',
    apply(player) {
      player.pickupRadius += 45;
    }
  }
];

export function getSecondarySkillConfig(id) {
  return SECONDARY_SKILLS[id] || null;
}
