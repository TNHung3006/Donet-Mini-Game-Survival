import { test, assert, assertEqual } from './harness.js';
import { SpriteBaker } from '../src/rendering/SpriteBaker.js';
import { VfxRenderer } from '../src/rendering/VfxRenderer.js';
import { Renderer } from '../src/rendering/Renderer.js';
import { SoundManager } from '../src/audio/SoundManager.js';
import { GameMap } from '../src/world/GameMap.js';
import { Camera } from '../src/world/Camera.js';
import { Player } from '../src/entities/Player.js';
import { ObjectPool } from '../src/core/ObjectPool.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { ExperienceGem } from '../src/entities/ExperienceGem.js';
import { Particle, FloatingText } from '../src/entities/Particle.js';

test('SpriteBaker bakes 4-frame sprites + white hit-flash variants for all classes and enemies', () => {
  const baker = new SpriteBaker();
  baker.bakeAll();
  for (const id of ['gunner', 'warrior', 'mage', 'crossbowman']) {
    assertEqual(baker.characters[id].frames.length, 4, `${id} 4 frames`);
    assertEqual(baker.characters[id].flashFrames.length, 4, `${id} 4 flash frames`);
    assert(baker.characters[id].frames[0].width >= 48, `${id} crisp sprite size`);
  }
  for (const id of ['bat', 'zombie', 'acolyte', 'charger', 'mini_boss', 'final_boss']) {
    assertEqual(baker.enemies[id].frames.length, 4, `${id} 4 frames`);
    assertEqual(baker.enemies[id].flashFrames.length, 4, `${id} 4 flash frames`);
  }
  assert(baker.pickups.gem_gold && baker.pickups.chest && baker.pickups.potion, 'pickups baked');
});

test('Renderer draws full scene with minimap and SoundManager plays/mutes safely', () => {
  const baker = new SpriteBaker();
  baker.bakeAll();
  const vfx = new VfxRenderer();
  vfx.emit({ kind: 'slash', x: 1200, y: 1200, angle: 0, radius: 120, arcRad: 2.2, color: '#fbbf24', life: 0.25 });
  vfx.emit({ kind: 'lightning', points: [{ x: 1200, y: 1200 }, { x: 1300, y: 1220 }], color: '#fde047', life: 0.25 });

  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 700;
  const renderer = new Renderer(canvas, baker, vfx);
  const gameMap = new GameMap('moonlit_forest', 12);
  gameMap.bakeChunks();
  const camera = new Camera(1000, 700, 2400, 2400);
  camera.snapTo(1200, 1200);
  const player = new Player('warrior', 1200, 1200);
  const enemies = new ObjectPool(10, () => new Enemy(), (e) => e.clear());
  const e = enemies.acquire();
  e.reset('final_boss', 1300, 1200, 1, 1);

  renderer.render({
    gameMap,
    camera,
    player,
    enemies,
    projectiles: new ObjectPool(10, () => new Projectile(), (p) => p.clear()),
    gems: new ObjectPool(10, () => new ExperienceGem(), (g) => g.clear()),
    particles: new ObjectPool(10, () => new Particle(), (p) => p.clear()),
    damageTexts: new ObjectPool(10, () => new FloatingText(), (t) => t.clear()),
    skillRenderState: { orbs: [{ x: 1260, y: 1200, radius: 11, color: '#38bdf8' }], activeZones: [], frostAura: { x: 1200, y: 1200, radius: 140, level: 2 } },
    time: 1.5
  });

  // Character select live preview draws cleanly
  const preview = document.createElement('canvas');
  preview.width = 96;
  preview.height = 96;
  baker.drawCharacterPreview(preview.getContext('2d'), 'mage', 0.8, 96, 96);

  const sound = new SoundManager();
  assertEqual(sound.toggleMute(), true);
  sound.play('shoot');
  sound.play('boss');
  assertEqual(sound.toggleMute(), false);
  sound.play('gem');
});
