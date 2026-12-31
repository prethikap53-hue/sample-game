import { AudioManager } from '../engine/AudioManager.js';
import { Collision } from '../engine/Collision.js';
import { AlpineEnvironment } from './AlpineEnvironment.js';
import { CrevasseTachometerAssembly } from './CrevasseTachometerAssembly.js';
import { GameHUD } from './GameHUD.js';
import { Level1FrozenFoundations } from './Level1FrozenFoundations.js';
import { Level2AlpineRidge } from './Level2AlpineRidge.js';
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
    this.highScore = Number(localStorage.getItem('glacier_tachometer_highscore') || 0);
    this.elapsedTime = 0;
    this.rpm = 1200; // 0 - 8000 RPM
    this.peakRpm = 2000;
    this.currentLevel = 1;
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
    this.hud = new GameHUD(this.width, this.height);
    this.audio = new AudioManager();
    this.level1 = new Level1FrozenFoundations(this.width, this.height, this.groundY);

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
        this.audio.startWinterMusic();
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

    states.register('levelcomplete', {
      update: () => {
        const { input } = this.engine;
        const btn = { x: this.width / 2 - 160, y: this.height * 0.72, width: 320, height: 54 };
        const clicked = input.pointer.justPressed && Collision.pointInRect(input.pointer.x, input.pointer.y, btn);
        if (clicked || input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter')) {
          this.currentLevel = 2;
          states.change('playing');
        }
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        ctx.fillStyle = 'rgba(4, 16, 29, 0.82)';
        ctx.fillRect(0, 0, this.width, this.height);

        this._drawCenteredText(ctx, 'LEVEL 1 COMPLETE / YOU WIN!', this.height * 0.24, 48, '#00f5d4');
        this._drawCenteredText(ctx, `Score: ${Math.floor(this.score)} m  |  Best: ${this.highScore} m`, this.height * 0.36, 28, '#e0f7ff');
        this._drawCenteredText(
          ctx,
          `Peak Flywheel Speed: ${Math.round(this.peakRpm)} RPM  |  Time: ${this.elapsedTime.toFixed(1)}s`,
          this.height * 0.45,
          22,
          '#8ecae6'
        );
        const tokensCollected = this.windSystem.tokens.filter((t) => t.collected).length;
        this._drawCenteredText(
          ctx,
          `Tokens Protected: ${tokensCollected} / ${this.windSystem.tokens.length}`,
          this.height * 0.53,
          22,
          '#ffbe0b'
        );

        // CONTINUE TO LEVEL 2 button
        const bx = this.width / 2 - 160;
        const by = this.height * 0.72;
        ctx.fillStyle = '#0ea5e9';
        ctx.strokeStyle = '#e0f7ff';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, 320, 54);
        ctx.strokeRect(bx, by, 320, 54);
        this._drawCenteredText(ctx, 'CONTINUE TO LEVEL 2', by + 27, 20, '#e0f7ff');
      },
    });

    states.register('gameover', {
      update: () => {
        const { input } = this.engine;
        const btn = { x: this.width / 2 - 140, y: this.height * 0.64, width: 280, height: 52 };
        const clicked = input.pointer.justPressed && Collision.pointInRect(input.pointer.x, input.pointer.y, btn);
        if (clicked || input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter')) {
          states.change('playing');
        } else if (input.wasKeyJustPressed('KeyM')) {
          this.currentLevel = 1;
          states.change('menu');
        }
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        this._drawObstacles(ctx);
        this._drawPlayer(ctx);

        ctx.fillStyle = 'rgba(7, 19, 31, 0.8)';
        ctx.fillRect(0, 0, this.width, this.height);

        this._drawCenteredText(ctx, 'OUT / GAME OVER', this.height * 0.30, 52, '#ff595e');
        this._drawCenteredText(ctx, this.failureReason, this.height * 0.40, 24, '#ffbe0b');
        this._drawCenteredText(
          ctx,
          `Score: ${Math.floor(this.score)} m  |  Best: ${this.highScore} m  |  Peak RPM: ${Math.round(this.peakRpm)}`,
          this.height * 0.50,
          22,
          '#e0f7ff'
        );

        const bx = this.width / 2 - 140;
        const by = this.height * 0.64;
        ctx.fillStyle = '#ff595e';
        ctx.strokeStyle = '#e0f7ff';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, 280, 52);
        ctx.strokeRect(bx, by, 280, 52);
        this._drawCenteredText(ctx, 'RESTART', by + 26, 22, '#e0f7ff');
        this._drawCenteredText(ctx, 'Press M for Main Menu', by + 76, 16, '#8ecae6');
      },
    });

    states.register('victory', {
      update: () => {
        const { input } = this.engine;
        const btn = { x: this.width / 2 - 160, y: this.height * 0.72, width: 320, height: 54 };
        const clicked = input.pointer.justPressed && Collision.pointInRect(input.pointer.x, input.pointer.y, btn);
        if (clicked || input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter')) {
          this.currentLevel = 1;
          states.change('playing');
        } else if (input.wasKeyJustPressed('KeyM')) {
          this.currentLevel = 1;
          states.change('menu');
        }
      },
      render: (ctx) => {
        this._drawBackground(ctx);
        ctx.fillStyle = 'rgba(4, 16, 29, 0.86)';
        ctx.fillRect(0, 0, this.width, this.height);

        this._drawCenteredText(ctx, 'EXPEDITION COMPLETE / YOU WIN!', this.height * 0.22, 46, '#00f5d4');
        this._drawCenteredText(ctx, `Final Score: ${Math.floor(this.score)} m  |  Local High Score: ${this.highScore} m`, this.height * 0.35, 26, '#e0f7ff');
        this._drawCenteredText(
          ctx,
          `Peak Flywheel Speed: ${Math.round(this.peakRpm)} RPM  |  Completion Time: ${this.elapsedTime.toFixed(1)}s`,
          this.height * 0.44,
          20,
          '#8ecae6'
        );
        const tokensCollected = this.windSystem.tokens.filter((t) => t.collected).length;
        this._drawCenteredText(
          ctx,
          `Tokens Secured: ${tokensCollected} / ${this.windSystem.tokens.length}`,
          this.height * 0.52,
          20,
          '#ffbe0b'
        );

        const bx = this.width / 2 - 160;
        const by = this.height * 0.72;
        ctx.fillStyle = '#0ea5e9';
        ctx.strokeStyle = '#e0f7ff';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, 320, 54);
        ctx.strokeRect(bx, by, 320, 54);
        this._drawCenteredText(ctx, 'PLAY AGAIN (LEVEL 1)', by + 27, 20, '#e0f7ff');
        this._drawCenteredText(ctx, 'Press M for Main Menu', by + 78, 16, '#8ecae6');
      },
    });
  }

  _resetRun() {
    this.score = 0;
    this.highScore = Number(localStorage.getItem('glacier_tachometer_highscore') || 0);
    this.elapsedTime = 0;
    this.rpm = 2000;
    this.peakRpm = 2000;
    this.failureReason = 'ENGINE STALLED';
    this.player = new PlayerCharacter(200, this.groundY);
    this.obstacles = [];
    if (this.currentLevel === 2) {
      this.assemblies = [
        new CrevasseTachometerAssembly(340, this.groundY),
        new CrevasseTachometerAssembly(720, this.groundY),
        new CrevasseTachometerAssembly(1080, this.groundY),
      ];
      this.assemblies[0].coupleWith(this.assemblies[1]);
      this.assemblies[1].coupleWith(this.assemblies[2]);
    } else {
      this.assemblies = [
        new CrevasseTachometerAssembly(520, this.groundY),
        new CrevasseTachometerAssembly(1080, this.groundY),
      ];
      this.assemblies[0].coupleWith(this.assemblies[1]);
    }
    this.windSystem = new WindGustSystem(this.width, this.height);
    this.level1 = new Level1FrozenFoundations(this.width, this.height, this.groundY);
    this.level2 = new Level2AlpineRidge(this.width, this.height, this.groundY);
    this.spawnTimer = 0;
    this.spawnInterval = 1.2;
  }

  _updatePlaying(dt) {
    const { input, states } = this.engine;
    this.elapsedTime += dt;

    if (input.wasKeyJustPressed('KeyM')) this.audio.toggleMute();
    if (input.wasKeyJustPressed('Minus')) this.audio.setVolume(this.audio.volume - 0.1);
    if (input.wasKeyJustPressed('Equal')) this.audio.setVolume(this.audio.volume + 0.1);

    this.player.update(dt, input, this.groundY, this.width);
    if (this.player.state === 'walking' || this.player.state === 'running') {
      this.audio.playFootstep(this.player.state === 'running');
    }

    // RPM scales with horizontal movement & sprint
    const speedRatio = Math.min(1, Math.abs(this.player.vx) / this.player.runSpeed);
    const targetRpm = 1800 + speedRatio * (this.maxRpm - 1800);
    this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 6);

    const speedMultiplier = 0.6 + (this.rpm / this.maxRpm) * 1.6;
    const worldScroll = 180 * speedMultiplier;
    this.score += 120 * speedMultiplier * dt;
    if (this.score > this.highScore) {
      this.highScore = Math.floor(this.score);
      localStorage.setItem('glacier_tachometer_highscore', String(this.highScore));
    }
    this.alpineEnv.update(dt, worldScroll);

    const controls = {
      drive: input.isKeyDown('KeyE') || input.isKeyDown('KeyF'),
      brake: input.isKeyDown('KeyQ') || input.isKeyDown('KeyR'),
    };
    const playerBounds = this.player.getBounds();
    this.score += this.windSystem.update(dt, playerBounds);
    if (this.currentLevel === 2) {
      this.level2.update(dt, this.assemblies);
      if (this.level2.timedOut) {
        this.failureReason = 'TIME EXPIRED - DUAL LANES UNSTABLE';
        states.change('gameover');
        return;
      }
      if (this.level2.bothStabilizedTimer >= this.level2.requiredHoldTime) {
        this.audio.playVictory();
        states.change('victory');
        return;
      }
    } else {
      this.level1.update(input, this.assemblies);
    }

    for (let i = this.assemblies.length - 1; i >= 0; i--) {
      const asm = this.assemblies[i];
      asm.update(dt, worldScroll * 0.85 * dt, playerBounds, controls);
      if (asm.playerNearby && (controls.drive || controls.brake)) {
        this.audio.playFlywheelInteract(asm.rpm / asm.maxRpm);
      }
      if (asm.rpm >= asm.redlineRpm) {
        this.audio.playRedlineAlert();
      }
      if (asm.rpm > this.peakRpm) this.peakRpm = asm.rpm;
      if (asm.failed) {
        this.failureReason = 'FLYWHEEL REDLINE FAILURE';
        this.audio.playFailure();
        states.change('gameover');
        return;
      }
      if (asm.x < -160) {
        asm.x = this.width + 240 + Math.random() * 200;
      }
    }

    // Check Level 1 completion
    if (
      this.currentLevel === 1 &&
      this.level1.currentStepIndex >= this.level1.tutorialSteps.length
    ) {
      this.audio.playVictory();
      states.change('levelcomplete');
      return;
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
        this.audio.playCollision();
        this.audio.playFailure();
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
    if (this.currentLevel === 2) {
      this.level2.render(ctx);
    } else {
      this.level1.render(ctx);
    }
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
    const activeAsm = this.assemblies.reduce((best, a) => (a.rpm > best.rpm ? a : best), this.assemblies[0]);
    const displayRpm = activeAsm ? Math.max(this.rpm, activeAsm.rpm) : this.rpm;
    const tokensCollected = this.windSystem.tokens.filter((t) => t.collected).length;

    this.hud.render(ctx, {
      rpm: displayRpm,
      maxRpm: this.maxRpm,
      redlineRpm: this.redlineRpm,
      score: this.score,
      elapsedTime: this.elapsedTime,
      fps: this.engine.loop.fps,
      tokensCollected,
      tokensTotal: this.windSystem.tokens.length,
      bridgeEngaged: activeAsm ? activeAsm.rpm > 3000 : false,
    });
  }

  _drawCenteredText(ctx, text, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, this.width / 2, y);
  }
}
