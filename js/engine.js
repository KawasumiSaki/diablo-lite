// 游戏引擎 — 主循环 + 状态管理
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const renderer = new Renderer(canvas);

// 输入
const keys = {};
let mouseX = 0, mouseY = 0;
let nearItem = null;

document.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'i') toggleInventory();
  if (e.key.toLowerCase() === 'f') pickupItem();
});
document.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (e.clientX - rect.left) / rect.width * canvas.width;
  mouseY = (e.clientY - rect.top) / rect.height * canvas.height;
});

// 游戏状态
let game = {
  state: 'playing', // playing, gameover
  floor: 1,
  player: null,
  map: null,
  enemyMgr: null,
  itemsOnGround: [],
  levelUpTimer: 0,
};

function toggleInventory() {
  const panel = document.getElementById('equip-panel');
  if (panel.style.display === 'block') {
    panel.style.display = 'none';
  } else {
    refreshInventoryUI();
    panel.style.display = 'block';
  }
}

function refreshInventoryUI() {
  const list = document.getElementById('equip-list');
  list.innerHTML = '';

  // 已装备
  for (const slot of SLOTS) {
    const item = game.player.equipped[slot];
    const li = document.createElement('li');
    li.innerHTML = `<span style="color:#888">[${SLOT_LABEL[slot]}] </span>` +
      (item ? `<span class="eq-name eq-quality-${item.quality}">${item.name}</span>` :
              `<span style="color:#555">空</span>`);
    if (item) {
      li.title = item.tooltip;
    }
    list.appendChild(li);
  }

  // 分隔
  const sep = document.createElement('li');
  sep.innerHTML = '<span style="color:#555">─── 背包 ───</span>';
  sep.style.border = 'none';
  sep.style.cursor = 'default';
  list.appendChild(sep);

  // 背包物品
  for (let i = 0; i < game.player.inventory.size; i++) {
    const item = game.player.inventory.get(i);
    const li = document.createElement('li');
    li.innerHTML = `<span class="eq-name eq-quality-${item.quality}">${item.name}</span>` +
      `<span style="color:#555">Lv.${item.level}</span>`;
    li.title = item.tooltip;

    // 点击装备
    li.addEventListener('click', () => {
      const old = game.player.equipped[item.slot];
      game.player.equipped[item.slot] = item;
      game.player.inventory.remove(i);
      if (old) game.player.inventory.add(old);
      refreshInventoryUI();
      updateHUD();
      // 如果背包满了，老的装备回地上
    });
    list.appendChild(li);
  }
}

function pickupItem() {
  if (!nearItem || game.state !== 'playing') return;
  const added = game.player.inventory.add(nearItem);
  if (added) {
    const idx = game.itemsOnGround.indexOf(nearItem);
    if (idx >= 0) game.itemsOnGround.splice(idx, 1);
    nearItem = null;
    document.getElementById('pickup-hint').style.opacity = '0';
    refreshInventoryUI();
  }
}

function startFloor(floor) {
  game.floor = floor;
  game.map = new Dungeon(48 + floor * 2, 48 + floor * 2);
  game.map.generate();

  const spawn = game.map.playerSpawn;
  if (!game.player) {
    game.player = new Player(spawn.x, spawn.y);
  } else {
    game.player.x = spawn.x;
    game.player.y = spawn.y;
    game.player.hp = game.player.maxHp;
  }

  game.enemyMgr = new EnemyManager();
  game.enemyMgr.spawnForFloor(game.map, floor);
  game.itemsOnGround = [];
  game.levelUpTimer = 0;

  // 显示楼层信息
  const info = document.getElementById('floor-info');
  info.textContent = `地牢 ${floor} 层`;
  info.style.opacity = '1';
  setTimeout(() => info.style.opacity = '0', 1500);

  updateHUD();
}

function checkStairs() {
  const p = game.player;
  const m = game.map;
  const dx = Math.abs(p.x - m.stairsX);
  const dy = Math.abs(p.y - m.stairsY);
  if (dx < 1 && dy < 1) {
    // 击杀所有怪物才能下
    if (game.enemyMgr.getAlive().length === 0) {
      startFloor(game.floor + 1);
    }
  }
}

function dropLoot(enemy) {
  // 掉落率 40%
  if (Math.random() > 0.4) return;
  const item = rollItem(enemy.level);
  item.x = enemy.x;
  item.y = enemy.y;
  game.itemsOnGround.push(item);
}

function update(dt) {
  if (game.state !== 'playing') return;

  const p = game.player;
  const map = game.map;

  // 移动
  let mx = 0, my = 0;
  if (keys['w'] || keys['arrowup']) my = -1;
  if (keys['s'] || keys['arrowdown']) my = 1;
  if (keys['a'] || keys['arrowleft']) mx = -1;
  if (keys['d'] || keys['arrowright']) mx = 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.sqrt(mx*mx + my*my);
    mx /= len; my /= len;
    const speed = p.spd * 50 * dt;
    const r = Math.floor(p.size / 6);

    let nx = p.x + mx * speed;
    let ny = p.y + my * speed;
    if (map.isWalkable(nx, p.y, r)) p.x = nx;
    if (map.isWalkable(p.x, ny, r)) p.y = ny;
  }

  // 自动射击 — 朝最近的怪物
  const alive = game.enemyMgr.getAlive();
  if (alive.length > 0) {
    let nearest = null, nearDist = Infinity;
    for (const e of alive) {
      const dx = e.x - p.x, dy = e.y - p.y;
      const d = dx*dx + dy*dy;
      if (d < nearDist) { nearDist = d; nearest = e; }
    }
    if (nearest) p.shoot(nearest.x, nearest.y, dt);
  }

  // 子弹更新
  p.updateBullets(dt, game.enemyMgr.enemies, map);

  // 怪物更新
  game.enemyMgr.update(dt, p, map);

  // 检查掉落
  for (const e of game.enemyMgr.enemies) {
    if (!e.alive && e.hp === 0) {
      // 标记为已处理（hp设为-1不再重复掉落）
      dropLoot(e);
      e.hp = -1;
      game.enemyMgr.kills++;
      game.enemyMgr.expPool += e.exp;

      // 加经验
      if (p.addXp(e.exp)) {
        game.levelUpTimer = 2;
      }
    }
  }

  // 检测附近可拾取物品
  nearItem = null;
  for (const item of game.itemsOnGround) {
    const dx = p.x - item.x, dy = p.y - item.y;
    if (dx*dx + dy*dy < 2) {
      nearItem = item;
      break;
    }
  }
  document.getElementById('pickup-hint').style.opacity = nearItem ? '1' : '0';

  // 检测楼梯
  checkStairs();

  // 死亡
  if (p.hp <= 0) {
    game.state = 'gameover';
    document.getElementById('game-over').style.display = 'block';
    document.getElementById('death-summary').textContent =
      `倒在 ${game.floor} 层，击杀 ${game.enemyMgr.kills} 个怪物，等级 ${p.level}`;
  }

  if (game.levelUpTimer > 0) game.levelUpTimer -= dt;

  updateHUD();
}

function updateHUD() {
  const p = game.player;
  const hpPct = (p.hp / p.maxHp * 100).toFixed(1);
  document.getElementById('hp-fill').style.width = Math.max(0, p.hp / p.maxHp * 100) + '%';
  document.getElementById('hp-text').textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
  document.getElementById('floor-label').textContent = `地牢 ${game.floor} 层`;
  document.getElementById('kill-count').textContent = `击杀: ${game.enemyMgr.kills}`;
  document.getElementById('mon-lvl').textContent = game.floor;

  const atkBonus = p.equipped.weapon ? `+${Math.round(p.equipped.weapon.stats.atk||0)}` : '';
  document.getElementById('stat-atk').textContent = `${p.atk}`;
  document.getElementById('stat-armor').textContent = `${p.armor}`;
  document.getElementById('stat-spd').textContent = `${p.spd.toFixed(2)}x`;
}

function render() {
  renderer.clear();

  if (!game.map || !game.player) return;

  const cx = game.player.x;
  const cy = game.player.y;

  renderer.renderMap(game.map, cx, cy);
  renderer.renderItemsOnGround(game.itemsOnGround, cx, cy);
  renderer.renderBullets(game.player.bullets, cx, cy);
  renderer.renderEnemies(game.enemyMgr.getAlive(), cx, cy);
  renderer.renderPlayer(game.player, cx, cy);
  renderer.renderMinimap(game.map, game.player, game.enemyMgr.getAlive(), cx, cy);

  // 升级特效
  if (game.levelUpTimer > 0) {
    ctx.fillStyle = 'rgba(255,215,0,0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffd700';
    ctx.font = '24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⬆ LEVEL UP!', canvas.width/2, canvas.height/2);
  }

  // 附近物品tooltip
  if (nearItem) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(10, canvas.height - 60, 250, 50);
    ctx.fillStyle = nearItem.color;
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${nearItem.name}`, 16, canvas.height - 42);
    ctx.fillStyle = '#888';
    ctx.font = '10px monospace';
    ctx.fillText(`${nearItem.label} · Lv.${nearItem.level} · [F] 拾取`, 16, canvas.height - 24);
  }
}

// 游戏循环
let lastTime = 0;
function loop(time) {
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

// 启动
startFloor(1);
requestAnimationFrame(loop);
