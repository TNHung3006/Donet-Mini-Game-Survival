import { test, assert } from './harness.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { SoundManager } from '../src/audio/SoundManager.js';

test('stress: 250 enemies + 250 gems + max secondary skills stays within pool caps and runs 60 frames smoothly', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 700;
  const stubUI = {
    setState() {},
    showMapReveal() {},
    showBossNotice() {},
    updateHud() {},
    showLevelUp() {},
    showEndSummary() {}
  };
  const engine = new GameEngine(canvas, stubUI, new SoundManager());
  engine.init();
  engine.startRun('crossbowman');
  engine.state = 'Playing';
  engine.player.secondarySkills.set('orbiting_orbs', 5);
  engine.player.secondarySkills.set('chain_lightning', 5);
  engine.player.secondarySkills.set('fire_nova', 5);
  engine.player.secondarySkills.set('frost_aura', 5);

  const types = ['bat', 'zombie', 'acolyte', 'charger'];
  for (let i = 0; i < 250; i++) {
    const e = engine.enemies.acquire();
    if (e) {
      e.reset(types[i % 4], 900 + (i % 25) * 24, 900 + Math.floor(i / 25) * 24, 1, 1);
    }
  }
  for (let i = 0; i < 250; i++) {
    const g = engine.gems.acquire();
    if (g) {
      g.reset(800 + (i % 20) * 40, 800 + Math.floor(i / 20) * 40, 10, 'gem');
    }
  }

  const t0 = performance.now();
  for (let f = 0; f < 60; f++) {
    engine.step(1 / 60);
    engine.render();
    if (engine.state === 'LevelUp') engine.selectUpgrade(0);
    if (engine.state === 'GameOver') {
      engine.player.hp = engine.player.maxHp;
      engine.state = 'Playing';
    }
  }
  const avgMs = (performance.now() - t0) / 60;
  assert(engine.enemies.activeCount <= 250, 'enemies within pool cap');
  assert(engine.projectiles.activeCount <= 400, 'projectiles within pool cap');
  assert(engine.particles.activeCount <= 500, 'particles within pool cap');
  assert(engine.gems.activeCount <= 300, 'gems within pool cap');
  assert(engine.damageTexts.activeCount <= 120, 'damage texts within pool cap');
  assert(avgMs < 40, `average step+render frame stays responsive under peak swarm (${avgMs.toFixed(2)}ms)`);
  engine.destroy();
});
