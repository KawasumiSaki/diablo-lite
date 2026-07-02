// 玩家
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = 7;

    // 基础属性
    this.baseHp = 50;
    this.maxHp = 50;
    this.hp = 50;
    this.baseAtk = 5;
    this.baseSpd = 1.0;
    this.baseArmor = 0;

    this.xp = 0;
    this.level = 1;
    this.xpToNext = 20;

    this.attackCooldown = 0;
    this.attackRate = 0.3; // 秒
    this.bullets = [];
    this.bulletSpeed = 200;

    // 装备
    this.equipped = { weapon: null, armor: null, ring: null };
    this.inventory = new Inventory();
  }

  get atk() {
    let v = this.baseAtk;
    if (this.equipped.weapon) v += (this.equipped.weapon.stats.atk || 0);
    if (this.equipped.ring) v += (this.equipped.ring.stats.atk || 0);
    return Math.max(1, Math.floor(v));
  }

  get armor() {
    let v = this.baseArmor;
    if (this.equipped.armor) v += (this.equipped.armor.stats.armor || 0);
    if (this.equipped.ring) v += (this.equipped.ring.stats.armor || 0);
    return Math.floor(v);
  }

  get spd() {
    let v = this.baseSpd;
    if (this.equipped.weapon && this.equipped.weapon.stats.spd) v *= this.equipped.weapon.stats.spd;
    if (this.equipped.ring && this.equipped.ring.stats.spd) v *= this.equipped.ring.stats.spd;
    return v;
  }

  get critChance() {
    let v = 0.05; // base 5%
    if (this.equipped.weapon && this.equipped.weapon.stats.crit) v += this.equipped.weapon.stats.crit;
    if (this.equipped.ring && this.equipped.ring.stats.crit) v += this.equipped.ring.stats.crit;
    return Math.min(v, 0.8);
  }

  get lifesteal() {
    let v = 0;
    if (this.equipped.weapon && this.equipped.weapon.stats.lifesteal) v += this.equipped.weapon.stats.lifesteal;
    if (this.equipped.ring && this.equipped.ring.stats.lifesteal) v += this.equipped.ring.stats.lifesteal;
    return v;
  }

  get maxHp() {
    let v = this.baseHp + (this.level - 1) * 5;
    if (this.equipped.armor && this.equipped.armor.stats.hp) v += this.equipped.armor.stats.hp;
    if (this.equipped.ring && this.equipped.ring.stats.hp) v += this.equipped.ring.stats.hp;
    return Math.floor(v);
  }

  get thorns() {
    if (this.equipped.armor) return (this.equipped.armor.stats.thorns || 0);
    return 0;
  }

  takeDamage(dmg) {
    const reduced = Math.max(1, dmg - this.armor * 0.3);
    this.hp -= reduced;
    // 反伤
    if (this.thorns > 0) {
      return Math.floor(this.thorns * 0.5);
    }
    return 0;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  addXp(amount) {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.floor(this.xpToNext * 1.5);
      this.hp = this.maxHp; // 升级回满
      return true; // leveled up
    }
    return false;
  }

  shoot(targetX, targetY, dt) {
    this.attackCooldown -= dt;
    if (this.attackCooldown > 0) return;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 0.01) return;

    const nx = dx / dist;
    const ny = dy / dist;

    this.bullets.push({
      x: this.x, y: this.y,
      vx: nx * this.bulletSpeed,
      vy: ny * this.bulletSpeed,
      dmg: this.atk,
      crit: Math.random() < this.critChance,
      life: 1.5, // 秒
      size: 3,
      pierce: false,
    });

    this.attackCooldown = this.attackRate;
  }

  updateBullets(dt, enemies, map) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      // 超出地图或撞墙
      if (b.life <= 0 || !map.isFloor(Math.floor(b.x), Math.floor(b.y))) {
        this.bullets.splice(i, 1);
        continue;
      }

      // 碰撞检测
      let hit = false;
      for (const e of enemies) {
        if (!e.alive) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx*dx + dy*dy < (b.size + e.size) * (b.size + e.size)) {
          const dmg = b.crit ? b.dmg * 2 : b.dmg;
          e.takeDamage(dmg);

          // 吸血
          if (this.lifesteal > 0) {
            this.heal(Math.floor(dmg * this.lifesteal));
          }

          hit = true;
          break;
        }
      }
      if (hit) {
        if (!b.pierce) this.bullets.splice(i, 1);
      }
    }
  }

  equipItem(slot, item) {
    this.equipped[slot] = item;
  }

  update(dt, map) {
    // 自动索敌 — 最近怪物
    return true;
  }
}
