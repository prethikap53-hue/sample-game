import { Collision } from '../engine/Collision.js';
import { AlpineEnvironment } from './AlpineEnvironment.js';
import { CrevasseTachometerAssembly } from './CrevasseTachometerAssembly.js';
import { MainMenuScene } from './MainMenuScene.js';
import { PlayerCharacter } from './PlayerCharacter.js';
import { WindGustSystem } from './WindGustSystem.js';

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
    this.failureReason = 'ENGINE STALLED';

    this.groundY = this.height - 95;
    this.player = new PlayerCharacter(200, this.groundY);
    /** @type {CrevasseTachometerAssembly[]} */
    this.assemblies = [];

    /** @type {Array<{ x: number, y: number, width: number, height: number, speed: number }>} */
    this.obstacles = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1.2;

    this.mainMenu = new MainMenuScene({
      width: this.width,
      height: this.height,
      input: engine.input,
      onPlay: () => engine.states.change('playing'),
    });

    this.alpineEnv = new AlpineEnvironment(this.width, this.height);
    this.windSystem = new WindGustSystem(this.width, this.height);

    this._registerStates();
  }

  _registerStates() {
    const { states } = this.engine;

    states.register('menu', {
      update: (dt) => {
        this.mainMenu.update(dt);
      },
      render: (ctx) => {
        this.mainMenu.render(ctx);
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

        this._drawCenteredText(ctx, this.failureReason, this.height * 0.36, 50, '#ff595e');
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
    this.failureReason = 'ENGINE STALLED';
    this.player = new PlayerCharacter(200, this.groundY);
    this.obstacles = [];
    this.assemblies = [
      new CrevasseTachometerAssembly(520, this.groundY),
      new CrevasseTachometerAssembly(1080, this.groundY),
    ];
    this.assemblies[0].coupleWith(this.assemblies[1]);
    this.windSystem = new WindGustSystem(this.width, this.height);
    this.spawnTimer = 0;
    this.spawnInterval = 1.2;
  }

  _updatePlaying(dt) {
    const { input, states } = this.engine;

    this.player.update(dt, input, this.groundY, this.width);

    // RPM scales with horizontal movement & sprint
    const speedRatio = Math.min(1, Math.abs(this.player.vx) / this.player.runSpeed);
    const targetRpm = 1800 + speedRatio * (this.maxRpm - 1800);
    this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 6);

    const speedMultiplier = 0.6 + (this.rpm / this.maxRpm) * 1.6;
    const worldScroll = 180 * speedMultiplier;
    this.score += 120 * speedMultiplier * dt;
    this.alpineEnv.update(dt, worldScroll);

    const controls = {
      drive: input.isKeyDown('KeyE') || input.isKeyDown('KeyF'),
      brake: input.isKeyDown('KeyQ') || input.isKeyDown('KeyR'),
    };
    const playerBounds = this.player.getBounds();
    this.score += this.windSystem.update(dt, playerBounds);

    for (let i = this.assemblies.length - 1; i >= 0; i--) {
      const asm = this.assemblies[i];
      asm.update(dt, worldScroll * 0.85 * dt, playerBounds, controls);
      if (asm.failed) {
        this.failureReason = 'FLYWHEEL REDLINE FAILURE';
        states.change('gameover');
        return;
      }
      if (asm.x < -160) {
        asm.x = this.width + 240 + Math.random() * 200;
      }
    }

    // Spawn icebergs on the alpine floor
    this.spawnTimer += dt * speedMultiplier;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      const h = 42 + Math.random() * 48;
      const w = 32 + Math.random() * 34;
      this.obstacles.push({
        x: this.width + w,
        y: this.groundY - h,
        width: w,
        height: h,
        speed: 280 + Math.random() * 110,
      });
    }

    // Update obstacles & check collisions
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= obs.speed * speedMultiplier * dt;

      if (Collision.rectRect(playerBounds, obs)) {
        states.change('gameover');
        return;
      }

      if (obs.x + obs.width < -20) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  _drawBackground(ctx) {
    this.alpineEnv.render(ctx);
  }

  _drawPlayer(ctx) {
    this.player.render(ctx);
  }

  _drawObstacles(ctx) {
    for (const asm of this.assemblies) {
      asm.render(ctx);
    }
    this.windSystem.render(ctx);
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
