/**
 * Animated 2D alpine explorer character with walking, running, jumping,
 * landing, and interaction animations, plus smooth keyboard movement.
 */
export class PlayerCharacter {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 36;
    this.height = 58;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    // Movement tuning
    this.walkSpeed = 240;
    this.runSpeed = 420;
    this.accel = 1800;
    this.friction = 1400;
    this.gravity = 1450;
    this.jumpForce = -560;

    // Ground & animation state
    this.onGround = false;
    this.wasOnGround = false;
    this.state = 'idle'; // idle | walking | running | jumping | landing | interacting
    this.animTime = 0;
    this.landTimer = 0;
    this.interactTimer = 0;
  }

  /**
   * @param {number} dt
   * @param {import('../engine/InputHandler.js').InputHandler} input
   * @param {number} groundY
   * @param {number} worldWidth
   */
  update(dt, input, groundY, worldWidth) {
    this.animTime += dt;
    this.wasOnGround = this.onGround;

    // Horizontal input
    let moveInput = 0;
    if (input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA')) moveInput -= 1;
    if (input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD')) moveInput += 1;

    const isRunning = input.isKeyDown('ShiftLeft') || input.isKeyDown('ShiftRight');
    const targetSpeed = moveInput * (isRunning ? this.runSpeed : this.walkSpeed);

    if (moveInput !== 0) {
      this.facing = moveInput;
      const diff = targetSpeed - this.vx;
      const step = this.accel * dt;
      this.vx += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
    } else {
      const step = this.friction * dt;
      this.vx = Math.abs(this.vx) <= step ? 0 : this.vx - Math.sign(this.vx) * step;
    }

    // Jump input
    if (
      this.onGround &&
      (input.wasKeyJustPressed('Space') ||
        input.wasKeyJustPressed('ArrowUp') ||
        input.wasKeyJustPressed('KeyW'))
    ) {
      this.vy = this.jumpForce;
      this.onGround = false;
    }

    // Interaction input
    if (
      this.onGround &&
      (input.wasKeyJustPressed('KeyE') || input.wasKeyJustPressed('KeyF'))
    ) {
      this.interactTimer = 0.4;
    }

    // Physics integration
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep within horizontal bounds
    const halfW = this.width / 2;
    this.x = Math.max(halfW + 10, Math.min(worldWidth - halfW - 10, this.x));

    // Ground collision
    if (this.y >= groundY) {
      this.y = groundY;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Landing trigger
    if (this.onGround && !this.wasOnGround) {
      this.landTimer = 0.16;
    }

    if (this.landTimer > 0) this.landTimer -= dt;
    if (this.interactTimer > 0) this.interactTimer -= dt;

    // Resolve animation state
    if (this.interactTimer > 0) {
      this.state = 'interacting';
    } else if (!this.onGround) {
      this.state = 'jumping';
    } else if (this.landTimer > 0) {
      this.state = 'landing';
    } else if (Math.abs(this.vx) > this.walkSpeed + 20) {
      this.state = 'running';
    } else if (Math.abs(this.vx) > 20) {
      this.state = 'walking';
    } else {
      this.state = 'idle';
    }
  }

  /**
   * Bounding box for collision detection (feet at y).
   */
  getBounds() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      width: this.width,
      height: this.height,
    };
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    // Squash & stretch
    let scaleX = 1;
    let scaleY = 1;
    let lean = 0;

    if (this.state === 'jumping') {
      scaleX = 0.92;
      scaleY = 1.08;
    } else if (this.state === 'landing') {
      scaleX = 1.14;
      scaleY = 0.86;
    } else if (this.state === 'running') {
      lean = 0.16;
    }

    ctx.scale(scaleX, scaleY);
    ctx.rotate(lean);

    const strideSpeed = this.state === 'running' ? 16 : 9;
    const stride =
      this.state === 'walking' || this.state === 'running'
        ? Math.sin(this.animTime * strideSpeed)
        : 0;

    const bob =
      this.state === 'idle'
        ? Math.sin(this.animTime * 3) * 1.5
        : Math.abs(stride) * -3;

    // Legs
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';

    const legSwing = this.state === 'jumping' ? 0.35 : stride * 0.55;
    this._drawLimb(ctx, -4, -20 + bob, legSwing, 20);
    this._drawLimb(ctx, 4, -20 + bob, -legSwing, 20);

    // Torso (arctic parka)
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.roundRect(-11, -44 + bob, 22, 26, 6);
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Head & hood
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.arc(0, -52 + bob, 10, 0, Math.PI * 2);
    ctx.fill();

    // Visor
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(2, -55 + bob, 7, 5);

    // Arm
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    const armAngle =
      this.state === 'interacting'
        ? -1.1
        : this.state === 'jumping'
        ? -0.8
        : -stride * 0.5;
    this._drawLimb(ctx, 2, -40 + bob, armAngle, 18);

    // Interaction pulse ring
    if (this.state === 'interacting') {
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(18, -36, 12 + (0.4 - this.interactTimer) * 35, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawLimb(ctx, ox, oy, angle, length) {
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.sin(angle) * length, oy + Math.cos(angle) * length);
    ctx.stroke();
  }
}
