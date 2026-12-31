import { Collision } from '../engine/Collision.js';

/**
 * Glacier Tachometer game states and gameplay logic.
 */
export class GlacierTachometerGame {
  /**
   * @param {{
   *   scaler: import('../engine/CanvasScaler.js').CanvasScaler,
   *   input: import('../engine/InputHandler.js').InputHandler,
   *   states: import('../engine/StateManager.js').StateManager,
   *   loop: import('../engine/GameLoop.js').GameLoop
   * }} engine
   */
  constructor(engine) {
    this.engine = engine;
    this.width = engine.scaler.logicalWidth;
    this.height = engine.scaler.logicalHeight;

    this.score = 0;
    this.rpm = 1200; // 0 - 8000 RPM
    this.maxRpm = 8000;
    this.redlineRpm = 6500;

    this.player = {
      x: 180,
      y: this.height / 2,
      radius: 22,
      vy: 0,
      speed: 380,
    };

    /** @type {Array<{ x: number, y: number, width: number, height: number, speed: number }>} */
    this.obstacles = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1.2;

    this._registerStates();
  }

  _registerStates() {
    const { states } = this.engine;

    states.register('menu', {
      update: () => {
        if (
          this.engine.input.wasKeyJustPressed('Space') ||
          this.engine.input.wasKeyJustPressed('Enter') ||
          this.engine.input.pointer.justPressed
        ) {
          states.change('playing');
        }
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        this._drawCenteredText(ctx, 'GLACIER TACHOMETER', this.height * 0.36, 56, '#e0f7ff');
        this._drawCenteredText(
          ctx,
          'W/S or Up/Down to steer  |  SPACE to boost RPM  |  P to pause',
          this.height * 0.48,
          22,
          '#8ecae6'
        );
        this._drawCenteredText(
          ctx,
          'Press SPACE or Click to Launch',
          this.height * 0.62,
          28,
          '#00f5d4'
        );
      },
    });

    states.register('playing', {
      enter: () => {
        this._resetRun();
      },
      update: (dt) => {
        if (
          this.engine.input.wasKeyJustPressed('KeyP') ||
          this.engine.input.wasKeyJustPressed('Escape')
        ) {
          states.change('paused');
          return;
        }
        this._updatePlaying(dt);
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        this._drawObstacles(ctx);
        this._drawPlayer(ctx);
        this._drawTachometerHUD(ctx);
      },
    });

    states.register('paused', {
      update: () => {
        if (
          this.engine.input.wasKeyJustPressed('KeyP') ||
          this.engine.input.wasKeyJustPressed('Escape') ||
          this.engine.input.wasKeyJustPressed('Space')
        ) {
          states.change('playing_resume');
        }
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        this._drawObstacles(ctx);
        this._drawPlayer(ctx);
        this._drawTachometerHUD(ctx);

        ctx.fillStyle = 'rgba(7, 19, 31, 0.65)';
        ctx.fillRect(0, 0, this.width, this.height);
        this._drawCenteredText(ctx, 'PAUSED', this.height * 0.45, 52, '#e0f7ff');
        this._drawCenteredText(ctx, 'Press P or SPACE to Resume', this.height * 0.56, 24, '#8ecae6');
      },
    });

    // Resume without resetting run state
    states.register('playing_resume', {
      enter: () => {
        // Swap back to playing update/render without calling _resetRun
        states.currentName = 'playing';
        states.currentState = {
          update: (dt) => {
            if (
              this.engine.input.wasKeyJustPressed('KeyP') ||
              this.engine.input.wasKeyJustPressed('Escape')
            ) {
              states.change('paused');
              return;
            }
            this._updatePlaying(dt);
          },
          render: (ctx) => {
            this._drawBackground(ctx);
            this._drawObstacles(ctx);
            this._drawPlayer(ctx);
            this._drawTachometerHUD(ctx);
          },
        };
      },
    });

    states.register('gameover', {
      update: () => {
        if (
          this.engine.input.wasKeyJustPressed('Space') ||
          this.engine.input.wasKeyJustPressed('Enter') ||
          this.engine.input.pointer.justPressed
        ) {
          states.change('playing');
        }
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        this._drawObstacles(ctx);
        this._drawPlayer(ctx);

        ctx.fillStyle = 'rgba(7, 19, 31, 0.75)';
        ctx.fillRect(0, 0, this.width, this.height);

        this._drawCenteredText(ctx, 'ENGINE STALLED', this.height * 0.36, 54, '#ff595e');
        this._drawCenteredText(
          ctx,
          `Distance: ${Math.floor(this.score)} m`,
          this.height * 0.48,
          30,
          '#e0f7ff'
        );
        this._drawCenteredText(
          ctx,
          'Press SPACE or Click to Retry',
          this.height * 0.60,
          26,
          '#00f5d4'
        );
      },
    });
  }

  _resetRun() {
    this.score = 0;
    this.rpm = 2000;
    this.player.y = this.height / 2;
    this.player.vy = 0;
    this.obstacles = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1.2;
  }

  _updatePlaying(dt) {
    const { input, states } = this.engine;

    // Steering input (keyboard or pointer)
    let moveDir = 0;
    if (input.isKeyDown('ArrowUp') || input.isKeyDown('KeyW')) moveDir -= 1;
    if (input.isKeyDown('ArrowDown') || input.isKeyDown('KeyS')) moveDir += 1;

    if (input.pointer.isDown) {
      const diff = input.pointer.y - this.player.y;
      if (Math.abs(diff) > 8) {
        moveDir = Math.sign(diff);
      }
    }

    this.player.y += moveDir * this.player.speed * dt;
    this.player.y = Math.max(
      this.player.radius + 16,
      Math.min(this.height - this.player.radius - 16, this.player.y)
    );

    // RPM / Boost mechanic
    const boosting = input.isKeyDown('Space');
    if (boosting) {
      this.rpm = Math.min(this.maxRpm, this.rpm + 4500 * dt);
    } else {
      this.rpm = Math.max(1800, this.rpm - 2200 * dt);
    }

    const speedMultiplier = 0.6 + (this.rpm / this.maxRpm) * 1.6;
    this.score += 120 * speedMultiplier * dt;

    // Spawn icebergs
    this.spawnTimer += dt * speedMultiplier;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      const h = 50 + Math.random() * 110;
      const w = 36 + Math.random() * 44;
      this.obstacles.push({
        x: this.width + w,
        y: 20 + Math.random() * (this.height - h - 40),
        width: w,
        height: h,
        speed: 320 + Math.random() * 120,
      });
    }

    // Update obstacles & check collisions
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= obs.speed * speedMultiplier * dt;

      if (Collision.circleRect(this.player, obs)) {
        states.change('gameover');
        return;
      }

      if (obs.x + obs.width < -20) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  _drawBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#091a2c');
    grad.addColorStop(1, '#123352');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawPlayer(ctx) {
    ctx.save();
    ctx.translate(this.player.x, this.player.y);

    // Thruster glow
    const glowSize = 12 + (this.rpm / this.maxRpm) * 20;
    ctx.fillStyle = this.rpm >= this.redlineRpm ? '#ff595e' : '#00f5d4';
    ctx.beginPath();
    ctx.arc(-this.player.radius - 4, 0, glowSize * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Sled / craft body
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.arc(0, 0, this.player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _drawObstacles(ctx) {
    for (const obs of this.obstacles) {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    }
  }

  _drawTachometerHUD(ctx) {
    const cx = 110;
    const cy = this.height - 95;
    const r = 68;

    // Gauge dial
    ctx.save();
    ctx.fillStyle = 'rgba(7, 19, 31, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fill();

    // Arc background
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, startAngle, endAngle);
    ctx.stroke();

    // Redline arc
    const redStart = startAngle + (this.redlineRpm / this.maxRpm) * (endAngle - startAngle);
    ctx.strokeStyle = '#ff595e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, redStart, endAngle);
    ctx.stroke();

    // Needle
    const ratio = Math.min(1, Math.max(0, this.rpm / this.maxRpm));
    const needleAngle = startAngle + ratio * (endAngle - startAngle);
    ctx.strokeStyle = '#00f5d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(needleAngle) * (r - 14),
      cy + Math.sin(needleAngle) * (r - 14)
    );
    ctx.stroke();

    // Center cap & RPM text
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(this.rpm)} RPM`, cx, cy + 32);
    ctx.restore();

    // Score & FPS
    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Distance: ${Math.floor(this.score)} m`, 28, 42);

    ctx.fillStyle = '#8ecae6';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`FPS: ${this.engine.loop.fps}`, this.width - 24, 34);
  }

  _drawCenteredText(ctx, text, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, this.width / 2, y);
  }
}
