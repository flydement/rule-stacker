(function (global) {
  "use strict";

  const NS = (global.RuleStacker = global.RuleStacker || {});

  const THEMES = {
    arcade: {
      id: "arcade",
      name: "霓虹街机",
      outerBg: "#101420",
      floorBg: "#141824",
      iceBg: "#162235",
      grid: "rgba(255,255,255,0.05)",
      iceGrid: "rgba(130, 210, 255, 0.1)",
      player: "#ffd23f",
      orb: "#2ec4b6",
      hazard: "#ff595e",
      hazardSmall: "#ff7b54",
      accent: "#3a86ff"
    },
    cyber: {
      id: "cyber",
      name: "赛博紫红",
      outerBg: "#0d0618",
      floorBg: "#170b2b",
      iceBg: "#15193d",
      grid: "rgba(255, 77, 166, 0.09)",
      iceGrid: "rgba(0, 245, 212, 0.12)",
      player: "#00f5d4",
      orb: "#fee440",
      hazard: "#f15bb5",
      hazardSmall: "#ff6b6b",
      accent: "#9b5de5"
    },
    matrix: {
      id: "matrix",
      name: "复古终端",
      outerBg: "#050d08",
      floorBg: "#09170e",
      iceBg: "#0b221a",
      grid: "rgba(56, 239, 125, 0.08)",
      iceGrid: "rgba(100, 255, 218, 0.12)",
      player: "#d8f3dc",
      orb: "#52b788",
      hazard: "#ff4d6d",
      hazardSmall: "#ff758f",
      accent: "#40916c"
    },
    comic: {
      id: "comic",
      name: "漫画墨水",
      outerBg: "#242423",
      floorBg: "#2b2d42",
      iceBg: "#27374d",
      grid: "rgba(246, 242, 233, 0.07)",
      iceGrid: "rgba(168, 218, 220, 0.12)",
      player: "#ffbe0b",
      orb: "#8ac926",
      hazard: "#ff006e",
      hazardSmall: "#fb5607",
      accent: "#3a86ff"
    }
  };

  const MODES = {
    chill: {
      id: "chill",
      name: "禅意热身",
      interval: 16,
      startDraft: false,
      hazardScale: 0.85,
      scoreMul: 0.85,
      seeded: false,
      desc: "每 16 秒抽卡 · 弹幕稍缓，适合熟悉规则"
    },
    standard: {
      id: "standard",
      name: "标准街机",
      interval: 12,
      startDraft: false,
      hazardScale: 1.0,
      scoreMul: 1.0,
      seeded: false,
      desc: "每 12 秒强制叠一条离谱规则"
    },
    chaos: {
      id: "chaos",
      name: "极速荒诞",
      interval: 8,
      startDraft: true,
      hazardScale: 1.16,
      scoreMul: 1.35,
      seeded: false,
      desc: "开局抽卡 · 每 8 秒叠加，得分 ×1.35"
    },
    daily: {
      id: "daily",
      name: "每日挑战",
      interval: 11,
      startDraft: true,
      hazardScale: 1.05,
      scoreMul: 1.2,
      seeded: true,
      desc: "今日固定种子 · 统一词条与弹幕，得分 ×1.2"
    }
  };

  // rarity: common | wild | cursed
  const RULE_POOL = [
    {
      id: "invert",
      name: "操作反向",
      tag: "操控",
      rarity: "wild",
      chaos: 22,
      scoreBonus: 0.25,
      stackable: false,
      desc: "上下左右全部颠倒，考验大脑肌肉记忆！得分 +25%。"
    },
    {
      id: "rotate",
      name: "画面旋转 90°",
      tag: "视觉",
      rarity: "wild",
      chaos: 20,
      scoreBonus: 0.2,
      stackable: true,
      maxStacks: 4,
      desc: "整个画布顺时针旋转 90°（可叠加再转），得分 +20%。"
    },
    {
      id: "mirror",
      name: "左右镜像",
      tag: "视觉",
      rarity: "wild",
      chaos: 20,
      scoreBonus: 0.25,
      stackable: false,
      desc: "整个世界水平翻转，左右直觉彻底错位！得分 +25%。"
    },
    {
      id: "gravity",
      name: "重力降临",
      tag: "物理",
      rarity: "cursed",
      chaos: 26,
      scoreBonus: 0.3,
      stackable: false,
      desc: "俯视角秒变横版跳跃！按 W/↑/Space 二段跳，得分 +30%。"
    },
    {
      id: "portal",
      name: "边界传送门",
      tag: "空间",
      rarity: "common",
      chaos: 14,
      scoreBonus: 0.15,
      stackable: false,
      desc: "撞墙不再停下，而是从屏幕对面穿出，得分 +15%。"
    },
    {
      id: "timepulse",
      name: "时间膨胀",
      tag: "节奏",
      rarity: "common",
      chaos: 16,
      scoreBonus: 0.2,
      stackable: false,
      desc: "全场弹幕速度呈正弦波忽快忽慢，得分 +20%。"
    },
    {
      id: "giant",
      name: "巨物化",
      tag: "体型",
      rarity: "wild",
      chaos: 22,
      scoreBonus: 0.5,
      stackable: false,
      desc: "玩家体积变大 45%，更容易中弹，但吃分收益翻倍！"
    },
    {
      id: "mini_player",
      name: "蚂蚁视角",
      tag: "体型",
      rarity: "wild",
      chaos: 16,
      scoreBonus: 0.2,
      stackable: false,
      desc: "体积缩小 35% 更容易钻弹缝，但移速 -15%，得分 +20%。"
    },
    {
      id: "split",
      name: "分裂弹幕",
      tag: "弹幕",
      rarity: "wild",
      chaos: 20,
      scoreBonus: 0.25,
      stackable: false,
      desc: "每隔几秒随机一颗红球分裂出小弹幕，得分 +25%。"
    },
    {
      id: "flashlight",
      name: "暗夜手电筒",
      tag: "视野",
      rarity: "cursed",
      chaos: 25,
      scoreBonus: 0.35,
      stackable: false,
      desc: "视野缩小为玩家周围一圈亮光，得分 +35%。"
    },
    {
      id: "pulse_blind",
      name: "闪烁霓虹",
      tag: "视野",
      rarity: "wild",
      chaos: 22,
      scoreBonus: 0.3,
      stackable: false,
      desc: "每 3.8 秒全场短暂熄灯 0.65 秒，全靠记忆走位！得分 +30%。"
    },
    {
      id: "ice",
      name: "冰面打滑",
      tag: "物理",
      rarity: "common",
      chaos: 16,
      scoreBonus: 0.2,
      stackable: false,
      desc: "移动带有极强惯性漂移，刹车变慢，得分 +20%。"
    },
    {
      id: "bouncy_player",
      name: "弹簧机身",
      tag: "物理",
      rarity: "wild",
      chaos: 18,
      scoreBonus: 0.25,
      stackable: false,
      desc: "撞到墙壁会被强力反弹，像台球一样弹射！得分 +25%。"
    },
    {
      id: "blackhole",
      name: "微型黑洞",
      tag: "物理",
      rarity: "cursed",
      chaos: 28,
      scoreBonus: 0.4,
      stackable: false,
      desc: "场地中央出现引力漩涡，持续把你和红球拉向中心！得分 +40%。"
    },
    {
      id: "flee",
      name: "磁力反转",
      tag: "道具",
      rarity: "common",
      chaos: 15,
      scoreBonus: 0.25,
      stackable: false,
      desc: "绿色能量块看到你会主动逃跑！追上得分 +25%。"
    },
    {
      id: "double_orb",
      name: "贪吃双倍",
      tag: "道具",
      rarity: "common",
      chaos: 15,
      scoreBonus: 0.25,
      stackable: false,
      desc: "场上同时刷出 5 颗能量块，但弹幕刷新提速 25%！得分 +25%。"
    },
    {
      id: "ghost",
      name: "幽灵残影",
      tag: "视觉",
      rarity: "common",
      chaos: 14,
      scoreBonus: 0.15,
      stackable: false,
      desc: "全场留下运动残影干扰判断，得分 +15%。"
    },
    {
      id: "turbo",
      name: "双倍狂飙",
      tag: "速度",
      rarity: "wild",
      chaos: 24,
      scoreBonus: 0.5,
      stackable: false,
      desc: "全场速度提升 35%，肾上腺素拉满，得分额外 +50%！"
    },
    {
      id: "ricochet",
      name: "弹珠台模式",
      tag: "弹幕",
      rarity: "wild",
      chaos: 22,
      scoreBonus: 0.3,
      stackable: false,
      desc: "红球撞到边界会反弹一次，全场变弹珠台！得分 +30%。"
    },
    {
      id: "phantom_balls",
      name: "虚实弹幕",
      tag: "弹幕",
      rarity: "wild",
      chaos: 20,
      scoreBonus: 0.25,
      stackable: false,
      desc: "红球周期性半透明闪烁，极大干扰距离感！得分 +25%。"
    },
    {
      id: "laser_sweep",
      name: "激光扫描",
      tag: "弹幕",
      rarity: "cursed",
      chaos: 30,
      scoreBonus: 0.45,
      stackable: false,
      desc: "每 6 秒出现预警激光，1.1 秒后瞬间横扫全场！得分 +45%。"
    },
    {
      id: "shrink_arena",
      name: "缩圈危机",
      tag: "空间",
      rarity: "cursed",
      chaos: 26,
      scoreBonus: 0.4,
      stackable: false,
      desc: "场地四周出现危险禁区，安全范围缩小，得分 +40%。"
    },
    {
      id: "homing",
      name: "追踪红球",
      tag: "弹幕",
      rarity: "cursed",
      chaos: 28,
      scoreBonus: 0.35,
      stackable: false,
      desc: "红球会缓慢拐弯追踪你的位置！得分 +35%。"
    },
    {
      id: "earthquake",
      name: "微震余波",
      tag: "视觉",
      rarity: "common",
      chaos: 16,
      scoreBonus: 0.2,
      stackable: false,
      desc: "场地持续轻微抖动并周期震荡，得分 +20%。"
    },
    {
      id: "greed",
      name: "贪婪诅咒",
      tag: "道具",
      rarity: "cursed",
      chaos: 25,
      scoreBonus: 0.45,
      stackable: false,
      desc: "能量块 6 秒不吃就会黑化成红球！但吃掉得分额外翻倍。"
    },
    {
      id: "overclock",
      name: "狂热超频",
      tag: "节奏",
      rarity: "cursed",
      chaos: 24,
      scoreBonus: 0.35,
      stackable: false,
      desc: "连击维持时间缩至 2.2 秒，但连击倍率上限暴涨至 ×5.0！"
    }
  ];

  const SYNERGIES = [
    {
      id: "brain_blender",
      name: "脑浆搅拌机",
      requires: ["invert", "rotate"],
      bonus: 0.3,
      desc: "操作反向 + 画面旋转 · 得分额外 +30%"
    },
    {
      id: "mirror_maze",
      name: "镜像迷宫",
      requires: ["invert", "mirror"],
      bonus: 0.3,
      desc: "操作反向 + 左右镜像 · 负负得正？得分 +30%"
    },
    {
      id: "ice_jumper",
      name: "滑冰跳台",
      requires: ["gravity", "ice"],
      bonus: 0.25,
      desc: "重力降临 + 冰面打滑 · 优雅漂移起跳！得分 +25%"
    },
    {
      id: "pinball_hell",
      name: "弹幕地狱",
      requires: ["split", "ricochet"],
      bonus: 0.35,
      desc: "分裂弹幕 + 弹珠台模式 · 满屏红球狂欢！得分 +35%"
    },
    {
      id: "blind_speed",
      name: "摸黑狂飙",
      requires: ["flashlight", "turbo"],
      bonus: 0.4,
      desc: "暗夜手电筒 + 双倍狂飙 · 盲开极速车！得分 +40%"
    },
    {
      id: "chasing_greed",
      name: "猫鼠大逃杀",
      requires: ["flee", "greed"],
      bonus: 0.35,
      desc: "磁力反转 + 贪婪诅咒 · 追不上就变红球！得分 +35%"
    },
    {
      id: "event_horizon",
      name: "事件视界",
      requires: ["blackhole", "gravity"],
      bonus: 0.4,
      desc: "微型黑洞 + 重力降临 · 时空彻底坍缩！得分 +40%"
    },
    {
      id: "disco_fever",
      name: "迪斯科狂潮",
      requires: ["pulse_blind", "earthquake"],
      bonus: 0.35,
      desc: "闪烁霓虹 + 微震余波 · 蹦迪级眩晕体验！得分 +35%"
    },
    {
      id: "laser_pinball",
      name: "激光弹珠台",
      requires: ["laser_sweep", "ricochet"],
      bonus: 0.45,
      desc: "激光扫描 + 弹珠台模式 · 射线与弹球双重夹击！得分 +45%"
    },
    {
      id: "quantum_tunnel",
      name: "量子隧穿",
      requires: ["bouncy_player", "portal"],
      bonus: 0.3,
      desc: "弹簧机身 + 边界传送门 · 物理引擎已放弃思考！得分 +30%"
    }
  ];

  const ACHIEVEMENTS = [
    { id: "first_run", name: "初入混沌", icon: "🎮", desc: "完成第 1 局挑战" },
    { id: "combo_10", name: "十连狂热", icon: "🔥", desc: "单局达到 ×10 及以上连击" },
    { id: "graze_5", name: "刀尖舞者", icon: "⚡", desc: "单局触发 5 次极限擦弹" },
    { id: "graze_20", name: "弹幕芭蕾", icon: "💃", desc: "单局触发 20 次极限擦弹" },
    { id: "boss_survive", name: "波次幸存者", icon: "🛡️", desc: "成功挺过 1 次混沌波次" },
    { id: "overdrive_use", name: "时空净化", icon: "💥", desc: "释放 1 次满能超载净化波" },
    { id: "rule_purge", name: "破除诅咒", icon: "✨", desc: "使用超载能量净化掉 1 条已叠加规则" },
    { id: "gold_clear_4", name: "金星爆破手", icon: "🌟", desc: "单颗金色星块震波清除 ≥4 颗红球" },
    { id: "survive_90", name: "百秒传奇", icon: "⏱️", desc: "单局生存时间达到 90 秒" },
    { id: "score_2000", name: "两千分大关", icon: "🏅", desc: "单局得分达到 2,000 分" },
    { id: "score_8000", name: "八千分神话", icon: "👑", desc: "单局得分达到 8,000 分" },
    { id: "rules_8", name: "规则粉碎机", icon: "🌀", desc: "单局叠加达到 8 条及以上规则" },
    { id: "daily_play", name: "每日打卡", icon: "📅", desc: "完成 1 局每日挑战" },
    { id: "synergy_3", name: "羁绊大师", icon: "🔮", desc: "累计解锁 3 种不同隐藏羁绊" },
    { id: "codex_15", name: "规则收藏家", icon: "📚", desc: "累计解锁 15 条不同规则词条" },
    { id: "chaos_1500", name: "极速狂飙王", icon: "🚀", desc: "在「极速荒诞」模式达到 1,500 分" }
  ];

  const RANKS = [
    { minRules: 0, title: "热身路人", emoji: "🐣" },
    { minRules: 2, title: "轻度脑雾", emoji: "😵‍💫" },
    { minRules: 4, title: "混沌适应者", emoji: "🌀" },
    { minRules: 6, title: "空间扭曲大师", emoji: "🔮" },
    { minRules: 8, title: "荒诞大宗师", emoji: "👑" },
    { minRules: 11, title: "规则粉碎机", emoji: "⚡" }
  ];

  NS.THEMES = THEMES;
  NS.MODES = MODES;
  NS.RULE_POOL = RULE_POOL;
  NS.SYNERGIES = SYNERGIES;
  NS.ACHIEVEMENTS = ACHIEVEMENTS;
  NS.RANKS = RANKS;
})(window);
