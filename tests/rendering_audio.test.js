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
  vfx.emit({ kind: 'shockwave', x: 1200, y: 1200, radius: 205, color: '#38bdf8', life: 0.38 });
  vfx.emit({ kind: 'gravity_detonate', x: 1260, y: 1200, radius: 205, color: '#e879f9', life: 0.42 });
  vfx.emit({ kind: 'arrow_rain_pin', x: 1150, y: 1180, radius: 175, color: '#34d399', life: 0.28, isOpening: true });
  vfx.emit({ kind: 'whirlwind_fire', x: 1200, y: 1200, radius: 185, pulseIndex: 0, color: '#fb923c', life: 0.34 });
  vfx.emit({ kind: 'meteor_impact', x: 1240, y: 1220, radius: 62, color: '#ef4444', life: 0.42 });
  vfx.emit({ kind: 'charger_nova_burst', x: 1180, y: 1220, radius: 78, color: '#fb923c', life: 0.28 });
  vfx.emit({ kind: 'arc_lightning', points: [{ x: 1200, y: 1200 }, { x: 1280, y: 1220 }], color: '#38bdf8', life: 0.22 });
  vfx.emit({ kind: 'boss_enrage_burst', x: 1300, y: 1200, radius: 170, color: '#ef4444', life: 0.55 });
  assertEqual(vfx.maxEffects, 128, 'VfxRenderer bumped cap for layered skill effects');

  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 700;
  const renderer = new Renderer(canvas, baker, vfx);
  const gameMap = new GameMap('moonlit_forest', 12);
  gameMap.bakeChunks();
  const camera = new Camera(1000, 700, 2400, 2400);
  camera.snapTo(1200, 1200);
  const player = new Player('warrior', 1200, 1200);
  player.tempShieldTimer = 1.5;
  const enemies = new ObjectPool(10, () => new Enemy(), (e) => e.clear());
  const e = enemies.acquire();
  e.reset('final_boss', 1300, 1200, 1, 1);
  e.enraged = true;
  const rooted = enemies.acquire();
  rooted.reset('zombie', 1250, 1230, 1, 1);
  rooted.applyRoot(0.65);

  const projectiles = new ObjectPool(10, () => new Projectile(), (p) => p.clear());
  const hp = projectiles.acquire();
  hp.reset({ x: 1220, y: 1200, vx: 600, vy: 0, radius: 7, knockback: 220, owner: 'player', kind: 'heavy_bullet', color: '#38bdf8' });

  const enemyHazards = [
    { kind: 'meteor', x: 1240, y: 1220, radius: 62, delay: 0.4, maxDelay: 0.85, color: '#ef4444' },
    { kind: 'charger_nova', x: 1180, y: 1220, radius: 78, delay: 0.08, maxDelay: 0.15, color: '#fb923c' }
  ];

  // Verify drawGroundLayer explicitly renders burnZones and enemyHazards
  let hazardArcs = 0;
  const probeCtx = {
    save() {}, restore() {}, translate() {}, rotate() {}, setLineDash() {},
    beginPath() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {},
    arc() { hazardArcs++; }
  };
  vfx.drawGroundLayer(probeCtx, {
    burnZones: [{ x: 1200, y: 1200, radius: 80, life: 1.5, maxLife: 2.0 }]
  }, null, 1.0, enemyHazards);
  assert(hazardArcs >= 4, `drawGroundLayer draws burnZones and enemyHazards (arcs=${hazardArcs})`);

  renderer.render({
    gameMap,
    camera,
    player,
    enemies,
    projectiles,
    gems: new ObjectPool(10, () => new ExperienceGem(), (g) => g.clear()),
    particles: new ObjectPool(10, () => new Particle(), (p) => p.clear()),
    damageTexts: new ObjectPool(10, () => new FloatingText(), (t) => t.clear()),
    skillRenderState: {
      orbs: [{ x: 1260, y: 1200, radius: 11, color: '#38bdf8' }],
      activeZones: [{ x: 1150, y: 1180, radius: 175, life: 1.2, maxLife: 1.8 }],
      gravityWells: [{ x: 1260, y: 1200, radius: 175, life: 1.5, maxLife: 2.4 }],
      burnZones: [{ x: 1220, y: 1240, radius: 80, life: 1.4, maxLife: 2.0 }],
      frostAura: { x: 1200, y: 1200, radius: 150, level: 2 }
    },
    enemyHazards,
    time: 1.5
  });

  // Character select live preview draws cleanly
  const preview = document.createElement('canvas');
  preview.width = 96;
  preview.height = 96;
  baker.drawCharacterPreview(preview.getContext('2d'), 'mage', 0.8, 96, 96);

  const sound = new SoundManager();
  let tonesStarted = 0;
  sound.ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createOscillator: () => ({
      type: 'sine',
      frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {},
      start() { tonesStarted++; },
      stop() {}
    }),
    createGain: () => ({
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {}
    })
  };
  assertEqual(sound.toggleMute(), true);
  sound.play('shoot');
  assertEqual(tonesStarted, 0, 'muted SoundManager produces no tones');
  assertEqual(sound.toggleMute(), false);
  sound.play('gem');
  for (const sfx of ['shockwave', 'gravity_well', 'gravity_explode', 'arrow_rain', 'whirlwind', 'meteor', 'summon', 'enrage', 'upgrade']) {
    const before = tonesStarted;
    sound.play(sfx);
    assert(tonesStarted > before, `SoundManager synthesizes tone(s) for '${sfx}'`);
  }
});
