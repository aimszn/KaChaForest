/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0 — Detail 完整详情页场景
 *
 * 能力延展：
 * - 与 Feed 共享 ES 模块单例 session，进详情页无缝接续当前盲盒/局内状态；冷启动 (--scene detail) 从树桩首屏开始。
 * - 严格避开详情页右侧 44dp（设计坐标 88px）宿主左滑进个人页拦截区与安全区避让带。
 * - 完整 4 手势：单击/连击捏叶与摇树梢、横扫聚堆（沙沙声）、长按 0.5s 爆裂叶堆/树王巨叶（支持 4 次点击兜底）。
 * - 顶部四大功能胶囊（>= 88x88）：盲盒 / 听声 / 标本 / 音效静音。
 * - 50 露珠保底兑换新树（未拥有树种且露珠 >= 50 时于树桩页与结算处方卡展示）。
 */

import { forestBackdrop } from '../src/forest-bg.js';
import { TREES } from '../src/trees-data.js';
import {
  DEW_GUARANTEE_COST,
  backToStump,
  buildSharePayload,
  closeSharePreview,
  cycleClimate,
  endHold,
  enterAchievementsMode,
  enterLevelsMode,
  enterSpecimensMode,
  enterZenMode,
  getActiveBiome,
  getActiveClimate,
  getActiveTree,
  getBlindBoxRect,
  getCanopyRect,
  getStumpNormalizedPos,
  openSharePreview,
  redeemDewBlindBox,
  renderSessionWorld,
  session,
  setAchievementPage,
  setSpecimenPage,
  skipOpening,
  startBlindBoxDraw,
  startHold,
  startLevel,
  swipeMove,
  switchZenTree,
  tapAt,
  tapSpecimenLeaf,
  toggleShareCardType,
  updateHold,
  updateSession,
} from '../src/kacha-core.js';
import { exportSharePosterPng } from '../src/share-card.js';
import {
  drawAchievementToast,
  drawAchievementsGallery,
  drawBlindBoxRevealCard,
  drawLevelMap,
  drawPauseBanner,
  drawSettlementPrescription,
  drawSharePreviewOverlay,
  drawSpecimenSoundboard,
  drawTopHud,
  drawWoodButton,
  drawZenControls,
  hitRect,
} from '../src/ui-components.js';
import { ACHIEVEMENTS } from '../src/achievements.js';

const SWIPE_START_PX = 24;
const SWIPE_RATIO = 1.5;
const RIGHT_EDGE_GUARD_PX = 88; // 右侧 44dp 宿主左滑热区保护

export function prepareScene() {
  return Promise.resolve();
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

function pointInSimpleRect(p, r) {
  return Boolean(p && r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
}

export function createScene() {
  let app = null;
  let gesture = null;
  let hudRects = {};
  let settlementRects = {};
  let specimenRects = { cards: [] };
  let levelRects = { levels: [] };
  let achievementRects = {};
  let shareRects = {};
  let zenRects = {};
  let redeemBtnRect = null;

  function clearGesture() {
    if (gesture && gesture.holdActive) {
      endHold(app);
    }
    gesture = null;
  }

  function isInsidePlayableGestureZone(p) {
    if (!app || !p) return false;
    if (p.x > app.W - RIGHT_EDGE_GUARD_PX) return false;
    return app.isPointInteractive(p);
  }

  function computeStumpRedeemRect() {
    if (!app || !app.box || session.mode !== 'stump') return null;
    const st = app.store ? app.store.getState() : { dewDrops: 0, unlockedTrees: [] };
    const dewDrops = st.dewDrops || 0;
    const unlockedCount = Array.isArray(st.unlockedTrees) ? st.unlockedTrees.length : 1;
    if (dewDrops < DEW_GUARANTEE_COST || unlockedCount >= TREES.length) return null;

    const br = getBlindBoxRect(app, app.box, 'detail');
    const preferredY = Math.min(app.safe.bottom - 76, br.y + br.h + 98);
    const placed = app.placeCenteredHitbox({
      width: 340,
      height: 92,
      hardMinWidth: 260,
      preferredY,
      bottomGap: 26,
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

  function syncAmbientAndMix() {
    if (!app || !app.audio) return;
    const st = app.store ? app.store.getState() : {};
    const climate = getActiveClimate();
    if (typeof app.audio.startAmbient === 'function') {
      app.audio.startAmbient(climate.id, {
        campfire: Boolean(st.mixCampfire),
        stream: Boolean(st.mixStream),
      });
    }
    if (typeof app.audio.updateMix === 'function') {
      app.audio.updateMix({
        campfire: Boolean(st.mixCampfire),
        stream: Boolean(st.mixStream),
      });
    }
  }

  function handleHudTap(p) {
    if (session.mode === 'share_preview') return false;
    if (hitRect(p, hudRects.levels) || hitRect(p, hudRects.stump)) {
      clearGesture();
      if (session.mode === 'levels') {
        backToStump(app);
      } else {
        enterLevelsMode(app);
      }
      return true;
    }
    if (hitRect(p, hudRects.zen)) {
      clearGesture();
      enterZenMode(app);
      return true;
    }
    if (hitRect(p, hudRects.specimens)) {
      clearGesture();
      enterSpecimensMode(app);
      return true;
    }
    if (hitRect(p, hudRects.muted)) {
      const nextMuted = app.store.toggleSetting('muted');
      app.audio?.setMuted?.(nextMuted);
      app.vibrate?.();
      app.invalidate();
      return true;
    }
    if (session.mode === 'stump' && hitRect(p, hudRects.climate)) {
      cycleClimate(app);
      return true;
    }
    return false;
  }

  function handleModeButtonTap(p) {
    if (session.mode === 'share_preview') {
      if (hitRect(p, shareRects.close)) {
        closeSharePreview(app);
        return true;
      }
      if (hitRect(p, shareRects.switchType)) {
        toggleShareCardType(app);
        return true;
      }
      if (hitRect(p, shareRects.savePoster)) {
        const res = exportSharePosterPng(buildSharePayload(app));
        session.shareState.exportMessage = res.message || '高清海报已生成';
        session.shareState.exportTimer = 3.2;
        app.vibrate?.();
        app.invalidate();
        return true;
      }
      return true;
    }

    if (session.mode === 'levels') {
      if (hitRect(p, levelRects.blindBox)) {
        backToStump(app);
        return true;
      }
      if (hitRect(p, levelRects.achievements)) {
        enterAchievementsMode(app);
        return true;
      }
      const list = levelRects.levels || [];
      for (let i = 0; i < list.length; i += 1) {
        const item = list[i];
        if (hitRect(p, item)) {
          if (item.unlocked) {
            startLevel(app, item.levelId);
          } else {
            app.vibrate?.();
          }
          return true;
        }
      }
      return true;
    }

    if (session.mode === 'achievements') {
      if (hitRect(p, achievementRects.tabSpecimens)) {
        enterSpecimensMode(app);
        return true;
      }
      if (hitRect(p, achievementRects.tabAchievements)) {
        return true;
      }
      if (hitRect(p, achievementRects.prevPage)) {
        const totalPages = Math.max(1, Math.ceil(ACHIEVEMENTS.length / 6));
        setAchievementPage((session.achievementPage - 1 + totalPages) % totalPages);
        app.invalidate();
        return true;
      }
      if (hitRect(p, achievementRects.nextPage)) {
        const totalPages = Math.max(1, Math.ceil(ACHIEVEMENTS.length / 6));
        setAchievementPage((session.achievementPage + 1) % totalPages);
        app.invalidate();
        return true;
      }
      if (hitRect(p, achievementRects.shareProfile)) {
        openSharePreview(app, 'achievement');
        return true;
      }
      return true;
    }

    if (session.mode === 'stump' && redeemBtnRect && hitRect(p, redeemBtnRect)) {
      redeemDewBlindBox(app);
      return true;
    }

    if (session.mode === 'settlement') {
      if (settlementRects.nextLevel && hitRect(p, settlementRects.nextLevel)) {
        startLevel(app, session.settlement.nextLevelId);
        return true;
      }
      if (settlementRects.retryLevel && hitRect(p, settlementRects.retryLevel) && session.settlement.levelId) {
        startLevel(app, session.settlement.levelId);
        return true;
      }
      if (hitRect(p, settlementRects.drawAgain)) {
        startBlindBoxDraw(app, false);
        return true;
      }
      if (settlementRects.share && hitRect(p, settlementRects.share)) {
        openSharePreview(app, 'settlement');
        return true;
      }
      if (settlementRects.levels && hitRect(p, settlementRects.levels)) {
        enterLevelsMode(app);
        return true;
      }
      if (settlementRects.achievements && hitRect(p, settlementRects.achievements)) {
        enterAchievementsMode(app);
        return true;
      }
      if (settlementRects.redeemNew && hitRect(p, settlementRects.redeemNew)) {
        redeemDewBlindBox(app);
        return true;
      }
      if (hitRect(p, settlementRects.zen)) {
        enterZenMode(app);
        return true;
      }
      if (hitRect(p, settlementRects.specimens)) {
        enterSpecimensMode(app);
        return true;
      }
      return true;
    }

    if (session.mode === 'specimens') {
      if (hitRect(p, specimenRects.tabAchievements)) {
        enterAchievementsMode(app);
        return true;
      }
      if (hitRect(p, specimenRects.prevPage)) {
        setSpecimenPage((session.specimens.page + 2) % 3);
        app.invalidate();
        return true;
      }
      if (hitRect(p, specimenRects.nextPage)) {
        setSpecimenPage((session.specimens.page + 1) % 3);
        app.invalidate();
        return true;
      }
      const cards = specimenRects.cards || [];
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        if (hitRect(p, card)) {
          if (card.unlocked) {
            tapSpecimenLeaf(app, card.treeId, card.leafX, card.leafY);
          } else {
            app.vibrate?.();
          }
          return true;
        }
      }
      return true;
    }

    if (session.mode === 'zen') {
      if (hitRect(p, zenRects.prevTree)) {
        switchZenTree(app, -1);
        return true;
      }
      if (hitRect(p, zenRects.nextTree)) {
        switchZenTree(app, 1);
        return true;
      }
      if (hitRect(p, zenRects.climate)) {
        cycleClimate(app);
        return true;
      }
      if (zenRects.campfire && hitRect(p, zenRects.campfire)) {
        const nextCamp = app.store.toggleSetting('mixCampfire');
        const st = app.store.getState();
        app.audio?.updateMix?.({ campfire: nextCamp, stream: Boolean(st.mixStream) });
        app.invalidate();
        return true;
      }
      if (zenRects.stream && hitRect(p, zenRects.stream)) {
        const nextStream = app.store.toggleSetting('mixStream');
        const st = app.store.getState();
        app.audio?.updateMix?.({ campfire: Boolean(st.mixCampfire), stream: nextStream });
        app.invalidate();
        return true;
      }
      if (zenRects.stardust && hitRect(p, zenRects.stardust)) {
        app.store.toggleSetting('fxStardust');
        app.invalidate();
        return true;
      }
    }

    return false;
  }

  return {
    mount(hostApp) {
      app = hostApp;
      clearGesture();
      getBlindBoxRect(app, app.box, 'detail');
      updateSession(0.016, app, app.box, 'detail');
      redeemBtnRect = computeStumpRedeemRect();
      syncAmbientAndMix();
    },

    unmount() {
      clearGesture();
      hudRects = {};
      settlementRects = {};
      specimenRects = { cards: [] };
      levelRects = {};
      achievementRects = {};
      shareRects = {};
      zenRects = {};
      redeemBtnRect = null;
      app = null;
    },

    cancelPress() {
      clearGesture();
    },

    onLayout() {
      clearGesture();
      if (app) {
        getBlindBoxRect(app, app.box, 'detail');
        redeemBtnRect = computeStumpRedeemRect();
      }
    },

    update(dt) {
      if (!app) return false;
      const climate = getActiveClimate();
      const tree = getActiveTree();
      forestBackdrop.update(dt, climate.id, tree.visual.bgTheme);
      if (!app.pausedFromBg) {
        if (gesture && gesture.holdActive && gesture.mode !== 'swipe') {
          gesture.holdElapsed += Math.min(0.05, Math.max(0, Number(dt) || 0.016));
          const popped = updateHold(dt, gesture.lastP, app);
          if (popped) {
            gesture.holdActive = false;
            gesture.holdPopped = true;
          }
        } else if (gesture && gesture.mode === 'pending') {
          gesture.holdElapsed += Math.min(0.05, Math.max(0, Number(dt) || 0.016));
        }
        updateSession(dt, app, app.box, 'detail');
      }
      return true;
    },

    onPointer(type, p, e) {
      if (!app || !app.box || !e) return;

      if (type === 'pointerdown') {
        if (app.pausedFromBg) {
          app.dismissBgPause();
          return;
        }

        if (session.mode === 'opening') {
          skipOpening(app);
          return;
        }

        if (handleHudTap(p)) return;
        if (handleModeButtonTap(p)) return;

        // 严格避开详情页右侧 44dp 宿主左滑进个人页拦截区与不可交互区域
        if (!isInsidePlayableGestureZone(p)) return;

        if (session.mode === 'stump') {
          tapAt(p, app, app.box, 'detail');
          return;
        }

        if (session.mode === 'playing' || session.mode === 'zen') {
          clearGesture();
          const startedHold = startHold(p, app);
          gesture = {
            id: e.pointerId,
            startP: { x: p.x, y: p.y },
            lastP: { x: p.x, y: p.y },
            mode: 'pending',
            holdActive: startedHold,
            holdPopped: false,
            holdElapsed: 0,
          };
          app.invalidate();
        }
        return;
      }

      if (!gesture || e.pointerId !== gesture.id) return;

      if (type === 'pointermove') {
        if (p.x > app.W - RIGHT_EDGE_GUARD_PX) {
          clearGesture();
          return;
        }
        const totalDx = p.x - gesture.startP.x;
        const totalDy = p.y - gesture.startP.y;
        const stepDx = p.x - gesture.lastP.x;
        const stepDy = p.y - gesture.lastP.y;

        if (
          gesture.mode !== 'swipe' &&
          Math.abs(totalDx) > Math.abs(totalDy) * SWIPE_RATIO &&
          Math.hypot(totalDx, totalDy) > SWIPE_START_PX
        ) {
          if (gesture.holdActive) {
            endHold(app);
            gesture.holdActive = false;
          }
          gesture.mode = 'swipe';
        }

        if (gesture.mode === 'swipe' && isInsidePlayableGestureZone(p)) {
          swipeMove(p, gesture.lastP, stepDx, stepDy, app, app.box);
        }

        gesture.lastP = { x: p.x, y: p.y };
        return;
      }

      if (type === 'pointerup' || type === 'pointercancel') {
        const current = gesture;
        gesture = null;
        const chargeBeforeEnd = session.hold.charge;
        if (current.holdActive) {
          endHold(app);
        }

        if (
          type === 'pointerup' &&
          current.mode !== 'swipe' &&
          !current.holdPopped &&
          chargeBeforeEnd < 0.82 &&
          current.holdElapsed < 0.42 &&
          isInsidePlayableGestureZone(p)
        ) {
          const canopy = getCanopyRect(app, app.box, 'detail');
          const hitLeaf = session.leaves.some((l) => Math.hypot(p.x - l.x, p.y - l.y) <= l.hitRadius + 8);
          if (!hitLeaf && pointInSimpleRect(p, canopy)) {
            forestBackdrop.shakeCanopy(p.x / app.W);
          }
          tapAt(p, app, app.box, 'detail');
        }
      }
    },

    render(ctx) {
      if (!app || !ctx) return;
      const climate = getActiveClimate();
      const tree = getActiveTree();
      const { stumpX, stumpY } = getStumpNormalizedPos(app, app.box, 'detail');
      const showStump = session.mode === 'stump' || session.mode === 'opening';
      const dimAlpha =
        session.mode === 'specimens' || session.mode === 'achievements' || session.mode === 'levels'
          ? 0.44
          : session.mode === 'settlement'
            ? 0.30
            : 0;

      forestBackdrop.drawFullScreenBackground(ctx, app.canvas, {
        climateId: climate.id,
        biomeId: getActiveBiome().id,
        bgTheme: tree.visual.bgTheme,
        showStump,
        stumpX,
        stumpY,
        feverAlpha: session.mode === 'playing' && session.isFever ? 0.9 : 0,
        dimAlpha,
        time: session.time,
      });

      if (!app.box) return;
      app.applyDesignTransform(ctx);

      // 1. 世界层（标本音板隐藏背景叶堆，仍渲染粒子气泡反馈）
      renderSessionWorld(ctx, app);

      // 2. 顶部四大功能胶囊与状态 HUD
      if (session.mode !== 'opening') {
        hudRects = drawTopHud(ctx, app, session, 'detail');
      } else {
        hudRects = {};
      }

      // 3. 按当前模式渲染对应内容层
      if (session.mode === 'stump') {
        settlementRects = {};
        zenRects = {};
        specimenRects = { cards: [] };

        const br = getBlindBoxRect(app, app.box, 'detail');
        const hintY = Math.max(app.safe.top + 258, br.y - 62);
        const hintBand = app.centeredBand(hintY, hintY + 48);
        const hintW = Math.min(hintBand.width, 410);
        const hintX = app.W / 2 - hintW / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(72, 48, 22, 0.58)';
        drawRoundedPill(ctx, hintX, hintY, hintW, 48, 24);
        ctx.fill();
        ctx.fillStyle = '#FFF6DE';
        app.drawFittedText(ctx, '点盲盒开抽 · 轻点飘叶听脆响', app.W / 2, hintY + 25, hintW - 28, 38, {
          fontSize: 28,
          minFontSize: 22,
          fontWeight: 'bold',
          fontFamily: app.font,
          maxLines: 1,
        });
        ctx.restore();

        // 50 露珠兑换新树入口，否则展示收集进度条文案
        redeemBtnRect = computeStumpRedeemRect();
        if (redeemBtnRect) {
          drawWoodButton(ctx, app, redeemBtnRect, '兑换新树', {
            variant: 'gold',
            fontSize: 32,
            subLabel: `消耗${DEW_GUARANTEE_COST}露珠保底新树`,
          });
        } else {
          const st = app.store ? app.store.getState() : { unlockedTrees: [] };
          const unlockedCount = Array.isArray(st.unlockedTrees) ? st.unlockedTrees.length : 0;
          const infoY = app.safe.bottom - 52;
          const infoBand = app.centeredBand(infoY - 26, infoY + 26);
          const infoW = Math.min(infoBand.width, 440);
          ctx.save();
          ctx.fillStyle = 'rgba(255, 248, 232, 0.82)';
          drawRoundedPill(ctx, app.W / 2 - infoW / 2, infoY - 24, infoW, 48, 24);
          ctx.fill();
          ctx.fillStyle = '#5B3D1F';
          const text = unlockedCount >= TREES.length
            ? `已集齐 ${TREES.length}/${TREES.length} 全部树种 · 森林收藏家`
            : `已收集 ${unlockedCount}/${TREES.length} · 集满 5 种解锁篝火/溪流`;
          app.drawFittedText(ctx, text, app.W / 2, infoY + 1, infoW - 26, 38, {
            fontSize: 28,
            minFontSize: 20,
            fontWeight: 'bold',
            fontFamily: app.font,
            maxLines: 1,
          });
          ctx.restore();
        }
      } else if (session.mode === 'opening') {
        redeemBtnRect = null;
        drawBlindBoxRevealCard(ctx, app, session);
      } else if (session.mode === 'playing') {
        redeemBtnRect = null;
        settlementRects = {};
        zenRects = {};
        specimenRects = { cards: [] };

        // 波次 1/2 温和不打扰的手势提示
        if (session.wave <= 2 && !session.kingSpawned) {
          const gY = app.safe.bottom - 52;
          const gBand = app.centeredBand(gY - 26, gY + 26);
          const gW = Math.min(gBand.width, 430);
          ctx.save();
          ctx.fillStyle = 'rgba(72, 48, 22, 0.62)';
          drawRoundedPill(ctx, app.W / 2 - gW / 2, gY - 24, gW, 48, 24);
          ctx.fill();
          ctx.fillStyle = '#FFF6DE';
          app.drawFittedText(ctx, '点碎落叶 · 横扫聚堆 · 长按爆裂', app.W / 2, gY + 1, gW - 28, 38, {
            fontSize: 28,
            minFontSize: 22,
            fontWeight: 'bold',
            fontFamily: app.font,
            maxLines: 1,
          });
          ctx.restore();
        }
      } else if (session.mode === 'settlement') {
        redeemBtnRect = null;
        zenRects = {};
        specimenRects = { cards: [] };
        settlementRects = drawSettlementPrescription(ctx, app, session, 'detail');
      } else if (session.mode === 'zen') {
        redeemBtnRect = null;
        settlementRects = {};
        specimenRects = { cards: [] };
        zenRects = drawZenControls(ctx, app, session);
      } else if (session.mode === 'specimens') {
        redeemBtnRect = null;
        settlementRects = {};
        zenRects = {};
        levelRects = { levels: [] };
        achievementRects = {};
        specimenRects = drawSpecimenSoundboard(ctx, app, session, session.specimens.page);
      } else if (session.mode === 'levels') {
        redeemBtnRect = null;
        settlementRects = {};
        zenRects = {};
        specimenRects = { cards: [] };
        achievementRects = {};
        levelRects = drawLevelMap(ctx, app, session);
      } else if (session.mode === 'achievements') {
        redeemBtnRect = null;
        settlementRects = {};
        zenRects = {};
        specimenRects = { cards: [] };
        levelRects = { levels: [] };
        achievementRects = drawAchievementsGallery(ctx, app, session);
      } else if (session.mode === 'share_preview') {
        redeemBtnRect = null;
        shareRects = drawSharePreviewOverlay(ctx, app, session, buildSharePayload(app));
      }

      // 3.5. 成就解锁瞬时轻量提示条
      drawAchievementToast(ctx, app, session);

      // 4. 后台切回内联暂停提示
      if (app.pausedFromBg) {
        drawPauseBanner(ctx, app);
      }
    },
  };
}
