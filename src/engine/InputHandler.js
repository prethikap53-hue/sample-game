/**
 * Handles keyboard, mouse, and touch input mapped to logical canvas coordinates.
 */
export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./CanvasScaler.js').CanvasScaler} scaler
   */
  constructor(canvas, scaler) {
    this.canvas = canvas;
    this.scaler = scaler;

    this.keysDown = new Set();
    this.keysJustPressed = new Set();
    this.keysJustReleased = new Set();

    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      justPressed: false,
      justReleased: false,
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  wasKeyJustPressed(code) {
    return this.keysJustPressed.has(code);
  }

  wasKeyJustReleased(code) {
    return this.keysJustReleased.has(code);
  }

  /**
   * Call at the end of each frame to clear per-frame edge-triggered states.
   */
  endFrame() {
    this.keysJustPressed.clear();
    this.keysJustReleased.clear();
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
  }

  _onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!this.keysDown.has(e.code)) {
      this.keysJustPressed.add(e.code);
    }
    this.keysDown.add(e.code);
  }

  _onKeyUp(e) {
    if (this.keysDown.has(e.code)) {
      this.keysJustReleased.add(e.code);
    }
    this.keysDown.delete(e.code);
  }

  _updatePointerCoords(e) {
    const pos = this.scaler.screenToLogical(e.clientX, e.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
  }

  _onPointerDown(e) {
    this._updatePointerCoords(e);
    if (!this.pointer.isDown) {
      this.pointer.justPressed = true;
    }
    this.pointer.isDown = true;
  }

  _onPointerMove(e) {
    this._updatePointerCoords(e);
  }

  _onPointerUp(e) {
    this._updatePointerCoords(e);
    if (this.pointer.isDown) {
      this.pointer.justReleased = true;
    }
    this.pointer.isDown = false;
  }

  _onBlur() {
    this.keysDown.clear();
    this.keysJustPressed.clear();
    this.keysJustReleased.clear();
    this.pointer.isDown = false;
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
  }
}
