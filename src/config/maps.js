export const WORLD_SIZE = 2400;
export const TILE_SIZE = 48;
export const CHUNK_COUNT = 4;
export const CHUNK_SIZE = WORLD_SIZE / CHUNK_COUNT; // 600
export const SAFE_SPAWN_RADIUS = 260;

export const MAPS = {
  moonlit_forest: {
    id: 'moonlit_forest',
    name: 'Rừng Trăng Tròn',
    subtitle: 'Khu rừng đêm ẩm ướt phủ rêu và ánh đom đóm',
    themeColor: '#34d399',
    groundBase: '#12261e',
    groundAlt: '#163026',
    groundAccent: '#1f4234',
    pathColor: '#253a32',
    vignetteColor: 'rgba(6, 18, 28, 0.42)',
    ambientKind: 'firefly',
    ambientColor: '#bef264',
    obstacleTargetCount: 28,
    minClearance: 130,
    obstacleTypes: [
      { kind: 'pine_tree', shape: 'circle', radiusMin: 28, radiusMax: 38, height: 'tall', weight: 0.65 },
      { kind: 'moss_rock', shape: 'circle', radiusMin: 24, radiusMax: 34, height: 'tall', weight: 0.35 }
    ]
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    name: 'Phế Tích Đá Cổ',
    subtitle: 'Quảng trường đổ nát với cột đá và cổ ngữ phát sáng',
    themeColor: '#38bdf8',
    groundBase: '#1b2232',
    groundAlt: '#212a3d',
    groundAccent: '#2b3650',
    pathColor: '#273549',
    runeColor: 'rgba(56, 189, 248, 0.32)',
    vignetteColor: 'rgba(10, 14, 30, 0.45)',
    ambientKind: 'dust',
    ambientColor: '#7dd3fc',
    obstacleTargetCount: 22,
    minClearance: 150,
    obstacleTypes: [
      { kind: 'stone_pillar', shape: 'circle', radiusMin: 24, radiusMax: 32, height: 'tall', weight: 0.58 },
      { kind: 'ruin_wall', shape: 'rect', wMin: 84, wMax: 120, hMin: 30, hMax: 42, height: 'tall', weight: 0.42 }
    ]
  },
  volcanic_wasteland: {
    id: 'volcanic_wasteland',
    name: 'Vùng Đất Dung Nham',
    subtitle: 'Đá bazan rạn nứt với trụ hắc diện thạch và hồ dung nham',
    themeColor: '#fb923c',
    groundBase: '#231618',
    groundAlt: '#2b1b1d',
    groundAccent: '#3c2322',
    pathColor: '#451a14',
    vignetteColor: 'rgba(28, 8, 6, 0.44)',
    ambientKind: 'ember',
    ambientColor: '#fb923c',
    obstacleTargetCount: 26,
    minClearance: 135,
    obstacleTypes: [
      { kind: 'obsidian_spire', shape: 'circle', radiusMin: 26, radiusMax: 36, height: 'tall', weight: 0.48 },
      { kind: 'lava_pool', shape: 'circle', radiusMin: 38, radiusMax: 56, height: 'low', weight: 0.52 }
    ]
  }
};

export const MAP_IDS = Object.keys(MAPS);

/**
 * Picks a random map ID, never repeating lastMapId when multiple maps exist.
 */
export function pickRandomMapId(lastMapId = null, rng = Math.random) {
  const candidates = lastMapId ? MAP_IDS.filter((id) => id !== lastMapId) : MAP_IDS;
  const idx = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[idx];
}
