/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0
 * 共享核心模块：盲盒概率/保底纯函数、单例会话状态、三波次定额落叶玩法、
 * 固定上限对象池粒子、拟声气泡、横扫聚堆、长按蓄力爆裂、树王巨叶收尾与场景绘制。
 *
 * 注意：
 * - ES 模块单例：Feed -> Detail 无缝续玩同一局。
 * - 顶层绝不访问 window / document / DOM / Canvas，保证 Node 可直接导入测试盲盒函数。
 */

import {
  DAILY_CLIMATES,
  ONOMATOPOEIA,
  RARITY_CONFIG,
  TREES,
  TREES_BY_ID,
  formatHealingMetaphor,
  getTodayClimate,
} from './trees-data.js';
import { leafRenderer } from './leaf-renderer.js';
import { forestBackdrop } from './forest-bg.js';
import { getBiomeById, getBiomeForTree } from './biomes-data.js';
import {
  LEVELS,
  evaluateLevelStars,
  getLevelById,
  getNextLevel,
  getNextStarGapHint,
} from './levels-data.js';
import {
  ACHIEVEMENTS,
  evaluateNewAchievements,
  getGrowthRank,
} from './achievements.js';

export const PARTICLE_CAP = 120;
export const BUBBLE_CAP = 24;
export const DEW_GUARANTEE_COST = 50;
export const FEVER_DURATION = 6.0;
export const COMBO_WINDOW = 2.5;
export const COMBO_STEP = 0.1;
export const COMBO_MAX = 1.8;
export const HOLD_DURATION = 0.5;
export const KING_TAP_FALLBACK = 4;
export const TAP_THROTTLE_MS = 30;
export const MAX_CANOPY_SHAKES = 3;

export const WAVE_SPECS = [
  { wave: 1, title: '第一波 · 林间初落', count: 12, maxOnScreen: 7, spawnGap: 0.52 },
  { wave: 2, title: '第二波 · 微风拂叶', count: 18, maxOnScreen: 8, spawnGap: 0.44 },
  { wave: 3, title: '第三波 · 满林金秋', count: 15, maxOnScreen: 9, spawnGap: 0.36 },
];

// 预先按稀有度分组（纯数据，Node 安全）
const TREES_BY_RARITY = { N: [], R: [], SR: [], SSR: [] };
for (let i = 0; i < TREES.length; i += 1) {
  const t = TREES[i];
  if (TREES_BY_RARITY[t.rarity]) {
    TREES_BY_RARITY[t.rarity].push(t);
  }
}

function getTreeWeight(tree) {
  const cfg = RARITY_CONFIG[tree.rarity];
  const group = TREES_BY_RARITY[tree.rarity];
  if (!cfg || !group || group.length === 0) return 0;
  return cfg.weight / group.length;
}

function pickWeightedFromList(list, rng) {
  if (!list || list.length === 0) return TREES_BY_ID.ginkgo || TREES[0];
  let total = 0;
  for (let i = 0; i < list.length; i += 1) {
    total += getTreeWeight(list[i]);
  }
  if (total <= 0) {
    return list[Math.floor(rng() * list.length) % list.length];
  }
  let roll = rng() * total;
  for (let i = 0; i < list.length; i += 1) {
    roll -= getTreeWeight(list[i]);
    if (roll <= 0) return list[i];
  }
  return list[list.length - 1];
}

function pickFromRarity(rarity, rng) {
  const group = TREES_BY_RARITY[rarity] || TREES_BY_RARITY.N;
  const idx = Math.min(group.length - 1, Math.max(0, Math.floor(rng() * group.length)));
  return group[idx];
}

/**
 * 纯函数：执行一次盲盒抽取（无 DOM / 存储副作用，供 Node 自动化验证）。
 * 规则：
 * - N=55% (5种各11%), R=30% (4种各7.5%), SR=12% (3种各4%), SSR=3% (2种各1.5%)
 * - 第 1 抽（totalDraws === 0）必出 ginkgo (R)
 * - 第 2 抽（totalDraws === 1）必出未拥有树种
 * - 连续 9 抽未出 SR/SSR（pityCounter >= 9）时，第 10 抽必出 SR (80%) 或 SSR (20%)
 * - useDewGuarantee && dewDrops >= 50 时必出未拥有树种（按稀有度加权，消耗 50 露珠；全集齐则普通抽取不扣露珠）
 * - 重复树种转化为对应稀有度露珠：N=+10, R=+20, SR=+40, SSR=+100
 */
export function drawTreeFromBlindBox(storeState = {}, options = {}) {
  const useDewGuarantee = Boolean(options.useDewGuarantee);
  const ignorePity = Boolean(options.ignorePity);
  const rng = typeof options.rng === 'function' ? options.rng : Math.random;

  const unlockedList = Array.isArray(storeState.unlockedTrees) ? storeState.unlockedTrees : [];
  const unlockedSet = new Set(unlockedList);
  const totalDraws = Math.max(0, Math.floor(Number(storeState.totalDraws) || 0));
  const pityCounter = Math.max(0, Math.floor(Number(storeState.pityCounter) || 0));
  const dewDrops = Math.max(0, Math.floor(Number(storeState.dewDrops) || 0));
  const unowned = TREES.filter((t) => !unlockedSet.has(t.id));

  let tree = null;
  let spendDew = 0;
  let reason = 'normal';

  if (useDewGuarantee && dewDrops >= DEW_GUARANTEE_COST) {
    if (unowned.length > 0) {
      tree = pickWeightedFromList(unowned, rng);
      spendDew = DEW_GUARANTEE_COST;
      reason = 'dew_guarantee';
    } else {
      tree = pickWeightedFromList(TREES, rng);
      spendDew = 0;
      reason = 'normal_all_owned';
    }
  } else if (!ignorePity && totalDraws === 0) {
    tree = TREES_BY_ID.ginkgo || pickFromRarity('R', rng);
    reason = 'first_draw_pity';
  } else if (!ignorePity && totalDraws === 1) {
    tree = unowned.length > 0 ? pickWeightedFromList(unowned, rng) : pickWeightedFromList(TREES, rng);
    reason = 'second_draw_pity';
  } else if (!ignorePity && pityCounter >= 9) {
    const rarity = rng() < 0.8 ? 'SR' : 'SSR';
    tree = pickFromRarity(rarity, rng);
    reason = 'ten_draw_pity';
  } else {
    tree = pickWeightedFromList(TREES, rng);
    reason = 'normal';
  }

  const rarity = tree.rarity;
  const isDuplicate = unlockedSet.has(tree.id);
  const dewGained = isDuplicate ? (RARITY_CONFIG[rarity]?.duplicateDewDrops || 10) : 0;
  const resetPity = rarity === 'SR' || rarity === 'SSR';

  return {
    treeId: tree.id,
    tree,
    rarity,
    isDuplicate,
    dewGained,
    resetPity,
    spendDew,
    usedGuarantee: reason === 'dew_guarantee',
    reason,
  };
}

/**
 * 纯函数：运行盲盒概率蒙特卡洛模拟（默认忽略保底验证基础权重）。
 */
export function runGachaSimulation(iterations = 10000, rng = Math.random) {
  const n = Math.max(1, Math.floor(Number(iterations) || 10000));
  const counts = { N: 0, R: 0, SR: 0, SSR: 0 };
  const byTree = Object.create(null);
  for (let i = 0; i < TREES.length; i += 1) {
    byTree[TREES[i].id] = 0;
  }

  for (let i = 0; i < n; i += 1) {
    const res = drawTreeFromBlindBox({}, { ignorePity: true, rng });
    counts[res.rarity] += 1;
    byTree[res.treeId] = (byTree[res.treeId] || 0) + 1;
  }

  const rates = {
    N: counts.N / n,
    R: counts.R / n,
    SR: counts.SR / n,
    SSR: counts.SSR / n,
  };
  const percentages = {
    N: rates.N * 100,
    R: rates.R * 100,
    SR: rates.SR * 100,
    SSR: rates.SSR * 100,
  };

  return { iterations: n, counts, rates, percentages, byTree };
}

// ---------------- 内部工具 ----------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function pickRandom(arr) {
  if (!arr || arr.length === 0) return '';
  return arr[Math.floor(Math.random() * arr.length)];
}

function createParticlePool() {
  const pool = new Array(PARTICLE_CAP);
  for (let i = 0; i < PARTICLE_CAP; i += 1) {
    pool[i] = {
      active: false,
      type: 'dust',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      scale: 1,
      size: 4,
      color: '#E8C245',
      alpha: 1,
      life: 0,
      maxLife: 0.6,
      age: 0,
      shardPath: null,
      isGolden: false,
    };
  }
  return pool;
}

function createBubblePool() {
  const pool = new Array(BUBBLE_CAP);
  for (let i = 0; i < BUBBLE_CAP; i += 1) {
    pool[i] = {
      active: false,
      text: '',
      x: 0,
      y: 0,
      vy: -60,
      life: 0,
      maxLife: 0.9,
      size: 32,
      color: '#FFF8E6',
      stroke: 'rgba(66, 42, 20, 0.72)',
      rot: 0,
      isOnomatopoeia: false,
      age: 0,
    };
  }
  return pool;
}

let nextEntityId = 1;
let particleCursor = 0;
let bubbleCursor = 0;

// ---------------- 共享单例会话 ----------------

export const session = {
  mode: 'stump', // 'stump' | 'opening' | 'playing' | 'settlement' | 'zen' | 'specimens' | 'levels' | 'achievements' | 'share_preview'
  activeTreeId: 'ginkgo',
  activeLevelId: null,
  activeBiomeId: 'jiangnan_grove',
  climateOverrideId: null,
  climateId: getTodayClimate().id,
  lastRenderMode: 'feed',
  galleryTab: 'specimens', // 'specimens' | 'achievements'
  achievementPage: 0,
  shareState: {
    openFrom: 'settlement',
    cardType: 'settlement', // 'settlement' | 'achievement'
    exportMessage: '',
    exportTimer: 0,
  },
  achievementToast: {
    badge: null,
    timer: 0,
  },
  roundStats: {
    dewDried: 0,
    pilesBurst: 0,
    feversTriggered: 0,
    canopyShakes: 0,
    frostShattered: 0,
    kingDefeated: 0,
    maxCombo: 0,
  },

  leaves: [],
  ambientLeaves: [],
  piles: [],

  wave: 1,
  waveTitle: WAVE_SPECS[0].title,
  waveTotal: WAVE_SPECS[0].count,
  waveSpawned: 0,
  waveCleared: 0,
  waveSpawnTimer: 0,
  waveBannerTimer: 0,
  kingSpawned: false,
  kingDefeated: false,
  canopyShakesLeft: MAX_CANOPY_SHAKES,

  score: 0,
  leavesCrunched: 0,
  comboCount: 0,
  comboTimer: 0,
  feverEnergy: 0,
  feverTimer: 0,
  isFever: false,
  roundElapsed: 0,
  pendingSettlementTimer: 0,

  opening: {
    phase: 'idle',
    elapsed: 0,
    duration: 1.75,
    result: null,
    rarityColor: '#6B9AC4',
    rarityLabel: '特色乔木',
  },

  settlement: {
    score: 0,
    leavesCrunched: 0,
    treeId: 'ginkgo',
    treeName: '银杏',
    biomeId: 'jiangnan_grove',
    biomeName: '江南烟雨古道',
    levelId: null,
    levelName: '',
    nextLevelId: null,
    stars: 0,
    starBreakdown: [],
    rewardDew: 0,
    grantedTreeName: '',
    newBadges: [],
    rankInfo: null,
    newBest: false,
    metaphor: '',
    trivia: '',
    healingQuote: '',
    isDuplicate: false,
    dewGained: 0,
    unlockedCount: 0,
    animTime: 0,
  },

  zen: {
    treeId: 'ginkgo',
    crunched: 0,
    spawnTimer: 0,
  },

  specimens: {
    page: 0,
    totalPages: 3,
    selectedTreeId: 'ginkgo',
    lastTapAt: 0,
    popMap: {},
  },

  hold: {
    active: false,
    pointerId: null,
    x: 0,
    y: 0,
    charge: 0,
    targetType: null, // 'king' | 'pile'
    targetId: null,
    creakAccum: 0,
  },

  shakeTimer: 0,
  shakeMag: 0,
  lastTapMs: 0,
  lastSweepSfxMs: 0,
  lastDraw: null,
  time: 0,

  boxRect: { x: 245, y: 740, w: 230, h: 210, cx: 360, cy: 845 },
  canopyRect: { x: 70, y: 120, w: 580, h: 165 },
  playableBounds: { left: 100, top: 280, right: 620, bottom: 1120 },

  particles: createParticlePool(),
  activeParticleCount: 0,
  bubbles: createBubblePool(),
  shockwaves: [],
};

// ---------------- 辅助查询与安全区 ----------------

export function getActiveClimate() {
  return getTodayClimate(session.climateOverrideId || session.climateId);
}

export function getActiveTree() {
  const id = session.mode === 'zen' ? session.zen.treeId : session.activeTreeId;
  return TREES_BY_ID[id] || TREES_BY_ID.ginkgo || TREES[0];
}

export function getActiveLevel() {
  return session.activeLevelId ? getLevelById(session.activeLevelId) : null;
}

export function getActiveBiome() {
  const lv = getActiveLevel();
  if (lv) return getBiomeById(lv.biomeId);
  if (session.activeBiomeId && session.mode === 'playing') return getBiomeById(session.activeBiomeId);
  return getBiomeForTree(getActiveTree().id);
}

function getCurrentWaveSpec(waveNum) {
  const lv = getActiveLevel();
  const list = lv && Array.isArray(lv.waves) && lv.waves.length > 0 ? lv.waves : WAVE_SPECS;
  return list[Math.max(0, Math.min(list.length - 1, (waveNum || 1) - 1))];
}

function resetRoundStats() {
  session.roundStats = {
    dewDried: 0,
    pilesBurst: 0,
    feversTriggered: 0,
    canopyShakes: 0,
    frostShattered: 0,
    kingDefeated: 0,
    maxCombo: 0,
  };
}

function spawnFrostBreakFX(x, y) {
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const spd = 120 + Math.random() * 140;
    spawnParticle({
      type: 'spark',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 50,
      size: 4.5 + Math.random() * 3,
      color: i % 2 === 0 ? '#E8FAFF' : '#9ADDF5',
      maxLife: 0.45 + Math.random() * 0.16,
    });
  }
}

function evaluateAndGrantBadges(app) {
  if (!app || !app.store) return [];
  const st = app.store.getState();
  const { newlyUnlocked, bonusDew } = evaluateNewAchievements(st);
  if (newlyUnlocked.length > 0 && typeof app.store.unlockBadges === 'function') {
    app.store.unlockBadges(newlyUnlocked.map((b) => b.id), bonusDew);
    session.achievementToast = {
      badge: newlyUnlocked[0],
      timer: 2.9,
    };
  }
  return newlyUnlocked;
}

export function getPlayableBounds(app, box, mode = 'feed') {
  const W = app ? app.W : 720;
  const H = app ? app.H : 1560;
  const fallback = mode === 'detail'
    ? { left: 86, top: 234, right: 634, bottom: 1404 }
    : { left: 144, top: 234, right: 576, bottom: 1170 };
  const b = box || (app && app.box) || fallback;

  const isDetail = mode === 'detail';
  const topPad = isDetail ? 156 : 132;
  const bottomPad = isDetail ? 112 : 168;
  const rightSafeLimit = isDetail ? Math.min(b.right - 22, W - 104) : b.right - 14;
  const leftSafeLimit = b.left + 16;

  const bounds = {
    left: Math.min(leftSafeLimit, W * 0.3),
    right: Math.max(leftSafeLimit + 180, rightSafeLimit),
    top: clamp(b.top + topPad, H * 0.16, H * 0.42),
    bottom: clamp(b.bottom - bottomPad, H * 0.56, H * 0.84),
  };
  session.playableBounds = bounds;
  return bounds;
}

export function getBlindBoxRect(app, box, mode = 'feed') {
  const W = app ? app.W : 720;
  const fallback = mode === 'detail'
    ? { left: 86, top: 234, right: 634, bottom: 1404 }
    : { left: 144, top: 234, right: 576, bottom: 1170 };
  const b = box || (app && app.box) || fallback;
  const cx = W / 2;
  const boxH = mode === 'detail' ? 230 : 210;
  const boxW = mode === 'detail' ? 250 : 228;
  const desiredCy = mode === 'detail'
    ? clamp(b.bottom - 410, b.top + 360, b.bottom - 290)
    : clamp(b.bottom - 305, b.top + 300, b.bottom - 250);
  const rect = {
    x: cx - boxW / 2,
    y: desiredCy - boxH / 2,
    w: boxW,
    h: boxH,
    cx,
    cy: desiredCy,
    scale: mode === 'detail' ? 1.18 : 1.05,
  };
  session.boxRect = rect;
  return rect;
}

/**
 * 计算与盲盒底面严丝合缝的苔藓树桩归一化屏幕坐标 (0..1)。
 */
export function getStumpNormalizedPos(app, box, mode = 'feed') {
  const br = getBlindBoxRect(app, box, mode);
  if (!app || !app.canvas) {
    return { stumpX: 0.5, stumpY: mode === 'detail' ? 0.65 : 0.60 };
  }
  const cw = Math.max(1, app.canvas.width);
  const ch = Math.max(1, app.canvas.height);
  const scale = Math.min(cw / app.W, ch / app.H);
  const ox = (cw - app.W * scale) / 2;
  const oy = (ch - app.H * scale) / 2;
  const stumpDesignY = br.cy + 56 * (br.scale || 1);
  return {
    stumpX: clamp((br.cx * scale + ox) / cw, 0.25, 0.75),
    stumpY: clamp((stumpDesignY * scale + oy) / ch, 0.45, 0.85),
  };
}

export function getCanopyRect(app, box, mode = 'feed') {
  const W = app ? app.W : 720;
  const b = box || (app && app.box) || { left: 100, top: 234, right: 620, bottom: 1300 };
  const top = Math.max(20, b.top - 10);
  const h = mode === 'detail' ? 150 : 120;
  const rect = {
    x: b.left + 8,
    y: top,
    w: Math.max(200, Math.min(b.right, W - 92) - b.left - 16),
    h,
  };
  session.canopyRect = rect;
  return rect;
}

function pointInRect(p, r) {
  return p && r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// ---------------- 粒子与拟声气泡池（硬上限 120 / 24） ----------------

function countActiveParticles() {
  let c = 0;
  for (let i = 0; i < PARTICLE_CAP; i += 1) {
    if (session.particles[i].active) c += 1;
  }
  session.activeParticleCount = c;
  return c;
}

function allocParticleSlot() {
  for (let i = 0; i < PARTICLE_CAP; i += 1) {
    if (!session.particles[i].active) return session.particles[i];
  }
  // 对象池满：循环复用最旧槽位，严守 <= 120 硬上限
  const slot = session.particles[particleCursor % PARTICLE_CAP];
  particleCursor = (particleCursor + 1) % PARTICLE_CAP;
  return slot;
}

function spawnParticle(cfg) {
  const p = allocParticleSlot();
  p.active = true;
  p.type = cfg.type || 'dust';
  p.x = cfg.x || 0;
  p.y = cfg.y || 0;
  p.vx = cfg.vx || 0;
  p.vy = cfg.vy || 0;
  p.rot = cfg.rot || 0;
  p.vrot = cfg.vrot || 0;
  p.scale = cfg.scale || 1;
  p.size = cfg.size || 5;
  p.color = cfg.color || '#E8C245';
  p.alpha = cfg.alpha !== undefined ? cfg.alpha : 1;
  p.life = 0;
  p.maxLife = Math.max(0.18, cfg.maxLife || 0.65);
  p.age = 0;
  p.shardPath = cfg.shardPath || null;
  p.isGolden = Boolean(cfg.isGolden);
  return p;
}

function spawnBubble(text, x, y, opts = {}) {
  let slot = null;
  for (let i = 0; i < BUBBLE_CAP; i += 1) {
    if (!session.bubbles[i].active) {
      slot = session.bubbles[i];
      break;
    }
  }
  if (!slot) {
    slot = session.bubbles[bubbleCursor % BUBBLE_CAP];
    bubbleCursor = (bubbleCursor + 1) % BUBBLE_CAP;
  }
  slot.active = true;
  slot.text = String(text || '');
  slot.x = x;
  slot.y = y;
  slot.vy = opts.vy !== undefined ? opts.vy : -68;
  slot.life = 0;
  slot.maxLife = opts.maxLife || 0.92;
  slot.size = opts.size || 32;
  slot.color = opts.color || '#FFF8E2';
  slot.stroke = opts.stroke || 'rgba(72, 42, 18, 0.78)';
  slot.rot = opts.rot !== undefined ? opts.rot : (Math.random() - 0.5) * 0.16;
  slot.isOnomatopoeia = Boolean(opts.isOnomatopoeia);
  slot.age = 0;
  return slot;
}

function spawnLeafBreakFX(treeId, color, x, y, scale, opts = {}) {
  const isGolden = Boolean(opts.isGolden);
  const isKing = Boolean(opts.isKing);
  const useStardust = Boolean(opts.useStardust);
  const shards = leafRenderer.getShards(treeId);
  const shardSpeed = isKing ? 340 : 195;

  for (let i = 0; i < shards.length; i += 1) {
    const s = shards[i];
    const ex = s.ejectVec ? s.ejectVec[0] : Math.cos(i * 1.4);
    const ey = s.ejectVec ? s.ejectVec[1] : Math.sin(i * 1.4);
    const mag = 0.78 + Math.random() * 0.45;
    spawnParticle({
      type: 'shard',
      x: x + ex * 10,
      y: y + ey * 10,
      vx: ex * shardSpeed * mag + (Math.random() - 0.5) * 55,
      vy: ey * shardSpeed * mag - (isKing ? 120 : 65),
      rot: Math.random() * Math.PI * 2,
      vrot: (s.spin || 0.12) * 32 * (Math.random() < 0.5 ? 1 : -1),
      scale: clamp(scale * (isKing ? 0.58 : 0.76), 0.35, 1.35),
      color,
      maxLife: isKing ? 0.95 : 0.62 + Math.random() * 0.18,
      shardPath: s.path,
      isGolden: isGolden || isKing,
    });
  }

  const sparkCount = isKing ? 18 : isGolden || useStardust ? 7 : 3;
  for (let i = 0; i < sparkCount; i += 1) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (isKing ? 120 : 55) + Math.random() * (isKing ? 280 : 130);
    spawnParticle({
      type: isGolden || isKing ? 'spark' : useStardust ? 'stardust' : 'dust',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      size: isKing ? 6.5 : useStardust ? 5.2 : 3.6,
      color: isGolden || isKing ? '#FFE57F' : useStardust ? '#FFF0C2' : '#EAD6AE',
      maxLife: isKing ? 0.85 : 0.5 + Math.random() * 0.25,
      isGolden: isGolden || isKing,
    });
  }
}

function spawnDewDropFX(x, y) {
  for (let i = 0; i < 9; i += 1) {
    const ang = -Math.PI * 0.88 + (i / 8) * Math.PI * 0.76 + (Math.random() - 0.5) * 0.2;
    const spd = 140 + Math.random() * 110;
    spawnParticle({
      type: 'dew',
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 14,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      size: 5 + Math.random() * 3.5,
      color: '#B8F0FF',
      maxLife: 0.48 + Math.random() * 0.16,
    });
  }
}

function spawnPineconeBreakFX(x, y) {
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const spd = 110 + Math.random() * 140;
    spawnParticle({
      type: 'dust',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65,
      size: 6 + Math.random() * 4,
      color: i % 2 === 0 ? '#8C5E36' : '#C99B68',
      maxLife: 0.62 + Math.random() * 0.2,
    });
  }
}

export function triggerSafeHaptic(app, mode = 'short') {
  if (!app || typeof app.vibrate !== 'function') return false;
  try {
    app.vibrate(mode);
    return true;
  } catch {
    return false;
  }
}

export function spawnShockwave(x, y, opts = {}) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (!Array.isArray(session.shockwaves)) session.shockwaves = [];
  if (session.shockwaves.length >= 12) session.shockwaves.shift();
  const ring = {
    x,
    y,
    startR: Math.max(8, Number(opts.startR) || 18),
    maxR: Math.max(24, Number(opts.maxR) || 120),
    color: opts.color || '#FFE88A',
    lineWidth: Math.max(1.5, Number(opts.lineWidth) || 4),
    age: 0,
    duration: Math.max(0.18, Number(opts.duration) || 0.42),
  };
  session.shockwaves.push(ring);
  return ring;
}

export function applyShockwaveWind(cx, cy, radius = 200, strength = 110, leavesList = session.leaves) {
  if (!Array.isArray(leavesList) || radius <= 0 || strength <= 0) return 0;
  let affected = 0;
  const r2 = radius * radius;
  for (let i = 0; i < leavesList.length; i += 1) {
    const lf = leavesList[i];
    if (!lf || lf.shattered || lf.isKing) continue;
    const dx = lf.x - cx;
    const dy = lf.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 <= 1 || d2 > r2) continue;
    const d = Math.sqrt(d2);
    const falloff = 1 - d / radius;
    const nx = dx / d;
    const ny = dy / d;
    const impulse = strength * falloff * falloff;
    lf.vx = clamp((Number(lf.vx) || 0) + nx * impulse, -320, 320);
    lf.vy = clamp((Number(lf.vy) || 0) + ny * impulse * 0.65 - 18 * falloff, -220, 340);
    lf.rot = (Number(lf.rot) || 0) + nx * 0.14 * falloff;
    lf.popPulse = Math.max(Number(lf.popPulse) || 0, 0.36 * falloff);
    affected += 1;
  }
  return affected;
}

function triggerMicroShake(mag = 2.4, duration = 0.22) {
  session.shakeMag = Math.max(session.shakeMag, mag);
  session.shakeTimer = Math.max(session.shakeTimer, duration);
}

function maybeEmitOnomatopoeia(app, category, x, y, force = false) {
  const muted = Boolean(app && app.audio && typeof app.audio.isMuted === 'function' && app.audio.isMuted());
  if (!muted && !force) return;
  const words = ONOMATOPOEIA[category] || ONOMATOPOEIA.crunch;
  const word = pickRandom(words);
  const colorMap = {
    crunch: '#FFF6D6',
    dew: '#D6F6FF',
    sweep: '#F2E7CF',
    burst: '#FFE27A',
  };
  spawnBubble(word, x, y - 24, {
    size: category === 'burst' ? 40 : 32,
    color: colorMap[category] || '#FFF6D6',
    maxLife: category === 'burst' ? 1.05 : 0.82,
    vy: category === 'burst' ? -92 : -72,
    isOnomatopoeia: true,
  });
}

// ---------------- 落叶生成与环境叶 ----------------

function createLeafEntity(tree, bounds, opts = {}) {
  const isPinecone = Boolean(opts.isPinecone);
  const isKing = Boolean(opts.isKing);
  const isGolden = Boolean(opts.isGolden);
  const isFrosted = Boolean(opts.isFrosted) && !isPinecone && !isKing;
  const isWet = Boolean(opts.isWet) && !isPinecone && !isKing && !isFrosted;
  const isBonus = Boolean(opts.isBonus);
  const propType = opts.propType || 'pinecone';
  const baseScale = tree.leafShape.baseScale || 1.0;

  let scale = baseScale * (isKing ? 2.25 : 0.68 + Math.random() * 0.14);
  if (isPinecone) scale = 0.92;
  if (isGolden && !isKing) scale *= 1.08;

  const palette = tree.visual.leafColors || ['#E8C245', '#D4A82A', '#F2D672'];
  const color = isGolden
    ? '#F7C948'
    : pickRandom(palette);

  const isThick = !isPinecone && !isKing && (opts.forceThick || tree.leafShape.defaultTaps > 1);
  const maxTaps = isKing
    ? KING_TAP_FALLBACK
    : isPinecone
      ? 2
      : isThick
        ? Math.max(2, tree.leafShape.defaultTaps || 2)
        : 1;

  const spanX = Math.max(80, bounds.right - bounds.left - 110);
  const spawnX = opts.x !== undefined
    ? clamp(opts.x, bounds.left + 58, bounds.right - 58)
    : bounds.left + 55 + Math.random() * spanX;
  const spawnY = opts.y !== undefined
    ? opts.y
    : bounds.top - 30 - Math.random() * 45;

  const settleY = bounds.top + 85 + Math.random() * Math.max(120, bounds.bottom - bounds.top - 165);
  const hitRadius = isKing ? 156 : Math.max(66, Math.round(74 * Math.max(0.82, scale)));
  const speedMul = Number(opts.speedMul) || 1.0;

  return {
    id: nextEntityId++,
    treeId: tree.id,
    color,
    x: spawnX,
    y: spawnY,
    vx: (Math.random() - 0.5) * 18 * speedMul,
    vy: isKing ? 0 : (62 + Math.random() * 34) * speedMul,
    settleY: isKing ? (bounds.top + bounds.bottom) / 2 : settleY,
    settled: Boolean(isKing),
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: isKing ? 6 : (18 + Math.random() * 14) * speedMul,
    rot: isKing ? 0 : (Math.random() - 0.5) * 0.9,
    vrot: isKing ? 0 : (Math.random() - 0.5) * 0.55,
    scale,
    targetScale: scale,
    popPulse: isKing ? 0.25 : 0.08,
    hitRadius,
    isWet,
    wasWet: isWet,
    isFrosted,
    wasFrosted: isFrosted,
    isGolden,
    isKing,
    isPinecone,
    propType,
    isThick,
    isBonus,
    maxTaps,
    tapsDone: 0,
    crackLevel: 0,
    pileId: 0,
  };
}

function ensureAmbientLeaves(app, box, mode) {
  const bounds = getPlayableBounds(app, box, mode);
  const tree = TREES_BY_ID[session.activeTreeId] || TREES_BY_ID.ginkgo || TREES[0];
  const targetCount = 4;
  while (session.ambientLeaves.length < targetCount) {
    const leaf = createLeafEntity(tree, bounds, {
      y: bounds.top + Math.random() * Math.max(120, (bounds.bottom - bounds.top) * 0.56),
      isWet: false,
      isGolden: false,
    });
    leaf.scale = clamp(leaf.scale * 0.85, 0.52, 0.78);
    leaf.targetScale = leaf.scale;
    leaf.vy = 26 + Math.random() * 18;
    leaf.settleY = bounds.bottom + 80;
    leaf.hitRadius = 64;
    session.ambientLeaves.push(leaf);
  }
}

function spawnWaveLeaf(tree, bounds) {
  const lv = getActiveLevel();
  const climate = getActiveClimate();
  const goldenBonus = climate.goldenChanceBonus || 0;
  const wetBonus = climate.wetChanceBonus || 0;
  const r = Math.random();

  let chosenTree = tree;
  if (lv && lv.altTreeId && TREES_BY_ID[lv.altTreeId] && Math.random() < 0.28) {
    chosenTree = TREES_BY_ID[lv.altTreeId];
  }

  let opts = {
    speedMul: lv ? lv.driftSpeed : 1.0,
    propType: lv ? lv.propType : 'pinecone',
  };

  if (lv) {
    const waveMul = session.wave === 1 ? 0.55 : session.wave === 2 ? 1.0 : 1.15;
    if (session.wave === 2 && session.waveSpawned === 4) {
      opts.isPinecone = true;
    } else if (r < (lv.frostRate || 0) * waveMul) {
      opts.isFrosted = true;
    } else if (r < (lv.frostRate || 0) * waveMul + (lv.wetRate || 0) * waveMul + wetBonus * 0.4) {
      opts.isWet = true;
    } else if (r < (lv.frostRate || 0) * waveMul + (lv.wetRate || 0) * waveMul + wetBonus * 0.4 + (lv.goldenRate || 0) * (session.wave === 3 ? 1.35 : 0.85) + goldenBonus) {
      opts.isGolden = true;
    } else if (Math.random() < (lv.thickRate || 0) * waveMul) {
      opts.forceThick = true;
    }
  } else if (session.wave === 1) {
    // 盲盒自由局第一波：12 片普通枯叶
    opts.isWet = false;
  } else if (session.wave === 2) {
    const existingPinecones = session.leaves.filter((l) => l.isPinecone).length;
    if (session.waveSpawned === 5 || (session.waveSpawned === 13 && existingPinecones < 2)) {
      opts.isPinecone = true;
    } else if (r < 0.24 + wetBonus) {
      opts.isWet = true;
    } else if (r < 0.52) {
      opts.forceThick = true;
    }
  } else {
    if (r < 0.22 + goldenBonus) {
      opts.isGolden = true;
    } else if (r < 0.42 + goldenBonus + Math.max(0, wetBonus * 0.6)) {
      opts.isWet = true;
    } else if (r < 0.64) {
      opts.forceThick = true;
    }
  }

  const leaf = createLeafEntity(chosenTree, bounds, opts);
  session.leaves.push(leaf);
  session.waveSpawned += 1;
}

function spawnKingLeaf(tree, bounds) {
  if (session.kingSpawned) return;
  session.kingSpawned = true;
  const cx = (bounds.left + bounds.right) / 2;
  const cy = (bounds.top + bounds.bottom) / 2 + 12;
  const king = createLeafEntity(tree, bounds, {
    isKing: true,
    isGolden: tree.rarity === 'SSR',
    x: cx,
    y: cy,
  });
  king.settleY = cy;
  king.settled = true;
  king.vx = 0;
  king.vy = 0;
  session.leaves.push(king);
  session.waveTitle = '压轴 · 树王巨叶';
  session.waveBannerTimer = 2.0;
  spawnBubble('树王巨叶降临!', cx, cy - 175, {
    size: 38,
    color: '#FFE994',
    maxLife: 1.5,
    vy: -24,
  });
}

function advanceWaveIfReady() {
  if (session.mode !== 'playing') return;
  const lv = getActiveLevel();
  const spec = getCurrentWaveSpec(session.wave);
  if (!spec) return;

  if (session.waveSpawned < spec.count) return;
  const remainingWaveLeaves = session.leaves.filter((l) => !l.isBonus && !l.isKing).length;

  if (session.wave < 3) {
    if (remainingWaveLeaves === 0 || session.waveCleared >= spec.count) {
      session.wave += 1;
      const nextSpec = getCurrentWaveSpec(session.wave);
      session.waveTitle = nextSpec.title;
      session.waveTotal = nextSpec.count;
      session.waveSpawned = 0;
      session.waveCleared = 0;
      session.waveSpawnTimer = 0.28;
      session.waveBannerTimer = 2.0;
    }
  } else if (remainingWaveLeaves === 0 || session.waveCleared >= spec.count) {
    const needKing = lv ? Boolean(lv.hasKingFinale) : true;
    if (needKing && !session.kingSpawned) {
      const tree = getActiveTree();
      spawnKingLeaf(tree, session.playableBounds);
    } else if (!needKing && session.pendingSettlementTimer <= 0) {
      triggerMicroShake(2.2, 0.24);
      session.pendingSettlementTimer = 0.45;
    }
  }
}

// ---------------- 聚堆检测 ----------------

function detectPiles() {
  const candidates = session.leaves.filter((l) => !l.isWet && !l.isKing && !l.isPinecone);
  for (let i = 0; i < session.leaves.length; i += 1) {
    session.leaves[i].pileId = 0;
  }
  const visited = new Set();
  const piles = [];
  let nextPileId = 1;

  for (let i = 0; i < candidates.length; i += 1) {
    const start = candidates[i];
    if (visited.has(start.id)) continue;
    const queue = [start];
    const cluster = [];
    visited.add(start.id);

    while (queue.length > 0) {
      const cur = queue.shift();
      cluster.push(cur);
      for (let j = 0; j < candidates.length; j += 1) {
        const other = candidates[j];
        if (visited.has(other.id)) continue;
        const dist = Math.hypot(other.x - cur.x, other.y - cur.y);
        if (dist <= 108) {
          visited.add(other.id);
          queue.push(other);
        }
      }
    }

    if (cluster.length >= 2) {
      let sx = 0;
      let sy = 0;
      let maxR = 68;
      for (let k = 0; k < cluster.length; k += 1) {
        cluster[k].pileId = nextPileId;
        sx += cluster[k].x;
        sy += cluster[k].y;
      }
      const cx = sx / cluster.length;
      const cy = sy / cluster.length;
      for (let k = 0; k < cluster.length; k += 1) {
        const d = Math.hypot(cluster[k].x - cx, cluster[k].y - cy) + 46;
        if (d > maxR) maxR = d;
      }
      piles.push({
        id: nextPileId,
        cx,
        cy,
        radius: Math.min(148, maxR),
        leaves: cluster,
      });
      nextPileId += 1;
    }
  }

  session.piles = piles;
}

// ---------------- 计分与结算 ----------------

function computeLeafScore(leaf, tree, mode) {
  let base = 10;
  if (leaf.isPinecone) base = 35;
  else if (leaf.isGolden) base = 80;
  else if (leaf.wasFrosted) base = 35;
  else if (leaf.wasWet) base = 25;
  else if (leaf.isThick) base = 30;

  const mDry = tree.drynessMultiplier || 1.0;
  if (mode !== 'detail') {
    // Feed 模式严格独立单击：无时间间隔连击倍率与 Fever 倍率
    return Math.round(base * mDry);
  }
  const mCombo = clamp(1.0 + Math.max(0, session.comboCount - 1) * COMBO_STEP, 1.0, COMBO_MAX);
  const mFever = session.isFever ? 2.0 : 1.0;
  return Math.round(base * mDry * mCombo * mFever);
}

function advanceComboAndFever(mode) {
  if (mode !== 'detail') return;
  if (session.comboTimer > 0) {
    session.comboCount += 1;
  } else {
    session.comboCount = 1;
  }
  session.comboTimer = COMBO_WINDOW;
  if (session.mode === 'playing') {
    session.roundStats.maxCombo = Math.max(session.roundStats.maxCombo || 0, session.comboCount);
    const milestoneLabels = {
      5: '5 连脆 · 渐入佳境',
      10: '10 连脆 · 咔嚓韵律',
      15: '15 连脆 · 森林交响',
      20: '20 连脆 · 极致解压',
    };
    const mText = milestoneLabels[session.comboCount];
    if (mText) {
      const b = session.playableBounds;
      spawnBubble(mText, (b.left + b.right) * 0.5, b.top + 110, {
        size: 32,
        color: '#FFE680',
        maxLife: 1.1,
        vy: -42,
      });
    }
  }

  if (!session.isFever && session.mode === 'playing') {
    session.feverEnergy = Math.min(100, session.feverEnergy + (session.wave === 3 ? 16 : 9));
    if (session.feverEnergy >= 100) {
      session.isFever = true;
      session.feverTimer = FEVER_DURATION;
      session.feverEnergy = 100;
      session.roundStats.feversTriggered = (session.roundStats.feversTriggered || 0) + 1;
      const bounds = session.playableBounds;
      spawnBubble('极度酥脆 ×2!', (bounds.left + bounds.right) / 2, bounds.top + 88, {
        size: 40,
        color: '#FFE57F',
        maxLife: 1.4,
        vy: -30,
      });
    }
  }
}

function finalizeSettlement(app) {
  const tree = getActiveTree();
  const lv = getActiveLevel();
  const biome = getActiveBiome();
  const stateBefore = app && app.store ? app.store.getState() : { bestScore: 0, unlockedTrees: [] };
  const newBest = session.score > (stateBefore.bestScore || 0);

  let stars = 0;
  let starBreakdown = [];
  let rewardDew = 0;
  let grantedTreeName = '';
  let nextLevelId = null;

  if (lv) {
    const evalRes = evaluateLevelStars(lv, { score: session.score, roundStats: session.roundStats });
    stars = evalRes.stars;
    starBreakdown = evalRes.breakdown;
    rewardDew = lv.rewardDew || 30;
    const nextLv = getNextLevel(lv.id);
    nextLevelId = nextLv ? nextLv.id : null;
    const hadGrant = lv.grantTreeId && Array.isArray(stateBefore.unlockedTrees) && stateBefore.unlockedTrees.includes(lv.grantTreeId);
    if (lv.grantTreeId && !hadGrant && TREES_BY_ID[lv.grantTreeId]) {
      grantedTreeName = TREES_BY_ID[lv.grantTreeId].name;
    }

    if (app && app.store && typeof app.store.recordLevelResult === 'function') {
      app.store.recordLevelResult({
        levelId: lv.id,
        levelIndex: lv.index,
        stars,
        score: session.score,
        leavesCrunched: session.leavesCrunched,
        treeId: tree.id,
        biomeId: lv.biomeId,
        label: lv.shortName || lv.name,
        rewardDew,
        grantTreeId: lv.grantTreeId,
        roundStats: session.roundStats,
      });
    }
  } else {
    rewardDew = 10;
    if (app && app.store && typeof app.store.recordLevelResult === 'function') {
      app.store.recordLevelResult({
        levelId: null,
        levelIndex: 0,
        stars: 1,
        score: session.score,
        leavesCrunched: session.leavesCrunched,
        treeId: tree.id,
        biomeId: biome.id,
        label: `盲盒·${tree.name}`,
        rewardDew,
        grantTreeId: null,
        roundStats: session.roundStats,
      });
    } else if (app && app.store && typeof app.store.recordRound === 'function') {
      app.store.recordRound({
        treeId: tree.id,
        score: session.score,
        leavesCrunched: session.leavesCrunched,
      });
    }
  }

  if (app && app.store && typeof app.store.recordListenCheckIn === 'function') {
    app.store.recordListenCheckIn();
  }
  const newBadges = evaluateAndGrantBadges(app);
  const stateAfter = app && app.store ? app.store.getState() : stateBefore;
  const rankInfo = getGrowthRank(stateAfter);
  const drawInfo = session.lastDraw || {};

  // 庆祝礼花粒子爆发
  const cx = app ? app.W / 2 : 360;
  const cy = app ? app.H * 0.36 : 520;
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    const spd = 110 + Math.random() * 190;
    spawnParticle({
      type: 'spark',
      x: cx,
      y: cy,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 90,
      size: 6 + Math.random() * 3,
      color: i % 3 === 0 ? '#FFE270' : i % 3 === 1 ? '#F7A88C' : '#A8E0A0',
      maxLife: 1.0 + Math.random() * 0.35,
      isGolden: i % 3 === 0,
    });
  }

  session.settlement = {
    score: session.score,
    leavesCrunched: session.leavesCrunched,
    treeId: tree.id,
    treeName: tree.name,
    biomeId: biome.id,
    biomeName: biome.name,
    levelId: lv ? lv.id : null,
    levelName: lv ? `${lv.chapter} · ${lv.name}` : `自由盲盒 · ${tree.name}`,
    nextLevelId,
    stars,
    starBreakdown,
    nextStarHint: lv ? getNextStarGapHint(lv, { score: session.score, leavesCrunched: session.leavesCrunched, roundStats: session.roundStats }) : '',
    roundStats: { ...session.roundStats },
    rewardDew,
    grantedTreeName,
    newBadges,
    rankInfo,
    newBest,
    metaphor: formatHealingMetaphor(session.leavesCrunched, tree.name, session.score),
    trivia: tree.copy.trivia,
    healingQuote: tree.copy.healingQuote,
    isDuplicate: Boolean(drawInfo.isDuplicate),
    dewGained: (drawInfo.dewGained || 0) + rewardDew,
    unlockedCount: Array.isArray(stateAfter.unlockedTrees) ? stateAfter.unlockedTrees.length : 1,
    animTime: 0,
  };

  session.mode = 'settlement';
  session.hold.active = false;
  session.hold.charge = 0;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

function shatterLeaf(leaf, app, mode, opts = {}) {
  const tree = TREES_BY_ID[leaf.treeId] || getActiveTree();
  const storeState = app && app.store ? app.store.getState() : {};
  const useStardust = Boolean(storeState.fxStardust) && (storeState.unlockedTrees?.length || 0) >= 10;

  if (leaf.isPinecone) {
    spawnPineconeBreakFX(leaf.x, leaf.y);
  } else {
    spawnLeafBreakFX(leaf.treeId, leaf.color, leaf.x, leaf.y, leaf.scale, {
      isGolden: leaf.isGolden,
      isKing: leaf.isKing,
      useStardust,
    });
  }

  if (mode === 'detail') {
    advanceComboAndFever(mode);
  }

  let pts = 0;
  if (opts.skipScore) {
    pts = 0;
  } else if (leaf.isKing) {
    const finale = Math.round(180 * (tree.drynessMultiplier || 1.0));
    pts = finale;
    triggerMicroShake(3.0, 0.34);
    if (app && app.audio && typeof app.audio.playKingBurst === 'function') {
      app.audio.playKingBurst();
    }
    spawnShockwave(leaf.x, leaf.y, { startR: 36, maxR: 260, color: '#FFE57F', lineWidth: 6.5, duration: 0.56 });
    spawnShockwave(leaf.x, leaf.y, { startR: 20, maxR: 148, color: '#FFF8D8', lineWidth: 3.5, duration: 0.36 });
    applyShockwaveWind(leaf.x, leaf.y, 340, 210);
    triggerSafeHaptic(app, 'long');
    maybeEmitOnomatopoeia(app, 'burst', leaf.x, leaf.y - 20, true);
    session.kingDefeated = true;
    session.roundStats.kingDefeated = (session.roundStats.kingDefeated || 0) + 1;
    session.pendingSettlementTimer = 0.72;
  } else {
    pts = computeLeafScore(leaf, tree, mode);
    if (leaf.isProp && app && app.audio && typeof app.audio.playPropTrigger === 'function') {
      app.audio.playPropTrigger(leaf.propType || 'pinecone', { isBonus: Boolean(leaf.isBonus) });
    } else if (app && app.audio && typeof app.audio.playLeafCrunch === 'function') {
      app.audio.playLeafCrunch(leaf.treeId, {
        isGolden: leaf.isGolden,
        isKing: false,
        crackLevel: leaf.crackLevel,
        isFever: session.isFever && mode === 'detail',
        comboCount: mode === 'detail' ? session.comboCount : 0,
        drynessMultiplier: tree.drynessMultiplier || 1.0,
        isWet: Boolean(leaf.isWet),
        isFrost: Boolean(leaf.isFrost || leaf.frostState > 0),
        isThick: Boolean(leaf.isThick || (tree.leafShape && tree.leafShape.defaultTaps >= 2)),
      });
    }
    if (leaf.isGolden) {
      spawnShockwave(leaf.x, leaf.y, { startR: 18, maxR: 124, color: '#FFE072', lineWidth: 4, duration: 0.38 });
      applyShockwaveWind(leaf.x, leaf.y, 200, 95);
    } else if (leaf.isFrosted) {
      spawnShockwave(leaf.x, leaf.y, { startR: 16, maxR: 102, color: '#CFEAFF', lineWidth: 3.2, duration: 0.34 });
      applyShockwaveWind(leaf.x, leaf.y, 150, 62);
    }
    triggerSafeHaptic(app, leaf.isGolden ? 'long' : 'short');
    maybeEmitOnomatopoeia(app, leaf.isGolden ? 'burst' : 'crunch', leaf.x, leaf.y, leaf.isGolden);
  }

  if (session.mode === 'playing') {
    session.score += pts;
    if (!opts.skipScore) session.leavesCrunched += 1;
    if (!leaf.isBonus && !leaf.isKing) {
      session.waveCleared += 1;
    }
  } else if (session.mode === 'zen') {
    session.zen.crunched += 1;
  }

  if (pts > 0 && !opts.fromPile) {
    spawnBubble(`+${pts}`, leaf.x + 12, leaf.y - (leaf.isKing ? 68 : 6), {
      size: leaf.isKing ? 44 : leaf.isGolden ? 34 : 28,
      color: leaf.isKing || leaf.isGolden ? '#FFE67A' : '#FFF8E8',
      vy: leaf.isKing ? -52 : -58,
      maxLife: leaf.isKing ? 1.15 : 0.72,
    });
  }

  const idx = session.leaves.indexOf(leaf);
  if (idx >= 0) session.leaves.splice(idx, 1);

  if (session.mode === 'playing' && !opts.deferWaveCheck) {
    advanceWaveIfReady();
  }
}

function burstPile(pile, app) {
  if (!pile || !pile.leaves || pile.leaves.length < 2) return;
  const targets = pile.leaves.slice();
  const count = targets.length;
  for (let i = 0; i < count; i += 1) {
    shatterLeaf(targets[i], app, 'detail', { fromPile: true, deferWaveCheck: true });
  }
  if (session.mode === 'playing') {
    advanceWaveIfReady();
  }
  const pileBonus = 25 * count;
  if (session.mode === 'playing') {
    session.score += pileBonus;
    session.roundStats.pilesBurst = (session.roundStats.pilesBurst || 0) + 1;
  }
  triggerMicroShake(2.8, 0.30);
  spawnShockwave(pile.cx, pile.cy, { startR: 28, maxR: 196, color: '#FFE478', lineWidth: 5.5, duration: 0.48 });
  spawnShockwave(pile.cx, pile.cy, { startR: 16, maxR: 112, color: '#FFF6CE', lineWidth: 3, duration: 0.32 });
  applyShockwaveWind(pile.cx, pile.cy, 280, 155);
  if (app && app.audio && typeof app.audio.playKingBurst === 'function') {
    app.audio.playKingBurst();
  }
  if (app && typeof app.vibrate === 'function') app.vibrate('long');
  maybeEmitOnomatopoeia(app, 'burst', pile.cx, pile.cy - 20, true);
  spawnBubble(`聚堆爆裂 +${pileBonus}`, pile.cx, pile.cy - 64, {
    size: 36,
    color: '#FFE67A',
    maxLife: 1.05,
    vy: -56,
  });
  detectPiles();
}

// ---------------- 核心动作接口 ----------------

export function startBlindBoxDraw(app, useDewGuarantee = false) {
  const storeState = app && app.store ? app.store.getState() : { unlockedTrees: [], totalDraws: 0, pityCounter: 0, dewDrops: 0 };
  const result = drawTreeFromBlindBox(storeState, { useDewGuarantee });

  if (app && app.store && typeof app.store.recordDraw === 'function') {
    app.store.recordDraw({
      treeId: result.treeId,
      isDuplicate: result.isDuplicate,
      dewGained: result.dewGained,
      resetPity: result.resetPity,
      spendDew: result.spendDew,
    });
  }

  session.lastDraw = result;
  session.activeLevelId = null;
  session.activeTreeId = result.treeId;
  session.activeBiomeId = getBiomeForTree(result.treeId).id;
  session.mode = 'opening';
  session.opening = {
    phase: 'shaking',
    elapsed: 0,
    duration: 1.75,
    result,
    rarityColor: RARITY_CONFIG[result.rarity]?.glowColor || '#E6B85C',
    rarityLabel: RARITY_CONFIG[result.rarity]?.label || '特色乔木',
  };
  session.hold.active = false;
  session.hold.charge = 0;

  if (app && app.audio && typeof app.audio.playBoxOpen === 'function') {
    app.audio.playBoxOpen(result.rarity);
  }
  if (app && typeof app.vibrate === 'function') app.vibrate();
  if (app && typeof app.invalidate === 'function') app.invalidate();
  return result;
}

export function redeemDewBlindBox(app) {
  const dew = app && app.store ? app.store.getState().dewDrops : 0;
  if (dew < DEW_GUARANTEE_COST) return null;
  return startBlindBoxDraw(app, true);
}

export function skipOpening(app) {
  if (session.mode !== 'opening') return;
  const targetTreeId = session.opening.result ? session.opening.result.treeId : session.activeTreeId;
  startRound(app, targetTreeId);
}

export function startRound(app, treeId) {
  const lv = getActiveLevel();
  const tree = TREES_BY_ID[treeId] || TREES_BY_ID[session.activeTreeId] || TREES_BY_ID.ginkgo || TREES[0];
  const firstWave = getCurrentWaveSpec(1);
  session.activeTreeId = tree.id;
  session.activeBiomeId = lv ? lv.biomeId : getBiomeForTree(tree.id).id;
  session.mode = 'playing';
  session.lastDraw = null;
  session.leaves = [];
  session.piles = [];
  session.wave = 1;
  session.waveTitle = firstWave.title;
  session.waveTotal = firstWave.count;
  session.waveSpawned = 0;
  session.waveCleared = 0;
  session.waveSpawnTimer = 0.08;
  session.waveBannerTimer = 2.0;
  session.kingSpawned = false;
  session.kingDefeated = false;
  session.canopyShakesLeft = MAX_CANOPY_SHAKES;
  session.score = 0;
  session.leavesCrunched = 0;
  session.comboCount = 0;
  session.comboTimer = 0;
  session.feverEnergy = 0;
  session.feverTimer = 0;
  session.isFever = false;
  session.roundElapsed = 0;
  session.pendingSettlementTimer = 0;
  session.hold.active = false;
  session.hold.charge = 0;
  resetRoundStats();

  if (app && app.store && typeof app.store.ensureStarterTree === 'function') {
    app.store.ensureStarterTree();
  }
  const st = app && app.store ? app.store.getState() : {};
  const climate = getActiveClimate();
  if (app && app.audio && typeof app.audio.startAmbient === 'function') {
    app.audio.startAmbient(climate.id, {
      campfire: Boolean(st.mixCampfire),
      stream: Boolean(st.mixStream),
    });
  }

  // 立即生成最初 2 片落叶，保证首帧饱满无空场
  const bounds = session.playableBounds;
  const firstLeaf = createLeafEntity(tree, bounds, {
    x: (bounds.left + bounds.right) / 2 - 60,
    y: bounds.top + 110,
    speedMul: lv ? lv.driftSpeed : 1.0,
    isFrosted: Boolean(lv && lv.frostRate > 0.2),
  });
  const secondLeaf = createLeafEntity(tree, bounds, {
    x: (bounds.left + bounds.right) / 2 + 78,
    y: bounds.top + 205,
    speedMul: lv ? lv.driftSpeed : 1.0,
    isWet: Boolean(lv && lv.wetRate > 0.25),
  });
  session.leaves.push(firstLeaf, secondLeaf);
  session.waveSpawned = 2;

  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function enterLevelsMode(app) {
  session.mode = 'levels';
  session.hold.active = false;
  session.hold.charge = 0;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function startLevel(app, levelId) {
  const lv = getLevelById(levelId) || LEVELS[0];
  if (!lv) return false;
  const st = app && app.store ? app.store.getState() : { maxUnlockedLevel: 1 };
  const maxUnlocked = Math.max(1, Number(st.maxUnlockedLevel) || 1);
  if (lv.index > maxUnlocked) return false;

  session.activeLevelId = lv.id;
  session.activeBiomeId = lv.biomeId;
  session.climateOverrideId = lv.climateId || null;
  session.climateId = lv.climateId || getTodayClimate().id;
  session.lastDraw = null;
  startRound(app, lv.treeId);
  return true;
}

export function enterAchievementsMode(app) {
  session.galleryTab = 'achievements';
  session.mode = 'achievements';
  session.hold.active = false;
  session.hold.charge = 0;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function setAchievementPage(page) {
  const maxPage = Math.max(0, Math.ceil(ACHIEVEMENTS.length / 6) - 1);
  session.achievementPage = clamp(Math.floor(Number(page) || 0), 0, maxPage);
}

export function openSharePreview(app, cardType = 'settlement') {
  session.shareState = {
    openFrom: session.mode === 'share_preview' ? session.shareState.openFrom : session.mode,
    cardType: cardType === 'achievement' ? 'achievement' : 'settlement',
    exportMessage: '',
    exportTimer: 0,
  };
  session.mode = 'share_preview';
  session.hold.active = false;
  session.hold.charge = 0;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function toggleShareCardType(app) {
  session.shareState.cardType = session.shareState.cardType === 'achievement' ? 'settlement' : 'achievement';
  session.shareState.exportMessage = '';
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function closeSharePreview(app) {
  const target = session.shareState.openFrom || 'stump';
  session.mode = target === 'share_preview' ? 'stump' : target;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function buildSharePayload(app) {
  const st = app && app.store ? app.store.getState() : {};
  const rankInfo = getGrowthRank(st);
  const s = session.settlement || {};
  const tree = TREES_BY_ID[s.treeId] || getActiveTree();
  const biome = getBiomeById(s.biomeId || getActiveBiome().id);
  return {
    cardType: session.shareState.cardType || 'settlement',
    biomeId: biome.id,
    biomeName: biome.name,
    treeId: tree.id,
    levelName: s.levelName || biome.name,
    score: s.score || st.bestScore || 0,
    leavesCrunched: s.leavesCrunched || st.totalLeavesCrunched || 0,
    stars: s.stars || 0,
    metaphor: s.metaphor || formatHealingMetaphor(st.totalLeavesCrunched || 0, tree.name, st.bestScore || 0),
    healingQuote: s.healingQuote || tree.copy.healingQuote,
    roundStats: s.roundStats || {},
    nextStarHint: s.nextStarHint || '',
    rankInfo,
    storeState: st,
    font: app ? app.font : 'sans-serif',
  };
}

export function enterZenMode(app, treeId) {
  if (app && app.store && typeof app.store.ensureStarterTree === 'function') {
    app.store.ensureStarterTree();
  }
  const st = app && app.store ? app.store.getState() : { unlockedTrees: ['ginkgo'] };
  const unlocked = Array.isArray(st.unlockedTrees) && st.unlockedTrees.length > 0 ? st.unlockedTrees : ['ginkgo'];
  const chosenId = (treeId && TREES_BY_ID[treeId])
    ? treeId
    : (st.preferredTreeId && unlocked.includes(st.preferredTreeId) ? st.preferredTreeId : unlocked[0]);

  session.zen.treeId = chosenId;
  session.zen.crunched = 0;
  session.zen.spawnTimer = 0.25;
  session.activeTreeId = chosenId;
  session.mode = 'zen';
  session.leaves = [];
  session.piles = [];
  session.comboCount = 0;
  session.comboTimer = 0;
  session.isFever = false;
  session.feverTimer = 0;
  session.hold.active = false;
  session.hold.charge = 0;

  if (app && app.store && typeof app.store.setPreferredTree === 'function') {
    app.store.setPreferredTree(chosenId);
  }
  if (app && app.store && typeof app.store.recordListenCheckIn === 'function') {
    const checkRes = app.store.recordListenCheckIn();
    if (checkRes && checkRes.checkedIn) {
      const evalCheck = evaluateNewAchievements(checkRes.state || app.store.getState());
      if (evalCheck.newlyUnlocked.length > 0 && typeof app.store.unlockBadges === 'function') {
        app.store.unlockBadges(evalCheck.newlyUnlocked.map((b) => b.id), evalCheck.bonusDew);
      }
    }
  }
  const climate = getActiveClimate();
  if (app && app.audio && typeof app.audio.startAmbient === 'function') {
    app.audio.startAmbient(climate.id, {
      campfire: Boolean(st.mixCampfire),
      stream: Boolean(st.mixStream),
    });
  }

  const tree = TREES_BY_ID[chosenId] || TREES[0];
  const bounds = session.playableBounds;
  for (let i = 0; i < 6; i += 1) {
    const leaf = createLeafEntity(tree, bounds, {
      y: bounds.top + 60 + i * 78,
      isWet: i === 2,
      isGolden: i === 4,
    });
    session.leaves.push(leaf);
  }

  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function switchZenTree(app, delta = 1) {
  const st = app && app.store ? app.store.getState() : { unlockedTrees: ['ginkgo'] };
  const unlocked = Array.isArray(st.unlockedTrees) && st.unlockedTrees.length > 0 ? st.unlockedTrees : ['ginkgo'];
  const curIdx = Math.max(0, unlocked.indexOf(session.zen.treeId));
  const nextIdx = (curIdx + delta + unlocked.length) % unlocked.length;
  enterZenMode(app, unlocked[nextIdx]);
}

export function enterSpecimensMode(app) {
  if (app && app.store && typeof app.store.ensureStarterTree === 'function') {
    app.store.ensureStarterTree();
  }
  session.mode = 'specimens';
  session.hold.active = false;
  session.hold.charge = 0;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function setSpecimenPage(page) {
  session.specimens.page = clamp(Math.floor(Number(page) || 0), 0, session.specimens.totalPages - 1);
}

export function backToStump(app) {
  session.mode = 'stump';
  session.activeLevelId = null;
  session.climateOverrideId = null;
  session.activeBiomeId = getBiomeForTree(session.activeTreeId).id;
  session.leaves = [];
  session.piles = [];
  session.hold.active = false;
  session.hold.charge = 0;
  session.isFever = false;
  session.feverTimer = 0;
  session.pendingSettlementTimer = 0;
  if (app && typeof app.invalidate === 'function') app.invalidate();
}

export function cycleClimate(app) {
  const current = getActiveClimate();
  const idx = DAILY_CLIMATES.findIndex((c) => c.id === current.id);
  const next = DAILY_CLIMATES[(idx + 1) % DAILY_CLIMATES.length];
  session.climateOverrideId = next.id;
  session.climateId = next.id;

  const st = app && app.store ? app.store.getState() : {};
  if (app && app.audio && typeof app.audio.startAmbient === 'function') {
    app.audio.startAmbient(next.id, {
      campfire: Boolean(st.mixCampfire),
      stream: Boolean(st.mixStream),
    });
  }
  const cx = app ? app.W / 2 : 360;
  spawnBubble(`${next.label} · ${next.shortDesc}`, cx, 385, {
    size: 28,
    color: '#FFF6D8',
    maxLife: 1.25,
    vy: -26,
  });
  if (app && typeof app.invalidate === 'function') app.invalidate();
  return next;
}

export function tapSpecimenLeaf(app, treeId, x, y) {
  const tree = TREES_BY_ID[treeId];
  if (!tree) return false;
  session.specimens.selectedTreeId = tree.id;
  session.specimens.lastTapAt = nowMs();
  session.specimens.popMap[tree.id] = 1.0;

  if (app && app.audio && typeof app.audio.playLeafCrunch === 'function') {
    app.audio.playLeafCrunch(tree.id, { isGolden: tree.rarity === 'SSR' });
  }
  if (app && typeof app.vibrate === 'function') app.vibrate();

  spawnLeafBreakFX(tree.id, tree.visual.leafColors[0], x, y, 0.72, {
    isGolden: tree.rarity === 'SSR',
  });
  maybeEmitOnomatopoeia(app, tree.rarity === 'SSR' ? 'burst' : 'crunch', x, y - 16, true);
  if (tree.discoveryTip) {
    spawnBubble(tree.discoveryTip, x, Math.max(120, y - 52), {
      color: '#FFF8E2',
      fontSize: 22,
      maxLife: 1.85,
      vy: -20,
    });
  }
  if (app && typeof app.invalidate === 'function') app.invalidate();
  return true;
}

// ---------------- 主循环更新 ----------------

export function updateSession(dt, app, box, mode = 'feed') {
  const safeDt = clamp(Number(dt) || 0.016, 0, 0.05);
  session.time += safeDt;
  session.lastRenderMode = mode;

  const bounds = getPlayableBounds(app, box, mode);
  getBlindBoxRect(app, box, mode);
  getCanopyRect(app, box, mode);

  // 成就解锁 Toast 与结算星级动画计时
  if (session.achievementToast && session.achievementToast.timer > 0) {
    session.achievementToast.timer = Math.max(0, session.achievementToast.timer - safeDt);
    if (session.achievementToast.timer <= 0) session.achievementToast.badge = null;
  }
  if (session.shareState && session.shareState.exportTimer > 0) {
    session.shareState.exportTimer = Math.max(0, session.shareState.exportTimer - safeDt);
    if (session.shareState.exportTimer <= 0) session.shareState.exportMessage = '';
  }
  if (session.mode === 'settlement' && session.settlement) {
    session.settlement.animTime = (session.settlement.animTime || 0) + safeDt;
  }

  // 镜头微震衰减
  if (session.shakeTimer > 0) {
    session.shakeTimer = Math.max(0, session.shakeTimer - safeDt);
    if (session.shakeTimer <= 0) session.shakeMag = 0;
  }
  if (Array.isArray(session.shockwaves) && session.shockwaves.length > 0) {
    for (let i = session.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = session.shockwaves[i];
      sw.age += safeDt;
      if (sw.age >= sw.duration) {
        session.shockwaves.splice(i, 1);
      }
    }
  }

  // 标本点击回弹动画
  const popKeys = Object.keys(session.specimens.popMap);
  for (let i = 0; i < popKeys.length; i += 1) {
    const k = popKeys[i];
    session.specimens.popMap[k] = Math.max(0, session.specimens.popMap[k] - safeDt * 4.5);
    if (session.specimens.popMap[k] <= 0.01) delete session.specimens.popMap[k];
  }

  // 粒子池物理推进
  let activeParticles = 0;
  for (let i = 0; i < PARTICLE_CAP; i += 1) {
    const p = session.particles[i];
    if (!p.active) continue;
    p.life += safeDt;
    p.age = p.life;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }
    const grav = p.type === 'dew' ? 480 : p.type === 'shard' ? 320 : p.type === 'spark' ? 95 : 42;
    p.vy += grav * safeDt;
    p.x += p.vx * safeDt;
    p.y += p.vy * safeDt;
    p.vx *= 1 - 1.2 * safeDt;
    p.rot += p.vrot * safeDt;
    p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    activeParticles += 1;
  }
  session.activeParticleCount = activeParticles;

  // 拟声/得分气泡推进
  for (let i = 0; i < BUBBLE_CAP; i += 1) {
    const b = session.bubbles[i];
    if (!b.active) continue;
    b.life += safeDt;
    if (b.life >= b.maxLife) {
      b.active = false;
      continue;
    }
    b.y += b.vy * safeDt;
    b.vy *= 1 - 1.8 * safeDt;
  }

  // 树桩首屏飘叶
  if (session.mode === 'stump') {
    ensureAmbientLeaves(app, box, mode);
    for (let i = session.ambientLeaves.length - 1; i >= 0; i -= 1) {
      const l = session.ambientLeaves[i];
      l.popPulse = Math.max(0, l.popPulse - safeDt * 2.5);
      l.y += l.vy * safeDt;
      l.x += Math.sin(session.time * 1.4 + l.swayPhase) * 20 * safeDt;
      l.x = clamp(l.x, bounds.left + 40, bounds.right - 40);
      l.rot += Math.sin(session.time * 1.2 + l.swayPhase) * 0.45 * safeDt;
      if (l.y > bounds.bottom + 40) {
        l.y = bounds.top - 40;
        l.x = bounds.left + 55 + Math.random() * Math.max(100, bounds.right - bounds.left - 110);
      }
    }
    return true;
  }

  // 盲盒开启旋风动画 (<= 1.8s)
  if (session.mode === 'opening') {
    session.opening.elapsed += safeDt;
    if (session.opening.elapsed < 0.68) {
      session.opening.phase = 'shaking';
    } else {
      session.opening.phase = 'reveal';
    }
    if (session.opening.elapsed >= session.opening.duration) {
      skipOpening(app);
    }
    return true;
  }

  // 局内逻辑
  if (session.mode === 'playing') {
    session.roundElapsed += safeDt;
    if (session.waveBannerTimer > 0) {
      session.waveBannerTimer = Math.max(0, session.waveBannerTimer - safeDt);
    }
    if (session.pendingSettlementTimer > 0) {
      session.pendingSettlementTimer -= safeDt;
      if (session.pendingSettlementTimer <= 0) {
        finalizeSettlement(app);
        return true;
      }
    }

    if (mode === 'detail') {
      if (session.comboTimer > 0) {
        session.comboTimer = Math.max(0, session.comboTimer - safeDt);
        if (session.comboTimer === 0) session.comboCount = 0;
      }
      if (session.isFever) {
        session.feverTimer -= safeDt;
        session.feverEnergy = clamp((session.feverTimer / FEVER_DURATION) * 100, 0, 100);
        if (session.feverTimer <= 0) {
          session.isFever = false;
          session.feverTimer = 0;
          session.feverEnergy = 0;
        }
      }
    }

    const spec = getCurrentWaveSpec(session.wave);
    const tree = getActiveTree();
    if (spec && session.waveSpawned < spec.count && !session.kingSpawned) {
      session.waveSpawnTimer -= safeDt;
      const waveCountOnScreen = session.leaves.filter((l) => !l.isBonus && !l.isKing).length;
      if (session.waveSpawnTimer <= 0 && waveCountOnScreen < spec.maxOnScreen) {
        spawnWaveLeaf(tree, bounds);
        session.waveSpawnTimer = spec.spawnGap;
      }
    }
    advanceWaveIfReady();
  }

  // 无尽放空模式持续补叶
  if (session.mode === 'zen') {
    session.zen.spawnTimer -= safeDt;
    if (session.zen.spawnTimer <= 0 && session.leaves.length < 7) {
      const tree = getActiveTree();
      const r = Math.random();
      session.leaves.push(createLeafEntity(tree, bounds, {
        isWet: r < 0.16,
        isGolden: r > 0.88,
      }));
      session.zen.spawnTimer = 0.72;
    }
  }

  // 推进局内 / 无尽模式叶片漂落与聚拢阻尼
  if (session.mode === 'playing' || session.mode === 'zen') {
    for (let i = 0; i < session.leaves.length; i += 1) {
      const l = session.leaves[i];
      l.popPulse = Math.max(0, l.popPulse - safeDt * 3.0);
      if (l.isKing) {
        l.x = (bounds.left + bounds.right) / 2;
        l.y = (bounds.top + bounds.bottom) / 2 + 12 + Math.sin(session.time * 1.8) * 6;
        l.rot = Math.sin(session.time * 0.9) * 0.04;
        continue;
      }

      if (!l.settled) {
        l.y += l.vy * safeDt;
        l.x += (l.vx + Math.sin(session.time * 1.8 + l.swayPhase) * l.swayAmp) * safeDt;
        l.rot += l.vrot * safeDt;
        if (l.y >= l.settleY) {
          l.y = l.settleY;
          l.settled = true;
          l.vy = 0;
        }
      } else {
        l.x += l.vx * safeDt;
        l.y += l.vy * safeDt;
        l.vx *= 1 - 4.2 * safeDt;
        l.vy *= 1 - 4.2 * safeDt;
        l.rot += Math.sin(session.time * 1.2 + l.swayPhase) * 0.08 * safeDt;
      }

      l.x = clamp(l.x, bounds.left + 48, bounds.right - 48);
      l.y = clamp(l.y, bounds.top + 32, bounds.bottom - 42);
    }

    if (mode === 'detail') {
      detectPiles();
    }
  }

  return true;
}

// ---------------- 交互输入处理 ----------------

function findTopLeafAt(list, p, extraRadius = 0) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const l = list[i];
    const dist = Math.hypot(p.x - l.x, p.y - l.y);
    if (dist <= l.hitRadius + extraRadius) {
      return l;
    }
  }
  return null;
}

export function tapAt(p, app, box, mode = 'feed') {
  if (!p) return false;
  const now = nowMs();
  if (now - session.lastTapMs < TAP_THROTTLE_MS) return false;
  session.lastTapMs = now;

  // 盲盒开启中：轻点跳过直达局内
  if (session.mode === 'opening') {
    skipOpening(app);
    return true;
  }

  // 树桩首屏：点盲盒开启抽树；点环境飘叶直接咔嚓！
  if (session.mode === 'stump') {
    const ambLeaf = findTopLeafAt(session.ambientLeaves, p, 8);
    if (ambLeaf) {
      spawnLeafBreakFX(ambLeaf.treeId, ambLeaf.color, ambLeaf.x, ambLeaf.y, ambLeaf.scale, {});
      if (app && app.audio && typeof app.audio.playLeafCrunch === 'function') {
        app.audio.playLeafCrunch(ambLeaf.treeId, {});
      }
      if (app && typeof app.vibrate === 'function') app.vibrate();
      maybeEmitOnomatopoeia(app, 'crunch', ambLeaf.x, ambLeaf.y, true);
      const idx = session.ambientLeaves.indexOf(ambLeaf);
      if (idx >= 0) session.ambientLeaves.splice(idx, 1);
      if (app && typeof app.invalidate === 'function') app.invalidate();
      return true;
    }

    const br = getBlindBoxRect(app, box, mode);
    if (pointInRect(p, br)) {
      startBlindBoxDraw(app, false);
      return true;
    }
    return false;
  }

  // 局内 / 无尽模式：点树梢摇彩蛋 + 点叶子互动
  if (session.mode === 'playing' || session.mode === 'zen') {
    const hitLeaf = findTopLeafAt(session.leaves, p, 8);
    if (hitLeaf) {
      // 露水湿叶反转：第 1 次点抖落水珠变极脆干叶！
      if (hitLeaf.isWet) {
        hitLeaf.isWet = false;
        hitLeaf.popPulse = 0.24;
        if (session.mode === 'playing') session.roundStats.dewDried = (session.roundStats.dewDried || 0) + 1;
        spawnDewDropFX(hitLeaf.x, hitLeaf.y);
        if (app && app.audio && typeof app.audio.playDewPop === 'function') {
          app.audio.playDewPop();
        }
        if (app && typeof app.vibrate === 'function') app.vibrate();
        maybeEmitOnomatopoeia(app, 'dew', hitLeaf.x, hitLeaf.y, true);
        if (app && typeof app.invalidate === 'function') app.invalidate();
        return true;
      }

      // 冰霜落叶反转（黑森林冬夜特色）：第 1 次点击击碎冰霜壳，再点极脆碎裂！
      if (hitLeaf.isFrosted) {
        hitLeaf.isFrosted = false;
        hitLeaf.popPulse = 0.26;
        if (session.mode === 'playing') session.roundStats.frostShattered = (session.roundStats.frostShattered || 0) + 1;
        spawnFrostBreakFX(hitLeaf.x, hitLeaf.y);
        if (app && app.audio && typeof app.audio.playLeafCrunch === 'function') {
          app.audio.playLeafCrunch('cedar', { isGolden: false });
        }
        if (app && typeof app.vibrate === 'function') app.vibrate();
        spawnBubble('碎霜!', hitLeaf.x, hitLeaf.y - 24, {
          size: 30,
          color: '#DCF6FF',
          maxLife: 0.72,
          vy: -60,
        });
        if (app && typeof app.invalidate === 'function') app.invalidate();
        return true;
      }

      // Feed 模式：严格独立单击（厚叶和树王巨叶均单击即碎！）
      if (mode === 'feed') {
        shatterLeaf(hitLeaf, app, 'feed');
        if (app && typeof app.invalidate === 'function') app.invalidate();
        return true;
      }

      // Detail 模式：Fever 一击必碎；厚叶与树王巨叶支持多段撕裂 / 4次点击兜底
      const oneShot = session.isFever && !hitLeaf.isKing;
      if (oneShot || hitLeaf.maxTaps <= 1 || hitLeaf.tapsDone + 1 >= hitLeaf.maxTaps) {
        shatterLeaf(hitLeaf, app, 'detail');
      } else {
        hitLeaf.tapsDone += 1;
        hitLeaf.crackLevel = Math.min(3, hitLeaf.tapsDone);
        hitLeaf.popPulse = 0.22;
        if (app && app.audio && typeof app.audio.playLeafCrunch === 'function') {
          app.audio.playLeafCrunch(hitLeaf.treeId, { crackLevel: hitLeaf.crackLevel });
        }
        if (app && typeof app.vibrate === 'function') app.vibrate();
        maybeEmitOnomatopoeia(app, 'crunch', hitLeaf.x, hitLeaf.y);
        if (hitLeaf.isKing) {
          const left = hitLeaf.maxTaps - hitLeaf.tapsDone;
          spawnBubble(`再按或点 ${left} 次`, hitLeaf.x, hitLeaf.y - 120, {
            size: 30,
            color: '#FFEFA8',
            maxLife: 0.65,
            vy: -24,
          });
        }
      }
      if (app && typeof app.invalidate === 'function') app.invalidate();
      return true;
    }

    // 轻点上方树梢摇落彩蛋叶或松果（每局最多 3 次）
    const canopy = getCanopyRect(app, box, mode);
    if (pointInRect(p, canopy)) {
      if (session.mode === 'zen' || session.canopyShakesLeft > 0) {
        if (session.mode === 'playing') {
          session.canopyShakesLeft -= 1;
          session.roundStats.canopyShakes = (session.roundStats.canopyShakes || 0) + 1;
        }
        const tree = getActiveTree();
        const lv = getActiveLevel();
        const bounds = getPlayableBounds(app, box, mode);
        const bonus = createLeafEntity(tree, bounds, {
          x: p.x + (Math.random() - 0.5) * 32,
          y: bounds.top - 10,
          isPinecone: Math.random() < 0.55,
          propType: lv ? lv.propType : 'pinecone',
          isGolden: Math.random() < 0.22,
          isBonus: true,
        });
        session.leaves.push(bonus);
        if (app && app.audio && typeof app.audio.playBranchShake === 'function') {
          app.audio.playBranchShake();
        }
        maybeEmitOnomatopoeia(app, 'sweep', p.x, bounds.top + 36, true);
        if (app && typeof app.invalidate === 'function') app.invalidate();
        return true;
      }
    }
  }

  return false;
}

export function swipeMove(p, prevP, dx, dy, app, box) {
  if (!p || (session.mode !== 'playing' && session.mode !== 'zen')) return false;
  const bounds = getPlayableBounds(app, box, 'detail');
  let movedAny = false;
  const pushDir = dx >= 0 ? 1 : -1;

  for (let i = 0; i < session.leaves.length; i += 1) {
    const l = session.leaves[i];
    if (l.isKing) continue;
    const dist = Math.hypot(l.x - p.x, l.y - p.y);
    if (dist <= 135) {
      l.settled = true;
      l.vy = 0;
      // 柔和聚拢到指尖滑动中心并带一点水平拨动速度
      l.x = clamp(l.x + (p.x - l.x) * 0.24 + pushDir * 10, bounds.left + 48, bounds.right - 48);
      l.y = clamp(l.y + (p.y - l.y) * 0.14, bounds.top + 32, bounds.bottom - 42);
      l.vx = clamp(l.vx + dx * 2.2, -160, 160);
      l.rot += pushDir * 0.08;
      movedAny = true;
    }
  }

  if (movedAny) {
    detectPiles();
    const t = nowMs();
    if (t - session.lastSweepSfxMs > 180) {
      session.lastSweepSfxMs = t;
      spawnParticle({
        type: 'dust',
        x: p.x,
        y: p.y + (Math.random() - 0.5) * 20,
        vx: pushDir * 60,
        vy: -25,
        size: 4.5,
        color: '#EBD9B2',
        maxLife: 0.48,
      });
      if (app && app.audio && typeof app.audio.playSweepRustle === 'function') {
        app.audio.playSweepRustle();
      }
      maybeEmitOnomatopoeia(app, 'sweep', p.x, p.y - 24);
    }
    if (app && typeof app.invalidate === 'function') app.invalidate();
  }
  return movedAny;
}

export function startHold(p, app) {
  if (!p || (session.mode !== 'playing' && session.mode !== 'zen')) return false;

  // 优先检测压轴树王巨叶
  const king = session.leaves.find((l) => l.isKing);
  if (king && Math.hypot(p.x - king.x, p.y - king.y) <= king.hitRadius + 24) {
    session.hold = {
      active: true,
      pointerId: null,
      x: p.x,
      y: p.y,
      charge: 0,
      targetType: 'king',
      targetId: king.id,
      creakAccum: 0,
    };
    if (app && app.audio && typeof app.audio.playHoldCreak === 'function') {
      app.audio.playHoldCreak();
    }
    return true;
  }

  // 再检测聚拢叶堆
  for (let i = 0; i < session.piles.length; i += 1) {
    const pile = session.piles[i];
    if (Math.hypot(p.x - pile.cx, p.y - pile.cy) <= pile.radius + 26) {
      session.hold = {
        active: true,
        pointerId: null,
        x: p.x,
        y: p.y,
        charge: 0,
        targetType: 'pile',
        targetId: pile.id,
        creakAccum: 0,
      };
      if (app && app.audio && typeof app.audio.playHoldCreak === 'function') {
        app.audio.playHoldCreak();
      }
      return true;
    }
  }

  return false;
}

export function updateHold(dt, p, app) {
  if (!session.hold.active) return false;
  const safeDt = clamp(Number(dt) || 0.016, 0, 0.05);
  if (p) {
    session.hold.x = p.x;
    session.hold.y = p.y;
  }
  session.hold.charge = Math.min(1, session.hold.charge + safeDt / HOLD_DURATION);
  session.hold.creakAccum += safeDt;
  if (session.hold.creakAccum >= 0.22) {
    session.hold.creakAccum = 0;
    if (app && app.audio && typeof app.audio.playHoldCreak === 'function') {
      app.audio.playHoldCreak();
    }
  }

  if (session.hold.charge >= 1) {
    const type = session.hold.targetType;
    const targetId = session.hold.targetId;
    session.hold.active = false;
    session.hold.charge = 0;
    session.hold.targetType = null;
    session.hold.targetId = null;

    if (type === 'king') {
      const king = session.leaves.find((l) => l.id === targetId || l.isKing);
      if (king) shatterLeaf(king, app, 'detail');
    } else if (type === 'pile') {
      const pile = session.piles.find((pl) => pl.id === targetId);
      if (pile) burstPile(pile, app);
    }
    if (app && typeof app.invalidate === 'function') app.invalidate();
    return true;
  }
  return false;
}

export function endHold(app) {
  if (!session.hold.active) return;
  // 若松手前蓄力已超过 82%，顺势释放爆裂提升爽感！
  if (session.hold.charge >= 0.82) {
    const type = session.hold.targetType;
    const targetId = session.hold.targetId;
    session.hold.active = false;
    session.hold.charge = 0;
    session.hold.targetType = null;
    session.hold.targetId = null;
    if (type === 'king') {
      const king = session.leaves.find((l) => l.id === targetId || l.isKing);
      if (king) shatterLeaf(king, app, 'detail');
    } else if (type === 'pile') {
      const pile = session.piles.find((pl) => pl.id === targetId);
      if (pile) burstPile(pile, app);
    }
    if (app && typeof app.invalidate === 'function') app.invalidate();
    return;
  }
  session.hold.active = false;
  session.hold.charge = 0;
  session.hold.targetType = null;
  session.hold.targetId = null;
}

// ---------------- 世界层渲染 ----------------

export function computePileHintPosition(pile, app, leaves = [], pillW = 148, pillH = 38) {
  const safeW = app && Number.isFinite(app.W) ? app.W : 720;
  const safeTop = app && app.safe && Number.isFinite(app.safe.top) ? app.safe.top : 88;
  const safeBottom = app && app.safe && Number.isFinite(app.safe.bottom) ? app.safe.bottom : 1460;
  const minX = 24;
  const maxX = Math.max(minX, safeW - pillW - 24);
  const candidates = [
    { x: pile.cx - pillW / 2, y: pile.cy - pile.radius - pillH - 18 },
    { x: pile.cx - pillW / 2, y: pile.cy + pile.radius + 22 },
    { x: pile.cx + pile.radius + 14, y: pile.cy - pillH / 2 },
    { x: pile.cx - pile.radius - pillW - 14, y: pile.cy - pillH / 2 },
  ];

  const overlapScore = (cx, cy) => {
    let score = 0;
    if (Array.isArray(leaves)) {
      for (let i = 0; i < leaves.length; i += 1) {
        const lf = leaves[i];
        if (!lf || lf.shattered) continue;
        const r = (lf.hitRadius || 48) * 0.85;
        const nx = Math.max(cx, Math.min(lf.x, cx + pillW));
        const ny = Math.max(cy, Math.min(lf.y, cy + pillH));
        const dx = lf.x - nx;
        const dy = lf.y - ny;
        if (dx * dx + dy * dy < r * r) score += 1;
      }
    }
    return score;
  };

  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < candidates.length; i += 1) {
    const cx = clamp(candidates[i].x, minX, maxX);
    const cy = clamp(candidates[i].y, safeTop + 12, safeBottom - pillH - 12);
    const s = overlapScore(cx, cy) + i * 0.01;
    if (s < bestScore) {
      bestScore = s;
      best = { x: cx, y: cy };
    }
  }
  return best || { x: clamp(pile.cx - pillW / 2, minX, maxX), y: clamp(pile.cy - pile.radius - pillH - 18, safeTop + 12, safeBottom - pillH - 12) };
}

export function computeLeafTumbleScale(leaf, time = 0) {
  if (!leaf || leaf.isKing || leaf.isPile) return 1;
  const phase = (leaf.swayPhase || 0) + time * (1.35 + (leaf.swayFreq || 1.2) * 0.45);
  // 轻度 3D 翻滚 foreshortening：保持 [0.68, 1.0]，不缩小命中判定半径
  return clamp(0.68 + 0.32 * Math.abs(Math.cos(phase)), 0.68, 1.0);
}

function drawPileRing(ctx, app, pile, charge) {
  const pulse = 0.5 + 0.5 * Math.sin(session.time * 4.2);
  ctx.save();
  ctx.strokeStyle = charge > 0
    ? `rgba(255, 232, 128, ${0.75 + charge * 0.25})`
    : `rgba(255, 226, 148, ${0.42 + pulse * 0.26})`;
  ctx.lineWidth = charge > 0 ? 5 : 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(pile.cx, pile.cy, pile.radius * (1 - charge * 0.16), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 蓄力圆弧
  if (charge > 0.02) {
    ctx.strokeStyle = '#FFE880';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(pile.cx, pile.cy, pile.radius * 0.86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
    ctx.stroke();
  }

  // 柔和标签（智能避让：置于聚堆外缘上方，避开重叠叶片与屏幕边界）
  const font = app ? app.font : 'sans-serif';
  const pillW = 148;
  const pillH = 38;
  const hintPos = computePileHintPosition(pile, app, session.leaves, pillW, pillH);
  const px = hintPos.x;
  const py = hintPos.y;
  ctx.fillStyle = 'rgba(56, 38, 20, 0.80)';
  ctx.beginPath();
  ctx.moveTo(px + 19, py);
  ctx.lineTo(px + pillW - 19, py);
  ctx.quadraticCurveTo(px + pillW, py, px + pillW, py + 19);
  ctx.quadraticCurveTo(px + pillW, py + pillH, px + pillW - 19, py + pillH);
  ctx.lineTo(px + 19, py + pillH);
  ctx.quadraticCurveTo(px, py + pillH, px, py + 19);
  ctx.quadraticCurveTo(px, py, px + 19, py);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFF3C6';
  ctx.font = `bold 24px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('长按捏爆', px + pillW / 2, py + pillH / 2 + 1);
  ctx.restore();
}

export function renderSessionWorld(ctx, app) {
  if (!ctx || !app) return;
  const shakeX = session.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * session.shakeMag : 0;
  const shakeY = session.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * session.shakeMag : 0;

  ctx.save();
  if (shakeX !== 0 || shakeY !== 0) {
    ctx.translate(shakeX, shakeY);
  }

  // 1. 树桩首屏 / 开启中：盲盒 + 环境飘叶
  if (session.mode === 'stump') {
    const br = session.boxRect;
    forestBackdrop.drawBlindBox(ctx, br.cx, br.cy, br.scale || 1.05, {
      phase: 'idle',
      progress: 0,
      rarityColor: '#E6B85C',
      pulseTime: session.time,
    });
    for (let i = 0; i < session.ambientLeaves.length; i += 1) {
      const l = session.ambientLeaves[i];
      leafRenderer.drawLeaf(
        ctx,
        l.treeId,
        l.color,
        l.x,
        l.y,
        l.scale * (1 + l.popPulse * 0.16),
        l.rot,
        0,
        false,
        { pulseTime: session.time, shadowAlpha: 0.18 }
      );
    }
  } else if (session.mode === 'opening') {
    const br = session.boxRect;
    const rawP = clamp(session.opening.elapsed / Math.max(0.01, session.opening.duration), 0, 1);
    const phaseProgress = session.opening.phase === 'shaking'
      ? clamp(session.opening.elapsed / 0.68, 0, 1)
      : clamp((session.opening.elapsed - 0.68) / Math.max(0.01, session.opening.duration - 0.68), 0, 1);
    forestBackdrop.drawBlindBox(ctx, br.cx, br.cy, br.scale || 1.05, {
      phase: session.opening.phase,
      progress: phaseProgress,
      rarityColor: session.opening.rarityColor || '#E6B85C',
      rarityLabel: session.opening.rarityLabel || '',
      pulseTime: session.time + rawP * 0.5,
    });
  }

  // 2. 聚拢叶堆光环（仅详情页）
  if ((session.mode === 'playing' || session.mode === 'zen') && session.lastRenderMode === 'detail') {
    for (let i = 0; i < session.piles.length; i += 1) {
      const pile = session.piles[i];
      const charge = session.hold.active && session.hold.targetType === 'pile' && session.hold.targetId === pile.id
        ? session.hold.charge
        : 0;
      drawPileRing(ctx, app, pile, charge);
    }
  }

  // 3. 局内 / 无尽模式落叶与树王巨叶
  if (session.mode === 'playing' || session.mode === 'zen') {
    for (let i = 0; i < session.leaves.length; i += 1) {
      const l = session.leaves[i];
      const isHoldKing = l.isKing && session.hold.active && session.hold.targetType === 'king';
      const charge = isHoldKing ? session.hold.charge : 0;
      const drawScale = l.scale * (1 + l.popPulse * 0.18);

      if (l.isPinecone) {
        leafRenderer.drawProp(ctx, l.propType || 'pinecone', l.x, l.y, drawScale, l.rot, {
          frosted: l.propType === 'frost_pinecone',
          holdCharge: charge,
          pulseTime: session.time,
        });
      } else {
        leafRenderer.drawLeaf(
          ctx,
          l.treeId,
          l.color,
          l.x,
          l.y,
          drawScale,
          l.rot,
          l.crackLevel,
          l.isWet,
          {
            isGolden: l.isGolden,
            isFrosted: l.isFrosted,
            isFever: session.isFever && session.lastRenderMode === 'detail',
            isKing: l.isKing,
            holdCharge: charge,
            pulseTime: session.time,
            tiltY: computeLeafTumbleScale(l, session.time),
          }
        );
      }

      // 树王巨叶蓄力环提示
      if (l.isKing && session.lastRenderMode === 'detail') {
        if (charge > 0.02) {
          ctx.save();
          ctx.strokeStyle = '#FFF0A0';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(l.x, l.y, l.hitRadius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = '#FFF8DC';
        ctx.strokeStyle = 'rgba(84, 52, 18, 0.78)';
        ctx.lineWidth = 5;
        ctx.font = `bold 30px ${app.font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hint = `长按 ${HOLD_DURATION} 秒爆裂`;
        ctx.strokeText(hint, l.x, l.y + l.hitRadius + 38);
        ctx.fillText(hint, l.x, l.y + l.hitRadius + 38);
        ctx.restore();
      }
    }
  }

  // 3.5. 高光冲击波涟漪环（金叶/霜叶/聚堆/树王专属，零 shadowBlur）
  if (Array.isArray(session.shockwaves) && session.shockwaves.length > 0) {
    for (let i = 0; i < session.shockwaves.length; i += 1) {
      const sw = session.shockwaves[i];
      const u = clamp(sw.age / sw.duration, 0, 1);
      const easeOut = 1 - Math.pow(1 - u, 3);
      const r = sw.startR + (sw.maxR - sw.startR) * easeOut;
      const alpha = (1 - u) * 0.72;
      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - u * 0.65));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. 粒子池绘制（碎屑、水滴、微尘、鎏金星芒）
  for (let i = 0; i < PARTICLE_CAP; i += 1) {
    const p = session.particles[i];
    if (!p.active || p.alpha <= 0.01) continue;
    if (p.type === 'shard' && p.shardPath) {
      leafRenderer.drawShard(ctx, p.shardPath, p.color, p.x, p.y, p.scale, p.rot, p.alpha, p.isGolden);
    } else if (p.type === 'dew') {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, Math.max(1.5, p.size * 0.3), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 5. 拟声词 / 解压值气泡
  for (let i = 0; i < BUBBLE_CAP; i += 1) {
    const b = session.bubbles[i];
    if (!b.active) continue;
    const progress = b.life / b.maxLife;
    const alpha = clamp(progress < 0.7 ? 1 : (1 - progress) / 0.3, 0, 1);
    const popScale = progress < 0.14 ? 0.7 + (progress / 0.14) * 0.38 : 1.0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    ctx.scale(popScale, popScale);
    ctx.font = `bold ${Math.round(b.size)}px ${app.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = b.stroke;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeText(b.text, 0, 0);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
