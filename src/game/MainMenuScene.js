import { Collision } from '../engine/Collision.js';

/**
 * Premium 2D ice-adventure main menu with procedural snowy mountains,
 * frozen waterfalls, glaciers, falling snow, animated mechanical gears,
 * and interactive PLAY, SETTINGS, and HOW TO PLAY buttons.
 */
export class MainMenuScene {
  /**
   * @param {{
   *   width: number,
   *   height: number,
   *   input: import('../engine/InputHandler.js').InputHandler,
   *   onPlay: () => void
   * }} options
   */
  constructor({ width, height, input, onPlay }) {
    this.width = width;
    this.height = height;
    this.input = input;
    this.onPlay = onPlay;

    this.time = 0;
    this.activeModal = null; // null | 'settings' | 'howto'
    this.hoveredButton = null;

    // Settings state
    this.settings = {
      snowDensity: 'High',
      soundEffects: true,
      screenShake: true,
    };

    // Menu buttons
    const btnW = 280;
    const btnH = 56;
    const centerX = this.width / 2 - btnW / 2;
    this.buttons = [
      { id: 'play', label: 'PLAY', x: centerX, y: 420, width: btnW, height: btnH, primary: true },
      { id: 'settings', label: 'SETTINGS', x: centerX, y: 494, width: btnW, height: btnH, primary: false },
      { id: 'howto', label: 'HOW TO PLAY', x: centerX, y: 568, width: btnW, height: btnH, primary: false },
    ];

    // Close button for modals
    this.modalCloseBtn = {
      x: this.width / 2 + 210,
      y: 165,
      width: 36,
      height: 36,
    };

    // Falling snow particles
    this.snowflakes = Array.from({ length: 130 }, () => this._createSnowflake(true));

    // Mechanical gears
    this.gears = [
      { x: 110, y: 115, radius: 54, teeth: 12, speed: 0.45, color: '#3b5b75', rim: '#7dd3fc' },
      { x: 196, y: 168, radius: 34, teeth: 9, speed: -0.72, color: '#2b455b', rim: '#38bdf8' },
      { x: this.width - 115, y: 120, radius: 58, teeth: 14, speed: -0.4, color: '#3b5b75', rim: '#7dd3fc' },
      { x: this.width - 205, y: 175, radius: 32, teeth: 8, speed: 0.72, color: '#2b455b', rim: '#38bdf8' },
    ];
  }

  _createSnowflake(randomY = false) {
    const layer = Math.random(); // 0 = far, 1 = near
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -10,
      radius: 1.2 + layer * 2.8,
      speedY: 28 + layer * 65,
      driftAmp: 10 + layer * 24,
      driftFreq: 0.6 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + layer * 0.6,
    };
  }

  update(dt) {
    this.time += dt;

    // Update falling snow
    const densityFactor = this.settings.snowDensity === 'High' ? 1 : 0.45;
    const activeCount = Math.floor(this.snowflakes.length * densityFactor);
    for (let i = 0; i < activeCount; i++) {
      const f = this.snowflakes[i];
      f.y += f.speedY * dt;
      f.x += Math.sin(this.time * f.driftFreq + f.phase) * f.driftAmp * dt;
      if (f.y > this.height + 10) {
        f.y = -10;
        f.x = Math.random() * this.width;
      }
      if (f.x > this.width + 10) f.x = -10;
      if (f.x < -10) f.x = this.width + 10;
    }

    const { pointer } = this.input;

    // Handle modal interactions
    if (this.activeModal) {
      if (this.input.wasKeyJustPressed('Escape')) {
        this.activeModal = null;
        return;
      }

      if (pointer.justPressed) {
        if (Collision.pointInRect(pointer.x, pointer.y, this.modalCloseBtn)) {
          this.activeModal = null;
          return;
        }
        if (this.activeModal === 'settings') {
          this._handleSettingsClick(pointer.x, pointer.y);
        }
      }
      return;
    }

    // Keyboard shortcut to launch
    if (this.input.wasKeyJustPressed('Enter') || this.input.wasKeyJustPressed('Space')) {
      this.onPlay();
      return;
    }

    // Button hover & click
    this.hoveredButton = null;
    for (const btn of this.buttons) {
      if (Collision.pointInRect(pointer.x, pointer.y, btn)) {
        this.hoveredButton = btn.id;
        if (pointer.justPressed) {
          if (btn.id === 'play') this.onPlay();
          else if (btn.id === 'settings') this.activeModal = 'settings';
          else if (btn.id === 'howto') this.activeModal = 'howto';
        }
        break;
      }
    }
  }

  _handleSettingsClick(px, py) {
    const cx = this.width / 2;
    // Toggle rows inside settings modal
    if (px >= cx - 180 && px <= cx + 180) {
      if (py >= 260 && py <= 310) {
        this.settings.snowDensity = this.settings.snowDensity === 'High' ? 'Low' : 'High';
      } else if (py >= 325 && py <= 375) {
        this.settings.soundEffects = !this.settings.soundEffects;
      } else if (py >= 390 && py <= 440) {
        this.settings.screenShake = !this.settings.screenShake;
      }
    }
  }

  render(ctx) {
    this._drawSky(ctx);
    this._drawMountains(ctx);
    this._drawFrozenWaterfalls(ctx);
    this._drawGlaciers(ctx);
    this._drawMechanicalElements(ctx);
    this._drawSnow(ctx);
    this._drawTitleEmblem(ctx);
    this._drawButtons(ctx);

    if (this.activeModal === 'settings') {
      this._drawSettingsModal(ctx);
    } else if (this.activeModal === 'howto') {
      this._drawHowToModal(ctx);
    }
  }

  _drawSky(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#04101d');
    grad.addColorStop(0.5, '#0b2540');
    grad.addColorStop(1, '#18476b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle aurora glow
    const aurora = ctx.createRadialGradient(
      this.width * 0.5,
      140,
      40,
      this.width * 0.5,
      140,
      520
    );
    aurora.addColorStop(0, 'rgba(0, 245, 212, 0.14)');
    aurora.addColorStop(1, 'rgba(0, 245, 212, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, this.width, this.height * 0.65);
  }

  _drawMountains(ctx) {
    // Far mountain range
    ctx.fillStyle = '#11304d';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, 410);
    ctx.lineTo(180, 230);
    ctx.lineTo(360, 360);
    ctx.lineTo(560, 195);
    ctx.lineTo(760, 340);
    ctx.lineTo(970, 210);
    ctx.lineTo(1150, 330);
    ctx.lineTo(this.width, 250);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Snow caps on far peaks
    ctx.fillStyle = '#cfefff';
    const peaks = [
      [180, 230, 58],
      [560, 195, 72],
      [970, 210, 64],
    ];
    for (const [px, py, span] of peaks) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - span, py + span * 0.85);
      ctx.lineTo(px - span * 0.25, py + span * 0.68);
      ctx.lineTo(px + span * 0.2, py + span * 0.88);
      ctx.lineTo(px + span, py + span * 0.78);
      ctx.closePath();
      ctx.fill();
    }

    // Mid mountain range
    ctx.fillStyle = '#163f63';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, 480);
    ctx.lineTo(240, 330);
    ctx.lineTo(440, 470);
    ctx.lineTo(680, 310);
    ctx.lineTo(890, 455);
    ctx.lineTo(1110, 335);
    ctx.lineTo(this.width, 430);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
  }

  _drawFrozenWaterfalls(ctx) {
    const falls = [
      { x: 225, topY: 350, bottomY: 560, width: 34 },
      { x: 1030, topY: 365, bottomY: 575, width: 38 },
    ];

    for (const fall of falls) {
      const grad = ctx.createLinearGradient(fall.x, fall.topY, fall.x, fall.bottomY);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.5, '#7dd3fc');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.fillRect(fall.x, fall.topY, fall.width, fall.bottomY - fall.topY);

      // Animated icy shimmer streaks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const sx = fall.x + 8 + i * 10;
        const offset = ((this.time * 45 + i * 40) % (fall.bottomY - fall.topY - 30));
        ctx.beginPath();
        ctx.moveTo(sx, fall.topY + offset);
        ctx.lineTo(sx, fall.topY + offset + 24);
        ctx.stroke();
      }
    }
  }

  _drawGlaciers(ctx) {
    // Left & right foreground crystalline glaciers
    const drawIceberg = (points, fill, highlight) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = highlight;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawIceberg(
      [[0, 720], [0, 520], [130, 470], [270, 595], [340, 720]],
      '#1e5780',
      '#7dd3fc'
    );
    drawIceberg(
      [[this.width, 720], [this.width, 505], [1140, 460], [995, 590], [920, 720]],
      '#1e5780',
      '#7dd3fc'
    );
  }

  _drawMechanicalElements(ctx) {
    for (const gear of this.gears) {
      const angle = this.time * gear.speed;
      this._drawGear(ctx, gear.x, gear.y, gear.radius, gear.teeth, angle, gear.color, gear.rim);
    }

    // Animated miniature tachometer dial in the header
    const cx = this.width / 2;
    const cy = 178;
    const r = 46;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 19, 31, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Sweeping needle
    const sweep = (Math.sin(this.time * 1.8) * 0.5 + 0.5);
    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    const needleA = startA + sweep * (endA - startA);

    ctx.strokeStyle = '#00f5d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 10), cy + Math.sin(needleA) * (r - 10));
    ctx.stroke();

    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawGear(ctx, cx, cy, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;

    const innerR = radius * 0.78;
    const outerR = radius;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.3) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.8) / teeth) * Math.PI * 2;

      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);

      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#091a2c';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawSnow(ctx) {
    const densityFactor = this.settings.snowDensity === 'High' ? 1 : 0.45;
    const activeCount = Math.floor(this.snowflakes.length * densityFactor);
    for (let i = 0; i < activeCount; i++) {
      const f = this.snowflakes[i];
      ctx.fillStyle = `rgba(224, 247, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTitleEmblem(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0, 245, 212, 0.45)';
    ctx.shadowBlur = 18;
    ctx.fillText('GLACIER TACHOMETER', this.width / 2, 275);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#8ecae6';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('FROZEN FRONTIER EXPEDITION', this.width / 2, 325);
    ctx.restore();
  }

  _drawButtons(ctx) {
    for (const btn of this.buttons) {
      const isHovered = this.hoveredButton === btn.id;
      ctx.save();

      ctx.fillStyle = btn.primary
        ? (isHovered ? '#00f5d4' : '#0ea5e9')
        : (isHovered ? 'rgba(56, 189, 248, 0.28)' : 'rgba(11, 30, 48, 0.82)');

      ctx.strokeStyle = isHovered ? '#e0f7ff' : '#38bdf8';
      ctx.lineWidth = btn.primary ? 3 : 2;

      this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = btn.primary && isHovered ? '#04101d' : '#e0f7ff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);

      ctx.restore();
    }
  }

  _drawSettingsModal(ctx) {
    this._drawModalFrame(ctx, 'SETTINGS');
    const cx = this.width / 2;

    const rows = [
      { label: 'Snow Density', value: this.settings.snowDensity, y: 285 },
      { label: 'Sound Effects', value: this.settings.soundEffects ? 'ON' : 'OFF', y: 350 },
      { label: 'Screen Shake', value: this.settings.screenShake ? 'ON' : 'OFF', y: 415 },
    ];

    ctx.font = '600 20px system-ui, sans-serif';
    for (const row of rows) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      this._roundRect(ctx, cx - 190, row.y - 24, 380, 48, 8);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#e0f7ff';
      ctx.fillText(row.label, cx - 170, row.y + 6);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#00f5d4';
      ctx.fillText(row.value, cx + 170, row.y + 6);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8ecae6';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Click any option to toggle', cx, 490);
  }

  _drawHowToModal(ctx) {
    this._drawModalFrame(ctx, 'HOW TO PLAY');
    const cx = this.width / 2;
    const lines = [
      'W / S or Up / Down: Steer your ice-sled',
      'SPACE: Boost engine RPM for higher speed',
      'Avoid colliding with drifting icebergs',
      'P or ESC: Pause expedition at any time',
    ];

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f7ff';
    ctx.font = '20px system-ui, sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx, 285 + idx * 52);
    });
  }

  _drawModalFrame(ctx, title) {
    ctx.fillStyle = 'rgba(4, 16, 29, 0.78)';
    ctx.fillRect(0, 0, this.width, this.height);

    const mx = this.width / 2 - 260;
    const my = 150;
    const mw = 520;
    const mh = 390;

    ctx.fillStyle = '#0b2239';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    this._roundRect(ctx, mx, my, mw, mh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, this.width / 2, my + 48);

    // Close button
    const c = this.modalCloseBtn;
    ctx.fillStyle = 'rgba(255, 89, 94, 0.25)';
    ctx.strokeStyle = '#ff595e';
    this._roundRect(ctx, c.x, c.y, c.width, c.height, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff595e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('X', c.x + c.width / 2, c.y + c.height / 2 + 7);
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
