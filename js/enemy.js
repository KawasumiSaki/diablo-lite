// 怪物系统
const MONSTER_TYPES = [
  { name:'史莱姆',  hp:8, atk:2, spd:0.6, size:6, color:'#2ecc71', exp:5 },
  { name:'蝙蝠',    hp:5, atk:1, spd:1.2, size:4, color:'#9b59b6', exp:4 },
  { name:'骷髅兵',  hp:12, atk:4, spd:0.7, size:7, color:'#bdc3c7', exp:8 },
  { name:'幽灵',    hp:7, atk:3, spd:0.9, size:5, color:'#a0b0ff', exp:7, phasing:true },
  { name:'恶魔',    hp:18, atk:6, spd:0.5, size:8, color:'#e74c3c', exp:14 },
  { name:'蜘蛛',    hp:6, atk:2, spd:1.1, size:5, color:'#8e44ad', exp:6 },
  { name:'石像鬼',  hp:25, atk:8, spd:0.3, size:10, color:'#7f8c8d', exp:20 },
  { name:'暗影刺客',hp:10, atk:5, spd:1.5, size:5, color:'#2c3e50', exp:12 },
];

class Enemy {
  constructor(x, y, typeIdx, level) {
    const t = MONSTER_TYPES[typeIdx % MONSTER_TYPES.length];
    this.x = x;
    this.y = y;
    this.typeIdx = typeIdx;
    this.level = level;
    this.name = t.name;
    this.alive = true;

    const scale = 1 + (level - 1) * 0.15;
    this.maxHp = Math.floor(t.hp * scale);
    this.hp = this.maxHp;
    this.atk = Math.floor(t.atk * scale);
    this.spd = t.spd * (1 + (level-1) * 0.05);
    this.size = t.size;
    this.color = t.color;
    this.exp = Math.floor(t.exp * scale);
    this.phasing = t.phasing || false;

    this.attackCooldown = 0;
    this.attackRate = 1.0;
    this.hitFlash = 0;
  }

  takeDamage(dmg) {
    this.hp -= dmg;
    this.hitFlash = 6;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }
  }

  update(dt, player, map) {
    if (!this.alive) return;

    this.attackCooldown -= dt;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx*dx + dy*dy);

    if (dist < 14) {
      // 攻击
      if (this.attackCooldown <= 0) {
        player.takeDamage(this.atk);
        this.attackCooldown = this.attackRate;
      }
    } else if (dist < 300) {
      // 追逐
      const angle = Math.atan2(dy, dx);
      const speed = this.spd * 30 * dt;
      let nx = this.x + Math.cos(angle) * speed;
      let ny = this.y + Math.sin(angle) * speed;
      const r = Math.floor(this.size / 6);

      if (this.phasing) {
        // 幽灵可以穿墙（但有冷却不能一直穿）
        if (Math.random() < 0.02 && map.isFloor(Math.floor(nx), Math.floor(ny))) {
          this.x = nx;
          this.y = ny;
        } else if (map.isFloor(Math.floor(nx), Math.floor(ny))) {
          this.x = nx;
          this.y = ny;
        }
      } else {
        if (map.isWalkable(nx, ny, r)) {
          this.x = nx;
          this.y = ny;
        } else if (map.isWalkable(nx, this.y, r)) {
          this.x = nx;
        } else if (map.isWalkable(this.x, ny, r)) {
          this.y = ny;
        }
      }
    }

    if (this.hitFlash > 0) this.hitFlash--;
  }
}

class EnemyManager {
  constructor() {
    this.enemies = [];
    this.kills = 0;
    this.expPool = 0;
  }

  spawnForFloor(map, floor) {
    this.enemies = [];
    this.kills = 0;

    // 按房间数生成怪物
    const count = Math.min(map.rooms.length * 2, 30);
    for (let i = 0; i < count; i++) {
      const room = map.rooms[Math.floor(Math.random() * map.rooms.length)];
      const x = Math.floor(room.x + 1 + Math.random() * (room.w - 2));
      const y = Math.floor(room.y + 1 + Math.random() * (room.h - 2));
      const typeIdx = Math.floor(Math.random() * Math.min(MONSTER_TYPES.length, 2 + floor));
      const enemy = new Enemy(x, y, typeIdx, Math.max(1, floor + Math.floor(Math.random() * 2) - 1));
      this.enemies.push(enemy);
    }
    return this;
  }

  update(dt, player, map) {
    for (const e of this.enemies) {
      if (e.alive) e.update(dt, player, map);
    }
  }

  getAlive() { return this.enemies.filter(e => e.alive); }
  getDead() { return this.enemies.filter(e => !e.alive); }
}
