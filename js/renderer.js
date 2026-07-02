// 渲染器 — 像素风 2D Canvas
class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileSize = 16; // 每个tile 16px
    this.fovW = Math.ceil(canvas.width / this.tileSize) + 2;
    this.fovH = Math.ceil(canvas.height / this.tileSize) + 2;
  }

  clear() {
    this.ctx.fillStyle = '#0d0d1a';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  renderMap(map, cx, cy) {
    // 只渲染视野范围内的tile
    const ts = this.tileSize;
    const halfW = Math.ceil(this.canvas.width / ts / 2);
    const halfH = Math.ceil(this.canvas.height / ts / 2);
    const ox = this.canvas.width / 2 - cx * ts;
    const oy = this.canvas.height / 2 - cy * ts;

    // 地板
    for (let y = Math.max(0, Math.floor(cy - halfH) - 1); y <= Math.min(map.h - 1, Math.ceil(cy + halfH) + 1); y++) {
      for (let x = Math.max(0, Math.floor(cx - halfW) - 1); x <= Math.min(map.w - 1, Math.ceil(cx + halfW) + 1); x++) {
        const px = Math.floor(x * ts + ox);
        const py = Math.floor(y * ts + oy);
        if (px < -ts || px > this.canvas.width + ts || py < -ts || py > this.canvas.height + ts) continue;

        if (map.tiles[y][x] === TILE.FLOOR) {
          // 地板：深浅交替格子，像素风
          const shade = ((x + y) % 2 === 0) ? '#1a1a30' : '#1e1e35';
          this.ctx.fillStyle = shade;
          this.ctx.fillRect(px, py, ts, ts);
        } else {
          // 墙壁
          this.ctx.fillStyle = '#0a0a18';
          this.ctx.fillRect(px, py, ts, ts);
          // 墙边界高光
          if (y > 0 && map.tiles[y-1][x] === TILE.FLOOR) {
            this.ctx.fillStyle = 'rgba(60,60,100,0.3)';
            this.ctx.fillRect(px, py, ts, 2);
          }
          if (x > 0 && map.tiles[y][x-1] === TILE.FLOOR) {
            this.ctx.fillStyle = 'rgba(60,60,100,0.3)';
            this.ctx.fillRect(px, py, 2, ts);
          }
        }
      }
    }

    // 楼梯标记
    const sx = map.stairsX * ts + ox;
    const sy = map.stairsY * ts + oy;
    if (sx > -ts && sx < this.canvas.width + ts && sy > -ts && sy < this.canvas.height + ts) {
      this.ctx.fillStyle = '#e67e22';
      this.ctx.font = '12px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('▼', sx + ts/2, sy + ts/2 + 4);
    }
  }

  renderPlayer(player, cx, cy) {
    const ts = this.tileSize;
    const px = Math.floor(player.x * ts + this.canvas.width/2 - cx * ts);
    const py = Math.floor(player.y * ts + this.canvas.height/2 - cy * ts);

    // 身体
    this.ctx.fillStyle = '#3498db';
    this.ctx.fillRect(px - 4, py - 4, 8, 8);

    // 方向指示（白色小点表示朝向）
    this.ctx.fillStyle = '#fff';
    this.ctx.fillRect(px - 1, py - 5, 2, 2);

    // HP条小指示
    const hpPct = player.hp / player.maxHp;
    this.ctx.fillStyle = '#333';
    this.ctx.fillRect(px - 7, py - 8, 14, 2);
    this.ctx.fillStyle = hpPct > 0.5 ? '#2ecc71' : hpPct > 0.25 ? '#f39c12' : '#e74c3c';
    this.ctx.fillRect(px - 7, py - 8, 14 * hpPct, 2);
  }

  renderEnemies(enemies, cx, cy) {
    const ts = this.tileSize;
    const ox = this.canvas.width/2 - cx * ts;
    const oy = this.canvas.height/2 - cy * ts;

    for (const e of enemies) {
      if (!e.alive) continue;
      const px = Math.floor(e.x * ts + ox);
      const py = Math.floor(e.y * ts + oy);
      if (px < -16 || px > this.canvas.width + 16 || py < -16 || py > this.canvas.height + 16) continue;

      // 身体
      let color = e.color;
      if (e.hitFlash > 0) color = '#fff';
      this.ctx.fillStyle = color;
      this.ctx.fillRect(px - e.size/2, py - e.size/2, e.size, e.size);

      // HP条
      const hpPct = e.hp / e.maxHp;
      const bw = e.size + 2;
      this.ctx.fillStyle = '#222';
      this.ctx.fillRect(px - bw/2, py - e.size/2 - 4, bw, 2);
      this.ctx.fillStyle = hpPct > 0.5 ? '#2ecc71' : hpPct > 0.25 ? '#f39c12' : '#e74c3c';
      this.ctx.fillRect(px - bw/2, py - e.size/2 - 4, bw * hpPct, 2);
    }
  }

  renderBullets(bullets, cx, cy) {
    const ts = this.tileSize;
    const ox = this.canvas.width/2 - cx * ts;
    const oy = this.canvas.height/2 - cy * ts;

    for (const b of bullets) {
      const px = Math.floor(b.x * ts + ox);
      const py = Math.floor(b.y * ts + oy);
      this.ctx.fillStyle = b.crit ? '#ff6b6b' : '#f1c40f';
      this.ctx.fillRect(px - b.size/2, py - b.size/2, b.size, b.size);
    }
  }

  renderItemsOnGround(items, cx, cy) {
    const ts = this.tileSize;
    const ox = this.canvas.width/2 - cx * ts;
    const oy = this.canvas.height/2 - cy * ts;

    for (const item of items) {
      const px = Math.floor(item.x * ts + ox);
      const py = Math.floor(item.y * ts + oy);
      if (px < -8 || px > this.canvas.width + 8 || py < -8 || py > this.canvas.height + 8) continue;

      // 闪烁光
      const glow = Math.sin(Date.now() / 300) * 0.3 + 0.7;
      this.ctx.globalAlpha = glow;
      this.ctx.fillStyle = item.color;
      this.ctx.fillRect(px - 3, py - 3, 6, 6);
      this.ctx.globalAlpha = 1;

      // 品质标识
      this.ctx.fillStyle = item.color;
      this.ctx.font = '8px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('♦', px, py - 5);
    }
  }

  renderMinimap(map, player, enemies, cx, cy) {
    const mmSize = 120;
    const mmX = this.canvas.width - mmSize - 8;
    const mmY = 8;
    const scale = mmSize / Math.max(map.w, map.h);

    this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
    this.ctx.fillRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4);
    this.ctx.strokeStyle = '#444';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(mmX - 1, mmY - 1, mmSize + 2, mmSize + 2);

    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        if (map.tiles[y][x] === TILE.WALL) continue;
        this.ctx.fillStyle = '#2a2a4a';
        this.ctx.fillRect(mmX + x * scale, mmY + y * scale, Math.max(1, scale), Math.max(1, scale));
      }
    }

    // 怪物
    this.ctx.fillStyle = '#e74c3c';
    for (const e of enemies) {
      if (!e.alive) continue;
      this.ctx.fillRect(mmX + e.x * scale - 1, mmY + e.y * scale - 1, 3, 3);
    }

    // 玩家
    this.ctx.fillStyle = '#3498db';
    this.ctx.fillRect(mmX + player.x * scale - 2, mmY + player.y * scale - 2, 4, 4);
  }
}
