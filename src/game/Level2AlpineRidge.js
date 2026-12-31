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

    // Split upper lane & exposed ledges (no guardrails)
    this.upperLane = { x: 180, y: 430, width: 420, height: 18 };
    this.exposedLedges = [
      { x: 700, y: 390, width: 130, height: 16 },
      { x: 960, y: 350, width: 120, height: 16 },
    ];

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

  update(dt) {
    this.time += dt;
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

    // Level 2 badge
    ctx.fillStyle = '#00f5d4';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.name, this.width / 2, 108);

    ctx.restore();
  }
}
