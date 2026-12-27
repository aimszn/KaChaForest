/**
 * 《咔嚓森林：树叶捏压解压馆》v3.0
 * 成就徽章系统（12枚）+ 治愈师成长等级（6阶）+ 纯 Canvas 2D 矢量徽章渲染器。
 *
 * 顶层保持 Node 安全，供 verify-v3.mjs 直接导入测试。
 */

function countTotalStars(levelStars) {
  if (!levelStars || typeof levelStars !== 'object') return 0;
  let sum = 0;
  const keys = Object.keys(levelStars);
  for (let i = 0; i < keys.length; i += 1) {
    sum += Math.max(0, Math.min(3, Math.floor(Number(levelStars[keys[i]]) || 0)));
  }
  return sum;
}

function countClearedLevels(levelStars) {
  if (!levelStars || typeof levelStars !== 'object') return 0;
  let n = 0;
  const keys = Object.keys(levelStars);
  for (let i = 0; i < keys.length; i += 1) {
    if ((Number(levelStars[keys[i]]) || 0) >= 1) n += 1;
  }
  return n;
}

function hasThreeStarLevel(levelStars) {
  if (!levelStars || typeof levelStars !== 'object') return false;
  const keys = Object.keys(levelStars);
  for (let i = 0; i < keys.length; i += 1) {
    if ((Number(levelStars[keys[i]]) || 0) >= 3) return true;
  }
  return false;
}

export const ACHIEVEMENTS = [
  {
    id: 'first_crunch',
    title: '初闻脆响',
    desc: '累计捏碎 1 片落叶',
    iconType: 'leaf',
    color: '#7EA862',
    dewReward: 15,
    check: (s) => (s.totalLeavesCrunched || 0) >= 1,
  },
  {
    id: 'ginkgo_collector',
    title: '黄金初遇',
    desc: '解锁银杏等 2 种树',
    iconType: 'ginkgo',
    color: '#E6B84C',
    dewReward: 20,
    check: (s) => Array.isArray(s.unlockedTrees) && (s.unlockedTrees.includes('ginkgo') && s.unlockedTrees.length >= 2),
  },
  {
    id: 'dew_shaker',
    title: '晨露拂晓',
    desc: '累计抖干 5 片露水叶',
    iconType: 'droplet',
    color: '#5EA8C8',
    dewReward: 25,
    check: (s) => (s.stats?.dewDried || 0) >= 5,
  },
  {
    id: 'pile_master',
    title: '聚叶成丘',
    desc: '1 次聚堆爆裂',
    iconType: 'swirl',
    color: '#C87842',
    dewReward: 30,
    check: (s) => (s.stats?.pilesBurst || 0) >= 1,
  },
  {
    id: 'fever_bloom',
    title: '极度酥脆',
    desc: '触发 1 次 Fever',
    iconType: 'spark',
    color: '#E8A838',
    dewReward: 30,
    check: (s) => (s.stats?.feversTriggered || 0) >= 1,
  },
  {
    id: 'canopy_shaker',
    title: '树梢惊喜',
    desc: '摇落 3 次彩蛋道具',
    iconType: 'seed',
    color: '#9A7848',
    dewReward: 25,
    check: (s) => (s.stats?.canopyShakes || 0) >= 3,
  },
  {
    id: 'century_crunch',
    title: '百叶归尘',
    desc: '累计捏碎 100 片落叶',
    iconType: 'leaf_burst',
    color: '#C45338',
    dewReward: 50,
    check: (s) => (s.totalLeavesCrunched || 0) >= 100,
  },
  {
    id: 'frost_breaker',
    title: '破霜听声',
    desc: '击碎 6 片冰霜落叶',
    iconType: 'snowflake',
    color: '#6B9CC4',
    dewReward: 40,
    check: (s) => (s.stats?.frostShattered || 0) >= 6,
  },
  {
    id: 'three_star_debut',
    title: '星光初绽',
    desc: '任意森林关卡获得 3 星',
    iconType: 'star',
    color: '#E8B848',
    dewReward: 40,
    check: (s) => hasThreeStarLevel(s.levelStars),
  },
  {
    id: 'biome_traveler',
    title: '世界漫游',
    desc: '通关 3 个不同森林关卡',
    iconType: 'compass',
    color: '#4E8E78',
    dewReward: 60,
    check: (s) => countClearedLevels(s.levelStars) >= 3,
  },
  {
    id: 'botanist_half',
    title: '植物志半卷',
    desc: '解锁 7 种树木标本',
    iconType: 'book',
    color: '#8E6BA6',
    dewReward: 60,
    check: (s) => Array.isArray(s.unlockedTrees) && s.unlockedTrees.length >= 7,
  },
  {
    id: 'forest_master',
    title: '森林大宗师',
    desc: '通关全部 6 大世界森林关卡',
    iconType: 'crown',
    color: '#D8A234',
    dewReward: 120,
    check: (s) => countClearedLevels(s.levelStars) >= 6,
  },
  {
    id: 'dew_master',
    title: '露珠匠人',
    desc: '累计抖干 25 片露水叶',
    iconType: 'dew',
    color: '#4CA8B8',
    dewReward: 80,
    check: (s) => (Number(s?.stats?.dewDried) || 0) >= 25,
  },
  {
    id: 'half_thousand_crunch',
    title: '五百叶归心',
    desc: '累计捏碎 500 片树叶',
    iconType: 'leaf_burst',
    color: '#C8783A',
    dewReward: 120,
    check: (s) => (Number(s?.totalLeavesCrunched) || 0) >= 500,
  },
  {
    id: 'wind_streak_3',
    title: '听风三日',
    desc: '连续 3 天来林间听风打卡',
    iconType: 'wind',
    color: '#5D9B84',
    dewReward: 45,
    check: (s) => Math.max(Number(s?.listenStreak) || 0, Number(s?.longestListenStreak) || 0) >= 3,
  },
  {
    id: 'wind_streak_7',
    title: '林间守望者',
    desc: '连续 7 天来林间听风打卡',
    iconType: 'wind',
    color: '#C89236',
    dewReward: 100,
    check: (s) => Math.max(Number(s?.listenStreak) || 0, Number(s?.longestListenStreak) || 0) >= 7,
  },
];

export const ACHIEVEMENTS_BY_ID = Object.create(null);
for (let i = 0; i < ACHIEVEMENTS.length; i += 1) {
  ACHIEVEMENTS_BY_ID[ACHIEVEMENTS[i].id] = ACHIEVEMENTS[i];
}

export const GROWTH_RANKS = [
  { level: 1, title: '林间访客', minXp: 0, color: '#8BA888' },
  { level: 2, title: '拾叶旅人', minXp: 120, color: '#6E9A74' },
  { level: 3, title: '听风行者', minXp: 320, color: '#5E8FA8' },
  { level: 4, title: '标本画师', minXp: 650, color: '#9E73A6' },
  { level: 5, title: '森林治愈师', minXp: 1100, color: '#C87842' },
  { level: 6, title: '咔嚓大宗师', minXp: 1700, color: '#DCA434' },
];

export function computeGrowthXp(storeState = {}) {
  const safe = storeState && typeof storeState === 'object' ? storeState : {};
  const leaves = Math.max(0, Math.floor(Number(safe.totalLeavesCrunched) || 0));
  const stars = countTotalStars(safe.levelStars);
  const badges = Array.isArray(safe.unlockedBadges) ? new Set(safe.unlockedBadges).size : 0;
  const trees = Array.isArray(safe.unlockedTrees) ? new Set(safe.unlockedTrees).size : 0;
  return leaves * 2 + stars * 40 + badges * 60 + trees * 30;
}

export function getGrowthRank(storeState = {}) {
  const safe = storeState && typeof storeState === 'object' ? storeState : {};
  const xp = computeGrowthXp(safe);
  let cur = GROWTH_RANKS[0];
  let next = GROWTH_RANKS[1] || null;
  for (let i = 0; i < GROWTH_RANKS.length; i += 1) {
    if (xp >= GROWTH_RANKS[i].minXp) {
      cur = GROWTH_RANKS[i];
      next = i + 1 < GROWTH_RANKS.length ? GROWTH_RANKS[i + 1] : null;
    }
  }
  const progress = next
    ? Math.max(0, Math.min(1, (xp - cur.minXp) / Math.max(1, next.minXp - cur.minXp)))
    : 1;
  return {
    xp,
    level: cur.level,
    title: cur.title,
    color: cur.color,
    nextTitle: next ? next.title : null,
    nextMinXp: next ? next.minXp : cur.minXp,
    progress,
    totalStars: countTotalStars(safe.levelStars),
    clearedLevels: countClearedLevels(safe.levelStars),
  };
}

/**
 * 评估尚未解锁但已满足条件的新成就徽章。
 */
export function getAchievementProgress(badgeId, storeState = {}) {
  const safe = storeState && typeof storeState === 'object' ? storeState : {};
  const owned = new Set(Array.isArray(safe.unlockedBadges) ? safe.unlockedBadges : []);
  const unlocked = owned.has(badgeId);
  const progressMap = {
    dew_master: { current: Number(safe?.stats?.dewDried) || 0, target: 25 },
    half_thousand_crunch: { current: Number(safe?.totalLeavesCrunched) || 0, target: 500 },
    century_crunch: { current: Number(safe?.totalLeavesCrunched) || 0, target: 100 },
    botanist_half: { current: Array.isArray(safe?.unlockedTrees) ? new Set(safe.unlockedTrees).size : 0, target: 7 },
    biome_traveler: { current: countClearedLevels(safe?.levelStars), target: 3 },
    forest_master: { current: countClearedLevels(safe?.levelStars), target: 6 },
    wind_streak_3: { current: Math.max(Number(safe?.listenStreak) || 0, Number(safe?.longestListenStreak) || 0), target: 3 },
    wind_streak_7: { current: Math.max(Number(safe?.listenStreak) || 0, Number(safe?.longestListenStreak) || 0), target: 7 },
  };
  const entry = Object.prototype.hasOwnProperty.call(progressMap, badgeId)
    ? progressMap[badgeId]
    : { current: unlocked ? 1 : 0, target: 1 };
  const current = Math.max(0, Math.min(entry.target, Math.floor(entry.current)));
  return {
    current,
    target: entry.target,
    ratio: entry.target > 0 ? Math.min(1, current / entry.target) : 0,
    unlocked,
  };
}

export function evaluateNewAchievements(storeState = {}) {
  const safe = storeState && typeof storeState === 'object' ? storeState : {};
  const owned = new Set(Array.isArray(safe.unlockedBadges) ? safe.unlockedBadges : []);
  const newlyUnlocked = [];
  let bonusDew = 0;
  for (let i = 0; i < ACHIEVEMENTS.length; i += 1) {
    const badge = ACHIEVEMENTS[i];
    if (owned.has(badge.id)) continue;
    let passed = false;
    try {
      passed = Boolean(badge.check(safe));
    } catch (err) {
      console.warn('[achievements] check failed for badge:', badge.id, err);
      passed = false;
    }
    if (passed) {
      newlyUnlocked.push(badge);
      bonusDew += badge.dewReward || 0;
    }
  }
  return { newlyUnlocked, bonusDew };
}

/**
 * 纯 Canvas 2D 矢量成就徽章勋章绘制器（零外部 PNG、零离屏 Canvas）。
 */
export function drawAchievementBadge(ctx, badge, x, y, radius, unlocked, pulseTime = 0) {
  if (!ctx || !badge) return;
  const r = Math.max(16, radius);
  const breath = unlocked ? 1 + Math.sin(pulseTime * 3.0) * 0.035 : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(breath, breath);

  // 柔和阴影
  ctx.fillStyle = unlocked ? 'rgba(72, 48, 22, 0.22)' : 'rgba(90, 82, 72, 0.14)';
  ctx.beginPath();
  ctx.arc(0, r * 0.1, r, 0, Math.PI * 2);
  ctx.fill();

  // 外环金属框
  const outerGrad = ctx.createLinearGradient(-r, -r, r, r);
  if (unlocked) {
    outerGrad.addColorStop(0, '#FFF1B8');
    outerGrad.addColorStop(0.5, badge.color || '#D8A234');
    outerGrad.addColorStop(1, '#7D541E');
  } else {
    outerGrad.addColorStop(0, '#D4CFC5');
    outerGrad.addColorStop(1, '#A49D90');
  }
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // 内圆底面
  ctx.fillStyle = unlocked ? '#FFF8E6' : '#E8E3D9';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2);
  ctx.fill();

  // 矢量核心图标
  const ic = unlocked ? badge.color : '#A8A094';
  ctx.fillStyle = ic;
  ctx.strokeStyle = ic;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const k = r * 0.44;
  switch (badge.iconType) {
    case 'star':
      _drawStarIcon(ctx, 0, 0, k * 1.1, k * 0.48);
      break;
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(-k, k * 0.6);
      ctx.lineTo(-k * 1.05, -k * 0.45);
      ctx.lineTo(-k * 0.38, k * 0.08);
      ctx.lineTo(0, -k * 0.72);
      ctx.lineTo(k * 0.38, k * 0.08);
      ctx.lineTo(k * 1.05, -k * 0.45);
      ctx.lineTo(k, k * 0.6);
      ctx.closePath();
      ctx.fill();
      break;
    case 'droplet':
      ctx.beginPath();
      ctx.moveTo(0, -k);
      ctx.bezierCurveTo(k * 0.85, -k * 0.05, k * 0.85, k * 0.85, 0, k * 0.85);
      ctx.bezierCurveTo(-k * 0.85, k * 0.85, -k * 0.85, -k * 0.05, 0, -k);
      ctx.closePath();
      ctx.fill();
      break;
    case 'snowflake':
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, -k * 0.95);
        ctx.lineTo(0, k * 0.95);
        ctx.stroke();
        ctx.restore();
      }
      break;
    case 'spark':
      _drawStarIcon(ctx, 0, 0, k * 1.05, k * 0.32, 4);
      break;
    case 'compass':
      ctx.beginPath();
      ctx.arc(0, 0, k * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -k * 0.65);
      ctx.lineTo(k * 0.32, 0);
      ctx.lineTo(0, k * 0.65);
      ctx.lineTo(-k * 0.32, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'book':
      ctx.fillRect(-k * 0.78, -k * 0.68, k * 1.56, k * 1.36);
      ctx.strokeStyle = unlocked ? '#FFF8E6' : '#E8E3D9';
      ctx.beginPath();
      ctx.moveTo(0, -k * 0.68);
      ctx.lineTo(0, k * 0.68);
      ctx.stroke();
      break;
    case 'swirl':
      ctx.beginPath();
      ctx.arc(0, 0, k * 0.72, 0.2, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, k * 0.34, Math.PI * 0.6, Math.PI * 2.1);
      ctx.stroke();
      break;
    case 'ginkgo':
      ctx.beginPath();
      ctx.moveTo(0, k * 0.75);
      ctx.bezierCurveTo(-k * 1.05, k * 0.15, -k * 1.0, -k * 0.78, -k * 0.12, -k * 0.72);
      ctx.lineTo(0, -k * 0.32);
      ctx.lineTo(k * 0.12, -k * 0.72);
      ctx.bezierCurveTo(k * 1.0, -k * 0.78, k * 1.05, k * 0.15, 0, k * 0.75);
      ctx.closePath();
      ctx.fill();
      break;
    case 'seed':
      // 摇落种子图标
      ctx.beginPath();
      ctx.moveTo(0, -k * 0.85);
      ctx.quadraticCurveTo(k * 0.72, -k * 0.1, 0, k * 0.82);
      ctx.quadraticCurveTo(-k * 0.72, -k * 0.1, 0, -k * 0.85);
      ctx.closePath();
      ctx.fill();
      break;
    case 'leaf_burst':
      // 百叶星爆图标
      _drawStarIcon(ctx, 0, 0, k * 0.92, k * 0.42, 8);
      break;
    case 'wind':
      // 清风听声曲线图标
      ctx.beginPath();
      ctx.moveTo(-k * 0.85, -k * 0.34);
      ctx.quadraticCurveTo(-k * 0.1, -k * 0.62, k * 0.58, -k * 0.34);
      ctx.arc(k * 0.58, -k * 0.54, k * 0.2, Math.PI / 2, -Math.PI * 0.7, true);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-k * 0.92, k * 0.06);
      ctx.quadraticCurveTo(0, -k * 0.16, k * 0.86, k * 0.06);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-k * 0.62, k * 0.48);
      ctx.quadraticCurveTo(0, k * 0.26, k * 0.52, k * 0.48);
      ctx.stroke();
      break;
    default:
      // 经典叶片图标
      ctx.beginPath();
      ctx.moveTo(0, k * 0.86);
      ctx.bezierCurveTo(-k * 0.88, k * 0.28, -k * 0.78, -k * 0.56, 0, -k * 0.92);
      ctx.bezierCurveTo(k * 0.78, -k * 0.56, k * 0.88, k * 0.28, 0, k * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = unlocked ? 'rgba(255,248,230,0.8)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.5, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(0, k * 0.65);
      ctx.lineTo(0, -k * 0.52);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function _drawStarIcon(ctx, cx, cy, outerR, innerR, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
