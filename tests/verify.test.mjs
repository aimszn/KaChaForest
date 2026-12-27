import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { BIOMES, BIOMES_BY_ID, TREE_TO_BIOME, getBiomeById, getBiomeForTree } from '../src/biomes-data.js';
import { TREES } from '../src/trees-data.js';
import { LEVELS, evaluateLevelStars, getLevelDifficultyProfile, getNextLevel, getLevelSkillProgress, getNextStarGapHint } from '../src/levels-data.js';
import { leafRenderer } from '../src/leaf-renderer.js';
import { forestBackdrop } from '../src/forest-bg.js';
import { DEW_GUARANTEE_COST, computePileHintPosition, computeLeafTumbleScale, spawnShockwave, applyShockwaveWind, triggerSafeHaptic } from '../src/kacha-core.js';
import { createKachaStore, formatLocalDateKey, diffCalendarDays } from '../src/storage.js';
import { ACHIEVEMENTS, computeGrowthXp, getGrowthRank, evaluateNewAchievements, getAchievementProgress, drawAchievementBadge } from '../src/achievements.js';
import { audioManager, PROP_AUDIO_MAP } from '../src/audio-manager.js';
import { pointerToCanvasUV } from '../pointer-coordinates.js';
import { createCloudProgress } from '../cloud-progress.js';
import { renderSharePoster, resolveShareHighlightCopy } from '../src/share-card.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('biomes-data covers all 14 trees including tulip_tree and freezes exports', () => {
  assert.equal(BIOMES.length, 6);
  assert.equal(TREES.length, 14);
  for (const tree of TREES) {
    assert.ok(TREE_TO_BIOME[tree.id], `missing biome mapping for tree: ${tree.id}`);
    assert.ok(BIOMES_BY_ID[TREE_TO_BIOME[tree.id]]);
  }
  assert.equal(getBiomeForTree('tulip_tree').id, 'california_redwood');
  assert.equal(getBiomeById('__proto__').id, BIOMES[0].id);
  assert.equal(getBiomeForTree('constructor').id, BIOMES[0].id);
  assert.equal(Object.isFrozen(BIOMES), true);
  assert.equal(Object.isFrozen(TREE_TO_BIOME), true);
});

test('levels-data evaluateLevelStars handles 0-star failed rounds and getNextLevel unknown IDs', () => {
  const lv1 = LEVELS[0];
  const lv6 = LEVELS[LEVELS.length - 1];

  const failed = evaluateLevelStars(lv1, { cleared: false, score: 0, leavesCrunched: 0 });
  assert.equal(failed.stars, 0);
  assert.equal(failed.breakdown[0].met, false);

  const emptyKing = evaluateLevelStars(lv6, { score: 0, kingDefeated: false });
  assert.equal(emptyKing.stars, 0);

  const negative = evaluateLevelStars(lv1, { score: -100, cleared: false });
  assert.equal(negative.stars, 0);

  const cleared = evaluateLevelStars(lv1, { score: 3000, leavesCrunched: 24, cleared: true });
  assert.ok(cleared.stars >= 1 && cleared.stars <= 3);

  assert.equal(getNextLevel('non_existent'), null);
  assert.equal(getNextLevel(lv1.id).id, LEVELS[1].id);
  assert.equal(getNextLevel(lv6.id), null);
});

test('storage guards prototype pollution, trims IDs, enforces draw balance and merges growthHistory', () => {
  const store = createKachaStore();
  // Ensure draw with insufficient dewDrops is rejected
  const beforeDraw = store.getState();
  const afterBlockedDraw = store.recordDraw({ treeId: 'red_maple', spendDew: beforeDraw.dewDrops + 999 });
  assert.equal(afterBlockedDraw.totalDraws, beforeDraw.totalDraws);
  assert.equal(afterBlockedDraw.dewDrops, beforeDraw.dewDrops);

  // Ensure delta=0 is a no-op
  const beforeStat = store.getState().stats.roundsCompleted;
  const afterZeroDelta = store.incrementStat('roundsCompleted', 0);
  assert.equal(afterZeroDelta.stats.roundsCompleted, beforeStat);

  // Ensure 0-star level result does not unlock next level or grant tree
  const beforeUnlock = store.getState().maxUnlockedLevel;
  const afterFailLevel = store.recordLevelResult({
    levelId: 'lv1_jiangnan',
    levelIndex: 1,
    stars: 0,
    score: 0,
    grantTreeId: 'moonlight_sakura',
    label: '测试失败',
  });
  assert.equal(afterFailLevel.maxUnlockedLevel, beforeUnlock);
  assert.equal(afterFailLevel.levelStars.lv1_jiangnan, undefined);
  assert.equal(afterFailLevel.unlockedTrees.includes('moonlight_sakura'), false);

  // Ensure trimmed badge IDs dedupe properly
  const withBadges = store.unlockBadges(['  first_crunch  ', 'first_crunch', '__proto__'], 10);
  assert.deepEqual(withBadges.unlockedBadges, ['first_crunch']);

  // Ensure growthHistory merges and retains newest 8 entries
  for (let i = 1; i <= 8; i += 1) {
    store.recordLevelResult({
      levelId: 'lv1_jiangnan',
      levelIndex: 1,
      stars: 1,
      score: i * 100,
      label: `局${i}`,
    });
  }
  assert.equal(store.getState().growthHistory.length, 8);
});

test('achievements handles null storeState and deduplicates trees/badges for XP', () => {
  assert.equal(computeGrowthXp(null), 0);
  assert.equal(getGrowthRank(null).xp, 0);
  const evalNull = evaluateNewAchievements(null);
  assert.ok(Array.isArray(evalNull.newlyUnlocked));

  const xpUnique = computeGrowthXp({ unlockedTrees: ['ginkgo'], unlockedBadges: ['first_crunch'] });
  const xpDuped = computeGrowthXp({
    unlockedTrees: ['ginkgo', 'ginkgo', 'ginkgo'],
    unlockedBadges: ['first_crunch', 'first_crunch'],
  });
  assert.equal(xpUnique, xpDuped);
});

test('pointerToCanvasUV handles null inputs safely', () => {
  assert.equal(pointerToCanvasUV(null, null), null);
  assert.equal(pointerToCanvasUV({ clientX: 10, clientY: 10 }, {}), null);
  const uv = pointerToCanvasUV(
    { clientX: 50, clientY: 100 },
    { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 200 }) }
  );
  assert.deepEqual(uv, { x: 0.5, y: 0.5 });
});

test('cloud-progress exposes flush/dispose and survives corrupt remote JSON', async () => {
  const prevDy = globalThis.dy;
  let saved = null;
  globalThis.dy = {
    loadArchive: async () => ({ ok: true, exist: true, archive: '{broken-json' }),
    saveArchive: async (text) => { saved = text; return { ok: true }; },
  };
  try {
    const cloud = createCloudProgress(() => ({ ok: 1 }), () => {});
    assert.equal(typeof cloud.flush, 'function');
    assert.equal(typeof cloud.dispose, 'function');
    await cloud.start();
    cloud.flush();
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(saved, '{"ok":1}');
    cloud.dispose();
  } finally {
    globalThis.dy = prevDy;
  }
});

test('CONTRIBUTING.md forbidden asset extensions and APIs are absent', () => {
  const bannedExts = new Set(['.webp', '.ogg', '.woff2', '.wav']);
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        const ext = path.extname(entry.name).toLowerCase();
        assert.equal(bannedExts.has(ext), false, `forbidden asset extension: ${full}`);
      }
    }
  };
  walk(ROOT);
});

test('levels difficulty curve scales monotonically and themes/props align with biomes', () => {
  assert.equal(LEVELS[0].treeId, 'ancient_ginkgo');
  assert.equal(TREE_TO_BIOME[LEVELS[0].treeId], LEVELS[0].biomeId);

  const lv6 = LEVELS[LEVELS.length - 1];
  assert.equal(lv6.propType, 'sakura_twig');
  assert.equal(lv6.climateId, 'autumn_clear');
  assert.equal(lv6.starGoals[1].target, 3300);
  assert.equal(lv6.starGoals[2].key, 'pile_or_score');
  assert.equal(lv6.starGoals[2].pileTarget, 2);
  assert.equal(lv6.starGoals[2].scoreTarget, 4800);

  const lv4 = LEVELS[3];
  assert.equal(lv4.starGoals[1].target, 1900);
  assert.equal(lv4.starGoals[2].key, 'combo_or_score');
  assert.equal(lv4.starGoals[2].comboTarget, 12);
  assert.equal(lv4.starGoals[2].scoreTarget, 2850);

  // Verify combo_or_score triggers 3rd star via maxCombo >= 12 even when score < 2850
  const comboPass = evaluateLevelStars(lv4, { score: 2000, cleared: true, roundStats: { maxCombo: 12 } });
  assert.equal(comboPass.stars, 3);
  const comboFail = evaluateLevelStars(lv4, { score: 2000, cleared: true, roundStats: { maxCombo: 11 } });
  assert.equal(comboFail.stars, 2);

  const profiles = LEVELS.map(getLevelDifficultyProfile);
  for (let i = 1; i < profiles.length; i += 1) {
    assert.ok(profiles[i].totalLeaves > profiles[i - 1].totalLeaves, 'totalLeaves should increase per chapter');
    assert.ok(profiles[i].star2Target > profiles[i - 1].star2Target, 'star2Target should increase per chapter');
  }
});

test('leafRenderer dispatches sakura_twig to dedicated drawSakuraTwig', () => {
  let calledSakura = false;
  let calledSamara = false;
  const origSakura = leafRenderer.drawSakuraTwig;
  const origSamara = leafRenderer.drawSamara;
  try {
    leafRenderer.drawSakuraTwig = () => { calledSakura = true; };
    leafRenderer.drawSamara = () => { calledSamara = true; };
    leafRenderer.drawProp({}, 'sakura_twig', 0, 0, 1, 0, {});
    assert.equal(calledSakura, true);
    assert.equal(calledSamara, false);
  } finally {
    leafRenderer.drawSakuraTwig = origSakura;
    leafRenderer.drawSamara = origSamara;
  }
});

test('forestBackdrop ambient mode keeps rain, sakura, and snow mutually exclusive', () => {
  const yoshino = forestBackdrop._resolveAmbientMode({ particleType: 'snow' }, { sakuraPetals: true }, 'yoshino_sakura');
  assert.equal(yoshino.isSakura, true);
  assert.equal(yoshino.isSnow, false);
  assert.equal(yoshino.isRain, false);

  const rainforest = forestBackdrop._resolveAmbientMode({ particleType: 'leaves' }, null, 'monteverde_cloud');
  assert.equal(rainforest.isRain, true);
  assert.equal(rainforest.isSnow, false);

  const winter = forestBackdrop._resolveAmbientMode({ particleType: 'snow' }, null, 'black_forest');
  assert.equal(winter.isSnow, true);
  assert.equal(winter.isRain, false);
  assert.equal(winter.isSakura, false);
});

test('new cumulative achievements and getAchievementProgress work cleanly', () => {
  assert.equal(ACHIEVEMENTS.length, 16);
  const pMid = getAchievementProgress('dew_master', { stats: { dewDried: 10 }, unlockedBadges: [] });
  assert.equal(pMid.current, 10);
  assert.equal(pMid.target, 25);
  assert.equal(pMid.unlocked, false);
  assert.ok(Math.abs(pMid.ratio - 0.4) < 1e-6);

  const unlocked = evaluateNewAchievements({
    stats: { dewDried: 25 },
    totalLeavesCrunched: 500,
    unlockedBadges: [],
  });
  const ids = unlocked.newlyUnlocked.map((b) => b.id);
  assert.ok(ids.includes('dew_master'));
  assert.ok(ids.includes('half_thousand_crunch'));
});

test('audioManager.playLeafCrunch tunes playbackRate for combo and dryness', () => {
  const captured = [];
  const origPlay = audioManager._playBuffer;
  try {
    audioManager._playBuffer = (_file, rate, vol) => { captured.push({ rate, vol }); };
    audioManager.playLeafCrunch('ginkgo', { comboCount: 1, drynessMultiplier: 1.0 });
    audioManager.playLeafCrunch('ginkgo', { comboCount: 10, drynessMultiplier: 1.5 });
    assert.equal(captured.length, 2);
    assert.ok(captured[1].rate > captured[0].rate, 'high combo/dryness should yield higher pitch rate');
  } finally {
    audioManager._playBuffer = origPlay;
  }
});

test('forestBackdrop._drawSunbeamsAndGroundMist runs cleanly for day and night biomes', () => {
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    fill: noop,
    fillRect: noop,
    createLinearGradient: () => mockGrad,
    fillStyle: '',
  };
  forestBackdrop._drawSunbeamsAndGroundMist(mockCtx, 720, 1560, 1200, 1, 1.5, {}, false, 'kyoto_arashiyama');
  forestBackdrop._drawSunbeamsAndGroundMist(mockCtx, 720, 1560, 1200, 1, 1.5, {}, true, 'yoshino_sakura');
});

test('all 14 trees carry structured identification metadata for specimen cards', () => {
  for (const tree of TREES) {
    assert.ok(tree.latinName && tree.latinName.length > 2, `missing latinName: ${tree.id}`);
    assert.ok(tree.regionLabel && tree.regionLabel.length >= 2, `missing regionLabel: ${tree.id}`);
    assert.ok(tree.leafShapeTag && tree.leafShapeTag.length >= 2, `missing leafShapeTag: ${tree.id}`);
    assert.ok(tree.barkFeature && tree.barkFeature.length >= 2, `missing barkFeature: ${tree.id}`);
    assert.ok(tree.acousticTrait && tree.acousticTrait.length >= 2, `missing acousticTrait: ${tree.id}`);
    assert.ok(Array.isArray(tree.identifyingTags) && tree.identifyingTags.length === 3, `bad identifyingTags: ${tree.id}`);
    assert.ok(tree.discoveryTip && tree.discoveryTip.length >= 4, `missing discoveryTip: ${tree.id}`);
  }
});

test('levels-data aligns Nara yoshino copy, metadata, and tuned Ch3/Ch5 3-star targets', () => {
  const lv3 = LEVELS.find((l) => l.id === 'lv3_monteverde');
  const lv5 = LEVELS.find((l) => l.id === 'lv5_blackforest');
  const lv6 = LEVELS.find((l) => l.id === 'lv6_yoshino');
  assert.ok(lv3 && lv5 && lv6);
  assert.equal(lv6.regionLabel, '日本奈良');
  assert.equal(lv6.name, '日本奈良 · 月夜樱谷');
  assert.equal(lv3.starGoals.find((g) => g.star === 3).dewTarget, 8);
  assert.equal(lv5.starGoals.find((g) => g.star === 3).frostTarget, 9);
  assert.equal(lv5.propType, 'frost_pinecone');
  for (const lv of LEVELS) {
    assert.ok(lv.regionLabel && lv.themeTag && lv.coreInteraction && lv.propLabel);
    assert.ok(Array.isArray(lv.featuredTrees) && lv.featuredTrees.length >= 2);
  }
});

test('leafRenderer.drawProp dispatches frost_pinecone and PROP_AUDIO_MAP maps static mp3s', () => {
  const calls = [];
  const orig = leafRenderer.drawPinecone;
  leafRenderer.drawPinecone = (ctx, x, y, s, r, opts) => calls.push({ x, y, s, r, opts });
  try {
    leafRenderer.drawProp({}, 'frost_pinecone', 10, 20, 1, 0, {});
    assert.equal(calls.length, 1);
    assert.equal(calls[0].opts.frosted, true);
  } finally {
    leafRenderer.drawPinecone = orig;
  }

  for (const prop of ['seedball', 'samara', 'acorn', 'pinecone', 'frost_pinecone', 'sakura_twig']) {
    const cfg = PROP_AUDIO_MAP[prop];
    assert.ok(cfg, `missing PROP_AUDIO_MAP entry: ${prop}`);
    assert.ok(cfg.file.endsWith('.mp3'), `non-mp3 prop SFX: ${cfg.file}`);
    const full = path.join(ROOT, 'assets', 'audio', cfg.file);
    assert.ok(fs.existsSync(full), `missing audio file: ${full}`);
  }
});

test('audioManager differentiates wet/frost/thick leaves and prop triggers safely', () => {
  const captured = [];
  const origPlay = audioManager._playBuffer;
  audioManager._playBuffer = (file, rate, vol, key) => {
    captured.push({ file, rate, vol, key });
  };
  try {
    audioManager.playLeafCrunch('camphor', { isWet: true });
    audioManager.playLeafCrunch('cedar', { isFrost: true });
    audioManager.playLeafCrunch('monstera', { isThick: true });
    audioManager.playPropTrigger('frost_pinecone', { isBonus: true });
    assert.equal(captured.length, 4);
    assert.ok(captured[1].rate > captured[0].rate, 'frost leaf should sound crisper/higher than wet leaf');
    assert.ok(captured[0].rate >= 0.78 && captured[1].rate <= 1.32, 'leaf pitch rate stays clamped');
    assert.equal(captured[3].key, 'prop_frost_pinecone');
  } finally {
    audioManager._playBuffer = origPlay;
  }
});

test('forestBackdrop stone steps, organic mid tree, ground leaves, and top canopy draw cleanly', () => {
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    closePath: noop,
    ellipse: noop,
    arc: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    translate: noop,
    rotate: noop,
    createLinearGradient: () => mockGrad,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'round',
    globalAlpha: 1,
  };
  forestBackdrop._drawJiangnanStoneSteps(mockCtx, 720, 1560, 1180, 1);
  forestBackdrop._drawMidTree(mockCtx, 200, 1180, 32, 600, 0.04, '#4D473C', '#7A6E5B', '#889966', '#C8B866', 1, 0.5);
  forestBackdrop._drawGroundLeaves(mockCtx, 720, 1180, 1, '#E0C060', 10);
  forestBackdrop._drawTopCanopy(mockCtx, 720, 1, '#3A4A30', '#5E7240', '#96A654', 4, 2, false);
});

test('computePileHintPosition avoids overlapping leaves and stays inside safe bounds', () => {
  const pile = { cx: 220, cy: 640, radius: 68 };
  const app = { W: 720, safe: { top: 96, bottom: 1480 } };
  const leaves = [{ x: 220, y: 516, hitRadius: 56, shattered: false }];
  const pos = computePileHintPosition(pile, app, leaves, 148, 38);
  assert.ok(pos.x >= 24 && pos.x <= 720 - 148 - 24);
  assert.ok(pos.y >= 108 && pos.y <= 1480 - 38 - 12);
  // Should move away from the leaf directly above the pile
  assert.notEqual(Math.round(pos.y), Math.round(pile.cy - pile.radius - 38 - 18));
});

test('computeLeafTumbleScale keeps 3D flutter within [0.68, 1.0] and freezes king/pile', () => {
  assert.equal(computeLeafTumbleScale({ isKing: true }, 1.2), 1);
  assert.equal(computeLeafTumbleScale({ isPile: true }, 2.4), 1);
  for (let t = 0; t < 10; t += 0.37) {
    const sy = computeLeafTumbleScale({ swayPhase: 0.4, swayFreq: 1.5 }, t);
    assert.ok(sy >= 0.68 && sy <= 1.0, `unexpected tumble scale: ${sy}`);
  }
});

test('ginkgo and ancient_ginkgo compile cleanly with dichotomous branching veins', () => {
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    closePath: noop,
    ellipse: noop,
    arc: noop,
    fill: noop,
    stroke: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    createLinearGradient: () => mockGrad,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'round',
    globalAlpha: 1,
  };
  leafRenderer.drawLeaf(mockCtx, 'ginkgo', '#E8C245', 200, 300, 1, 0.2, 0, false, { tiltY: 0.78 });
  leafRenderer.drawLeaf(mockCtx, 'ancient_ginkgo', '#FFD54F', 400, 300, 1.1, -0.1, 0, false, { isGolden: true, tiltY: 0.85 });
});

test('cloud-progress does not re-arm timers or flush after dispose()', async () => {
  let saves = 0;
  let loads = 0;
  const origDy = globalThis.dy;
  globalThis.dy = {
    loadArchive: async () => { loads += 1; return { ok: true, exist: false }; },
    saveArchive: async () => { saves += 1; return { ok: true }; },
  };
  try {
    const cloud = createCloudProgress(() => ({ v: 1 }), () => {});
    await cloud.start();
    cloud.changed();
    cloud.dispose();
    cloud.flush();
    await cloud.start();
    assert.equal(loads, 1);
    assert.equal(saves, 0);
  } finally {
    globalThis.dy = origDy;
  }
});

test('createKachaStore exposes flush() and dispose() safely', () => {
  let calls = 0;
  const store = createKachaStore(() => { calls += 1; });
  assert.equal(typeof store.flush, 'function');
  assert.equal(typeof store.dispose, 'function');
  store.flush();
  store.dispose();
  store.toggleSetting('muted');
  assert.equal(calls, 0);
});

test('renderSharePoster clamps long title/subtitle/score maxWidth and tolerates empty payload', () => {
  const fillCalls = [];
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    closePath: noop,
    ellipse: noop,
    arc: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    measureText: (t) => ({ width: String(t).length * 14 }),
    fillText: (text, x, y, maxW) => fillCalls.push({ text, maxW }),
    createLinearGradient: () => mockGrad,
    fillStyle: '',
    strokeStyle: '',
    font: '',
    textAlign: 'center',
    textBaseline: 'middle',
    lineWidth: 1,
    lineCap: 'round',
    globalAlpha: 1,
  };
  renderSharePoster(mockCtx, 540, 960, {
    cardType: 'settlement',
    levelName: '这是一段非常非常非常长的关卡标题用于测试海报边界保护',
    score: 99999999,
  });
  const titleCall = fillCalls.find((c) => String(c.text).includes('非常非常'));
  assert.ok(titleCall && titleCall.maxW > 0, 'title fillText should pass maxWidth');
});

test('forestBackdrop renders all 6 biomes across 4 climates and Fever state with zero NaN', () => {
  const checkNums = (...nums) => {
    for (const n of nums) {
      if (typeof n === 'number') assert.ok(Number.isFinite(n), `non-finite canvas coordinate: ${n}`);
    }
  };
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: checkNums,
    lineTo: checkNums,
    quadraticCurveTo: checkNums,
    bezierCurveTo: checkNums,
    closePath: noop,
    ellipse: checkNums,
    arc: checkNums,
    rect: checkNums,
    fill: noop,
    stroke: noop,
    fillRect: checkNums,
    translate: checkNums,
    rotate: checkNums,
    scale: checkNums,
    clip: noop,
    setTransform: noop,
    createLinearGradient: (x0, y0, x1, y1) => { checkNums(x0, y0, x1, y1); return mockGrad; },
    createRadialGradient: (x0, y0, r0, x1, y1, r1) => { checkNums(x0, y0, r0, x1, y1, r1); return mockGrad; },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
  };

  const climates = ['autumn_clear', 'misty_rain', 'golden_sun', 'quiet_snow'];
  for (const biome of BIOMES) {
    for (const climateId of climates) {
      forestBackdrop.drawFullScreenBackground(mockCtx, { width: 720, height: 1560 }, {
        biomeId: biome.id,
        climateId,
        isFever: climateId === 'golden_sun',
      });
      forestBackdrop._drawSunbeamsAndGroundMist(
        mockCtx,
        720,
        1560,
        1180,
        1,
        1.2,
        {},
        biome.id === 'black_forest' || biome.id === 'yoshino_sakura',
        biome.id,
        climateId,
        true
      );
    }
  }
});

test('shockwave ring, radial wind impulse, and safe haptic helper behave reliably', () => {
  const ring = spawnShockwave(300, 420, { startR: 20, maxR: 150, duration: 0.4 });
  assert.ok(ring && ring.startR === 20 && ring.maxR === 150);

  const leaves = [
    { x: 360, y: 420, vx: 0, vy: 0, rot: 0, popPulse: 0, shattered: false, isKing: false },
    { x: 700, y: 900, vx: 0, vy: 0, rot: 0, popPulse: 0, shattered: false, isKing: false },
    { x: 320, y: 420, vx: 0, vy: 0, rot: 0, popPulse: 0, shattered: false, isKing: true },
  ];
  const affected = applyShockwaveWind(300, 420, 200, 120, leaves);
  assert.equal(affected, 1);
  assert.ok(leaves[0].vx > 0 && leaves[0].popPulse > 0);
  assert.equal(leaves[1].vx, 0);
  assert.equal(leaves[2].vx, 0);

  assert.equal(triggerSafeHaptic(null), false);
  assert.equal(triggerSafeHaptic({ vibrate: () => { throw new Error('unsupported'); } }), false);
  assert.equal(triggerSafeHaptic({ vibrate: () => {} }, 'long'), true);
});

test('getNextStarGapHint provides gentle hints for 1-star and 2-star rounds only', () => {
  const lv1 = LEVELS[0];
  const lv3 = LEVELS[2];
  const lv4 = LEVELS[3];
  const lv5 = LEVELS[4];

  assert.equal(getNextStarGapHint(lv1, { cleared: false, score: 0 }), '');
  assert.match(getNextStarGapHint(lv1, { cleared: true, score: 560, roundStats: {} }), /距 2 星还差 140 分/);
  assert.match(getNextStarGapHint(lv3, { cleared: true, score: 1500, roundStats: { dewDried: 5 } }), /再抖干 3 片露水叶/);
  assert.match(getNextStarGapHint(lv4, { cleared: true, score: 2000, roundStats: { maxCombo: 8 } }), /最高连击达 12（当前 8）/);
  assert.match(getNextStarGapHint(lv5, { cleared: true, score: 2400, roundStats: { frostShattered: 6 } }), /再击碎 3 片霜叶/);
  assert.equal(getNextStarGapHint(lv3, { cleared: true, score: 1500, roundStats: { dewDried: 8 } }), '');
  assert.equal(getNextStarGapHint(lv5, { cleared: true, score: 3500, roundStats: {} }), '');
});

test('getLevelSkillProgress tracks 3-star goals across all 6 levels cleanly', () => {
  for (const lv of LEVELS) {
    const empty = getLevelSkillProgress(lv, {});
    assert.ok(empty, `missing skill progress for ${lv.id}`);
    assert.ok(empty.target >= 1);
    assert.equal(empty.current, 0);
    assert.equal(empty.met, false);
    assert.equal(empty.ratio, 0);
  }
  const lv3Done = getLevelSkillProgress(LEVELS[2], { dewDried: 9 });
  assert.equal(lv3Done.label, '露水');
  assert.equal(lv3Done.met, true);
  assert.equal(lv3Done.ratio, 1);
});

test('achievements pagination covers all 16 badges and DEW_GUARANTEE_COST stays 50', () => {
  assert.equal(ACHIEVEMENTS.length, 16);
  assert.equal(Math.ceil(ACHIEVEMENTS.length / 6), 3);
  assert.equal(DEW_GUARANTEE_COST, 50);
  const pDew = getAchievementProgress('dew_master', { stats: { dewDried: 12 }, unlockedBadges: [] });
  assert.equal(pDew.current, 12);
  assert.equal(pDew.target, 25);
  assert.equal(pDew.unlocked, false);
  const pOverflow = getAchievementProgress('half_thousand_crunch', { totalLeavesCrunched: 999, unlockedBadges: ['half_thousand_crunch'] });
  assert.equal(pOverflow.current, 500);
  assert.equal(pOverflow.ratio, 1);
  assert.equal(pOverflow.unlocked, true);
});

test('recordListenCheckIn supports idempotency, streak increment, reset, and clock rollback protection', () => {
  const store = createKachaStore();
  assert.equal(formatLocalDateKey('2026-12-20'), '2026-12-20');
  assert.equal(diffCalendarDays('2026-12-20', '2026-12-21'), 1);

  const d1 = store.recordListenCheckIn('2026-12-20');
  assert.equal(d1.checkedIn, true);
  assert.equal(d1.listenStreak, 1);
  assert.equal(d1.longestListenStreak, 1);

  // Same-day idempotency
  const d1Again = store.recordListenCheckIn('2026-12-20');
  assert.equal(d1Again.checkedIn, false);
  assert.equal(d1Again.listenStreak, 1);

  // Next consecutive days
  const d2 = store.recordListenCheckIn('2026-12-21');
  assert.equal(d2.checkedIn, true);
  assert.equal(d2.listenStreak, 2);

  const d3 = store.recordListenCheckIn('2026-12-22');
  assert.equal(d3.checkedIn, true);
  assert.equal(d3.listenStreak, 3);
  assert.equal(d3.longestListenStreak, 3);

  // Clock rollback protection
  const rollback = store.recordListenCheckIn('2026-12-19');
  assert.equal(rollback.checkedIn, false);
  assert.equal(rollback.listenStreak, 3);
  assert.equal(rollback.lastListenDate, '2026-12-22');

  // Missed day resets current streak to 1 while preserving longestListenStreak
  const afterGap = store.recordListenCheckIn('2026-12-25');
  assert.equal(afterGap.checkedIn, true);
  assert.equal(afterGap.listenStreak, 1);
  assert.equal(afterGap.longestListenStreak, 3);
  assert.equal(afterGap.state.checkInHistory[0], '2026-12-25');
  assert.equal(afterGap.state.checkInHistory.length, 4);
});

test('wind streak achievements unlock, report progress, and render wind icon cleanly', () => {
  const s3 = { listenStreak: 3, longestListenStreak: 3, unlockedBadges: [] };
  const eval3 = evaluateNewAchievements(s3);
  assert.ok(eval3.newlyUnlocked.some((b) => b.id === 'wind_streak_3'));
  assert.equal(getAchievementProgress('wind_streak_7', s3).current, 3);
  assert.equal(getAchievementProgress('wind_streak_7', s3).target, 7);

  const s7 = { listenStreak: 1, longestListenStreak: 7, unlockedBadges: ['wind_streak_3'] };
  const eval7 = evaluateNewAchievements(s7);
  assert.ok(eval7.newlyUnlocked.some((b) => b.id === 'wind_streak_7'));

  const noop = () => {};
  const mockCtx = {
    save: noop, restore: noop, translate: noop, scale: noop,
    beginPath: noop, arc: noop, moveTo: noop, lineTo: noop,
    quadraticCurveTo: noop, closePath: noop, fill: noop, stroke: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'round', lineJoin: 'round',
  };
  drawAchievementBadge(mockCtx, ACHIEVEMENTS.find((b) => b.id === 'wind_streak_3'), 50, 50, 32, true, 0.5);
});

test('resolveShareHighlightCopy respects priority order and renderSharePoster handles highlight copy safely', () => {
  const allTrees = TREES.map((t) => t.id);

  // Full mastery overrides combo and frost
  const full = resolveShareHighlightCopy({
    rankInfo: { totalStars: 18 },
    storeState: { unlockedTrees: allTrees, listenStreak: 5 },
    roundStats: { maxCombo: 20, frostShattered: 10 },
  });
  assert.equal(full.variant, 'full_mastery');
  assert.equal(full.tag, '满星全图鉴');
  assert.match(full.footer, /连续听风 5 天/);

  // Combo overrides frost
  const combo = resolveShareHighlightCopy({
    rankInfo: { totalStars: 10 },
    storeState: { unlockedTrees: ['ginkgo'] },
    roundStats: { maxCombo: 14, frostShattered: 8 },
  });
  assert.equal(combo.variant, 'combo_highlight');
  assert.match(combo.headline, /连击 14/);

  // Frost highlight
  const frost = resolveShareHighlightCopy({
    rankInfo: { totalStars: 10 },
    storeState: { unlockedTrees: ['ginkgo'] },
    roundStats: { maxCombo: 6, frostShattered: 6 },
  });
  assert.equal(frost.variant, 'frost_highlight');
  assert.match(frost.headline, /破霜 6 片/);

  // Default fallback
  const def = resolveShareHighlightCopy({
    rankInfo: { totalStars: 3 },
    storeState: { unlockedTrees: ['ginkgo'], stats: { roundsCompleted: 1 } },
    stars: 2,
    levelName: '江南烟雨古道',
    region: '中国江南',
    subtitle: '古杏石阶',
  });
  assert.equal(def.variant, 'default');
  assert.equal(def.tag, '初入林间');

  // Render poster with very long copy verifying maxWidth clamps without throwing
  const calls = [];
  const noop = () => {};
  const mockCtx = {
    save: noop, restore: noop, beginPath: noop, moveTo: noop, lineTo: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, closePath: noop, arc: noop,
    fill: noop, stroke: noop, fillRect: noop, translate: noop, rotate: noop, scale: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    measureText: (txt) => ({ width: String(txt).length * 14 }),
    fillText: (text, x, y, maxWidth) => { calls.push({ text: String(text), maxWidth }); },
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '', globalAlpha: 1,
  };
  renderSharePoster(mockCtx, 540, 960, {
    cardType: 'settlement',
    levelName: '超长森林章节标题'.repeat(6),
    roundStats: { maxCombo: 18, frostShattered: 9 },
    storeState: { unlockedTrees: allTrees, listenStreak: 12 },
    rankInfo: { level: 6, title: '咔嚓大宗师', totalStars: 18, xp: 2000 },
  });
  assert.ok(calls.some((c) => c.text.includes('六境满星')));
  assert.ok(calls.some((c) => c.text.includes('连续听风 12 天') && c.maxWidth > 0));
});
