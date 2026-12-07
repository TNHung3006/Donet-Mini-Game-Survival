const PREVENT_DEFAULT_CODES = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight'
]);

/**
 * Keyboard input manager with normalized 8-directional movement and one-shot press consumption.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this._target = null;

    this._handleKeyDown = (e) => {
      if (PREVENT_DEFAULT_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.onKeyDown(e.code);
      }
    };

    this._handleKeyUp = (e) => {
      this.onKeyUp(e.code);
    };

    this._handleBlur = () => {
      this.clear();
    };
  }

  attach(targetWindow = window) {
    this.detach();
    this._target = targetWindow;
    targetWindow.addEventListener('keydown', this._handleKeyDown);
    targetWindow.addEventListener('keyup', this._handleKeyUp);
    targetWindow.addEventListener('blur', this._handleBlur);
  }

  detach() {
    if (!this._target) return;
    this._target.removeEventListener('keydown', this._handleKeyDown);
    this._target.removeEventListener('keyup', this._handleKeyUp);
    this._target.removeEventListener('blur', this._handleBlur);
    this._target = null;
  }

  onKeyDown(code) {
    if (!this.keys.has(code)) {
      this.pressed.add(code);
    }
    this.keys.add(code);
  }

  onKeyUp(code) {
    this.keys.delete(code);
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  consumeKeyPress(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  clearPressed() {
    this.pressed.clear();
  }

  clear() {
    this.keys.clear();
    this.pressed.clear();
  }

  getMoveVector(outVec) {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;

    if (x !== 0 && y !== 0) {
      const inv = 0.7071067811865476;
      x *= inv;
      y *= inv;
    }
    outVec.x = x;
    outVec.y = y;
    return outVec;
  }
}
