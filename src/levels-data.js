/**
 * 《咔嚓森林：树叶捏压解压馆》v3.0
 * 6 大世界森林巡游关卡配置（纯数据，Node 可直接导入验证）。
 *
 * 设计原则：
 * - 延续去焦虑初衷（无 60 秒倒计时压迫），通过「落叶量递进 + 新手势/状态机制 + 三星挑战目标」构建清晰难度曲线。
 * - 每关对应一个真实世界森林生态区，通关解锁下一关并赠送露珠/专属树种。
 */

export const LEVELS = [
  {
    id: 'lv1_jiangnan',
    index: 1,
    chapter: '第一章',
    name: '江南烟雨古道',
    shortName: '江南古道',
    tagline: '初听秋声 · 轻点脆裂',
    biomeId: 'jiangnan_grove',
    treeId: 'ancient_ginkgo',
    altTreeId: 'weeping_willow',
    climateId: 'autumn_clear',
    propType: 'seedball',
    waves: [
      { wave: 1, title: '第一波 · 古道飘杏', count: 8, maxOnScreen: 6, spawnGap: 0.60 },
      { wave: 2, title: '第二波 · 垂柳拂风', count: 8, maxOnScreen: 6, spawnGap: 0.56 },
      { wave: 3, title: '第三波 · 烟雨金叶', count: 8, maxOnScreen: 7, spawnGap: 0.52 },
    ],
    driftSpeed: 0.85,
    windGust: 0.9,
    wetRate: 0.0,
    thickRate: 0.0,
    frostRate: 0.0,
    goldenRate: 0.10,
    hasKingFinale: false,
    starGoals: [
      { star: 1, key: 'clear', label: '捏碎全部落叶' },
      { star: 2, key: 'score', target: 700, label: '解压值 ≥ 700' },
      { star: 3, key: 'canopy_or_score', canopyTarget: 1, scoreTarget: 1100, label: '轻点树梢摇落彩蛋 / ≥1100分' },
    ],
    rewardDew: 30,
    grantTreeId: null,
  },
  {
    id: 'lv2_kyoto',
    index: 2,
    chapter: '第二章',
    name: '京都岚山秋林',
    shortName: '岚山秋林',
    tagline: '红枫厚叶 · 横扫聚堆',
    biomeId: 'kyoto_arashiyama',
    treeId: 'red_maple',
    altTreeId: 'magnolia',
    climateId: 'golden_sun',
    propType: 'samara',
    waves: [
      { wave: 1, title: '第一波 · 枫径落叶', count: 9, maxOnScreen: 6, spawnGap: 0.54 },
      { wave: 2, title: '第二波 · 聚叶成堆', count: 11, maxOnScreen: 8, spawnGap: 0.48 },
      { wave: 3, title: '第三波 · 夕照满山', count: 10, maxOnScreen: 8, spawnGap: 0.44 },
    ],
    driftSpeed: 0.95,
    windGust: 1.0,
    wetRate: 0.0,
    thickRate: 0.25,
    frostRate: 0.0,
    goldenRate: 0.12,
    hasKingFinale: false,
    starGoals: [
      { star: 1, key: 'clear', label: '捏碎全部落叶' },
      { star: 2, key: 'score', target: 1050, label: '解压值 ≥ 1050' },
      { star: 3, key: 'pile_or_score', pileTarget: 1, scoreTarget: 1600, label: '完成 1 次聚堆爆裂 / ≥1600分' },
    ],
    rewardDew: 45,
    grantTreeId: 'red_maple',
  },
  {
    id: 'lv3_monteverde',
    index: 3,
    chapter: '第三章',
    name: '蒙特韦德云雾雨林',
    shortName: '云雾雨林',
    tagline: '抖露听脆 · 三段撕裂',
    biomeId: 'monteverde_cloud',
    treeId: 'monstera',
    altTreeId: 'camphor',
    climateId: 'misty_rain',
    propType: 'acorn',
    waves: [
      { wave: 1, title: '第一波 · 雨滴初栖', count: 10, maxOnScreen: 7, spawnGap: 0.52 },
      { wave: 2, title: '第二波 · 抖露听脆', count: 12, maxOnScreen: 8, spawnGap: 0.46 },
      { wave: 3, title: '第三波 · 蕨林狂想', count: 12, maxOnScreen: 8, spawnGap: 0.42 },
    ],
    driftSpeed: 1.0,
    windGust: 1.05,
    wetRate: 0.35,
    thickRate: 0.30,
    frostRate: 0.0,
    goldenRate: 0.10,
    hasKingFinale: false,
    starGoals: [
      { star: 1, key: 'clear', label: '捏碎全部落叶' },
      { star: 2, key: 'score', target: 1400, label: '解压值 ≥ 1400' },
      { star: 3, key: 'dew_or_score', dewTarget: 5, scoreTarget: 2100, label: '抖干 ≥ 5 片露水叶 / ≥2100分' },
    ],
    rewardDew: 60,
    grantTreeId: 'monstera',
  },
  {
    id: 'lv4_redwood',
    index: 4,
    chapter: '第四章',
    name: '加州红杉国家公园',
    shortName: '加州红杉',
    tagline: '秋风疾卷 · 极度酥脆',
    biomeId: 'california_redwood',
    treeId: 'redwood',
    altTreeId: 'poplar',
    climateId: 'golden_sun',
    propType: 'pinecone',
    waves: [
      { wave: 1, title: '第一波 · 巨木松风', count: 11, maxOnScreen: 7, spawnGap: 0.48 },
      { wave: 2, title: '第二波 · 黄金阵风', count: 13, maxOnScreen: 8, spawnGap: 0.42 },
      { wave: 3, title: '第三波 · 满林鎏金', count: 14, maxOnScreen: 9, spawnGap: 0.38 },
    ],
    driftSpeed: 1.18,
    windGust: 1.25,
    wetRate: 0.15,
    thickRate: 0.18,
    frostRate: 0.0,
    goldenRate: 0.22,
    hasKingFinale: false,
    starGoals: [
      { star: 1, key: 'clear', label: '捏碎全部落叶' },
      { star: 2, key: 'score', target: 1900, label: '解压值 ≥ 1900' },
      { star: 3, key: 'combo_or_score', comboTarget: 12, scoreTarget: 2850, label: '最高连击 ≥ 12 / ≥2850分' },
    ],
    rewardDew: 80,
    grantTreeId: 'redwood',
  },
  {
    id: 'lv5_blackforest',
    index: 5,
    chapter: '第五章',
    name: '德国黑森林冬夜',
    shortName: '黑森林冬夜',
    tagline: '破霜碎冰 · 针叶交响',
    biomeId: 'black_forest',
    treeId: 'cedar',
    altTreeId: 'tulip_tree',
    climateId: 'quiet_snow',
    propType: 'pinecone',
    waves: [
      { wave: 1, title: '第一波 · 寒星初霜', count: 12, maxOnScreen: 7, spawnGap: 0.46 },
      { wave: 2, title: '第二波 · 冰晶裂脆', count: 15, maxOnScreen: 8, spawnGap: 0.40 },
      { wave: 3, title: '第三波 · 雪夜冷杉', count: 15, maxOnScreen: 9, spawnGap: 0.36 },
    ],
    driftSpeed: 1.22,
    windGust: 1.15,
    wetRate: 0.08,
    thickRate: 0.20,
    frostRate: 0.32,
    goldenRate: 0.16,
    hasKingFinale: false,
    starGoals: [
      { star: 1, key: 'clear', label: '捏碎全部落叶' },
      { star: 2, key: 'score', target: 2300, label: '解压值 ≥ 2300' },
      { star: 3, key: 'frost_or_score', frostTarget: 6, scoreTarget: 3400, label: '击碎 ≥ 6 片霜叶 / ≥3400分' },
    ],
    rewardDew: 100,
    grantTreeId: 'cedar',
  },
  {
    id: 'lv6_yoshino',
    index: 6,
    chapter: '终章',
    name: '吉野山月夜樱谷',
    shortName: '月夜樱谷',
    tagline: '全能交响 · 树王盛典',
    biomeId: 'yoshino_sakura',
    treeId: 'moonlight_sakura',
    altTreeId: 'ancient_ginkgo',
    climateId: 'autumn_clear',
    propType: 'sakura_twig',
    waves: [
      { wave: 1, title: '第一波 · 月下初樱', count: 13, maxOnScreen: 8, spawnGap: 0.44 },
      { wave: 2, title: '第二波 · 露霜共鸣', count: 15, maxOnScreen: 9, spawnGap: 0.38 },
      { wave: 3, title: '第三波 · 树王盛典', count: 17, maxOnScreen: 9, spawnGap: 0.34 },
    ],
    driftSpeed: 1.28,
    windGust: 1.3,
    wetRate: 0.20,
    thickRate: 0.18,
    frostRate: 0.18,
    goldenRate: 0.22,
    hasKingFinale: true,
    starGoals: [
      { star: 1, key: 'clear', label: '爆裂压轴树王巨叶' },
      { star: 2, key: 'score', target: 3300, label: '解压值 ≥ 3300' },
      { star: 3, key: 'pile_or_score', pileTarget: 2, scoreTarget: 4800, label: '聚堆爆裂 ≥ 2 次 / ≥4800分' },
    ],
    rewardDew: 150,
    grantTreeId: 'moonlight_sakura',
  },
];

export const LEVELS_BY_ID = Object.create(null);
for (let i = 0; i < LEVELS.length; i += 1) {
  LEVELS_BY_ID[LEVELS[i].id] = LEVELS[i];
}

export function getLevelById(levelId) {
  if (levelId && LEVELS_BY_ID[levelId]) return LEVELS_BY_ID[levelId];
  return null;
}

Object.freeze(LEVELS);
Object.freeze(LEVELS_BY_ID);

export function getLevelDifficultyProfile(level) {
  if (!level || !Array.isArray(level.waves)) return null;
  const totalLeaves = level.waves.reduce((sum, w) => sum + (Number(w.count) || 0), 0);
  const star2 = level.starGoals.find((g) => g.star === 2);
  const star2Target = star2 ? (star2.target || star2.scoreTarget || 0) : 0;
  return {
    id: level.id,
    index: level.index,
    totalLeaves,
    star2Target,
    hazardRate: Number(((level.wetRate || 0) + (level.frostRate || 0) + (level.thickRate || 0)).toFixed(2)),
    driftSpeed: Number(level.driftSpeed) || 1,
  };
}

export function getNextLevel(levelId) {
  const curIdx = LEVELS.findIndex((lv) => lv.id === levelId);
  if (curIdx < 0) return null;
  return curIdx + 1 < LEVELS.length ? LEVELS[curIdx + 1] : null;
}

/**
 * 计算某关本次获得的星数（0..3）与逐项达成明细。
 * 当调用方明确传入 cleared: false 或未达成通关条件时返回 0 星。
 */
export function evaluateLevelStars(level, summary = {}) {
  const breakdown = [];
  if (!level) return { stars: 0, breakdown };

  const safeSummary = summary && typeof summary === 'object' ? summary : {};
  let stars = 0;
  const score = Math.max(0, Number(safeSummary.score) || 0);
  const leavesCrunched = Math.max(0, Number(safeSummary.leavesCrunched) || 0);
  const rs = safeSummary.roundStats && typeof safeSummary.roundStats === 'object' ? safeSummary.roundStats : {};
  const isCleared = typeof safeSummary.cleared === 'boolean'
    ? safeSummary.cleared
    : (level.hasKingFinale
      ? Boolean(safeSummary.kingDefeated || rs.kingDefeated > 0)
      : (score > 0 || leavesCrunched > 0));

  for (let i = 0; i < level.starGoals.length; i += 1) {
    const g = level.starGoals[i];
    let met = false;
    if (g.key === 'clear') {
      met = isCleared;
    } else if (g.key === 'score') {
      met = score >= g.target;
    } else if (g.key === 'canopy_or_score') {
      met = (rs.canopyShakes || 0) >= g.canopyTarget || score >= g.scoreTarget;
    } else if (g.key === 'pile_or_score') {
      met = (rs.pilesBurst || 0) >= g.pileTarget || score >= g.scoreTarget;
    } else if (g.key === 'dew_or_score') {
      met = (rs.dewDried || 0) >= g.dewTarget || score >= g.scoreTarget;
    } else if (g.key === 'fever_or_score') {
      met = (rs.feversTriggered || 0) >= g.feverTarget || score >= g.scoreTarget;
    } else if (g.key === 'frost_or_score') {
      met = (rs.frostShattered || 0) >= g.frostTarget || score >= g.scoreTarget;
    } else if (g.key === 'combo_or_score') {
      met = (rs.maxCombo || 0) >= g.comboTarget || score >= g.scoreTarget;
    }
    if (met) stars += 1;
    breakdown.push({ star: g.star, label: g.label, met });
  }

  return { stars: Math.max(0, Math.min(3, stars)), breakdown };
}
