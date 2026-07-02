// 词条数据 — 暗黑风格随机词条池
const AFFIX_POOL = {
  weapon: {
    prefix: [
      { name:'灼热',   stat:'atk',   val:[1,3,5,8,12],  tier:0 },
      { name:'锋利',   stat:'atk',   val:[2,4,7,11,16], tier:0 },
      { name:'诅咒',   stat:'atk',   val:[3,6,10,15,22],tier:1 },
      { name:'龙息',   stat:'atk',   val:[5,9,15,22,30],tier:2 },
      { name:'吸血',   stat:'lifesteal',val:[2,4,7,10,15], tier:0 }, // %
      { name:'迅捷',   stat:'spd',   val:[5,10,15,20,30],tier:0 }, // %
      { name:'暴怒',   stat:'crit',  val:[3,5,8,12,18], tier:1 }, // %
      { name:'暗影',   stat:'atk',   val:[4,7,12,18,25],tier:1 },
      { name:'神圣',   stat:'atk',   val:[6,11,18,26,36],tier:3 },
      { name:'狂乱',   stat:'aspd',  val:[5,10,15,22,30],tier:1 }, // % 攻速
    ],
    suffix: [
      { name:'之力量', stat:'atk',   val:[1,2,4,6,10],   tier:0 },
      { name:'之毁灭', stat:'atk',   val:[4,8,13,19,26],tier:2 },
      { name:'之速度', stat:'spd',   val:[3,6,10,14,20],tier:0 },
      { name:'之精准', stat:'crit',  val:[2,4,6,9,14],   tier:1 },
      { name:'之生命', stat:'hp',    val:[5,10,18,28,40],tier:0 },
    ]
  },
  armor: {
    prefix: [
      { name:'坚固',   stat:'armor', val:[1,3,5,8,12],   tier:0 },
      { name:'铁壁',   stat:'armor', val:[3,6,10,15,22], tier:1 },
      { name:'龙鳞',   stat:'armor', val:[5,10,16,24,34],tier:2 },
      { name:'生命',   stat:'hp',    val:[8,15,25,38,55],tier:0 },
      { name:'不朽',   stat:'hp',    val:[12,22,35,50,70],tier:1 },
      { name:'神圣',   stat:'armor', val:[6,12,20,30,42],tier:3 },
      { name:'荆棘',   stat:'thorns',val:[2,4,7,11,16],  tier:1 },
    ],
    suffix: [
      { name:'之坚韧', stat:'armor', val:[1,2,4,7,11],    tier:0 },
      { name:'之巨力', stat:'hp',    val:[5,10,18,28,42], tier:1 },
      { name:'之守护', stat:'armor', val:[3,6,10,16,24],  tier:2 },
      { name:'之回复', stat:'hp',    val:[3,6,10,16,24],  tier:0 },
    ]
  },
  ring: {
    prefix: [
      { name:'血红',   stat:'lifesteal',val:[2,4,6,9,14],  tier:0 },
      { name:'黄金',   stat:'atk',   val:[2,4,7,11,16],  tier:0 },
      { name:'暗星',   stat:'crit',  val:[3,5,8,12,18],  tier:1 },
      { name:'月光',   stat:'spd',   val:[4,8,12,18,26], tier:1 },
      { name:'龙心',   stat:'hp',    val:[10,18,28,40,55],tier:2 },
    ],
    suffix: [
      { name:'之猛攻', stat:'atk',   val:[1,3,5,9,14],   tier:0 },
      { name:'之速度', stat:'aspd',  val:[3,6,10,15,22], tier:1 },
      { name:'之防护', stat:'armor', val:[2,4,6,10,15],  tier:0 },
    ]
  }
};

// 品质等级（白→蓝→黄→暗金）
const QUALITY = {
  COMMON:  0, // 白 — 无词条
  MAGIC:   1, // 蓝 — 1-2 词条
  RARE:    2, // 黄 — 3-4 词条
  UNIQUE:  3, // 暗金 — 5 词条 + 固定暗金特效文本
};

const QUALITY_COLOR = ['#aaa','#3498db','#f1c40f','#e74c3c'];
const QUALITY_LABEL = ['普通','魔法','稀有','暗金'];

// 词条品质对应的词条数量
const AFFIX_COUNT = {
  0: { min:0, max:0 }, // 白板
  1: { min:1, max:2 }, // 魔法
  2: { min:3, max:4 }, // 稀有
  3: { min:5, max:5 }, // 暗金
};

// 装备部位
const SLOTS = ['weapon','armor','ring'];
const SLOT_LABEL = { weapon:'武器', armor:'护甲', ring:'戒指' };
