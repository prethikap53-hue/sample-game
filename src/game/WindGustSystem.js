import { Collision } from '../engine/Collision.js';

/**
 * Periodic wind gust events with visible warnings, wind streak particles,
 * and physics-based lightweight tokens on unguarded ledges.
 */
export class WindGustSystem {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    this.width = width;
    this.height = height;

    // Gust cycle: 'calm' -> 'warning' -> 'gust'
    this.phase = 'calm';
    this.phaseTimer = 4.5;
    this.windDirection = -1; // -1 = left, 1 = right
    this.windForce = 480; // N

    // Lightweight tokens on unguarded ledges
    this.tokens = [
      { x: 380, y: 454, vx: 0, vy: 0, radius: 11, mass: 0.75, ledgeMinX: 310, ledgeMaxX: 460, onLedge: true, collected: false },
      { x: 710, y: 374, vx: 0, vy: 0, radius: 11, mass: 0.75, ledgeMinX: 630, ledgeMaxX: 800, onLedge: true, collected: false },
      { x: 1065, y: 424, vx: 0, vy: 0, radius: 11, mass: 0.75, ledgeMinX: 1000, ledgeMaxX: 1140, onLedge: true, collected: false },
    ];

    // Wind streak particles
    this.windParticles = Array.from({ length: 45 }, () => ({
      x: Math.random() * width,
      y: 80 + Math.random() * (height - 200),
      length: 28 + Math.random() * 55,
      speed: 550 + Math.random() * 350,
      alpha: 0.25 + Math.random() * 0.45,
    }));
  }

  /**
   * @param {number} dt
   * @param {{ x: number, y: number, width: number, height: number }} playerBounds
   * @returns {number} Bonus score from collected tokens
   */
  update(dt, playerBounds) {
    this.phaseTimer -= dt;
    if (this.phaseTimer <= 0) {
      if (this.phase === 'calm') {
        this.phase = 'warning';
        this.phaseTimer = 2.0; // Fair 2s warning before every gust
        this.windDirection = Math.random() < 0.5 ? -1 : 1;
        this.windForce = 380 + Math.random() * 240; // Unpredictable gust strength
      } else if (this.phase === 'warning') {
        this.phase = 'gust';
        this.phaseTimer = 2.2 + Math.random() * 1.6;
      } else {
        this.phase = 'calm';
        this.phaseTimer = 3.5 + Math.random() * 3.0;
      }
    }

    // Update wind streak particles during warning/gust
    if (this.phase === 'gust' || this.phase === 'warning') {
      const speedScale = this.phase === 'gust' ? 1 : 0.35;
      for (const p of this.windParticles) {
        p.x += this.windDirection * p.speed * speedScale * dt;
        if (p.x < -100) p.x = this.width + 60;
        if (p.x > this.width + 100) p.x = -60;
      }
    }

    // Physics-based token movement
    let bonusScore = 0;
    for (const t of this.tokens) {
      if (t.collected) continue;

      if (this.phase === 'gust') {
        // F = m * a  =>  a = F / m
        const accelX = (this.windDirection * this.windForce) / t.mass;
        t.vx += accelX * dt;
      } else {
        // Ledge friction slows token when calm
        t.vx *= Math.max(0, 1 - 3.5 * dt);
      }

      t.x += t.vx * dt;

      // Check if pushed off unguarded ledge
      if (t.onLedge && (t.x < t.ledgeMinX || t.x > t.ledgeMaxX)) {
        t.onLedge = false;
      }

      if (!t.onLedge) {
        t.vy += 980 * dt; // Gravity
        t.y += t.vy * dt;
      }

      // Respawn if fallen off screen
      if (t.y > this.height + 40) {
        t.x = (t.ledgeMinX + t.ledgeMaxX) / 2;
        t.y = t.ledgeMinX === 310 ? 454 : t.ledgeMinX === 630 ? 374 : 424;
        t.vx = 0;
        t.vy = 0;
        t.onLedge = true;
      }

      // Player collection
      const tokenBox = {
        x: t.x - t.radius,
        y: t.y - t.radius,
        width: t.radius * 2,
        height: t.radius * 2,
      };
      if (Collision.rectRect(playerBounds, tokenBox)) {
        t.collected = true;
        bonusScore += 250;
      }
    }

    return bonusScore;
  }

  render(ctx) {
    // Draw tokens
    for (const t of this.tokens) {
      if (t.collected) continue;
      ctx.save();
      ctx.fillStyle = '#ffbe0b';
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw wind streak particles
    if (this.phase === 'gust' || this.phase === 'warning') {
      const alphaScale = this.phase === 'gust' ? 1 : 0.35;
      ctx.strokeStyle = `rgba(224, 247, 255, ${0.5 * alphaScale})`;
      ctx.lineWidth = 2;
      for (const p of this.windParticles) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + this.windDirection * p.length, p.y);
        ctx.stroke();
      }
    }

    // Visible wind warning banner
    if (this.phase === 'warning') {
      const dirLabel = this.windDirection < 0 ? '<< WESTWARD' : 'EASTWARD >>';
      ctx.save();
      ctx.fillStyle = 'rgba(255, 190, 11, 0.22)';
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 2;
      ctx.fillRect(this.width / 2 - 190, 62, 380, 38);
      ctx.strokeRect(this.width / 2 - 190, 62, 380, 38);

      ctx.fillStyle = '#ffbe0b';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`WIND GUST INCOMING ${dirLabel}`, this.width / 2, 87);
      ctx.restore();
    }
  }
}
