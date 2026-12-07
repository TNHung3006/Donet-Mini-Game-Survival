import { GameEngine } from './core/GameEngine.js';
import { UIManager } from './ui/UIManager.js';
import { SoundManager } from './audio/SoundManager.js';

const canvas = document.getElementById('game-canvas');
const sound = new SoundManager();

let engine;
const uiCallbacks = {
  onStart: (classId) => engine.startRun(classId),
  onSelectUpgrade: (index) => engine.selectUpgrade(index),
  onTogglePause: () => engine.togglePause(),
  onToggleMute: () => {
    sound.toggleMute();
    engine._syncHud();
  },
  onReturnToSelect: () => engine.returnToCharacterSelect()
};

engine = new GameEngine(canvas, null, sound);
engine.spriteBaker.bakeAll();
const ui = new UIManager(document, engine.spriteBaker, uiCallbacks);
engine.ui = ui;

function handleResize() {
  engine.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
}

window.addEventListener('resize', handleResize);
handleResize();
engine.init();
engine.startLoop();
