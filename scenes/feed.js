/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0 — Feed 沉浸流场景
 *
 * 严格遵守抖音 Feed 容器规范：
 * - 100% 全屏铺满手绘森林背景，零黑边、零画中画框。
 * - 严格仅支持独立单击（TAP_SLOP = 24，TAP_TIME = 750），忽略拖拽、滑动、长按、双击、连击间隔。
 * - 零业务弹窗、零 Toast、零 Tips、零二级面板、零底部 Tabbar。
 * - 底部安全区内仅设一个主视觉行动按钮：「开启完整解压馆」，点击调用 app.enterDetail()。
 */

import { forestBackdrop } from '../src/forest-bg.js';
import {
  backToStump,
  getActiveBiome,
  getActiveClimate,
  getActiveTree,
  getBlindBoxRect,
  getStumpNormalizedPos,
  renderSessionWorld,
  session,
  startBlindBoxDraw,
  tapAt,
  updateSession,
} from '../src/kacha-core.js';
import {
  drawBlindBoxRevealCard,
  drawPauseBanner,
  drawSettlementPrescription,
  drawTopHud,
  drawWoodButton,
  hitRect,
} from '../src/ui-components.js';

const TAP_SLOP = 24;
const TAP_TIME = 750;

function computeDetailEntryRect(app) {
  const safeBottom = app.safe ? app.safe.bottom : 1170;
  const preferredY = safeBottom - 40 - 48;
  const placed = app.placeCenteredHitbox({
    width: 420,
    height: 96,
    hardMinWidth: 300,
    preferredY,
    bottomGap: 40,
    avoidGap: 16,
  });
  return {
    x: placed.x,
    y: placed.y,
    w: placed.width,
    h: placed.height,
    cx: placed.cx,
    cy: placed.cy,
  };
}

function drawRoundedPill(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function createScene() {
  let app = null;
  let press = null;
  let pressedTarget = '';
  let detailBtnRect = null;
  let settlementRects = {};

  function resetPress() {
    press = null;
    pressedTarget = '';
  }

  function refreshLayout() {
    if (!app) return;
    detailBtnRect = computeDetailEntryRect(app);
    getBlindBoxRect(app, app.box, 'feed');
  }

  function syncAmbient() {
    if (!app || !app.audio || typeof app.audio.startAmbient !== 'function') return;
    const climate = getActiveClimate();
    const st = app.store ? app.store.getState() : {};
    app.audio.startAmbient(climate.id, {
      campfire: Boolean(st.mixCampfire),
      stream: Boolean(st.mixStream),
    });
  }

  return {
    mount(hostApp) {
      app = hostApp;
      resetPress();
      // 若从详情页专属模式（静心听声/标本音板）返回 Feed，平滑回到盲盒树桩首屏；
      // stump / opening / playing / settlement 状态原样保留，与详情页无缝共享进度。
      if (
        session.mode === 'zen' ||
        session.mode === 'specimens' ||
        session.mode === 'levels' ||
        session.mode === 'achievements' ||
        session.mode === 'share_preview'
      ) {
        backToStump(app);
      }
      refreshLayout();
      updateSession(0.016, app, app.box, 'feed');
      syncAmbient();
    },

    unmount() {
      resetPress();
      settlementRects = {};
      app = null;
    },

    cancelPress() {
      if (pressedTarget) {
        resetPress();
        app?.invalidate?.();
      } else {
        press = null;
      }
    },

    onLayout() {
      resetPress();
      refreshLayout();
    },

    update(dt) {
      if (!app) return false;
      const climate = getActiveClimate();
      const tree = getActiveTree();
      forestBackdrop.update(dt, climate.id, tree.visual.bgTheme);
      if (!app.pausedFromBg) {
        updateSession(dt, app, app.box, 'feed');
      }
      return true;
    },

    onPointer(type, p, e) {
      if (!app || !app.box || !e) return null;

      if (type === 'pointerdown') {
        if (press && e.timeStamp - press.time <= TAP_TIME) {
          return null;
        }
        if (!detailBtnRect) refreshLayout();
        let target = '';
        if (app.pausedFromBg) {
          target = 'pause';
        } else if (hitRect(p, detailBtnRect)) {
          target = 'detail';
        } else if (session.mode === 'settlement' && hitRect(p, settlementRects.drawAgain)) {
          target = 'drawAgain';
        }
        press = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          time: e.timeStamp,
          moved: false,
          target,
        };
        pressedTarget = target;
        if (target) app.invalidate();
        return null;
      }

      if (!press || e.pointerId !== press.id) return null;

      const dist = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      if (!Number.isFinite(dist) || dist > TAP_SLOP) {
        // 超过单击容差或坐标异常视为放弃本次点按，避免阻断信息流滑动
        const hadTarget = Boolean(pressedTarget);
        resetPress();
        if (hadTarget) app.invalidate();
        return null;
      }

      if (type === 'pointermove') {
        return null;
      }

      if (type === 'pointercancel') {
        const hadTarget = Boolean(pressedTarget);
        resetPress();
        if (hadTarget) app.invalidate();
        return null;
      }

      if (type === 'pointerup') {
        const elapsed = e.timeStamp - press.time;
        const tapTarget = press.target;
        const validTap = !press.moved && elapsed <= TAP_TIME;
        resetPress();
        if (!validTap) {
          app.invalidate();
          return null;
        }

        if (app.pausedFromBg) {
          app.dismissBgPause();
          return null;
        }

        if (tapTarget === 'detail') {
          if (hitRect(p, detailBtnRect)) {
            app.vibrate?.();
            return 'enter-detail';
          }
          return null;
        }

        if (tapTarget === 'drawAgain') {
          if (session.mode === 'settlement' && hitRect(p, settlementRects.drawAgain)) {
            startBlindBoxDraw(app, false);
          }
          return null;
        }

        if (app.isPointInteractive(p)) {
          tapAt(p, app, app.box, 'feed');
        }
      }
      return null;
    },

    render(ctx) {
      if (!app || !ctx) return;
      const climate = getActiveClimate();
      const tree = getActiveTree();
      const { stumpX, stumpY } = getStumpNormalizedPos(app, app.box, 'feed');
      const showStump = session.mode === 'stump' || session.mode === 'opening';

      forestBackdrop.drawFullScreenBackground(ctx, app.canvas, {
        climateId: climate.id,
        biomeId: getActiveBiome().id,
        bgTheme: tree.visual.bgTheme,
        showStump,
        stumpX,
        stumpY,
        feverAlpha: 0,
        dimAlpha: session.mode === 'settlement' ? 0.28 : 0,
        time: session.time,
      });

      if (!app.box) return;
      detailBtnRect = computeDetailEntryRect(app);
      app.applyDesignTransform(ctx);

      // 1. 世界层：盲盒、飘叶、三波次落叶、粒子、拟声气泡
      renderSessionWorld(ctx, app);

      // 2. 展示层 UI（经 centeredBand 对称居中）
      if (session.mode === 'stump') {
        drawTopHud(ctx, app, session, 'feed');
        const br = getBlindBoxRect(app, app.box, 'feed');
        const hintBand = app.centeredBand(br.y - 68, br.y - 12);
        const hintW = Math.min(hintBand.width, 360);
        const hintH = 46;
        const hintX = app.W / 2 - hintW / 2;
        const hintY = Math.max(app.safe.top + 160, br.y - 62);
        ctx.save();
        ctx.fillStyle = 'rgba(72, 48, 22, 0.56)';
        drawRoundedPill(ctx, hintX, hintY, hintW, hintH, 23);
        ctx.fill();
        ctx.fillStyle = '#FFF6DE';
        app.drawFittedText(ctx, '轻点盲盒或飘叶听脆响', app.W / 2, hintY + hintH / 2 + 1, hintW - 28, hintH - 8, {
          fontSize: 28,
          minFontSize: 22,
          fontWeight: 'bold',
          fontFamily: app.font,
          maxLines: 1,
        });
        ctx.restore();
        settlementRects = {};
      } else if (session.mode === 'opening') {
        drawBlindBoxRevealCard(ctx, app, session);
        settlementRects = {};
      } else if (session.mode === 'playing') {
        drawTopHud(ctx, app, session, 'feed');
        settlementRects = {};
      } else if (session.mode === 'settlement') {
        settlementRects = drawSettlementPrescription(ctx, app, session, 'feed');
      }

      // 3. Feed 唯一主行动按钮（进入完整解压馆）
      if (detailBtnRect) {
        drawWoodButton(ctx, app, detailBtnRect, '开启完整解压馆', {
          variant: 'primary',
          pressed: pressedTarget === 'detail',
          fontSize: 38,
        });
      }

      // 4. 后台切回内联暂停提示
      if (app.pausedFromBg) {
        drawPauseBanner(ctx, app);
      }
    },
  };
}
