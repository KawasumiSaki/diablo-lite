// BSP 迷宫生成
const TILE = {
  WALL: 0,
  FLOOR: 1,
  DOOR: 2,
};

class BSPNode {
  constructor(x, y, w, h) { this.x=x;this.y=y;this.w=w;this.h=h;this.left=null;this.right=null;this.room=null; }
}

class Dungeon {
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.tiles = Array.from({length:h}, () => Array(width).fill(TILE.WALL));
    this.rooms = [];
    this.stairsX = 0;
    this.stairsY = 0;
    this.doors = [];
    this._playerSpawn = { x: 0, y: 0 };
  }

  get playerSpawn() { return this._playerSpawn; }

  generate() {
    const root = new BSPNode(1, 1, this.w-2, this.h-2);
    this._split(root, 0);
    this._createRooms(root);
    this._connectRooms();
    this._placeStairs();
    return this;
  }

  _split(node, depth) {
    if (depth >= 4) return;
    const minSize = 8;
    const maxRatio = 1.6;
    let splitH = Math.random() < 0.5;

    if (node.w > node.h * maxRatio) splitH = false;
    else if (node.h > node.w * maxRatio) splitH = true;

    const maxSplit = splitH ? Math.floor(node.h * 0.7) : Math.floor(node.w * 0.7);
    if (maxSplit < minSize) return;

    let split = minSize + Math.floor(Math.random() * (maxSplit - minSize));
    if (splitH) {
      node.left = new BSPNode(node.x, node.y, node.w, split);
      node.right = new BSPNode(node.x, node.y+split, node.w, node.h-split);
    } else {
      node.left = new BSPNode(node.x, node.y, split, node.h);
      node.right = new BSPNode(node.x+split, node.y, node.w-split, node.h);
    }
    this._split(node.left, depth+1);
    this._split(node.right, depth+1);
  }

  _createRooms(node) {
    if (!node) return;
    if (!node.left && !node.right) {
      const pad = 2;
      const rw = 4 + Math.floor(Math.random() * Math.max(2, node.w - pad*2 - 4));
      const rh = 4 + Math.floor(Math.random() * Math.max(2, node.h - pad*2 - 4));
      const rx = node.x + pad + Math.floor(Math.random() * (node.w - pad*2 - rw));
      const ry = node.y + pad + Math.floor(Math.random() * (node.h - pad*2 - rh));
      node.room = { x: rx, y: ry, w: rw, h: rh };
      this.rooms.push(node.room);
      this._carveRoom(rx, ry, rw, rh);
      return;
    }
    this._createRooms(node.left);
    this._createRooms(node.right);
  }

  _carveRoom(x, y, w, h) {
    for (let i = y; i < y+h; i++)
      for (let j = x; j < x+w; j++)
        if (i >= 0 && i < this.h && j >= 0 && j < this.w)
          this.tiles[i][j] = TILE.FLOOR;
  }

  _connectRooms() {
    for (let i = 1; i < this.rooms.length; i++) {
      const a = this.rooms[i-1];
      const b = this.rooms[i];
      // 连接两个房间的中心
      const ax = Math.floor(a.x + a.w/2), ay = Math.floor(a.y + a.h/2);
      const bx = Math.floor(b.x + b.w/2), by = Math.floor(b.y + b.h/2);
      this._carveCorridor(ax, ay, bx, by);
    }
  }

  _carveCorridor(x1, y1, x2, y2) {
    let x = x1, y = y1;
    // 先水平再垂直
    while (x !== x2) {
      if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.tiles[y][x] = TILE.FLOOR;
      x += (x2 > x) ? 1 : -1;
    }
    while (y !== y2) {
      if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.tiles[y][x] = TILE.FLOOR;
      y += (y2 > y) ? 1 : -1;
    }
  }

  _placeStairs() {
    // 传送门在所有房间之外随机选一个最远的
    const last = this.rooms[this.rooms.length - 1];
    this.stairsX = Math.floor(last.x + last.w/2);
    this.stairsY = Math.floor(last.y + last.h/2);
    // 玩家出生在第一间房
    const first = this.rooms[0];
    this._playerSpawn = { x: Math.floor(first.x + first.w/2), y: Math.floor(first.y + first.h/2) };
  }

  isFloor(x, y) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
    return this.tiles[y][x] !== TILE.WALL;
  }

  isWalkable(x, y, radius) {
    for (let dy = -radius; dy <= radius; dy++)
      for (let dx = -radius; dx <= radius; dx++)
        if (!this.isFloor(Math.floor(x+dx), Math.floor(y+dy)))
          return false;
    return true;
  }
}
