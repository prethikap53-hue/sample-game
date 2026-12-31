/**
 * Responsive canvas scaling with HiDPI (devicePixelRatio) support
 * and aspect-ratio-preserving logical coordinate space.
 */
export class CanvasScaler {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} logicalWidth
   * @param {number} logicalHeight
   */
  constructor(canvas, logicalWidth = 1280, logicalHeight = 720) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;

    this.scale = 1;
    this.dpr = 1;

    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement || document.body;
    const availW = parent.clientWidth || window.innerWidth;
    const availH = parent.clientHeight || window.innerHeight;

    const targetRatio = this.logicalWidth / this.logicalHeight;
    const availRatio = availW / availH;

    let displayW;
    let displayH;

    if (availRatio > targetRatio) {
      displayH = availH;
      displayW = displayH * targetRatio;
    } else {
      displayW = availW;
      displayH = displayW / targetRatio;
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.scale = displayW / this.logicalWidth;

    this.canvas.style.width = `${Math.floor(displayW)}px`;
    this.canvas.style.height = `${Math.floor(displayH)}px`;

    this.canvas.width = Math.floor(this.logicalWidth * this.dpr);
    this.canvas.height = Math.floor(this.logicalHeight * this.dpr);

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Convert screen/client coordinates to logical canvas coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
  }
}
