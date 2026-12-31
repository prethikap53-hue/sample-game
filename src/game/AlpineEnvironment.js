/**
 * Detailed alpine ice-field environment with layered parallax backgrounds,
 * snow-covered mountains, moving clouds, crevasses, ice bridges,
 * frozen platforms, and multi-depth snow particles.
 */
export class AlpineEnvironment {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.scrollX = 0;

    // Moving clouds
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: (i * (width / 6)) + Math.random() * 80,
      y: 45 + Math.random() * 140,
      scale: 0.7 + Math.random() * 0.8,
      speed: 14 + Math.random() * 20,
      alpha: 0.16 + Math.random() * 0.16,
    }));

    // Crevasses & ice bridges along the alpine floor
    this.crevasses = [
      { x: 260, width: 150, hasBridge: true },
      { x: 740, width: 180, hasBridge: false },
      { x: 1180, width: 160, hasBridge: true },
      { x: 1640, width: 200, hasBridge: true },
    ];
    this.crevasseSpan = 1920;

    // Frozen platforms
    this.platforms = [
      { x: 320, y: 470, width: 150, height: 22 },
      { x: 640, y: 390, width: 170, height: 22 },
      { x: 1010, y: 440, width: 140, height: 22 },
      { x: 1380, y: 365, width: 185, height: 22 },
    ];
    this.platformSpan = 1650;

    // Multi-depth snow particles
    this.snowParticles = Array.from({ length: 110 }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.0 + depth * 2.4,
        speedY: 30 + depth * 70,
        windX: -(25 + depth * 65),
        alpha: 0.3 + depth * 0.55,
      };
    });
  }

  /**
   * @param {number} dt
   * @param {number} worldSpeed Horizontal scroll speed in logical px/s.
   */
  update(dt, worldSpeed = 160) {
    this.time += dt;
    this.scrollX += worldSpeed * dt;

    // Update moving clouds
    for (const c of this.clouds) {
      c.x -= (c.speed + worldSpeed * 0.08) * dt;
      if (c.x < -220) {
        c.x = this.width + 220;
        c.y = 45 + Math.random() * 140;
      }
    }

    // Update snow particles
    for (const s of this.snowParticles) {
      s.y += s.speedY * dt;
      s.x += (s.windX - worldSpeed * 0.15) * dt;
      if (s.y > this.height + 10) {
        s.y = -10;
        s.x = Math.random() * this.width;
      }
      if (s.x < -10) s.x = this.width + 10;
      if (s.x > this.width + 10) s.x = -10;
    }
  }

  render(ctx) {
    this._drawSky(ctx);
    this._drawClouds(ctx);
    this._drawParallaxMountains(ctx, 0.12, '#0f2d4a', '#b8e4fa', 260, 150);
    this._drawParallaxMountains(ctx, 0.28, '#163f63', '#dff4ff', 350, 120);
    this._drawIceFieldAndCrevasses(ctx);
    this._drawFrozenPlatforms(ctx);
    this._drawSnowParticles(ctx);
  }

  _drawSky(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#04111e');
    grad.addColorStop(0.55, '#0c2844');
    grad.addColorStop(1, '#19496e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawClouds(ctx) {
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = `rgba(210, 240, 255, ${c.alpha})`;

      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.arc(32, -8, 28, 0, Math.PI * 2);
      ctx.arc(62, 2, 24, 0, Math.PI * 2);
      ctx.arc(-30, 4, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawParallaxMountains(ctx, factor, bodyColor, snowColor, baseY, peakHeight) {
    const segmentW = 320;
    const offset = (this.scrollX * factor) % segmentW;
    const count = Math.ceil(this.width / segmentW) + 2;

    for (let i = -1; i < count; i++) {
      const x0 = i * segmentW - offset;
      const peakX = x0 + segmentW * 0.5;
      const peakY = baseY - peakHeight * (0.75 + 0.25 * Math.sin(i * 1.7));

      // Mountain body
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(x0, this.height);
      ctx.lineTo(x0, baseY + 80);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(x0 + segmentW, baseY + 80);
      ctx.lineTo(x0 + segmentW, this.height);
      ctx.closePath();
      ctx.fill();

      // Snow cap
      ctx.fillStyle = snowColor;
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(peakX - 58, peakY + 52);
      ctx.lineTo(peakX - 16, peakY + 40);
      ctx.lineTo(peakX + 18, peakY + 56);
      ctx.lineTo(peakX + 60, peakY + 46);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawIceFieldAndCrevasses(ctx) {
    const floorY = this.height - 95;

    // Base snow-covered alpine floor
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, this.height);
    floorGrad.addColorStop(0, '#d8f3ff');
    floorGrad.addColorStop(0.25, '#89cff0');
    floorGrad.addColorStop(1, '#1d4e73');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, this.width, this.height - floorY);

    // Specular ice reflection sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, floorY, this.width, 4);

    // Crevasses & ice bridges
    const offset = (this.scrollX * 0.85) % this.crevasseSpan;
    for (const crev of this.crevasses) {
      let cx = crev.x - offset;
      if (cx + crev.width < -50) cx += this.crevasseSpan;
      if (cx > this.width + 50) continue;

      // Deep icy chasm
      const chasmGrad = ctx.createLinearGradient(cx, floorY, cx, this.height);
      chasmGrad.addColorStop(0, '#041221');
      chasmGrad.addColorStop(1, '#0a2a47');
      ctx.fillStyle = chasmGrad;
      ctx.beginPath();
      ctx.moveTo(cx, floorY);
      ctx.lineTo(cx + crev.width, floorY);
      ctx.lineTo(cx + crev.width * 0.78, this.height);
      ctx.lineTo(cx + crev.width * 0.22, this.height);
      ctx.closePath();
      ctx.fill();

      // Glowing rim highlights
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, floorY);
      ctx.lineTo(cx + crev.width * 0.22, this.height);
      ctx.moveTo(cx + crev.width, floorY);
      ctx.lineTo(cx + crev.width * 0.78, this.height);
      ctx.stroke();

      // Ice bridge spanning the crevasse
      if (crev.hasBridge) {
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(cx - 8, floorY + 2);
        ctx.quadraticCurveTo(cx + crev.width / 2, floorY - 18, cx + crev.width + 8, floorY + 2);
        ctx.lineTo(cx + crev.width + 8, floorY + 14);
        ctx.quadraticCurveTo(cx + crev.width / 2, floorY - 4, cx - 8, floorY + 14);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  _drawFrozenPlatforms(ctx) {
    const offset = (this.scrollX * 0.7) % this.platformSpan;
    for (const p of this.platforms) {
      let px = p.x - offset;
      if (px + p.width < -40) px += this.platformSpan;
      if (px > this.width + 40) continue;

      // Ice platform body
      const grad = ctx.createLinearGradient(px, p.y, px, p.y + p.height);
      grad.addColorStop(0, '#e0f7ff');
      grad.addColorStop(0.4, '#7dd3fc');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      ctx.fillRect(px, p.y, p.width, p.height);

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, p.y, p.width, p.height);
    }
  }

  _drawSnowParticles(ctx) {
    for (const s of this.snowParticles) {
      ctx.fillStyle = `rgba(224, 247, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
