/**
 * Level 2: Advanced Alpine Ridge
 * Features split lanes, narrow ice bridges, exposed ledges,
 * moving snow cornices, and multiple tachometer assemblies.
 */
export class Level2AlpineRidge {
  /**
   * @param {number} width
   * @param {number} height
   * @param {number} groundY
   */
  constructor(width, height, groundY) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.name = 'LEVEL 2: ALPINE RIDGE';
    this.time = 0;

    // Dual-target flywheel challenge & stricter timing
    this.timeLimit = 45.0; // seconds
    this.timedOut = false;
    this.laneATarget = { min: 3800, max: 5200 };
    this.laneBTarget = { min: 4500, max: 5900 };
    this.laneAInTarget = false;
    this.laneBInTarget = false;
    this.bothStabilizedTimer = 0;
    this.requiredHoldTime = 3.0; // hold both lanes simultaneously for 3s

    // Split upper lane & exposed ledges (no guardrails)
    this.upperLane = { x: 180, y: 430, width: 420, height: 18 };
    this.exposedLedges = [
      { x: 700, y: 390, width: 130, height: 16 },
      { x: 960, y: 350, width: 120, height: 16 },
    ];

    // Limited safety platforms (only 2 small guarded zones)
    this.safetyPlatforms = [
      { x: 240, y: 380, width: 80, height: 14 },
      { x: 520, y: 340, width: 80, height: 14 },
    ];

    // Challenge sequence stage (1: Dual-Lane Sync, 2: Overdrive & Token Protection)
    this.challengeStage = 1;

    // Narrow ice bridges spanning crevasses
    this.narrowBridges = [
      { x: 610, y: 430, width: 85, height: 10 },
      { x: 840, y: 390, width: 110, height: 10 },
    ];

    // Moving snow cornices
    this.cornices = [
      { baseX: 260, y: 260, width: 95, height: 22, phase: 0 },
      { baseX: 680, y: 230, width: 110, height: 22, phase: 1.8 },
      { baseX: 1040, y: 250, width: 90, height: 22, phase: 3.2 },
    ];
  }

  update(dt, assemblies = []) {
    this.time += dt;
    this.timeLimit = Math.max(0, this.timeLimit - dt);
    if (this.timeLimit <= 0) {
      this.timedOut = true;
    }

    if (assemblies.length >= 3) {
      const a = assemblies[0];
      const b = assemblies[2];
      this.laneAInTarget = a.rpm >= this.laneATarget.min && a.rpm <= this.laneATarget.max;
      this.laneBInTarget = b.rpm >= this.laneBTarget.min && b.rpm <= this.laneBTarget.max;

      if (this.laneAInTarget && this.laneBInTarget) {
        this.bothStabilizedTimer += dt;
        if (this.bothStabilizedTimer >= this.requiredHoldTime && this.challengeStage === 1) {
          this.challengeStage = 2;
        }
      } else {
        this.bothStabilizedTimer = Math.max(0, this.bothStabilizedTimer - dt * 0.5);
      }
    }
  }

  render(ctx) {
    ctx.save();

    // Split upper lane
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(this.upperLane.x, this.upperLane.y, this.upperLane.width, this.upperLane.height);
    ctx.strokeStyle = '#e0f7ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.upperLane.x, this.upperLane.y, this.upperLane.width, this.upperLane.height);

    // Narrow ice bridges
    for (const b of this.narrowBridges) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.fillRect(b.x, b.y, b.width, b.height);
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
    }

    // Exposed ledges (no guardrails)
    for (const l of this.exposedLedges) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(l.x, l.y, l.width, l.height);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(l.x, l.y, l.width, l.height);
    }

    // Limited safety platforms with short guardrails
    for (const sp of this.safetyPlatforms) {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(sp.x, sp.y, sp.width, sp.height);
      ctx.fillStyle = '#00f5d4';
      ctx.fillRect(sp.x, sp.y - 12, 4, 12);
      ctx.fillRect(sp.x + sp.width - 4, sp.y - 12, 4, 12);
    }

    // Moving snow cornices
    for (const c of this.cornices) {
      const cx = c.baseX + Math.sin(this.time * 1.4 + c.phase) * 45;
      ctx.fillStyle = '#e0f7ff';
      ctx.beginPath();
      ctx.moveTo(cx, c.y);
      ctx.lineTo(cx + c.width, c.y);
      ctx.lineTo(cx + c.width * 0.8, c.y + c.height);
      ctx.lineTo(cx + c.width * 0.15, c.y + c.height * 0.6);
      ctx.closePath();
      ctx.fill();
    }

    // Level 2 badge & dual-target challenge HUD
    ctx.fillStyle = '#00f5d4';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${this.name}  |  TIME LEFT: ${this.timeLimit.toFixed(1)}s`,
      this.width / 2,
      108
    );

    const bw = 640;
    const bx = this.width / 2 - bw / 2;
    const by = this.height - 64;
    ctx.fillStyle = 'rgba(7, 19, 31, 0.88)';
    ctx.strokeStyle = this.laneAInTarget && this.laneBInTarget ? '#00f5d4' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(bx, by, bw, 40);
    ctx.strokeRect(bx, by, bw, 40);

    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(
      `LANE A (3800-5200): ${this.laneAInTarget ? 'OK' : 'ADJUST'}   |   LANE B (4500-5900): ${this.laneBInTarget ? 'OK' : 'ADJUST'}   |   HOLD: ${this.bothStabilizedTimer.toFixed(1)}/${this.requiredHoldTime}s`,
      this.width / 2,
      by + 25
    );

    ctx.restore();
  }
}
