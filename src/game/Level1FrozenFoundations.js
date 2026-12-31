/**
 * Level 1: Frozen Foundations
 * Progressively difficult speed-control objectives, simple wind events,
 * token protection challenges, and dual-flywheel redline safety training.
 */
export class Level1FrozenFoundations {
  /**
   * @param {number} width
   * @param {number} height
   * @param {number} groundY
   */
  constructor(width, height, groundY) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.name = 'LEVEL 1: FROZEN FOUNDATIONS';

    // Protected ledges with ice guardrails on both edges
    this.protectedLedges = [
      { x: 280, y: 465, width: 170, height: 22, guardHeight: 18 },
      { x: 640, y: 410, width: 180, height: 22, guardHeight: 18 },
    ];

    // Progressive speed-control & token protection objectives
    this.tutorialSteps = [
      { id: 'move', text: 'STAGE 1: Press A / D or Arrows to move across the ice field', done: false },
      { id: 'jump', text: 'STAGE 2: Press SPACE or W to jump onto a protected ledge', done: false },
      { id: 'engage', text: 'STAGE 3: Hold E near a flywheel to reach 2500+ RPM', done: false },
      { id: 'cruise', text: 'STAGE 4: Hold both coupled flywheels at 4000-5800 RPM (BELOW 6200 REDLINE!)', done: false },
      { id: 'brake', text: 'STAGE 5: Hold Q to brake safely & collect tokens before wind gusts blow them off!', done: false },
    ];
    this.currentStepIndex = 0;
    this.bothNearRedline = false;
  }

  /**
   * @param {import('../engine/InputHandler.js').InputHandler} input
   * @param {import('./CrevasseTachometerAssembly.js').CrevasseTachometerAssembly[]} assemblies
   */
  update(input, assemblies) {
    this.bothNearRedline = assemblies.some((a) => a.rpm >= 5400);

    if (this.currentStepIndex >= this.tutorialSteps.length) return;

    const step = this.tutorialSteps[this.currentStepIndex];
    if (step.id === 'move') {
      if (
        input.isKeyDown('KeyA') ||
        input.isKeyDown('KeyD') ||
        input.isKeyDown('ArrowLeft') ||
        input.isKeyDown('ArrowRight')
      ) {
        step.done = true;
        this.currentStepIndex++;
      }
    } else if (step.id === 'jump') {
      if (
        input.wasKeyJustPressed('Space') ||
        input.wasKeyJustPressed('KeyW') ||
        input.wasKeyJustPressed('ArrowUp')
      ) {
        step.done = true;
        this.currentStepIndex++;
      }
    } else if (step.id === 'engage') {
      if (assemblies.some((a) => a.rpm >= 2500)) {
        step.done = true;
        this.currentStepIndex++;
      }
    } else if (step.id === 'cruise') {
      const allInBand = assemblies.every((a) => a.rpm >= 4000 && a.rpm < 6200);
      if (allInBand) {
        step.done = true;
        this.currentStepIndex++;
      }
    } else if (step.id === 'brake') {
      if (assemblies.some((a) => a.playerNearby && input.isKeyDown('KeyQ'))) {
        step.done = true;
        this.currentStepIndex++;
      }
    }
  }

  render(ctx) {
    // Draw protected ledges with ice guardrails
    for (const ledge of this.protectedLedges) {
      ctx.save();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(ledge.x, ledge.y, ledge.width, ledge.height);
      ctx.strokeStyle = '#e0f7ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(ledge.x, ledge.y, ledge.width, ledge.height);

      // Left & right ice guardrails
      ctx.fillStyle = '#00f5d4';
      ctx.fillRect(ledge.x, ledge.y - ledge.guardHeight, 6, ledge.guardHeight);
      ctx.fillRect(ledge.x + ledge.width - 6, ledge.y - ledge.guardHeight, 6, ledge.guardHeight);
      ctx.restore();
    }

    // Level title badge
    ctx.save();
    ctx.fillStyle = '#8ecae6';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.name, this.width / 2, 108);

    // Dual-flywheel redline safety warning
    if (this.bothNearRedline) {
      ctx.fillStyle = '#ff595e';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('CAUTION: KEEP BOTH FLYWHEELS BELOW 6200 RPM REDLINE (HOLD Q TO BRAKE)', this.width / 2, 130);
    }

    // Guided tutorial / progressive objective banner
    if (this.currentStepIndex < this.tutorialSteps.length) {
      const step = this.tutorialSteps[this.currentStepIndex];
      const bw = 680;
      const bx = this.width / 2 - bw / 2;
      const by = this.height - 64;

      ctx.fillStyle = 'rgba(7, 19, 31, 0.88)';
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, 40);
      ctx.strokeRect(bx, by, bw, 40);

      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(step.text, this.width / 2, by + 25);
    }
    ctx.restore();
  }
}
