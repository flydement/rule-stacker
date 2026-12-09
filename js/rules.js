(function (global) {
  "use strict";

  const NS = (global.RuleStacker = global.RuleStacker || {});

  const MODES = {
    chill: {
      id: "chill",
      name: "禅意热身",
      interval: 16,
      startDraft: false,
      hazardScale: 0.85,
      scoreMul: 0.85,
      desc: "每 16 秒抽卡 · 弹幕稍缓，适合初体验"
    },
    standard: {
      id: "standard",
      name: "标准街机",
      interval: 12,
      startDraft: false,
      hazardScale: 1.0,
      scoreMul: 1.0,
      desc: "每 12 秒强制叠一条离谱规则"
    },
    chaos: {
      id: "chaos",
      name: "极速荒诞",
      interval: 8,
      startDraft: true,
      hazardScale: 1.15,
      scoreMul: 1.35,
      desc: "开局即抽卡 · 每 8 秒叠加，得分 ×1.35"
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
    }
  ];

  const RANKS = [
    { minRules: 0, title: "热身路人", emoji: "🐣" },
    { minRules: 2, title: "轻度脑雾", emoji: "😵‍💫" },
    { minRules: 4, title: "混沌适应者", emoji: "🌀" },
    { minRules: 6, title: "空间扭曲大师", emoji: "🔮" },
    { minRules: 8, title: "荒诞大宗师", emoji: "👑" },
    { minRules: 11, title: "规则粉碎机", emoji: "⚡" }
  ];

  NS.MODES = MODES;
  NS.RULE_POOL = RULE_POOL;
  NS.SYNERGIES = SYNERGIES;
  NS.RANKS = RANKS;
})(window);
