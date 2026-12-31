/**
 * Premium alpine HUD displaying flywheel speed, redline indicators,
 * timer, score, token status, expedition progress, and current objectives.
 */
export class GameHUD {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.goalDistance = 2500;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {{
   *   rpm: number,
   *   maxRpm: number,
   *   redlineRpm: number,
   *   score: number,
   *   elapsedTime: number,
   *   fps: number,
   *   tokensCollected: number,
   *   tokensTotal: number,
   *   bridgeEngaged: boolean
   * }} data
   */
  render(ctx, data) {
    this._drawTopLeftStats(ctx, data);
    this._drawProgressAndTokens(ctx, data);
    this._drawObjectivesPanel(ctx, data);
    this._drawTachometerGauge(ctx, data);
  }

  _drawTopLeftStats(ctx, data) {
    ctx.save();
    this._glassPanel(ctx, 20, 18, 230, 68, 10);

    const mins = Math.floor(data.elapsedTime / 60);
    const secs = (data.elapsedTime % 60).toFixed(1).padStart(4, '0');

    ctx.fillStyle = '#e0f7ff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.floor(data.score)} m`, 36, 46);

    ctx.fillStyle = '#8ecae6';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`TIME  ${mins}:${secs}`, 36, 70);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(`${data.fps} FPS`, 234, 46);
    ctx.restore();
  }

  _drawProgressAndTokens(ctx, data) {
    ctx.save();
    const barW = 300;
    const barX = this.width / 2 - barW / 2;
    this._glassPanel(ctx, barX - 16, 18, barW + 32, 68, 10);

    // Expedition progress bar
    const progress = Math.min(1, data.score / this.goalDistance);
    ctx.fillStyle = '#8ecae6';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SUMMIT PROGRESS', barX, 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#00f5d4';
    ctx.fillText(`${Math.floor(progress * 100)}%`, barX + barW, 36);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    this._roundRect(ctx, barX, 44, barW, 10, 5);
    ctx.fill();

    ctx.fillStyle = '#00f5d4';
    if (progress > 0) {
      this._roundRect(ctx, barX, 44, Math.max(10, barW * progress), 10, 5);
      ctx.fill();
    }

    // Token status
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffbe0b';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`TOKENS: ${data.tokensCollected} / ${data.tokensTotal}`, barX, 74);

    for (let i = 0; i < data.tokensTotal; i++) {
      const tx = barX + 125 + i * 20;
      ctx.fillStyle = i < data.tokensCollected ? '#ffbe0b' : 'rgba(255, 190, 11, 0.2)';
      ctx.beginPath();
      ctx.arc(tx, 70, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawObjectivesPanel(ctx, data) {
    ctx.save();
    const w = 260;
    const x = this.width - w - 20;
    this._glassPanel(ctx, x, 18, w, 96, 10);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CURRENT OBJECTIVES', x + 14, 38);

    const objectives = [
      { label: 'Engage flywheel (>3000 RPM)', done: data.bridgeEngaged },
      { label: `Collect tokens (${data.tokensCollected}/${data.tokensTotal})`, done: data.tokensCollected >= data.tokensTotal },
      { label: `Reach ${this.goalDistance} m summit`, done: data.score >= this.goalDistance },
    ];

    ctx.font = '13px system-ui, sans-serif';
    objectives.forEach((obj, i) => {
      const oy = 58 + i * 20;
      ctx.fillStyle = obj.done ? '#00f5d4' : '#e0f7ff';
      ctx.fillText(`${obj.done ? '[x]' : '[ ]'} ${obj.label}`, x + 14, oy);
    });
    ctx.restore();
  }

  _drawTachometerGauge(ctx, data) {
    const cx = 105;
    const cy = this.height - 92;
    const r = 64;
    const inRedline = data.rpm >= data.redlineRpm;

    ctx.save();
    ctx.fillStyle = inRedline ? 'rgba(55, 10, 18, 0.86)' : 'rgba(7, 19, 31, 0.82)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fill();

    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;

    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, startA, endA);
    ctx.stroke();

    const redStart = startA + (data.redlineRpm / data.maxRpm) * (endA - startA);
    ctx.strokeStyle = '#ff595e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, redStart, endA);
    ctx.stroke();

    const ratio = Math.min(1, Math.max(0, data.rpm / data.maxRpm));
    const needleA = startA + ratio * (endA - startA);
    ctx.strokeStyle = inRedline ? '#ff595e' : '#00f5d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 14), cy + Math.sin(needleA) * (r - 14));
    ctx.stroke();

    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(data.rpm)} RPM`, cx, cy + 30);

    if (inRedline) {
      ctx.fillStyle = '#ff595e';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('REDLINE!', cx, cy - r - 14);
    }
    ctx.restore();
  }

  _glassPanel(ctx, x, y, w, h, r) {
    ctx.fillStyle = 'rgba(7, 19, 31, 0.78)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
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
