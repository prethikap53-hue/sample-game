/**
 * Level 1: Frozen Foundations
 * Introduces basic tachometer controls, simple coupled flywheels,
 * protected ledges (with ice guardrails), and a guided tutorial.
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

    // Guided tutorial steps
    this.tutorialSteps = [
      { id: 'move', text: 'STEP 1: Press A / D or Arrow Keys to walk across the ice field', done: false },
      { id: 'jump', text: 'STEP 2: Press SPACE or W to jump onto a protected ledge', done: false },
      { id: 'drive', text: 'STEP 3: Stand near a flywheel and hold E to spin up the coupled assembly', done: false },
      { id: 'brake', text: 'STEP 4: Hold Q near a flywheel to brake before hitting REDLINE!', done: false },
    ];
    this.currentStepIndex = 0;
  }

  /**
   * @param {import('../engine/InputHandler.js').InputHandler} input
   * @param {import('./CrevasseTachometerAssembly.js').CrevasseTachometerAssembly[]} assemblies
   */
  update(input, assemblies) {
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
    } else if (step.id === 'drive') {
      const anyDriven = assemblies.some((a) => a.playerNearby && input.isKeyDown('KeyE'));
      if (anyDriven) {
        step.done = true;
        this.currentStepIndex++;
      }
    } else if (step.id === 'brake') {
      const anyBraked = assemblies.some((a) => a.playerNearby && input.isKeyDown('KeyQ'));
      if (anyBraked) {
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

    // Guided tutorial banner
    if (this.currentStepIndex < this.tutorialSteps.length) {
      const step = this.tutorialSteps[this.currentStepIndex];
      const bw = 620;
      const bx = this.width / 2 - bw / 2;
      const by = this.height - 64;

      ctx.fillStyle = 'rgba(7, 19, 31, 0.86)';
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, 40);
      ctx.strokeRect(bx, by, bw, 40);

      ctx.fillStyle = '#e0f7ff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(step.text, this.width / 2, by + 25);
    }
    ctx.restore();
  }
}
