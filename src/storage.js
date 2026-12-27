import { createCloudProgress } from '../cloud-progress.js';

const LOCAL_STORAGE_KEY = 'kacha_forest_save_v1';
const SETTING_KEYS = ['muted', 'mixCampfire', 'mixStream', 'fxStardust'];
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_LEVELS = 6;
const MAX_HISTORY_ITEMS = 8;
const MAX_CHECKIN_DAYS = 14;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateKey(val) {
  return typeof val === 'string' && DATE_KEY_RE.test(val);
}

export function formatLocalDateKey(input = Date.now()) {
  if (typeof input === 'string' && DATE_KEY_RE.test(input.trim())) {
    return input.trim();
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diffCalendarDays(prevKey, nextKey) {
  if (!isValidDateKey(prevKey) || !isValidDateKey(nextKey)) return null;
  const [y1, m1, d1] = prevKey.split('-').map(Number);
  const [y2, m2, d2] = nextKey.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86400000);
}

function isSafeRecordKey(key) {
  return typeof key === 'string' && key.trim().length > 0 && !FORBIDDEN_KEYS.has(key.trim());
}

function createDefaultStats() {
  return {
    dewDried: 0,
    pilesBurst: 0,
    feversTriggered: 0,
    canopyShakes: 0,
    frostShattered: 0,
    roundsCompleted: 0,
    kingDefeated: 0,
  };
}

function createDefaultState() {
  return {
    unlockedTrees: [],
    treeCounts: {},
    totalDraws: 0,
    pityCounter: 0,
    dewDrops: 0,
    bestScore: 0,
    totalLeavesCrunched: 0,
    muted: false,
    mixCampfire: false,
    mixStream: false,
    fxStardust: false,
    preferredTreeId: 'ginkgo',
    levelStars: {},
    maxUnlockedLevel: 1,
    unlockedBadges: [],
    stats: createDefaultStats(),
    growthHistory: [],
    listenStreak: 0,
    longestListenStreak: 0,
    lastListenDate: '',
    checkInHistory: [],
  };
}

function toSafeInt(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.floor(num);
}

function cloneState(state) {
  return {
    unlockedTrees: state.unlockedTrees.slice(),
    treeCounts: { ...state.treeCounts },
    totalDraws: state.totalDraws,
    pityCounter: state.pityCounter,
    dewDrops: state.dewDrops,
    bestScore: state.bestScore,
    totalLeavesCrunched: state.totalLeavesCrunched,
    muted: Boolean(state.muted),
    mixCampfire: Boolean(state.mixCampfire),
    mixStream: Boolean(state.mixStream),
    fxStardust: Boolean(state.fxStardust),
    preferredTreeId: state.preferredTreeId || 'ginkgo',
    levelStars: { ...(state.levelStars || {}) },
    maxUnlockedLevel: Math.max(1, Math.min(6, toSafeInt(state.maxUnlockedLevel, 1))),
    unlockedBadges: Array.isArray(state.unlockedBadges) ? state.unlockedBadges.slice() : [],
    stats: { ...createDefaultStats(), ...(state.stats || {}) },
    growthHistory: Array.isArray(state.growthHistory) ? state.growthHistory.slice(0, 8) : [],
    listenStreak: toSafeInt(state.listenStreak, 0),
    longestListenStreak: toSafeInt(state.longestListenStreak, 0),
    lastListenDate: isValidDateKey(state.lastListenDate) ? state.lastListenDate : '',
    checkInHistory: Array.isArray(state.checkInHistory) ? state.checkInHistory.slice(0, MAX_CHECKIN_DAYS) : [],
  };
}

function normalizeRecord(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  if (Array.isArray(raw.unlockedTrees)) {
    const seen = new Set();
    for (let i = 0; i < raw.unlockedTrees.length; i += 1) {
      const rawId = raw.unlockedTrees[i];
      if (!isSafeRecordKey(rawId)) continue;
      const id = rawId.trim();
      if (!seen.has(id)) {
        seen.add(id);
        base.unlockedTrees.push(id);
      }
    }
  }

  if (raw.treeCounts && typeof raw.treeCounts === 'object') {
    const keys = Object.keys(raw.treeCounts);
    for (let i = 0; i < keys.length; i += 1) {
      const rawId = keys[i];
      if (!isSafeRecordKey(rawId)) continue;
      const id = rawId.trim();
      const count = toSafeInt(raw.treeCounts[rawId], 0);
      if (count > 0) base.treeCounts[id] = count;
    }
  }

  base.totalDraws = toSafeInt(raw.totalDraws, 0);
  base.pityCounter = toSafeInt(raw.pityCounter, 0);
  base.dewDrops = toSafeInt(raw.dewDrops, 0);
  base.bestScore = toSafeInt(raw.bestScore, 0);
  base.totalLeavesCrunched = toSafeInt(raw.totalLeavesCrunched, 0);

  for (let i = 0; i < SETTING_KEYS.length; i += 1) {
    const key = SETTING_KEYS[i];
    if (typeof raw[key] === 'boolean') base[key] = raw[key];
  }

  if (typeof raw.preferredTreeId === 'string' && raw.preferredTreeId.trim()) {
    base.preferredTreeId = raw.preferredTreeId.trim();
  }

  if (raw.levelStars && typeof raw.levelStars === 'object') {
    const keys = Object.keys(raw.levelStars);
    for (let i = 0; i < keys.length; i += 1) {
      const rawId = keys[i];
      if (!isSafeRecordKey(rawId)) continue;
      const id = rawId.trim();
      const s = Math.min(3, toSafeInt(raw.levelStars[rawId], 0));
      if (s > 0) base.levelStars[id] = s;
    }
  }
  base.maxUnlockedLevel = Math.max(1, Math.min(MAX_LEVELS, toSafeInt(raw.maxUnlockedLevel, 1)));

  if (Array.isArray(raw.unlockedBadges)) {
    const seenB = new Set();
    for (let i = 0; i < raw.unlockedBadges.length; i += 1) {
      const rawId = raw.unlockedBadges[i];
      if (!isSafeRecordKey(rawId)) continue;
      const id = rawId.trim();
      if (!seenB.has(id)) {
        seenB.add(id);
        base.unlockedBadges.push(id);
      }
    }
  }

  if (raw.stats && typeof raw.stats === 'object') {
    const skeys = Object.keys(base.stats);
    for (let i = 0; i < skeys.length; i += 1) {
      const k = skeys[i];
      base.stats[k] = toSafeInt(raw.stats[k], 0);
    }
  }

  if (Array.isArray(raw.growthHistory)) {
    base.growthHistory = raw.growthHistory
      .filter((it) => it && typeof it === 'object' && typeof it.label === 'string')
      .slice(0, 8)
      .map((it) => ({
        ts: toSafeInt(it.ts, 0),
        label: String(it.label).slice(0, 20),
        biomeId: typeof it.biomeId === 'string' ? it.biomeId : 'jiangnan_grove',
        treeId: typeof it.treeId === 'string' ? it.treeId : 'ginkgo',
        score: toSafeInt(it.score, 0),
        stars: Math.min(3, toSafeInt(it.stars, 0)),
        leaves: toSafeInt(it.leaves, 0),
      }));
  }

  base.listenStreak = toSafeInt(raw.listenStreak, 0);
  base.longestListenStreak = Math.max(base.listenStreak, toSafeInt(raw.longestListenStreak, 0));
  base.lastListenDate = isValidDateKey(raw.lastListenDate) ? raw.lastListenDate : '';
  if (Array.isArray(raw.checkInHistory)) {
    const seenDates = new Set();
    const cleaned = [];
    for (let i = 0; i < raw.checkInHistory.length; i += 1) {
      const k = raw.checkInHistory[i];
      if (!isValidDateKey(k) || !isSafeRecordKey(k) || seenDates.has(k)) continue;
      seenDates.add(k);
      cleaned.push(k);
    }
    cleaned.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
    base.checkInHistory = cleaned.slice(0, MAX_CHECKIN_DAYS);
  }

  return base;
}

function readLocalSnapshot() {
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return null;
    const text = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function writeLocalSnapshot(snapshot) {
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return false;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

function canUseCloudArchive() {
  return typeof dy !== 'undefined' && dy !== null && typeof dy.loadArchive === 'function' && typeof dy.saveArchive === 'function';
}

export function createKachaStore(onRestore) {
  const memoryFallback = createDefaultState();
  let state = memoryFallback;
  let localHydrated = false;
  let cloudStarted = false;
  const touchedSettings = new Set();
  let touchedPreferredTree = false;
  const listeners = new Set();

  if (typeof onRestore === 'function') listeners.add(onRestore);

  function notify() {
    const snap = cloneState(state);
    listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch (err) {
        console.warn('[storage] listener error', err);
      }
    });
  }

  function mergeUnionMax(incomingRaw, fromCloud) {
    const incoming = normalizeRecord(incomingRaw);
    const seen = new Set(state.unlockedTrees);
    for (let i = 0; i < incoming.unlockedTrees.length; i += 1) {
      const id = incoming.unlockedTrees[i];
      if (!seen.has(id)) {
        seen.add(id);
        state.unlockedTrees.push(id);
      }
    }

    const countKeys = Object.keys(incoming.treeCounts);
    for (let i = 0; i < countKeys.length; i += 1) {
      const id = countKeys[i];
      const nextCount = incoming.treeCounts[id];
      const curCount = toSafeInt(state.treeCounts[id], 0);
      if (nextCount > curCount) state.treeCounts[id] = nextCount;
    }

    const prevDraws = state.totalDraws;
    state.totalDraws = Math.max(state.totalDraws, incoming.totalDraws);
    if (incoming.totalDraws > prevDraws) {
      state.pityCounter = incoming.pityCounter;
    } else if (incoming.totalDraws === prevDraws) {
      state.pityCounter = Math.max(state.pityCounter, incoming.pityCounter);
    }

    if (incoming.totalDraws > prevDraws || (incoming.totalDraws === prevDraws && incoming.dewDrops > state.dewDrops && !fromCloud)) {
      state.dewDrops = incoming.dewDrops;
    } else if (fromCloud && prevDraws === 0 && state.totalDraws === 0) {
      state.dewDrops = Math.max(state.dewDrops, incoming.dewDrops);
    } else if (incoming.totalDraws === prevDraws && !touchedPreferredTree && incoming.dewDrops > state.dewDrops) {
      state.dewDrops = incoming.dewDrops;
    }
    state.bestScore = Math.max(state.bestScore, incoming.bestScore);
    state.totalLeavesCrunched = Math.max(state.totalLeavesCrunched, incoming.totalLeavesCrunched);

    for (let i = 0; i < SETTING_KEYS.length; i += 1) {
      const key = SETTING_KEYS[i];
      if (!touchedSettings.has(key) && (!fromCloud || typeof incomingRaw?.[key] === 'boolean')) {
        state[key] = Boolean(incoming[key]);
      }
    }

    if (!touchedPreferredTree && typeof incomingRaw?.preferredTreeId === 'string' && incomingRaw.preferredTreeId.trim()) {
      state.preferredTreeId = incoming.preferredTreeId;
    }

    const lsKeys = Object.keys(incoming.levelStars);
    for (let i = 0; i < lsKeys.length; i += 1) {
      const id = lsKeys[i];
      state.levelStars[id] = Math.max(toSafeInt(state.levelStars[id], 0), incoming.levelStars[id]);
    }
    state.maxUnlockedLevel = Math.max(state.maxUnlockedLevel, incoming.maxUnlockedLevel);

    const seenB = new Set(state.unlockedBadges);
    for (let i = 0; i < incoming.unlockedBadges.length; i += 1) {
      const id = incoming.unlockedBadges[i];
      if (!seenB.has(id)) {
        seenB.add(id);
        state.unlockedBadges.push(id);
      }
    }

    const stKeys = Object.keys(createDefaultStats());
    for (let i = 0; i < stKeys.length; i += 1) {
      const k = stKeys[i];
      state.stats[k] = Math.max(toSafeInt(state.stats[k], 0), toSafeInt(incoming.stats[k], 0));
    }

    if (Array.isArray(incoming.growthHistory) && incoming.growthHistory.length > 0) {
      const merged = [];
      const seenKeys = new Set();
      const combined = [...state.growthHistory, ...incoming.growthHistory];
      for (let i = 0; i < combined.length; i += 1) {
        const it = combined[i];
        if (!it || typeof it !== 'object') continue;
        const dedupeKey = `${it.ts}|${it.label}|${it.score}`;
        if (!seenKeys.has(dedupeKey)) {
          seenKeys.add(dedupeKey);
          merged.push(it);
        }
      }
      merged.sort((a, b) => toSafeInt(b.ts, 0) - toSafeInt(a.ts, 0));
      state.growthHistory = merged.slice(0, MAX_HISTORY_ITEMS);
    }

    state.longestListenStreak = Math.max(
      toSafeInt(state.longestListenStreak, 0),
      toSafeInt(incoming.longestListenStreak, 0)
    );
    if (isValidDateKey(incoming.lastListenDate)) {
      if (!isValidDateKey(state.lastListenDate) || incoming.lastListenDate > state.lastListenDate) {
        state.lastListenDate = incoming.lastListenDate;
        state.listenStreak = toSafeInt(incoming.listenStreak, 0);
      } else if (incoming.lastListenDate === state.lastListenDate) {
        state.listenStreak = Math.max(toSafeInt(state.listenStreak, 0), toSafeInt(incoming.listenStreak, 0));
      }
    }
    state.longestListenStreak = Math.max(state.longestListenStreak, state.listenStreak);
    if (Array.isArray(incoming.checkInHistory) && incoming.checkInHistory.length > 0) {
      const seenDates = new Set(Array.isArray(state.checkInHistory) ? state.checkInHistory : []);
      for (let i = 0; i < incoming.checkInHistory.length; i += 1) {
        const dKey = incoming.checkInHistory[i];
        if (isValidDateKey(dKey)) seenDates.add(dKey);
      }
      state.checkInHistory = Array.from(seenDates)
        .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
        .slice(0, MAX_CHECKIN_DAYS);
    }
  }

  function hydrateLocal() {
    if (localHydrated) return;
    localHydrated = true;
    const saved = readLocalSnapshot();
    if (saved) {
      mergeUnionMax(saved, false);
    }
  }

  const cloud = createCloudProgress(
    () => cloneState(state),
    (record) => {
      if (!record || typeof record !== 'object') throw new Error('无效的咔嚓森林存档');
      mergeUnionMax(record, true);
      writeLocalSnapshot(cloneState(state));
      notify();
    }
  );

  // Hydrate local snapshot immediately so initial audio mute & tree state are ready before first frame.
  hydrateLocal();

  function changed() {
    writeLocalSnapshot(cloneState(state));
    if (canUseCloudArchive()) {
      cloud.changed();
    }
    notify();
  }

  function start() {
    hydrateLocal();
    if (canUseCloudArchive() && !cloudStarted) {
      cloudStarted = true;
      return cloud.start();
    }
    return Promise.resolve();
  }

  function getState() {
    return cloneState(state);
  }

  function ensureStarterTree() {
    if (state.unlockedTrees.length === 0) {
      state.unlockedTrees.push('ginkgo');
      state.treeCounts.ginkgo = Math.max(1, toSafeInt(state.treeCounts.ginkgo, 0));
      if (!state.preferredTreeId) state.preferredTreeId = 'ginkgo';
      changed();
    }
    return cloneState(state);
  }

  function recordDraw({ treeId, isDuplicate = false, dewGained = 0, resetPity = false, spendDew = 0 } = {}) {
    const cleanSpend = toSafeInt(spendDew, 0);
    const cleanGain = toSafeInt(dewGained, 0);
    if (cleanSpend > 0 && state.dewDrops < cleanSpend) {
      return cloneState(state);
    }
    state.dewDrops = state.dewDrops - cleanSpend + cleanGain;
    state.totalDraws += 1;
    state.pityCounter = resetPity ? 0 : state.pityCounter + 1;

    if (typeof treeId === 'string' && treeId.trim()) {
      const id = treeId.trim();
      if (!state.unlockedTrees.includes(id)) {
        state.unlockedTrees.push(id);
      }
      state.treeCounts[id] = toSafeInt(state.treeCounts[id], 0) + 1;
      if (!isDuplicate && !touchedPreferredTree && state.unlockedTrees.length <= 2) {
        state.preferredTreeId = id;
      }
    }

    changed();
    return cloneState(state);
  }

  function recordRound({ treeId, score = 0, leavesCrunched = 0 } = {}) {
    const cleanScore = toSafeInt(score, 0);
    const cleanLeaves = toSafeInt(leavesCrunched, 0);
    if (cleanScore > state.bestScore) state.bestScore = cleanScore;
    state.totalLeavesCrunched += cleanLeaves;
    if (typeof treeId === 'string' && treeId.trim() && !state.preferredTreeId) {
      state.preferredTreeId = treeId.trim();
    }
    changed();
    return cloneState(state);
  }

  function toggleSetting(key) {
    if (!SETTING_KEYS.includes(key)) {
      console.warn('[storage] unknown setting key:', key);
      return false;
    }
    touchedSettings.add(key);
    state[key] = !state[key];
    changed();
    return state[key];
  }

  function setPreferredTree(treeId) {
    if (typeof treeId !== 'string' || !treeId.trim()) return cloneState(state);
    touchedPreferredTree = true;
    state.preferredTreeId = treeId.trim();
    changed();
    return cloneState(state);
  }

  function incrementStat(key, delta = 1) {
    if (!state.stats || !Object.prototype.hasOwnProperty.call(state.stats, key)) return cloneState(state);
    const cleanDelta = toSafeInt(delta, 0);
    if (cleanDelta === 0) return cloneState(state);
    state.stats[key] = toSafeInt(state.stats[key], 0) + cleanDelta;
    changed();
    return cloneState(state);
  }

  function unlockBadges(badgeIds = [], bonusDew = 0) {
    let added = false;
    const seen = new Set(state.unlockedBadges);
    for (let i = 0; i < badgeIds.length; i += 1) {
      const rawId = badgeIds[i];
      if (!isSafeRecordKey(rawId)) continue;
      const id = rawId.trim();
      if (!seen.has(id)) {
        seen.add(id);
        state.unlockedBadges.push(id);
        added = true;
      }
    }
    const cleanBonus = toSafeInt(bonusDew, 0);
    if (cleanBonus > 0) {
      state.dewDrops += cleanBonus;
      added = true;
    }
    if (added) changed();
    return cloneState(state);
  }

  function recordLevelResult({
    levelId,
    levelIndex = 1,
    stars = 1,
    score = 0,
    leavesCrunched = 0,
    treeId = 'ginkgo',
    biomeId = 'jiangnan_grove',
    label = '',
    rewardDew = 0,
    grantTreeId = null,
    roundStats = null,
  } = {}) {
    const cleanScore = toSafeInt(score, 0);
    const cleanLeaves = toSafeInt(leavesCrunched, 0);
    const cleanStars = Math.max(0, Math.min(3, toSafeInt(stars, 0)));

    if (cleanScore > state.bestScore) state.bestScore = cleanScore;
    state.totalLeavesCrunched += cleanLeaves;
    state.dewDrops += toSafeInt(rewardDew, 0);
    state.stats.roundsCompleted = toSafeInt(state.stats.roundsCompleted, 0) + 1;

    if (roundStats && typeof roundStats === 'object') {
      const mergeKeys = ['dewDried', 'pilesBurst', 'feversTriggered', 'canopyShakes', 'frostShattered', 'kingDefeated'];
      for (let i = 0; i < mergeKeys.length; i += 1) {
        const k = mergeKeys[i];
        state.stats[k] = toSafeInt(state.stats[k], 0) + toSafeInt(roundStats[k], 0);
      }
    }

    if (isSafeRecordKey(levelId) && cleanStars > 0) {
      const cleanLevelId = levelId.trim();
      const prev = toSafeInt(state.levelStars[cleanLevelId], 0);
      state.levelStars[cleanLevelId] = Math.max(prev, cleanStars);
      if (levelIndex >= 1 && levelIndex < MAX_LEVELS) {
        state.maxUnlockedLevel = Math.max(state.maxUnlockedLevel, levelIndex + 1);
      }
    }

    if (cleanStars > 0 && isSafeRecordKey(grantTreeId)) {
      const cleanGrantId = grantTreeId.trim();
      if (!state.unlockedTrees.includes(cleanGrantId)) {
        state.unlockedTrees.push(cleanGrantId);
      }
      state.treeCounts[cleanGrantId] = Math.max(1, toSafeInt(state.treeCounts[cleanGrantId], 0));
    }

    if (label) {
      state.growthHistory.unshift({
        ts: Date.now(),
        label: String(label).slice(0, 20),
        biomeId,
        treeId,
        score: cleanScore,
        stars: cleanStars,
        leaves: cleanLeaves,
      });
      if (state.growthHistory.length > 8) state.growthHistory.length = 8;
    }

    changed();
    return cloneState(state);
  }

  /**
   * 静默记录每日听风/解压打卡：
   * - 同日幂等不重复累加；
   * - 跨天连续 +1；
   * - 断签（>1 天）重置为 1；
   * - 系统时间回拨（<0 天）保护不倒扣。
   */
  function recordListenCheckIn(now = Date.now()) {
    const todayKey = formatLocalDateKey(now);
    if (!isValidDateKey(todayKey)) {
      return {
        checkedIn: false,
        listenStreak: toSafeInt(state.listenStreak, 0),
        longestListenStreak: toSafeInt(state.longestListenStreak, 0),
        lastListenDate: isValidDateKey(state.lastListenDate) ? state.lastListenDate : '',
        state: cloneState(state),
      };
    }

    const prevKey = isValidDateKey(state.lastListenDate) ? state.lastListenDate : '';
    if (prevKey) {
      const diff = diffCalendarDays(prevKey, todayKey);
      if (diff === 0) {
        return {
          checkedIn: false,
          listenStreak: toSafeInt(state.listenStreak, 0),
          longestListenStreak: toSafeInt(state.longestListenStreak, 0),
          lastListenDate: prevKey,
          state: cloneState(state),
        };
      }
      if (diff !== null && diff < 0) {
        // 防系统时间回拨倒扣
        return {
          checkedIn: false,
          listenStreak: toSafeInt(state.listenStreak, 0),
          longestListenStreak: toSafeInt(state.longestListenStreak, 0),
          lastListenDate: prevKey,
          state: cloneState(state),
        };
      }
      state.listenStreak = diff === 1 ? toSafeInt(state.listenStreak, 0) + 1 : 1;
    } else {
      state.listenStreak = 1;
    }

    state.lastListenDate = todayKey;
    state.longestListenStreak = Math.max(toSafeInt(state.longestListenStreak, 0), state.listenStreak);
    const historySet = new Set(Array.isArray(state.checkInHistory) ? state.checkInHistory : []);
    historySet.add(todayKey);
    state.checkInHistory = Array.from(historySet)
      .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
      .slice(0, MAX_CHECKIN_DAYS);

    changed();
    return {
      checkedIn: true,
      listenStreak: state.listenStreak,
      longestListenStreak: state.longestListenStreak,
      lastListenDate: state.lastListenDate,
      state: cloneState(state),
    };
  }

  return {
    start,
    getState,
    recordDraw,
    recordRound,
    recordLevelResult,
    recordListenCheckIn,
    unlockBadges,
    incrementStat,
    ensureStarterTree,
    toggleSetting,
    setPreferredTree,
    changed,
    flush() {
      if (canUseCloudArchive() && cloud && typeof cloud.flush === 'function') {
        cloud.flush();
      }
    },
    dispose() {
      if (cloud && typeof cloud.dispose === 'function') {
        cloud.dispose();
      }
      listeners.clear();
    },
  };
}

export const kachaStore = createKachaStore();
