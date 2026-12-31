import { Collision } from '../engine/Collision.js';

/**
 * Interactive crevasse-bridge tachometer assembly with coupled flywheels,
 * rotating drive shafts, speed indicator dial, and mechanical interaction.
 */
export class CrevasseTachometerAssembly {
  /**
   * @param {number} x Center X position of the assembly
   * @param {number} groundY Y position of the alpine floor
   */
  constructor(x, groundY) {
    this.x = x;
    this.groundY = groundY;
    this.width = 140;
    this.height = 90;

    this.rpm = 900;
    this.targetRpm = 900;
    this.maxRpm = 8000;
    this.engaged = false;
    this.bridgeExtended = 0.25; // 0..1
    this.anglePrimary = 0;
    this.angleSecondary = 0;
    this.playerNearby = false;
  }

  /**
   * @param {number} dt
   * @param {number} scrollDelta Horizontal world scroll amount
   * @param {{ x: number, y: number, width: number, height: number }} playerBounds
   * @param {boolean} interactPressed
   */
  update(dt, scrollDelta, playerBounds, interactPressed) {
    this.x -= scrollDelta;

    const interactZone = {
      x: this.x - this.width / 2 - 20,
      y: this.groundY - this.height - 20,
      width: this.width + 40,
      height: this.height + 30,
    };
    this.playerNearby = Collision.rectRect(playerBounds, interactZone);

    if (this.playerNearby && interactPressed) {
      this.engaged = !this.engaged;
      this.targetRpm = this.engaged ? 6800 : 900;
    }

    // Smooth RPM ramp
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 3.5);

    // Coupled flywheel rotation (1:1.6 gear ratio)
    const omega = (this.rpm / 60) * Math.PI * 2 * 0.08;
    this.anglePrimary += omega * dt;
    this.angleSecondary -= omega * 1.6 * dt;

    // Bridge extension follows engagement
    const targetBridge = this.engaged ? 1 : 0.25;
    this.bridgeExtended += (targetBridge - this.bridgeExtended) * Math.min(1, dt * 4);
  }

  render(ctx) {
    const baseY = this.groundY;
    const pX = this.x - 36;
    const pY = baseY - 38;
    const sX = this.x + 36;
    const sY = baseY - 30;

    ctx.save();

    // Drive belt / coupling between flywheels
    ctx.strokeStyle = this.engaged ? '#00f5d4' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pX, pY - 22);
    ctx.lineTo(sX, sY - 16);
    ctx.moveTo(pX, pY + 22);
    ctx.lineTo(sX, sY + 16);
    ctx.stroke();

    // Rotating horizontal drive shaft
    ctx.fillStyle = '#475569';
    ctx.fillRect(pX, baseY - 12, sX - pX, 8);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    const stripeOffset = (this.anglePrimary * 14) % 16;
    for (let sx = pX + stripeOffset; sx < sX - 4; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, baseY - 12);
      ctx.lineTo(sx + 6, baseY - 4);
      ctx.stroke();
    }

    // Coupled flywheels
    this._drawFlywheel(ctx, pX, pY, 24, 5, this.anglePrimary, '#0ea5e9');
    this._drawFlywheel(ctx, sX, sY, 17, 4, this.angleSecondary, '#38bdf8');

    // Speed indicator dial mounted above shaft
    this._drawSpeedIndicator(ctx, this.x, baseY - 72, 20);

    // Extendable mechanical bridge deck
    const deckW = 90 * this.bridgeExtended;
    ctx.fillStyle = this.engaged ? '#00f5d4' : '#7dd3fc';
    ctx.fillRect(this.x + 56, baseY - 6, deckW, 8);

    // Interaction prompt
    if (this.playerNearby) {
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        this.engaged ? '[E] Disengage Bridge' : '[E] Engage Tachometer',
        this.x,
        baseY - 104
      );
    }

    ctx.restore();
  }

  _drawFlywheel(ctx, cx, cy, radius, spokes, angle, rimColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2));
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSpeedIndicator(ctx, cx, cy, r) {
    ctx.fillStyle = 'rgba(7, 19, 31, 0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    const ratio = Math.min(1, Math.max(0, this.rpm / this.maxRpm));
    const needleA = startA + ratio * (endA - startA);

    ctx.strokeStyle = this.rpm > 6000 ? '#ff595e' : '#00f5d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 4), cy + Math.sin(needleA) * (r - 4));
    ctx.stroke();
  }
}
