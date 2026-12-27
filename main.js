/// <reference path="./.dy/dy.d.ts" />
// 咔嚓森林：树叶捏压解压馆 — 主入口
//   - Feed 场景（scenes/feed.js）与详情页场景（scenes/detail.js）共用同一实例、画布、音频与 kachaStore
//   - 生命周期统一经 dy.onLifecycleChange (+ visibilitychange 兜底) 管理
//   - 安全区统一经 dy.watchSafeArea() 与 safe-layout.js 处理
//   - 同步初始化调用 dy.deferFeedReady()，首帧绘制且输入挂载后调用 ready()
//   - 指针坐标统一经 pointer-coordinates.js 换算，严禁读取 event.canvasX / event.canvasY

import { pointerToCanvasUV } from './pointer-coordinates.js';
import {
  centeredBand,
  drawFittedText,
  isPointInteractive,
  placeCenteredHitbox,
  resolveSafeRegions,
  safeBox,
} from './safe-layout.js';
import { audioManager } from './src/audio-manager.js';
import { kachaStore } from './src/storage.js';
import { createScene as createFeedScene } from './scenes/feed.js';

const ready = typeof dy !== 'undefined' && typeof dy.deferFeedReady === 'function' ? dy.deferFeedReady() : () => {};

const TITLE = '咔嚓森林：树叶捏压解压馆';
const W = 720;
const H = 1560;
const MIN_HIT = 88;
const DESIGN_BOUNDS = { left: 0, top: 0, right: W, bottom: H };
const FONT_PATH = 'fonts/NotoSansSC-Subset.ttf';

// 同步应用本地已保存的静音状态，避免首帧与音效不同步
let lastAppliedMuted = Boolean(kachaStore.getState()?.muted);
if (audioManager && typeof audioManager.setMuted === 'function') {
  audioManager.setMuted(lastAppliedMuted);
}

// ---------------- 画布与设计坐标映射 ----------------
const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const view = { dpr: 0, scale: 1, ox: 0, oy: 0 };

function applyCanvasSize() {
  const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
  const nextW = Math.max(1, Math.round(window.innerWidth * nextDpr));
  const nextH = Math.max(1, Math.round(window.innerHeight * nextDpr));
  if (view.dpr === nextDpr && canvas.width === nextW && canvas.height === nextH) return false;
  view.dpr = nextDpr;
  if (canvas.width !== nextW) canvas.width = nextW;
  if (canvas.height !== nextH) canvas.height = nextH;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
  return true;
}

applyCanvasSize();
const ctx = canvas.getContext('2d');
if (!ctx) {
  console.error('[main] 无法获取 Canvas 2D 上下文');
}

let snapshot = null;
let lastSnapshot = undefined;
let wanted = 'feed';
let regions = null;
let box = null;
let font = 'sans-serif';
let pausedFromBg = false;
let hiddenByBackground = false;
let lastVibrateAt = 0;

function toDesign(x, y) {
  return { x: (x * view.dpr - view.ox) / view.scale, y: (y * view.dpr - view.oy) / view.scale };
}

function pointerToDesign(e) {
  const point = pointerToCanvasUV(e, canvas);
  if (!point) return null;
  return {
    x: (point.x * canvas.width - view.ox) / view.scale,
    y: (point.y * canvas.height - view.oy) / view.scale,
  };
}

function designRect(rect) {
  const a = toDesign(rect.left, rect.top);
  const b = toDesign(rect.right, rect.bottom);
  return { left: a.x, top: a.y, right: b.x, bottom: b.y };
}

function viewportDesignRect() {
  return {
    left: -view.ox / view.scale,
    top: -view.oy / view.scale,
    right: (canvas.width - view.ox) / view.scale,
    bottom: (canvas.height - view.oy) / view.scale,
  };
}

function safeLayoutOptions() {
  return { transformRect: designRect, fallbackBounds: DESIGN_BOUNDS };
}

function computeRegions(scene = wanted) {
  return resolveSafeRegions(viewportDesignRect(), snapshot, scene, safeLayoutOptions());
}

function layoutBox(resolved = regions, scene = wanted) {
  return safeBox(resolved || computeRegions(scene), snapshot, scene, {
    ...safeLayoutOptions(),
    minWidth: MIN_HIT * 2,
    minHeight: MIN_HIT * 3,
  });
}

// ---------------- 进入详情页（带防重入与错误恢复） ----------------
let enteringDetail = false;
function enterDetail() {
  if (enteringDetail) return Promise.resolve();
  if (typeof dy === 'undefined' || typeof dy.enterDetail !== 'function') {
    return Promise.resolve();
  }
  enteringDetail = true;
  let result;
  try {
    result = Promise.resolve(dy.enterDetail());
  } catch (err) {
    enteringDetail = false;
    console.warn('[scene] 进入详情异常', err);
    return Promise.resolve();
  }
  return result
    .catch(function (err) {
      console.warn('[scene] 进入详情失败', err);
    })
    .finally(function () {
      enteringDetail = false;
    });
}

function vibrate(pattern) {
  if (typeof dy === 'undefined') return;
  const now = performance.now();
  if (now - lastVibrateAt < 70) return;
  lastVibrateAt = now;
  const isLong =
    pattern === 'long' ||
    (typeof pattern === 'number' && pattern >= 30) ||
    (Array.isArray(pattern) && pattern.length > 0 && pattern[0] >= 30);
  try {
    if (isLong && typeof dy.vibrateLong === 'function') {
      dy.vibrateLong({});
    } else if (typeof dy.vibrateShort === 'function') {
      dy.vibrateShort({});
    }
  } catch {
    // 忽略宿主不支持的震动异常
  }
}

function dismissBgPause() {
  if (!pausedFromBg) return;
  pausedFromBg = false;
  invalidate();
}

// ---------------- 暴露给场景的 app 对象 ----------------
const app = {
  title: TITLE,
  canvas,
  ctx,
  W,
  H,
  get dpr() {
    return view.dpr || 1;
  },
  get box() {
    return box;
  },
  get safe() {
    return (regions || computeRegions(wanted)).safe;
  },
  centeredBand(yTop, yBottom) {
    return centeredBand(yTop, yBottom, regions || computeRegions(wanted));
  },
  isPointInteractive(point, options) {
    return isPointInteractive(point, regions || computeRegions(wanted), snapshot, wanted, options);
  },
  placeCenteredHitbox(spec) {
    return placeCenteredHitbox(
      { minHeight: MIN_HIT, ...spec, hardMinWidth: spec.hardMinWidth ?? spec.minWidth ?? MIN_HIT },
      regions || computeRegions(wanted)
    );
  },
  drawFittedText,
  applyDesignTransform(target) {
    (target || ctx).setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  },
  resetTransform(target) {
    (target || ctx).setTransform(1, 0, 0, 1, 0, 0);
  },
  get font() {
    return font;
  },
  get pausedFromBg() {
    return pausedFromBg;
  },
  dismissBgPause,
  vibrate,
  store: kachaStore,
  audio: audioManager,
  enterDetail,
  invalidate,
};

// ---------------- 场景按需加载与切换 ----------------
function loadDetailModule() {
  return import('./scenes/detail.js');
}

const loaded = { feed: createFeedScene };
let active = null;
let activeName = '';
let switching = null;
let loadFailed = false;
let readyCalled = false;
let detailPreloaded = false;
let paused = true;
let last = 0;
let frameId = null;

function prefetchDetailIfFeed() {
  if (detailPreloaded || paused || activeName !== 'feed' || wanted !== 'feed') return;
  detailPreloaded = true;
  loadDetailModule().catch(function (err) {
    detailPreloaded = false;
    console.warn('[scene] 详情分包预加载失败', err);
  });
}

function renderLoadingBackdrop() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#243528';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function render() {
  if (paused) return;
  if (active) {
    active.render(ctx);
  } else {
    renderLoadingBackdrop();
  }
  if (wanted !== 'detail' || activeName === wanted || !box) return;
  app.applyDesignTransform(ctx);
  ctx.fillStyle = 'rgba(42, 62, 46, 0.9)';
  ctx.fillRect(box.left, box.bottom - MIN_HIT, box.right - box.left, MIN_HIT);
  ctx.fillStyle = '#f8f2e4';
  drawFittedText(
    ctx,
    loadFailed ? '详情加载失败，点此重试' : '正在进入解压馆…',
    (box.left + box.right) / 2,
    box.bottom - MIN_HIT / 2,
    box.right - box.left - 24,
    MIN_HIT - 16,
    { fontSize: 30, minFontSize: 22, fontFamily: font, maxLines: 1 }
  );
}

function syncAudioFromStore() {
  const nextMuted = Boolean(kachaStore.getState()?.muted);
  if (nextMuted !== lastAppliedMuted) {
    lastAppliedMuted = nextMuted;
    audioManager?.setMuted?.(nextMuted);
  }
}

function startBackgroundAssets() {
  Promise.resolve(kachaStore.start())
    .then(function () {
      syncAudioFromStore();
      invalidate();
    })
    .catch(function (err) {
      console.warn('[storage] 云存档启动失败', err);
    });
  prefetchDetailIfFeed();
  loadFont().catch(function (err) {
    console.warn('[font] 中文字体加载失败', err);
  });
}

function markReady() {
  if (readyCalled || paused || !active || activeName !== wanted || !box) return;
  readyCalled = true;
  ready();
  setTimeout(startBackgroundAssets, 0);
}

function switchScene(name) {
  const sceneChanged = name !== wanted;
  if (sceneChanged) {
    active?.cancelPress?.();
    loadFailed = false;
    invalidate();
  }
  wanted = name;
  if (sceneChanged || !regions) {
    regions = computeRegions(wanted);
    box = layoutBox(regions, wanted);
  }
  if (switching || name === activeName || loadFailed) return;
  if (loaded[name]) {
    if (active) active.unmount();
    active = loaded[name]();
    activeName = name;
    active.mount(app);
    render();
    markReady();
    invalidate();
    return;
  }
  if (active && activeName !== name) {
    active.unmount();
    active = null;
    activeName = '';
    render();
  }
  switching = loadDetailModule()
    .then(async function (mod) {
      if (typeof mod.prepareScene === 'function') await mod.prepareScene();
      return mod.createScene;
    })
    .then(function (createScene) {
      loaded[name] = createScene;
    })
    .catch(function (err) {
      console.warn('[scene] 加载失败', name, err);
      if (wanted === name) {
        loadFailed = true;
        invalidate();
      }
    })
    .then(function () {
      switching = null;
      switchScene(wanted);
    });
}

function relayout(sizeChanged) {
  const snapshotChanged = snapshot !== lastSnapshot;
  const nextRegions = computeRegions(wanted);
  const nextBox = layoutBox(nextRegions, wanted);
  const sameBox =
    nextBox === box ||
    (nextBox &&
      box &&
      nextBox.left === box.left &&
      nextBox.top === box.top &&
      nextBox.right === box.right &&
      nextBox.bottom === box.bottom);
  regions = nextRegions;
  lastSnapshot = snapshot;
  if (!sizeChanged && !snapshotChanged && sameBox) return;
  box = nextBox;
  if (active && typeof active.onLayout === 'function') active.onLayout(sizeChanged);
  if (active) {
    render();
    markReady();
  }
}

function resize() {
  const sizeChanged = applyCanvasSize();
  if (!safeAreaSub?.supportsChanges && typeof dy !== 'undefined' && typeof dy.refreshSafeArea === 'function') {
    snapshot = dy.refreshSafeArea();
  }
  relayout(sizeChanged);
}

// ---------------- 输入分发 ----------------
['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (type) {
  canvas.addEventListener(type, function (e) {
    const point = pointerToDesign(e);
    if (paused || !point) return;
    if (type === 'pointerdown') {
      audioManager?.unlock?.();
    }
    if (
      loadFailed &&
      wanted === 'detail' &&
      box &&
      type === 'pointerup' &&
      point.x >= box.left &&
      point.x <= box.right &&
      point.y >= box.bottom - MIN_HIT &&
      point.y <= box.bottom
    ) {
      loadFailed = false;
      switchScene(wanted);
      invalidate();
      return;
    }
    if (active && activeName === wanted) {
      const action = active.onPointer(type, point, e);
      if (activeName === 'feed' && action === 'enter-detail') {
        void enterDetail();
      }
      if (type !== 'pointermove') invalidate();
    }
  });
});

window.addEventListener('resize', resize);
let safeAreaSub = null;

function invalidate() {
  if (paused || frameId !== null) return;
  last = performance.now();
  frameId = requestAnimationFrame(frame);
}

function frame(now) {
  frameId = null;
  if (paused) return;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const animating = active?.update && active.update(dt) !== false;
  render();
  markReady();
  if (animating && frameId === null) frameId = requestAnimationFrame(frame);
}

async function loadFont() {
  let family = typeof dy !== 'undefined' && typeof dy.loadFont === 'function' ? dy.loadFont(FONT_PATH) : null;
  if (!family && typeof FontFace === 'function' && document.fonts) {
    const face = await new FontFace('KachaForestFont', 'url(' + FONT_PATH + ')').load();
    document.fonts.add(face);
    family = face.family;
  }
  if (family) {
    font = JSON.stringify(family) + ', sans-serif';
    invalidate();
  }
}

function pauseForBackground() {
  paused = true;
  hiddenByBackground = true;
  active?.cancelPress?.();
  audioManager?.setPaused?.(true);
  kachaStore?.flush?.();
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
}

function resumeFromBackground(nextScene, isShowEvent) {
  paused = false;
  audioManager?.setPaused?.(false);
  if (isShowEvent && hiddenByBackground) {
    pausedFromBg = true;
  }
  hiddenByBackground = false;
  if (isShowEvent) {
    Promise.resolve(kachaStore.start())
      .then(syncAudioFromStore)
      .catch(function (err) {
        console.warn('[storage] 恢复云存档失败', err);
      });
  }
  switchScene(nextScene);
  if (readyCalled && isShowEvent) setTimeout(prefetchDetailIfFeed, 0);
  invalidate();
}

// ---------------- 启动 ----------------
if (typeof dy !== 'undefined' && typeof dy.setPreferredFramesPerSecond === 'function') {
  dy.setPreferredFramesPerSecond(60);
}

if (typeof dy !== 'undefined' && typeof dy.watchSafeArea === 'function') {
  safeAreaSub = dy.watchSafeArea(function (next) {
    snapshot = next;
    relayout(applyCanvasSize());
  });
}

window.addEventListener('pagehide', function (event) {
  kachaStore?.flush?.();
  audioManager?.setPaused?.(true);
  if (event && event.persisted) return;
  safeAreaSub?.unsubscribe();
});

document.addEventListener('visibilitychange', function () {
  if (document.hidden) {
    pauseForBackground();
  } else if (paused && hiddenByBackground) {
    resumeFromBackground(wanted, true);
  }
});

if (typeof dy !== 'undefined' && typeof dy.onLifecycleChange === 'function') {
  dy.onLifecycleChange(function (state) {
    if (!state || !state.visible) {
      pauseForBackground();
      return;
    }
    resumeFromBackground(state.scene ?? 'feed', state.type === 'show');
  });
}
