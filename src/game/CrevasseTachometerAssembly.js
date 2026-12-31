import { Collision } from '../engine/Collision.js';

/**
 * Interactive crevasse-bridge tachometer assembly with physics-based
 * rotational speed (rad/s), moment of inertia, damping, and player-controlled
 * mechanical torque & braking.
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

    // Rotational physics state (rad/s)
    this.omegaPrimary = 15.0; // ~143 RPM idle spin
    this.omegaSecondary = -this.omegaPrimary * 1.6;
    this.gearRatio = 1.6;
    this.inertiaPrimary = 2.4; // kg*m^2
    this.damping = 0.55; // bearing & air resistance
    this.driveTorque = 360; // N*m when player cranks/drives
    this.brakeTorque = 520; // N*m when player brakes
    this.maxOmega = (8000 * Math.PI * 2) / 60; // 8000 RPM cap

    this.rpm = (Math.abs(this.omegaPrimary) * 60) / (Math.PI * 2);
    this.maxRpm = 8000;
    this.redlineRpm = 6200;
    this.redlineFailureDuration = 2.5; // seconds in redline before failure
    this.redlineTimer = 0;
    this.failed = false;

    this.bridgeExtended = 0.1;
    this.anglePrimary = 0;
    this.angleSecondary = 0;
    this.playerNearby = false;
    /** @type {Array<{ x: number, y: number, vx: number, vy: number, life: number }>} */
    this.sparks = [];

    // Optional coupled neighbor assembly
    /** @type {CrevasseTachometerAssembly | null} */
    this.coupledAssembly = null;
    this.couplingStiffness = 1.8; // N*m per (rad/s) difference
  }

  /**
   * Mechanically couple this assembly to another assembly.
   * @param {CrevasseTachometerAssembly} other
   */
  coupleWith(other) {
    this.coupledAssembly = other;
    other.coupledAssembly = this;
  }

  /**
   * @param {number} dt
   * @param {number} scrollDelta Horizontal world scroll amount
   * @param {{ x: number, y: number, width: number, height: number }} playerBounds
   * @param {{ drive: boolean, brake: boolean }} controls
   */
  update(dt, scrollDelta, playerBounds, controls) {
    this.x -= scrollDelta;

    const interactZone = {
      x: this.x - this.width / 2 - 24,
      y: this.groundY - this.height - 20,
      width: this.width + 48,
      height: this.height + 30,
    };
    this.playerNearby = Collision.rectRect(playerBounds, interactZone);

    // Calculate net torque from player mechanical interaction
    let netTorque = -this.damping * this.omegaPrimary;
    if (this.playerNearby) {
      if (controls.drive) {
        netTorque += this.driveTorque;
      }
      if (controls.brake) {
        netTorque -= Math.sign(this.omegaPrimary || 1) * this.brakeTorque;
      }
    }

    // Coupled transmission torque from connected assembly (Newton's 3rd law)
    if (this.coupledAssembly && !this.coupledAssembly.failed) {
      const omegaDiff = this.coupledAssembly.omegaPrimary - this.omegaPrimary;
      netTorque += this.couplingStiffness * omegaDiff;
    }

    // Angular acceleration: alpha = tau / I
    const alpha = netTorque / this.inertiaPrimary;
    this.omegaPrimary += alpha * dt;

    // Clamp to [0, maxOmega]
    if (this.omegaPrimary < 0) this.omegaPrimary = 0;
    if (this.omegaPrimary > this.maxOmega) this.omegaPrimary = this.maxOmega;

    // Coupled secondary flywheel via gear ratio
    this.omegaSecondary = -this.omegaPrimary * this.gearRatio;

    // Integrate angles
    this.anglePrimary += this.omegaPrimary * dt;
    this.angleSecondary += this.omegaSecondary * dt;

    // Convert angular velocity (rad/s) to RPM
    this.rpm = (this.omegaPrimary * 60) / (Math.PI * 2);

    // Redline safety limit & failure timer
    if (this.rpm >= this.redlineRpm) {
      this.redlineTimer += dt;
      if (this.redlineTimer >= this.redlineFailureDuration) {
        this.failed = true;
        this.omegaPrimary = 0;
        this.omegaSecondary = 0;
        this.rpm = 0;
      }
    } else {
      this.redlineTimer = Math.max(0, this.redlineTimer - dt * 0.8);
    }

    // Bridge extension is directly driven by flywheel speed
    const targetBridge = Math.min(1, this.rpm / 5500);
    this.bridgeExtended += (targetBridge - this.bridgeExtended) * Math.min(1, dt * 5);

    // Emit mechanical sparks at high RPM / redline
    if (this.rpm > 4500 && Math.random() < (this.rpm >= this.redlineRpm ? 0.6 : 0.2)) {
      this.sparks.push({
        x: this.x - 36 + (Math.random() - 0.5) * 16,
        y: this.groundY - 38 + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 160,
        vy: -60 - Math.random() * 120,
        life: 0.35 + Math.random() * 0.25,
      });
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.vy += 420 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  render(ctx) {
    const baseY = this.groundY;
    const pX = this.x - 36;
    const pY = baseY - 38;
    const sX = this.x + 36;
    const sY = baseY - 30;
    const active = this.rpm > 3000;

    ctx.save();

    // Coupled transmission line to connected assembly
    if (this.coupledAssembly && this.x < this.coupledAssembly.x) {
      ctx.strokeStyle = active ? 'rgba(0, 245, 212, 0.55)' : 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -(this.anglePrimary * 18);
      ctx.beginPath();
      ctx.moveTo(this.x, baseY - 10);
      ctx.lineTo(this.coupledAssembly.x, this.coupledAssembly.groundY - 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Drive belt / coupling between flywheels
    ctx.strokeStyle = active ? '#00f5d4' : '#38bdf8';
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
    if (this.rpm > 3500) {
      const glow = ctx.createRadialGradient(pX, pY, 4, pX, pY, 52);
      glow.addColorStop(0, this.rpm >= this.redlineRpm ? 'rgba(255, 89, 94, 0.35)' : 'rgba(0, 245, 212, 0.25)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pX, pY, 52, 0, Math.PI * 2);
      ctx.fill();
    }
    this._drawFlywheel(ctx, pX, pY, 24, 5, this.anglePrimary, '#0ea5e9');
    this._drawFlywheel(ctx, sX, sY, 17, 4, this.angleSecondary, '#38bdf8');

    // Mechanical sparks
    for (const s of this.sparks) {
      ctx.fillStyle = `rgba(255, 190, 11, ${Math.min(1, s.life * 2.5)})`;
      ctx.fillRect(s.x, s.y, 3, 3);
    }

    // Speed indicator dial mounted above shaft
    this._drawSpeedIndicator(ctx, this.x, baseY - 72, 20);

    // Extendable mechanical bridge deck
    const deckW = 90 * this.bridgeExtended;
    ctx.fillStyle = active ? '#00f5d4' : '#7dd3fc';
    ctx.fillRect(this.x + 56, baseY - 6, deckW, 8);

    // Interaction prompt & live RPM readout
    if (this.playerNearby) {
      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Hold [E] Drive  |  [Q] Brake  (${Math.round(this.rpm)} RPM)`,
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
    const inRedline = this.rpm >= this.redlineRpm;
    const redlineRatio = Math.min(1, this.redlineTimer / this.redlineFailureDuration);

    ctx.fillStyle = inRedline ? 'rgba(60, 10, 18, 0.92)' : 'rgba(7, 19, 31, 0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = inRedline ? '#ff595e' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;

    // Redline zone arc
    const redStartA = startA + (this.redlineRpm / this.maxRpm) * (endA - startA);
    ctx.strokeStyle = '#ff595e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, redStartA, endA);
    ctx.stroke();

    // Redline failure progress ring
    if (redlineRatio > 0) {
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, -Math.PI / 2, -Math.PI / 2 + redlineRatio * Math.PI * 2);
      ctx.stroke();
    }

    const ratio = Math.min(1, Math.max(0, this.rpm / this.maxRpm));
    const jitter = inRedline ? (Math.random() - 0.5) * 0.12 : 0;
    const needleA = startA + ratio * (endA - startA) + jitter;

    ctx.strokeStyle = inRedline ? '#ff595e' : '#00f5d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 4), cy + Math.sin(needleA) * (r - 4));
    ctx.stroke();
  }
}
