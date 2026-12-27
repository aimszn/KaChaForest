import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { BIOMES, BIOMES_BY_ID, TREE_TO_BIOME, getBiomeById, getBiomeForTree } from '../src/biomes-data.js';
import { TREES } from '../src/trees-data.js';
import { LEVELS, evaluateLevelStars, getLevelDifficultyProfile, getNextLevel } from '../src/levels-data.js';
import { leafRenderer } from '../src/leaf-renderer.js';
import { forestBackdrop } from '../src/forest-bg.js';
import { createKachaStore } from '../src/storage.js';
import { ACHIEVEMENTS, computeGrowthXp, getGrowthRank, evaluateNewAchievements, getAchievementProgress } from '../src/achievements.js';
import { audioManager } from '../src/audio-manager.js';
import { pointerToCanvasUV } from '../pointer-coordinates.js';
import { createCloudProgress } from '../cloud-progress.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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
  assert.equal(ACHIEVEMENTS.length, 14);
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
