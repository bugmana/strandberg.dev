import { HALF_WORLD } from './config.js';

export class Minimap {
  constructor(canvas) {
    this._canvas = canvas;
    this._ctx = canvas.getContext('2d');
    this._bg = this._buildBackground();
  }

  _toMM(wx, wz) {
    const W = this._canvas.width;
    const H = this._canvas.height;
    return {
      x: ((wx / HALF_WORLD) * 0.5 + 0.5) * W,
      y: ((wz / HALF_WORLD) * 0.5 + 0.5) * H,
    };
  }

  _buildBackground() {
    const W = this._canvas.width;
    const H = this._canvas.height;
    const bg = document.createElement('canvas');
    bg.width = W;
    bg.height = H;
    const ctx = bg.getContext('2d');

    ctx.fillStyle = '#1a2810';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2 - 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    // Roads
    ctx.strokeStyle = '#7a6a48';
    ctx.lineWidth = 4;

    const nsStart = this._toMM(0, -55);
    const nsEnd = this._toMM(0, 95);
    ctx.beginPath();
    ctx.moveTo(nsStart.x, nsStart.y);
    ctx.lineTo(nsEnd.x, nsEnd.y);
    ctx.stroke();

    const ewStart = this._toMM(-75, 20);
    const ewEnd = this._toMM(42, 20);
    ctx.beginPath();
    ctx.moveTo(ewStart.x, ewStart.y);
    ctx.lineTo(ewEnd.x, ewEnd.y);
    ctx.stroke();

    // Crystal Lake
    const lakeCenter = this._toMM(70, 20);
    const lakeEdge = this._toMM(70 + 26, 20);
    const lakeRadius = Math.abs(lakeEdge.x - lakeCenter.x);
    ctx.fillStyle = '#225280';
    ctx.beginPath();
    ctx.ellipse(lakeCenter.x, lakeCenter.y, lakeRadius * 1.1, lakeRadius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Landmarks
    const drawMarker = (wx, wz, size, color) => {
      const mm = this._toMM(wx, wz);
      ctx.fillStyle = color;
      ctx.fillRect(mm.x - size / 2, mm.y - size / 2, size, size);
    };

    drawMarker(0, -60, 7, '#c8a020'); // Abbey
    drawMarker(-22, 5, 5, '#8c5832'); // Inn
    drawMarker(22, 5, 4, '#737373'); // Blacksmith
    drawMarker(22, 40, 4, '#595959'); // Town Hall
    drawMarker(-22, 40, 4, '#8c5832'); // Store
    drawMarker(50, 45, 4, '#8c5832'); // Dock House

    const wellMM = this._toMM(-6, 20);
    ctx.fillStyle = '#4ba3c3';
    ctx.beginPath();
    ctx.arc(wellMM.x, wellMM.y, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.strokeStyle = '#7a6020';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();

    return bg;
  }

  draw(playerPos, playerYaw, npcs) {
    const ctx = this._ctx;
    const W = this._canvas.width;
    const H = this._canvas.height;

    ctx.drawImage(this._bg, 0, 0);

    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    for (const npc of npcs) {
      if (npc.isDead) {
        continue;
      }
      const nm = this._toMM(npc.position.x, npc.position.z);
      ctx.fillStyle = npc.hostile ? '#e04040' : '#f0e060';
      ctx.beginPath();
      ctx.arc(nm.x, nm.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Directional player arrow
    const pm = this._toMM(playerPos.x, playerPos.z);
    ctx.translate(pm.x, pm.y);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3.8, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-3.8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
