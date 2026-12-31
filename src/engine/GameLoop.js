/**
 * Fixed-cap delta-time game loop powered by requestAnimationFrame.
 */
export class GameLoop {
  /**
   * @param {(dt: number) => void} updateFn
   * @param {() => void} renderFn
   * @param {number} [maxDelta=0.05] Maximum delta time in seconds to prevent spiral of death.
   */
  constructor(updateFn, renderFn, maxDelta = 0.05) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.maxDelta = maxDelta;

    this.running = false;
    this.paused = false;
    this._rafId = null;
    this._lastTime = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  pause() {
    this.paused = true;
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this._lastTime = performance.now();
  }

  _tick(now) {
    if (!this.running) return;

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;

    // FPS calculation
    this._frameCount++;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 1.0) {
      this.fps = this._frameCount;
      this._frameCount = 0;
      this._fpsTimer -= 1.0;
    }

    const dt = Math.min(rawDt, this.maxDelta);

    if (!this.paused) {
      this.updateFn(dt);
    }

    this.renderFn();
    this._rafId = requestAnimationFrame(this._tick);
  }
}
