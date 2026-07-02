// 装备系统 — 随机生成 + 词条
class Item {
  constructor(template) {
    this.name = template.name || '未知装备';
    this.slot = template.slot || 'weapon';    // weapon / armor / ring
    this.quality = template.quality || 0;       // 0-3
    this.level = template.level || 1;
    this.affixes = template.affixes || [];
    this.uniqueDesc = template.uniqueDesc || '';

    // 基础属性 (按部位)
    this.baseStats = this._calcBaseStats();

    // 从词条计算最终属性
    this.stats = this._compileStats();
  }

  _calcBaseStats() {
    const lv = this.level;
    switch(this.slot) {
      case 'weapon': return { atk: 2 + lv * 0.5, spd: 1 };
      case 'armor':  return { armor: 1 + lv * 0.3, hp: 5 + lv };
      case 'ring':   return { atk: 1 + lv * 0.2, lifesteal: 0 };
    }
  }

  _compileStats() {
    const s = { ...this.baseStats };
    for (const aff of this.affixes) {
      if (aff.stat === 'atk') s.atk = (s.atk || 0) + aff.val;
      else if (aff.stat === 'armor') s.armor = (s.armor || 0) + aff.val;
      else if (aff.stat === 'hp') s.hp = (s.hp || 0) + aff.val;
      else if (aff.stat === 'spd') s.spd = (s.spd || 1) * (1 + aff.val / 100);
      else if (aff.stat === 'aspd') s.aspd = (s.aspd || 1) * (1 + aff.val / 100);
      else if (aff.stat === 'crit') s.crit = (s.crit || 0) + aff.val / 100;
      else if (aff.stat === 'lifesteal') s.lifesteal = (s.lifesteal || 0) + aff.val / 100;
      else if (aff.stat === 'thorns') s.thorns = (s.thorns || 0) + aff.val;
    }
    return s;
  }

  get color() { return QUALITY_COLOR[this.quality]; }
  get label() { return QUALITY_LABEL[this.quality]; }

  get tooltip() {
    let t = `${this.name}`;
    t += `\n${this.label} | ${SLOT_LABEL[this.slot]} | Lv.${this.level}`;
    t += `\n─── 基础 ───`;
    if (this.stats.atk) t += `\n攻击力 +${Math.round(this.stats.atk)}`;
    if (this.stats.armor) t += `\n护甲 +${Math.round(this.stats.armor)}`;
    if (this.stats.hp) t += `\n生命 +${Math.round(this.stats.hp)}`;
    if (this.affixes.length > 0) {
      t += `\n─── 词条 ───`;
      for (const a of this.affixes) {
        let v = '';
        if (a.stat === 'crit') v = `${Math.round(a.val*100)}%`;
        else if (a.stat === 'lifesteal') v = `${Math.round(a.val*100)}%`;
        else if (a.stat === 'spd' || a.stat === 'aspd') v = `${Math.round(a.val)}%`;
        else v = `+${Math.round(a.val)}`;
        t += `\n${a.name} ${v}`;
      }
    }
    if (this.uniqueDesc) t += `\n✨ ${this.uniqueDesc}`;
    return t;
  }
}

function rollAffix(slot, pool, tierMax) {
  const dict = AFFIX_POOL[slot];
  if (!dict) return null;
  const source = pool === 'prefix' ? dict.prefix : dict.suffix;
  const candidates = source.filter(a => a.tier <= tierMax);
  if (candidates.length === 0) return null;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const tier = Math.min(pick.tier + Math.floor(Math.random() * 2), pick.val.length - 1);
  return { name: pick.name, stat: pick.stat, val: pick.val[tier], tier };
}

function rollItem(level) {
  // 品质概率
  const r = Math.random();
  let q;
  if (r < 0.5) q = 0;       // 50% 白
  else if (r < 0.8) q = 1;  // 30% 蓝
  else if (r < 0.95) q = 2; // 15% 黄
  else q = 3;                // 5% 暗金

  const slot = SLOTS[Math.floor(Math.random() * SLOTS.length)];
  const item = new Item({ slot, quality: q, level });

  // 生成词条
  const count = AFFIX_COUNT[q];
  const num = count.min + Math.floor(Math.random() * (count.max - count.min + 1));
  const tierMax = Math.min(Math.floor(level / 5), 3);

  // 决定前缀/后缀比例
  const affixes = [];
  for (let i = 0; i < num; i++) {
    const pool = Math.random() < 0.55 ? 'prefix' : 'suffix';
    const a = rollAffix(slot, pool, tierMax);
    if (a) affixes.push(a);
  }
  item.affixes = affixes;

  // 暗金专属
  if (q === 3) {
    const uniqDescs = [
      '远古之力涌动',
      '暗影吞噬一切',
      '命运于此交织',
      '龙魂寄宿此物',
      '星辰之力加护',
    ];
    item.uniqueDesc = uniqDescs[Math.floor(Math.random() * uniqDescs.length)];
  }

  // 生成名字
  let name = '';
  const prefix = affixes.find(a => AFFIX_POOL[slot]?.prefix?.some(p => p.name === a.name));
  const suffix = affixes.find(a => AFFIX_POOL[slot]?.suffix?.some(s => s.name === a.name));
  if (prefix) name += prefix.name;
  name += SLOT_LABEL[slot];
  if (suffix) name += suffix.name;
  if (!prefix && !suffix) name = `${QUALITY_LABEL[q]}${SLOT_LABEL[slot]}`;
  item.name = name;

  item.stats = item._compileStats();
  return item;
}

// 玩家背包（简单链表，固定8格）
class Inventory {
  constructor() {
    this.items = [];
    this.max = 8;
  }

  add(item) {
    if (this.items.length >= this.max) return false;
    this.items.push(item);
    return true;
  }

  remove(idx) {
    if (idx < 0 || idx >= this.items.length) return null;
    return this.items.splice(idx, 1)[0];
  }

  get(idx) { return this.items[idx] || null; }
  get size() { return this.items.length; }
  get full() { return this.items.length >= this.max; }
}
