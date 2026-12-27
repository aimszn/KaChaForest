/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0
 * 纯 Canvas 2D 治愈木质/奶油/林金风格 UI 组件库。
 *
 * 规范红线：
 * - 零弹窗、零 Toast、零 DOM、零底部 Tabbar。
 * - 正文字号 >= 28px，按钮与标题 >= 36px，所有可点击热区 >= 88x88 设计像素。
 * - 展示型 UI 经 app.centeredBand 居中，交互控件经 app.placeCenteredHitbox 居中避让，文字经 app.drawFittedText 无变形绘制。
 * - 仅使用默认 'source-over' 混合模式，不缓存 CanvasGradient，不使用 shadowBlur。
 */

import { RARITY_CONFIG, TREES, TREES_BY_ID } from './trees-data.js';
import { leafRenderer } from './leaf-renderer.js';
import { getBiomeById } from './biomes-data.js';
import { LEVELS, getLevelById, getLevelSkillProgress, getNextStarGapHint } from './levels-data.js';
import { ACHIEVEMENTS, drawAchievementBadge, getAchievementProgress, getGrowthRank } from './achievements.js';
import { renderSharePoster } from './share-card.js';
import { DEW_GUARANTEE_COST, WAVE_SPECS, getActiveBiome, getActiveClimate, getActiveLevel, getActiveTree } from './kacha-core.js';

export const SPECIMENS_PER_PAGE = 6; // 3 页：6 (N+银杏) / 6 (R+SR) / 2 (SSR 传说古木大卡)

export function hitRect(p, r) {
  return Boolean(p && r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
}

function normalizeRect(r) {
  if (!r) return null;
  const w = r.w !== undefined ? r.w : r.width;
  const h = r.h !== undefined ? r.h : r.height;
  return { x: r.x, y: r.y, w, h, cx: r.x + w / 2, cy: r.y + h / 2 };
}

function roundRectPath(ctx, x, y, w, h, r) {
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

function drawCreamPanel(ctx, x, y, w, h, radius = 28, borderCol = 'rgba(128, 92, 52, 0.34)') {
  // 柔和几何偏移阴影
  ctx.fillStyle = 'rgba(54, 34, 16, 0.18)';
  roundRectPath(ctx, x + 4, y + 8, w, h, radius);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(255, 250, 238, 0.96)');
  grad.addColorStop(1, 'rgba(244, 232, 206, 0.96)');
  ctx.fillStyle = grad;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fill();

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 内层细金线装饰
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, x + 6, y + 6, w - 12, h - 12, Math.max(8, radius - 6));
  ctx.stroke();
}

/**
 * 暖木/林金质感按钮组件。
 */
export function drawWoodButton(ctx, app, rawRect, label, opts = {}) {
  const rect = normalizeRect(rawRect);
  if (!ctx || !rect) return null;

  const variant = opts.variant || 'primary';
  const pressed = Boolean(opts.pressed);
  const subLabel = opts.subLabel || '';
  const fontSize = opts.fontSize || (subLabel ? 32 : variant === 'pill' ? 28 : 36);
  const pad = pressed ? 3 : 0;
  const x = rect.x + pad;
  const y = rect.y + pad;
  const w = Math.max(20, rect.w - pad * 2);
  const h = Math.max(20, rect.h - pad * 2);
  const r = Math.min(h / 2, opts.radius !== undefined ? opts.radius : h / 2);

  ctx.save();
  // 底部立体木沿阴影
  if (!pressed) {
    ctx.fillStyle = variant === 'gold'
      ? 'rgba(132, 86, 16, 0.42)'
      : variant === 'secondary' || variant === 'pill'
        ? 'rgba(66, 46, 26, 0.24)'
        : 'rgba(56, 72, 34, 0.42)';
    roundRectPath(ctx, x, y + 6, w, h, r);
    ctx.fill();
  }

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  let stroke = 'rgba(255, 246, 218, 0.55)';
  let textColor = '#FFF9EA';

  if (variant === 'gold') {
    grad.addColorStop(0, '#F6D365');
    grad.addColorStop(0.5, '#E4AD3A');
    grad.addColorStop(1, '#C98A22');
    stroke = '#FFF3C4';
    textColor = '#4B2E08';
  } else if (variant === 'secondary') {
    grad.addColorStop(0, 'rgba(255, 248, 232, 0.94)');
    grad.addColorStop(1, 'rgba(232, 214, 180, 0.94)');
    stroke = 'rgba(134, 96, 52, 0.45)';
    textColor = '#5B3D1F';
  } else if (variant === 'pill') {
    grad.addColorStop(0, opts.active ? '#6E914E' : 'rgba(255, 248, 232, 0.88)');
    grad.addColorStop(1, opts.active ? '#4F6E35' : 'rgba(235, 220, 188, 0.88)');
    stroke = opts.active ? 'rgba(232, 246, 204, 0.85)' : 'rgba(128, 92, 52, 0.38)';
    textColor = opts.active ? '#FFFDF4' : '#563B20';
  } else {
    // primary: 温暖森绿木质主按钮
    grad.addColorStop(0, '#729A52');
    grad.addColorStop(0.5, '#597E3D');
    grad.addColorStop(1, '#43632C');
    stroke = 'rgba(244, 248, 216, 0.72)';
    textColor = '#FFFBF0';
  }

  ctx.fillStyle = grad;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 顶部柔和光泽
  ctx.fillStyle = variant === 'secondary' || variant === 'pill'
    ? 'rgba(255, 255, 255, 0.36)'
    : 'rgba(255, 250, 226, 0.22)';
  roundRectPath(ctx, x + 12, y + 6, Math.max(10, w - 24), Math.max(8, h * 0.28), r * 0.5);
  ctx.fill();

  ctx.fillStyle = textColor;
  const fontFamily = app ? app.font : 'sans-serif';
  if (subLabel) {
    app.drawFittedText(ctx, label, x + w / 2, y + h * 0.38, w - 24, h * 0.45, {
      fontSize,
      minFontSize: 24,
      fontWeight: 'bold',
      fontFamily,
      maxLines: 1,
    });
    ctx.fillStyle = variant === 'gold' ? 'rgba(75, 46, 8, 0.84)' : 'rgba(255, 250, 236, 0.88)';
    app.drawFittedText(ctx, subLabel, x + w / 2, y + h * 0.72, w - 24, h * 0.3, {
      fontSize: 24,
      minFontSize: 18,
      fontFamily,
      maxLines: 1,
    });
  } else {
    app.drawFittedText(ctx, label, x + w / 2, y + h / 2 + 1, w - 24, h - 14, {
      fontSize,
      minFontSize: 24,
      fontWeight: 'bold',
      fontFamily,
      maxLines: 1,
    });
  }
  ctx.restore();
  return rect;
}

/**
 * 顶部极简 HUD：
 * - 无任何倒计时！仅显示波次进度条、解压值、Fever 光晕、每日气候胶囊。
 * - detail 模式额外渲染：静音 / 静心听声 / 标本音板 / 盲盒森林（全部 >= 88x88）。
 */
export function drawTopHud(ctx, app, session, mode = 'feed', actionsLayout = null) {
  const rects = {};
  if (!ctx || !app) return rects;

  const isDetail = mode === 'detail';
  const climate = getActiveClimate();
  const topY = app.safe ? app.safe.top : 234;
  const band = app.centeredBand(topY, topY + (isDetail ? 164 : 120));
  const st = app.store ? app.store.getState() : { dewDrops: 0, unlockedTrees: [] };
  const muted = Boolean(app.audio && app.audio.isMuted && app.audio.isMuted());

  ctx.save();

  // 1. 详情页顶部功能胶囊行（>= 88x88）
  if (isDetail && session.mode !== 'opening' && session.mode !== 'share_preview') {
    const rowY = (actionsLayout && actionsLayout.y !== undefined) ? actionsLayout.y : topY + 4;
    const gap = 10;
    const btnH = 88;
    const maxW = Math.min(band.width, 540);
    const items = [
      { key: 'levels', label: '巡游', active: session.mode === 'levels' || session.mode === 'stump' || session.mode === 'playing' },
      { key: 'zen', label: '听声', active: session.mode === 'zen' },
      { key: 'specimens', label: '图鉴', active: session.mode === 'specimens' || session.mode === 'achievements' },
      { key: 'muted', label: muted ? '静音' : '音效', active: !muted },
    ];
    const btnW = Math.max(88, Math.floor((maxW - gap * (items.length - 1)) / items.length));
    const totalW = btnW * items.length + gap * (items.length - 1);
    const startX = app.W / 2 - totalW / 2;

    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      const r = { x: startX + i * (btnW + gap), y: rowY, w: btnW, h: btnH };
      drawWoodButton(ctx, app, r, it.label, {
        variant: 'pill',
        active: it.active,
        fontSize: 28,
        radius: 26,
      });
      rects[it.key] = r;
    }
    rects.stump = rects.levels;
  }

  // 2. 局内极简波次进度条 + 解压值 + Fever 条（零倒计时！）
  if (session.mode === 'playing') {
    const panelY = isDetail ? topY + 104 : topY + 2;
    const panelW = Math.min(band.width, isDetail ? 520 : 420);
    const panelH = isDetail ? 106 : 92;
    const px = app.W / 2 - panelW / 2;

    drawCreamPanel(ctx, px, panelY, panelW, panelH, 24, session.isFever ? '#E8B84E' : 'rgba(128, 92, 52, 0.32)');

    const lv = getActiveLevel();
    const specList = lv && Array.isArray(lv.waves) && lv.waves.length > 0 ? lv.waves : WAVE_SPECS;
    const spec = specList[Math.max(0, Math.min(specList.length - 1, session.wave - 1))] || WAVE_SPECS[0];
    const totalInWave = session.kingSpawned ? 1 : spec.count;
    const doneInWave = session.kingSpawned ? (session.kingDefeated ? 1 : 0) : Math.min(spec.count, session.waveCleared);
    const ratio = totalInWave > 0 ? doneInWave / totalInWave : 0;

    // 左侧波次文字
    ctx.fillStyle = '#5B3D1F';
    const biomeTag = lv ? `${lv.shortName} · ` : '';
    app.drawFittedText(
      ctx,
      session.kingSpawned ? '树王巨叶' : `${biomeTag}波次${session.wave}/3 剩${Math.max(0, totalInWave - doneInWave)}`,
      px + panelW * 0.37,
      panelY + 30,
      panelW * 0.64,
      36,
      { fontSize: 26, minFontSize: 20, fontWeight: 'bold', fontFamily: app.font, maxLines: 1 }
    );

    // 右侧柔和解压值
    ctx.fillStyle = '#B87222';
    app.drawFittedText(
      ctx,
      `${session.score}`,
      px + panelW * 0.80,
      panelY + 30,
      panelW * 0.28,
      38,
      { fontSize: 32, minFontSize: 24, fontWeight: 'bold', fontFamily: app.font, maxLines: 1 }
    );

    // 进度条底槽
    const barX = px + 22;
    const barY = panelY + (isDetail ? 60 : 54);
    const barW = panelW - 44;
    const barH = 18;
    ctx.fillStyle = 'rgba(128, 98, 62, 0.22)';
    roundRectPath(ctx, barX, barY, barW, barH, 9);
    ctx.fill();

    const fillW = Math.max(barH * 0.5, barW * Math.min(1, Math.max(0, ratio)));
    const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    barGrad.addColorStop(0, '#80A85B');
    barGrad.addColorStop(1, '#E6B84C');
    ctx.fillStyle = barGrad;
    roundRectPath(ctx, barX, barY, fillW, barH, 9);
    ctx.fill();

    // 详情页 Fever 极度酥脆光条
    if (isDetail && (session.feverEnergy > 4 || session.isFever)) {
      const fY = barY + 24;
      const fH = 10;
      ctx.fillStyle = 'rgba(182, 130, 32, 0.2)';
      roundRectPath(ctx, barX, fY, barW, fH, 5);
      ctx.fill();
      ctx.fillStyle = session.isFever ? '#FFCE44' : '#E5AE3A';
      roundRectPath(ctx, barX, fY, Math.max(8, barW * (session.feverEnergy / 100)), fH, 5);
      ctx.fill();
    }

    // 柔光波次标题胶囊
    if (session.waveBannerTimer > 0) {
      const a = Math.min(1, session.waveBannerTimer / 0.5);
      ctx.save();
      ctx.globalAlpha = a;
      const bw = Math.min(band.width, 340);
      const bx = app.W / 2 - bw / 2;
      const by = panelY + panelH + 12;
      ctx.fillStyle = 'rgba(72, 48, 22, 0.68)';
      roundRectPath(ctx, bx, by, bw, 46, 23);
      ctx.fill();
      ctx.fillStyle = '#FFF6DC';
      app.drawFittedText(ctx, session.waveTitle, app.W / 2, by + 24, bw - 28, 38, {
        fontSize: 28,
        minFontSize: 22,
        fontWeight: 'bold',
        fontFamily: app.font,
        maxLines: 1,
      });
      ctx.restore();
    } else if (isDetail && lv) {
      const skillProg = getLevelSkillProgress(lv, session.roundStats);
      if (skillProg) {
        const sw = Math.min(band.width, 248);
        const sx = app.W / 2 - sw / 2;
        const sy = panelY + panelH + 10;
        ctx.save();
        ctx.fillStyle = skillProg.met ? 'rgba(94, 134, 62, 0.86)' : 'rgba(66, 46, 26, 0.62)';
        roundRectPath(ctx, sx, sy, sw, 36, 18);
        ctx.fill();
        ctx.fillStyle = skillProg.met ? '#FFF8DC' : '#F4E8CA';
        const sLabel = skillProg.met
          ? `3星目标 ${skillProg.label} 已达成 ✓`
          : `3星 ${skillProg.label} ${skillProg.current}/${skillProg.target}`;
        app.drawFittedText(ctx, sLabel, app.W / 2, sy + 19, sw - 22, 28, {
          fontSize: 20,
          minFontSize: 15,
          fontWeight: 'bold',
          fontFamily: app.font,
          maxLines: 1,
        });
        ctx.restore();
      }
    }
  } else if (session.mode === 'stump') {
    // 树桩首屏：温暖标题 + 气候胶囊
    const titleY = isDetail ? topY + 148 : topY + 38;
    ctx.fillStyle = 'rgba(74, 46, 20, 0.45)';
    app.drawFittedText(ctx, '咔嚓森林', app.W / 2 + 2, titleY + 3, band.width, 72, {
      fontSize: 60,
      minFontSize: 42,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
    ctx.fillStyle = '#FFF9E8';
    app.drawFittedText(ctx, '咔嚓森林', app.W / 2, titleY, band.width, 72, {
      fontSize: 60,
      minFontSize: 42,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });

    // 每日气候与露珠芯片（显示当前森林生态区）
    const chipY = titleY + 60;
    const curBiome = getActiveBiome();
    const chipText = `${curBiome.region} · ${climate.label} · 露珠 ${st.dewDrops || 0}`;
    const chipW = Math.min(band.width, 430);
    const chipH = 52;
    const chipX = app.W / 2 - chipW / 2;
    ctx.fillStyle = 'rgba(255, 249, 236, 0.84)';
    roundRectPath(ctx, chipX, chipY - chipH / 2, chipW, chipH, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(134, 96, 52, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#5B3D1F';
    app.drawFittedText(ctx, chipText, app.W / 2, chipY + 1, chipW - 28, chipH - 8, {
      fontSize: 28,
      minFontSize: 22,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
    if (isDetail) {
      rects.climate = { x: chipX, y: chipY - 44, w: chipW, h: 88 };
    }
  }

  ctx.restore();
  return rects;
}

/**
 * 盲盒揭晓卡片（opening 态）：稀有度光束文案、真实 Path2D 叶片轮廓、特征标签、轻点跳过。
 */
export function drawBlindBoxRevealCard(ctx, app, session) {
  if (!ctx || !app || !session.opening || !session.opening.result) return;
  const result = session.opening.result;
  const tree = result.tree || TREES_BY_ID[result.treeId] || TREES[0];
  const rarity = RARITY_CONFIG[result.rarity] || RARITY_CONFIG.R;
  const band = app.centeredBand(app.safe.top + 80, app.safe.bottom - 120);

  const cardW = Math.min(band.width, 460);
  const cardH = 520;
  const cardX = app.W / 2 - cardW / 2;
  const cardY = (app.safe.top + app.safe.bottom) / 2 - cardH / 2 - 18;

  ctx.save();
  // 柔和半透明暖光底衬（铺满物理全画布，杜绝宽/长屏边缘缝隙）
  app.resetTransform(ctx);
  ctx.fillStyle = 'rgba(42, 32, 22, 0.24)';
  ctx.fillRect(0, 0, app.canvas.width, app.canvas.height);
  app.applyDesignTransform(ctx);

  drawCreamPanel(ctx, cardX, cardY, cardW, cardH, 36, rarity.glowColor);

  // 稀有度徽章
  const badgeW = 210;
  const badgeH = 50;
  const badgeX = app.W / 2 - badgeW / 2;
  const badgeY = cardY + 34;
  ctx.fillStyle = rarity.glowColor;
  roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 25);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  app.drawFittedText(ctx, `${result.rarity} · ${rarity.label}`, app.W / 2, badgeY + badgeH / 2 + 1, badgeW - 24, badgeH - 8, {
    fontSize: 28,
    minFontSize: 22,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  // 真实叶片绘制预览
  const leafY = cardY + 216;
  const pulse = Math.sin(session.time * 4.5) * 0.05;
  leafRenderer.drawLeaf(
    ctx,
    tree.id,
    tree.visual.leafColors[0],
    app.W / 2,
    leafY,
    1.18 * (tree.leafShape.baseScale ? Math.min(1.15, tree.leafShape.baseScale) : 1.0) * (1 + pulse),
    Math.sin(session.time * 2.2) * 0.12,
    0,
    false,
    { isGolden: tree.rarity === 'SSR', pulseTime: session.time }
  );

  // 树种名称 + 特征标签
  ctx.fillStyle = '#4B3118';
  app.drawFittedText(ctx, tree.name, app.W / 2, cardY + 356, cardW - 48, 56, {
    fontSize: 44,
    minFontSize: 32,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  ctx.fillStyle = '#856032';
  const sub = result.isDuplicate
    ? `${tree.copy.tag} · 重复转 +${result.dewGained} 露珠`
    : `${tree.copy.tag} · 新树种解锁!`;
  app.drawFittedText(ctx, sub, app.W / 2, cardY + 412, cardW - 44, 44, {
    fontSize: 28,
    minFontSize: 22,
    fontFamily: app.font,
    maxLines: 1,
  });

  // 轻点跳过提示
  ctx.fillStyle = '#6E7F4A';
  app.drawFittedText(ctx, '轻点跳过，立即开始捏叶', app.W / 2, cardY + 468, cardW - 48, 42, {
    fontSize: 28,
    minFontSize: 22,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  ctx.restore();
}

function drawMiniStar(ctx, cx, cy, r, filled) {
  ctx.save();
  ctx.fillStyle = filled ? '#F2B834' : 'rgba(148, 130, 102, 0.28)';
  ctx.strokeStyle = filled ? '#FFF2B2' : 'rgba(128, 108, 82, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.46;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * 治愈结算处方卡（「森林解压处方」）：
 * 含星级庆祝动效、成长等级进度、新解锁徽章、植物冷知识、治愈签文及分享海报入口。
 */
export function drawSettlementPrescription(ctx, app, session, mode = 'feed') {
  const rects = {};
  if (!ctx || !app) return rects;

  const isDetail = mode === 'detail';
  const st = app.store ? app.store.getState() : { dewDrops: 0, unlockedTrees: [] };
  const dewDrops = st.dewDrops || 0;
  const unlockedCount = Array.isArray(st.unlockedTrees) ? st.unlockedTrees.length : 1;
  const canRedeem = dewDrops >= DEW_GUARANTEE_COST && unlockedCount < TREES.length;
  const s = session.settlement || {};
  const tree = TREES_BY_ID[s.treeId] || getActiveTree();
  const rank = s.rankInfo || getGrowthRank(st);
  const safe = app.safe;
  const band = app.centeredBand(safe.top + 16, safe.bottom - 16);

  const cardW = Math.min(band.width, isDetail ? 536 : 440);
  const cardH = isDetail ? 660 : 520;
  const cardX = app.W / 2 - cardW / 2;
  const cardY = clampVal(
    isDetail ? safe.top + 106 : safe.top + 28,
    safe.top + 10,
    safe.bottom - cardH - (isDetail ? 236 : 140)
  );

  ctx.save();
  drawCreamPanel(ctx, cardX, cardY, cardW, cardH, 34, s.stars >= 3 ? '#E6B442' : 'rgba(134, 98, 52, 0.42)');

  // 处方抬头 / 关卡名称
  ctx.fillStyle = '#56783A';
  app.drawFittedText(ctx, s.levelName || '森林解压处方', app.W / 2, cardY + 46, cardW - 48, 48, {
    fontSize: 36,
    minFontSize: 26,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  // 1-3 金星逐颗弹出庆祝动效
  const animT = Number(s.animTime) || 1;
  if (s.stars > 0) {
    for (let i = 0; i < 3; i++) {
      const pop = clampVal((animT - i * 0.16) / 0.25, 0, 1);
      const scale = i < s.stars ? (0.4 + Math.sin(pop * Math.PI * 0.65) * 0.72) : 1.0;
      const sx = app.W / 2 + (i - 1) * 56;
      const sy = cardY + 90;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale, scale);
      drawMiniStar(ctx, 0, 0, 20, i < s.stars);
      ctx.restore();
    }
  } else {
    ctx.strokeStyle = 'rgba(134, 98, 52, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + 36, cardY + 86);
    ctx.lineTo(cardX + cardW - 36, cardY + 86);
    ctx.stroke();
  }

  // 小叶片印章 + 大解压值
  leafRenderer.drawLeaf(ctx, tree.id, tree.visual.leafColors[0], cardX + 94, cardY + 170, 0.56, -0.18, 0, false, {
    shadowAlpha: 0.14,
  });
  ctx.fillStyle = '#B87222';
  app.drawFittedText(ctx, `${s.score || 0}`, app.W / 2 + 24, cardY + 158, cardW - 180, 62, {
    fontSize: 54,
    minFontSize: 38,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  const rewardNote = s.rewardDew ? ` +${s.rewardDew}露珠` : '';
  ctx.fillStyle = '#7C5D3B';
  app.drawFittedText(
    ctx,
    `捏碎${s.leavesCrunched || 0}片${rewardNote} · 收集${unlockedCount}/14`,
    app.W / 2 + 24,
    cardY + 204,
    cardW - 160,
    38,
    { fontSize: 26, minFontSize: 19, fontFamily: app.font, maxLines: 1 }
  );

  // 治愈隐喻文案
  const settlementLv = s.levelId ? getLevelById(s.levelId) : null;
  const starGapHint = (s.stars > 0 && s.stars < 3)
    ? (s.nextStarHint || (settlementLv ? getNextStarGapHint(settlementLv, { score: s.score, leavesCrunched: s.leavesCrunched, roundStats: s.roundStats }) : ''))
    : '';
  ctx.fillStyle = '#4B3118';
  app.drawFittedText(ctx, s.metaphor || '已完成今日林间深呼吸', app.W / 2, cardY + (starGapHint ? 256 : 272), cardW - 56, starGapHint ? 54 : 74, {
    fontSize: starGapHint ? 25 : 28,
    minFontSize: 19,
    fontWeight: 'bold',
    fontFamily: app.font,
    lineHeight: 1.22,
    maxLines: 2,
  });
  if (starGapHint) {
    ctx.fillStyle = '#5B7C3B';
    app.drawFittedText(ctx, starGapHint, app.W / 2, cardY + 298, cardW - 52, 32, {
      fontSize: 21,
      minFontSize: 15,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
  }

  // 植物冷知识卡片条
  const noteX = cardX + 26;
  const noteW = cardW - 52;
  const noteY = cardY + 324;
  const noteH = isDetail ? 120 : 108;
  ctx.fillStyle = 'rgba(130, 152, 102, 0.14)';
  roundRectPath(ctx, noteX, noteY, noteW, noteH, 20);
  ctx.fill();
  ctx.fillStyle = '#4F6434';
  app.drawFittedText(ctx, `${tree.name} · ${s.trivia || tree.copy.trivia}`, app.W / 2, noteY + noteH / 2, noteW - 32, noteH - 18, {
    fontSize: 28,
    minFontSize: 20,
    fontFamily: app.font,
    lineHeight: 1.26,
    maxLines: 3,
  });

  if (isDetail) {
    // 疗愈师等级进度条 + 新解锁提示
    const rx = cardX + 28;
    const rw = cardW - 56;
    const ry = cardY + 462;
    ctx.fillStyle = 'rgba(200, 152, 68, 0.16)';
    roundRectPath(ctx, rx, ry, rw, 54, 18);
    ctx.fill();
    ctx.fillStyle = rank.color || '#8BA888';
    roundRectPath(ctx, rx + 8, ry + 8, 146, 38, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    app.drawFittedText(ctx, `Lv.${rank.level} ${rank.title}`, rx + 81, ry + 28, 134, 30, {
      fontSize: 20,
      minFontSize: 16,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
    const bonusLine = (s.newBadges && s.newBadges.length > 0)
      ? `新徽章：${s.newBadges[0].title}!`
      : s.grantedTreeName
        ? `解锁树种：${s.grantedTreeName}!`
        : (unlockedCount < TREES.length && !canRedeem)
          ? `露珠保底 ${dewDrops}/${DEW_GUARANTEE_COST} · 总星 ${rank.totalStars}/18`
          : (rank.totalStars >= 18 && unlockedCount >= TREES.length)
            ? `满星全图鉴 · 成长经验 ${rank.xp}`
            : `成长经验 ${rank.xp} · 总星 ${rank.totalStars}/18`;
    ctx.fillStyle = '#6B4820';
    app.drawFittedText(ctx, bonusLine, rx + rw * 0.68, ry + 28, rw * 0.56, 34, {
      fontSize: 22,
      minFontSize: 17,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });

    // 治愈签文
    ctx.fillStyle = '#8C5B2C';
    app.drawFittedText(ctx, `“${s.healingQuote || tree.copy.healingQuote}”`, app.W / 2, cardY + 572, cardW - 56, 80, {
      fontSize: 28,
      minFontSize: 21,
      fontFamily: app.font,
      lineHeight: 1.24,
      maxLines: 2,
    });
  }

  // 操作按钮区域
  const btnGap = 14;
  if (isDetail) {
    const row1Y = cardY + cardH + 18;
    const halfW = Math.floor((cardW - btnGap) / 2);
    if (s.nextLevelId) {
      rects.nextLevel = drawWoodButton(ctx, app, { x: cardX, y: row1Y, w: halfW, h: 90 }, '下一关', {
        variant: 'primary',
        fontSize: 34,
      });
      rects.share = drawWoodButton(ctx, app, { x: cardX + halfW + btnGap, y: row1Y, w: halfW, h: 90 }, '生成分享图', {
        variant: 'gold',
        fontSize: 32,
      });
    } else {
      rects.drawAgain = drawWoodButton(ctx, app, { x: cardX, y: row1Y, w: halfW, h: 90 }, '再抽一盒', {
        variant: 'primary',
        fontSize: 34,
      });
      rects.share = drawWoodButton(ctx, app, { x: cardX + halfW + btnGap, y: row1Y, w: halfW, h: 90 }, '生成分享图', {
        variant: 'gold',
        fontSize: 32,
      });
    }
    const row2Y = row1Y + 104;
    const thirdW = Math.floor((cardW - btnGap * 2) / 3);
    rects.levels = drawWoodButton(ctx, app, { x: cardX, y: row2Y, w: thirdW, h: 88 }, '森林巡游', {
      variant: 'secondary',
      fontSize: 28,
    });
    rects.achievements = drawWoodButton(ctx, app, { x: cardX + thirdW + btnGap, y: row2Y, w: thirdW, h: 88 }, '成就馆', {
      variant: 'secondary',
      fontSize: 28,
    });
    if (canRedeem) {
      rects.redeemNew = drawWoodButton(ctx, app, { x: cardX + (thirdW + btnGap) * 2, y: row2Y, w: thirdW, h: 88 }, '兑新树', {
        variant: 'gold',
        fontSize: 26,
      });
    } else if (s.levelId && s.stars < 3) {
      rects.retryLevel = drawWoodButton(ctx, app, { x: cardX + (thirdW + btnGap) * 2, y: row2Y, w: thirdW, h: 88 }, '再试冲星', {
        variant: 'secondary',
        fontSize: 26,
      });
    } else {
      rects.zen = drawWoodButton(ctx, app, { x: cardX + (thirdW + btnGap) * 2, y: row2Y, w: thirdW, h: 88 }, '静心听声', {
        variant: 'secondary',
        fontSize: 28,
      });
    }
  } else {
    const btnY = cardY + cardH + 18;
    const bw = Math.min(cardW, 300);
    rects.drawAgain = drawWoodButton(ctx, app, { x: app.W / 2 - bw / 2, y: btnY, w: bw, h: 88 }, '再抽一盒', {
      variant: 'secondary',
      fontSize: 32,
    });
  }

  ctx.restore();
  return rects;
}

/**
 * 14 树种压花标本音板（3 页：6 / 6 / 2 SSR 大卡）：
 * 已解锁卡点击叶片即可直接试听真实 ASMR 脆响！
 */
export function drawSpecimenSoundboard(ctx, app, session, scrollPage = 0) {
  const rects = { cards: [] };
  if (!ctx || !app) return rects;

  const st = app.store ? app.store.getState() : { unlockedTrees: ['ginkgo'], dewDrops: 0 };
  const unlockedSet = new Set(Array.isArray(st.unlockedTrees) ? st.unlockedTrees : ['ginkgo']);
  const unlockedCount = unlockedSet.size;
  const page = clampVal(Math.floor(Number(scrollPage) || 0), 0, 2);
  const startIdx = page * SPECIMENS_PER_PAGE;
  const slice = TREES.slice(startIdx, startIdx + SPECIMENS_PER_PAGE);

  const safe = app.safe;
  const band = app.centeredBand(safe.top + 96, safe.bottom - 24);
  const areaW = Math.min(band.width, 536);
  const startX = app.W / 2 - areaW / 2;

  ctx.save();
  // 图鉴顶部子切换（压花标本 / 成就成长）
  const toggleY = safe.top + 108;
  const tabW = Math.floor((areaW - 14) / 2);
  rects.tabSpecimens = drawWoodButton(ctx, app, { x: startX, y: toggleY, w: tabW, h: 88 }, '压花标本', {
    variant: 'pill',
    active: true,
    fontSize: 28,
    radius: 26,
  });
  rects.tabAchievements = drawWoodButton(ctx, app, { x: startX + tabW + 14, y: toggleY, w: tabW, h: 88 }, '成就成长', {
    variant: 'pill',
    active: false,
    fontSize: 28,
    radius: 26,
  });

  // 紧凑深棕底衬副标胶囊
  const subPillW = Math.min(areaW, 480);
  const subPillH = 40;
  const subPillX = app.W / 2 - subPillW / 2;
  const subPillY = toggleY + 98;
  ctx.fillStyle = 'rgba(74, 52, 34, 0.78)';
  roundRectPath(ctx, subPillX, subPillY, subPillW, subPillH, 20);
  ctx.fill();
  ctx.fillStyle = '#FFF8E6';
  app.drawFittedText(
    ctx,
    `压花标本音板 (${unlockedCount}/14) · 轻点叶片听脆响`,
    app.W / 2,
    subPillY + subPillH / 2 + 1,
    subPillW - 24,
    subPillH - 8,
    { fontSize: 24, minFontSize: 18, fontWeight: 'bold', fontFamily: app.font, maxLines: 1 }
  );

  // 2 列网格
  const cols = 2;
  const gapX = 16;
  const gapY = 14;
  const cardW = Math.floor((areaW - gapX) / cols);
  const gridTop = subPillY + subPillH + 14;
  const isLegendPage = slice.length <= 2;
  const cardH = isLegendPage ? 290 : 182;

  for (let i = 0; i < slice.length; i += 1) {
    const tree = slice[i];
    const unlocked = unlockedSet.has(tree.id);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * (cardW + gapX);
    const cy = gridTop + row * (cardH + gapY);
    const rarity = RARITY_CONFIG[tree.rarity] || RARITY_CONFIG.N;
    const pop = session.specimens.popMap[tree.id] || 0;

    drawCreamPanel(
      ctx,
      cx,
      cy,
      cardW,
      cardH,
      26,
      unlocked ? rarity.glowColor : 'rgba(130, 118, 102, 0.28)'
    );

    // 稀有度圆点 + 文字
    ctx.fillStyle = unlocked ? rarity.glowColor : 'rgba(140, 130, 116, 0.5)';
    ctx.beginPath();
    ctx.arc(cx + 28, cy + 28, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7A5E3E';
    app.drawFittedText(ctx, tree.rarity, cx + 62, cy + 29, 54, 28, {
      fontSize: 22,
      minFontSize: 18,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });

    // 真实叶片绘制 / 未解锁剪影
    const leafCenterX = cx + cardW / 2;
    const leafCenterY = cy + (isLegendPage ? 132 : 84);
    const leafScale = (isLegendPage ? 0.88 : 0.58) * (1 + pop * 0.2);
    leafRenderer.drawLeaf(
      ctx,
      tree.id,
      unlocked ? tree.visual.leafColors[0] : 'rgba(154, 142, 126, 0.36)',
      leafCenterX,
      leafCenterY,
      leafScale,
      pop > 0 ? Math.sin(pop * Math.PI * 3) * 0.16 : -0.1,
      0,
      false,
      { silhouette: !unlocked, isGolden: unlocked && tree.rarity === 'SSR', shadowAlpha: 0.12 }
    );

    // 树名与标签
    ctx.fillStyle = unlocked ? '#4B3118' : '#8C8070';
    app.drawFittedText(ctx, unlocked ? tree.name : '未解锁', leafCenterX, cy + cardH - (isLegendPage ? 84 : 52), cardW - 24, 36, {
      fontSize: 28,
      minFontSize: 22,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
    ctx.fillStyle = unlocked ? '#7A5D3B' : '#9E9282';
    const cardMetaText = unlocked
      ? (isLegendPage
        ? `${tree.regionLabel || ''} · ${tree.acousticTrait || tree.copy.tag}`
        : `${tree.regionLabel || ''} · ${tree.leafShapeTag || tree.copy.tag}`)
      : `${rarity.label}${tree.regionLabel ? ` · ${tree.regionLabel}` : ''}`;
    app.drawFittedText(
      ctx,
      cardMetaText,
      leafCenterX,
      cy + cardH - (isLegendPage ? 42 : 22),
      cardW - 24,
      28,
      { fontSize: 20, minFontSize: 18, fontFamily: app.font, maxLines: 1 }
    );
    if (isLegendPage && unlocked && tree.latinName) {
      ctx.fillStyle = '#8A7050';
      app.drawFittedText(ctx, tree.latinName, leafCenterX, cy + cardH - 18, cardW - 24, 22, {
        fontSize: 18,
        minFontSize: 16,
        fontFamily: app.font,
        maxLines: 1,
      });
    }

    rects.cards.push({
      treeId: tree.id,
      unlocked,
      x: cx,
      y: cy,
      w: cardW,
      h: cardH,
      leafX: leafCenterX,
      leafY: leafCenterY,
    });
  }

  // 翻页按钮行 (>= 88x88)
  const navY = gridTop + (isLegendPage ? cardH + 26 : cardH * 3 + gapY * 2 + 18);
  const navBtnW = 148;
  rects.prevPage = drawWoodButton(ctx, app, { x: startX, y: navY, w: navBtnW, h: 88 }, '上一页', {
    variant: 'secondary',
    fontSize: 28,
  });
  ctx.fillStyle = '#FFF9E8';
  app.drawFittedText(ctx, `${page + 1} / 3`, app.W / 2, navY + 44, 120, 44, {
    fontSize: 32,
    minFontSize: 26,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  rects.nextPage = drawWoodButton(ctx, app, { x: startX + areaW - navBtnW, y: navY, w: navBtnW, h: 88 }, '下一页', {
    variant: 'secondary',
    fontSize: 28,
  });

  // 收集里程碑芯片 (5 / 10 / 14)
  const mileY = navY + 104;
  const chips = [
    { req: 5, label: '篝火/溪流', done: unlockedCount >= 5 },
    { req: 10, label: '星尘碎屑', done: unlockedCount >= 10 },
    { req: 14, label: '收藏家印章', done: unlockedCount >= 14 },
  ];
  const mGap = 10;
  const mW = Math.floor((areaW - mGap * 2) / 3);
  for (let i = 0; i < chips.length; i += 1) {
    const ch = chips[i];
    const mx = startX + i * (mW + mGap);
    ctx.fillStyle = ch.done ? 'rgba(232, 184, 76, 0.92)' : 'rgba(255, 248, 232, 0.62)';
    roundRectPath(ctx, mx, mileY, mW, 56, 20);
    ctx.fill();
    ctx.strokeStyle = ch.done ? '#FFF0A8' : 'rgba(128, 92, 52, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = ch.done ? '#4A2E08' : '#6A5842';
    app.drawFittedText(ctx, `${ch.req}·${ch.label}`, mx + mW / 2, mileY + 29, mW - 10, 44, {
      fontSize: 22,
      minFontSize: 16,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
  }

  ctx.restore();
  return rects;
}

/**
 * 零门槛无尽放空模式控件（静心听声）。
 */
export function drawZenControls(ctx, app, session) {
  const rects = {};
  if (!ctx || !app) return rects;

  const st = app.store ? app.store.getState() : { unlockedTrees: ['ginkgo'], mixCampfire: false, mixStream: false, fxStardust: false };
  const unlockedCount = Array.isArray(st.unlockedTrees) ? st.unlockedTrees.length : 1;
  const tree = TREES_BY_ID[session.zen.treeId] || getActiveTree();
  const climate = getActiveClimate();
  const safe = app.safe;
  const band = app.centeredBand(safe.bottom - 290, safe.bottom - 12);
  const areaW = Math.min(band.width, 528);
  const startX = app.W / 2 - areaW / 2;

  ctx.save();
  // 顶部静心提示条
  ctx.fillStyle = 'rgba(255, 249, 236, 0.86)';
  const bannerW = Math.min(areaW, 420);
  const bx = app.W / 2 - bannerW / 2;
  const by = safe.top + 112;
  roundRectPath(ctx, bx, by, bannerW, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#5B3D1F';
  app.drawFittedText(ctx, `静心听声 · 已轻捏 ${session.zen.crunched} 片`, app.W / 2, by + 29, bannerW - 32, 40, {
    fontSize: 28,
    minFontSize: 22,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  const streakDays = Math.max(0, Math.floor(Number(st.listenStreak) || 0));
  if (streakDays > 0) {
    const spW = Math.min(areaW, 224);
    const spX = app.W / 2 - spW / 2;
    const spY = by + 64;
    ctx.fillStyle = 'rgba(72, 108, 66, 0.80)';
    roundRectPath(ctx, spX, spY, spW, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#FFF8E0';
    app.drawFittedText(ctx, `连续听风 ${streakDays} 天 · 今日已签`, app.W / 2, spY + 15, spW - 18, 22, {
      fontSize: 15,
      minFontSize: 12,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
  }

  // 底部树种切换行 (>= 88x88)
  const row1Y = safe.bottom - 210;
  rects.prevTree = drawWoodButton(ctx, app, { x: startX, y: row1Y, w: 96, h: 88 }, '‹', {
    variant: 'secondary',
    fontSize: 44,
  });
  rects.nextTree = drawWoodButton(ctx, app, { x: startX + areaW - 96, y: row1Y, w: 96, h: 88 }, '›', {
    variant: 'secondary',
    fontSize: 44,
  });
  const midX = startX + 108;
  const midW = areaW - 216;
  drawCreamPanel(ctx, midX, row1Y, midW, 88, 28);
  ctx.fillStyle = '#4B3118';
  app.drawFittedText(ctx, tree.name, midX + midW / 2, row1Y + 44, midW - 20, 56, {
    fontSize: 34,
    minFontSize: 24,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  // 气候与混音开关行
  const row2Y = safe.bottom - 104;
  const toggles = [{ key: 'climate', label: climate.label, active: true }];
  if (unlockedCount >= 5) {
    toggles.push({ key: 'campfire', label: '篝火', active: Boolean(st.mixCampfire) });
    toggles.push({ key: 'stream', label: '溪流', active: Boolean(st.mixStream) });
  }
  if (unlockedCount >= 10) {
    toggles.push({ key: 'stardust', label: '星尘', active: Boolean(st.fxStardust) });
  }
  const tGap = 10;
  const tW = Math.max(88, Math.floor((areaW - tGap * (toggles.length - 1)) / toggles.length));
  const totalTW = tW * toggles.length + tGap * (toggles.length - 1);
  const tStartX = app.W / 2 - totalTW / 2;

  for (let i = 0; i < toggles.length; i += 1) {
    const tg = toggles[i];
    const r = { x: tStartX + i * (tW + tGap), y: row2Y, w: tW, h: 88 };
    rects[tg.key] = drawWoodButton(ctx, app, r, tg.label, {
      variant: 'pill',
      active: tg.active,
      fontSize: 28,
      radius: 26,
    });
  }

  ctx.restore();
  return rects;
}

/**
 * 6 大世界森林巡游关卡地图（2×3 卡片 + 每日盲盒入口）。
 */
export function drawLevelMap(ctx, app, session) {
  const rects = { levels: [] };
  if (!ctx || !app) return rects;

  const st = app.store ? app.store.getState() : { levelStars: {}, maxUnlockedLevel: 1, dewDrops: 0 };
  const maxUnlocked = Math.max(1, Number(st.maxUnlockedLevel) || 1);
  const levelStars = st.levelStars || {};
  const safe = app.safe;
  const band = app.centeredBand(safe.top + 96, safe.bottom - 18);
  const areaW = Math.min(band.width, 536);
  const startX = app.W / 2 - areaW / 2;

  ctx.save();
  const hdrW = Math.min(areaW, 460);
  ctx.fillStyle = 'rgba(54, 38, 22, 0.76)';
  roundRectPath(ctx, app.W / 2 - hdrW / 2, safe.top + 106, hdrW, 50, 25);
  ctx.fill();
  ctx.fillStyle = '#FFF8E6';
  app.drawFittedText(ctx, '世界森林巡游 · 选择解压目的地', app.W / 2, safe.top + 132, hdrW - 24, 38, {
    fontSize: 28,
    minFontSize: 20,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  const cols = 2;
  const gapX = 16;
  const gapY = 16;
  const cardW = Math.floor((areaW - gapX) / cols);
  const cardH = 204;
  const gridTop = safe.top + 174;

  for (let i = 0; i < LEVELS.length; i += 1) {
    const lv = LEVELS[i];
    const biome = getBiomeById(lv.biomeId);
    const unlocked = lv.index <= maxUnlocked;
    const stars = Number(levelStars[lv.id]) || 0;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * (cardW + gapX);
    const cy = gridTop + row * (cardH + gapY);

    drawCreamPanel(ctx, cx, cy, cardW, cardH, 26, unlocked ? biome.accentColor : 'rgba(130, 118, 102, 0.3)');

    ctx.fillStyle = unlocked ? biome.accentColor : 'rgba(138, 128, 116, 0.42)';
    roundRectPath(ctx, cx + 10, cy + 10, cardW - 20, 42, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    app.drawFittedText(ctx, `${lv.chapter} · ${biome.region}`, cx + cardW / 2, cy + 32, cardW - 36, 32, {
      fontSize: 22,
      minFontSize: 16,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });

    ctx.fillStyle = unlocked ? '#4B3118' : '#8C8070';
    app.drawFittedText(ctx, lv.shortName, cx + cardW / 2, cy + 86, cardW - 24, 38, {
      fontSize: 28,
      minFontSize: 20,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
    ctx.fillStyle = unlocked ? '#7A5D3B' : '#9E9282';
    app.drawFittedText(ctx, unlocked ? lv.tagline : `通关第 ${lv.index - 1} 章解锁`, cx + cardW / 2, cy + 122, cardW - 24, 30, {
      fontSize: 20,
      minFontSize: 15,
      fontFamily: app.font,
      maxLines: 1,
    });

    for (let sIdx = 0; sIdx < 3; sIdx++) {
      drawMiniStar(ctx, cx + cardW / 2 + (sIdx - 1) * 38, cy + 166, 14, sIdx < stars);
    }

    rects.levels.push({ levelId: lv.id, unlocked, x: cx, y: cy, w: cardW, h: cardH });
  }

  const footY = gridTop + cardH * 3 + gapY * 2 + 22;
  const footGap = 14;
  const footW = Math.floor((areaW - footGap) / 2);
  rects.blindBox = drawWoodButton(ctx, app, { x: startX, y: footY, w: footW, h: 92 }, '每日盲盒', {
    variant: 'gold',
    fontSize: 32,
  });
  rects.achievements = drawWoodButton(ctx, app, { x: startX + footW + footGap, y: footY, w: footW, h: 92 }, '成就成长', {
    variant: 'secondary',
    fontSize: 32,
  });
  const mapDew = Math.max(0, Math.floor(Number(st.dewDrops) || 0));
  const mapUnlockedTrees = Array.isArray(st.unlockedTrees) ? st.unlockedTrees.length : 1;
  if (mapUnlockedTrees < TREES.length) {
    const pityPillW = Math.min(footW - 12, 224);
    const pityX = startX + (footW - pityPillW) / 2;
    const pityY = footY + 100;
    ctx.fillStyle = mapDew >= DEW_GUARANTEE_COST ? 'rgba(218, 162, 52, 0.90)' : 'rgba(62, 42, 22, 0.68)';
    roundRectPath(ctx, pityX, pityY, pityPillW, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#FFF7DE';
    const pityText = mapDew >= DEW_GUARANTEE_COST
      ? `可保底兑新树 (${mapDew}/${DEW_GUARANTEE_COST})`
      : `露珠保底 ${mapDew}/${DEW_GUARANTEE_COST}`;
    app.drawFittedText(ctx, pityText, pityX + pityPillW / 2, pityY + 16, pityPillW - 18, 22, {
      fontSize: 16,
      minFontSize: 13,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
  }

  ctx.restore();
  return rects;
}

/**
 * 成就徽章与治愈师成长记录页（支持分页浏览 12 枚徽章 + 生成成就分享图）。
 */
export function drawAchievementsGallery(ctx, app, session) {
  const rects = {};
  if (!ctx || !app) return rects;

  const st = app.store ? app.store.getState() : { unlockedBadges: [], unlockedTrees: [], totalLeavesCrunched: 0, growthHistory: [] };
  const rank = getGrowthRank(st);
  const ownedSet = new Set(Array.isArray(st.unlockedBadges) ? st.unlockedBadges : []);
  const safe = app.safe;
  const band = app.centeredBand(safe.top + 96, safe.bottom - 18);
  const areaW = Math.min(band.width, 536);
  const startX = app.W / 2 - areaW / 2;

  ctx.save();
  const toggleY = safe.top + 108;
  const tabW = Math.floor((areaW - 14) / 2);
  rects.tabSpecimens = drawWoodButton(ctx, app, { x: startX, y: toggleY, w: tabW, h: 88 }, '压花标本', {
    variant: 'pill',
    active: false,
    fontSize: 28,
    radius: 26,
  });
  rects.tabAchievements = drawWoodButton(ctx, app, { x: startX + tabW + 14, y: toggleY, w: tabW, h: 88 }, '成就成长', {
    variant: 'pill',
    active: true,
    fontSize: 28,
    radius: 26,
  });

  const rankY = toggleY + 104;
  drawCreamPanel(ctx, startX, rankY, areaW, 132, 26, rank.color || '#8BA888');
  ctx.fillStyle = rank.color || '#8BA888';
  roundRectPath(ctx, startX + 20, rankY + 18, 166, 42, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  app.drawFittedText(ctx, `Lv.${rank.level} ${rank.title}`, startX + 103, rankY + 40, 152, 32, {
    fontSize: 24,
    minFontSize: 18,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  ctx.fillStyle = '#5B3D1F';
  app.drawFittedText(
    ctx,
    `总星 ${rank.totalStars}/18 · 徽章 ${ownedSet.size}/${ACHIEVEMENTS.length} · 碎叶 ${st.totalLeavesCrunched || 0}`,
    startX + areaW * 0.68,
    rankY + 40,
    areaW * 0.56,
    34,
    { fontSize: 22, minFontSize: 16, fontWeight: 'bold', fontFamily: app.font, maxLines: 1 }
  );

  const barX = startX + 24;
  const barY = rankY + 80;
  const barW = areaW - 48;
  ctx.fillStyle = 'rgba(130, 100, 62, 0.2)';
  roundRectPath(ctx, barX, barY, barW, 18, 9);
  ctx.fill();
  ctx.fillStyle = rank.color || '#8BA888';
  roundRectPath(ctx, barX, barY, Math.max(18, barW * rank.progress), 18, 9);
  ctx.fill();
  ctx.fillStyle = '#7A5D3B';
  const achStreak = Math.max(0, Math.floor(Number(st.listenStreak) || 0));
  const streakSuffix = achStreak > 0 ? ` · 听风 ${achStreak} 天` : '';
  const xpNote = rank.nextTitle
    ? `XP ${rank.xp}/${rank.nextMinXp} · 下一阶「${rank.nextTitle}」${streakSuffix}`
    : `已达最高阶 · XP ${rank.xp}${streakSuffix}`;
  app.drawFittedText(ctx, xpNote, app.W / 2, barY + 34, barW, 26, {
    fontSize: 20,
    minFontSize: 16,
    fontFamily: app.font,
    maxLines: 1,
  });

  const maxPage = Math.max(0, Math.ceil(ACHIEVEMENTS.length / 6) - 1);
  const page = clampVal(Math.floor(Number(session.achievementPage) || 0), 0, maxPage);
  const slice = ACHIEVEMENTS.slice(page * 6, page * 6 + 6);
  const cols = 3;
  const gapX = 12;
  const gapY = 12;
  const cardW = Math.floor((areaW - gapX * 2) / cols);
  const cardH = 168;
  const gridTop = rankY + 150;

  for (let i = 0; i < slice.length; i += 1) {
    const b = slice[i];
    const unlocked = ownedSet.has(b.id);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * (cardW + gapX);
    const cy = gridTop + row * (cardH + gapY);

    drawCreamPanel(ctx, cx, cy, cardW, cardH, 22, unlocked ? b.color : 'rgba(130, 118, 102, 0.25)');
    drawAchievementBadge(ctx, b, cx + cardW / 2, cy + 50, 34, unlocked, session.time);
    ctx.fillStyle = unlocked ? '#4B3118' : '#8C8070';
    app.drawFittedText(ctx, b.title, cx + cardW / 2, cy + 102, cardW - 14, 28, {
      fontSize: 22,
      minFontSize: 17,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
    ctx.fillStyle = unlocked ? '#7A5D3B' : '#9E9282';
    app.drawFittedText(ctx, b.desc, cx + cardW / 2, cy + (unlocked ? 136 : 129), cardW - 18, 24, {
      fontSize: 16,
      minFontSize: 12,
      fontFamily: app.font,
      maxLines: 1,
    });
    if (!unlocked) {
      const prog = getAchievementProgress(b.id, st);
      if (prog.target > 1) {
        const pbW = cardW - 36;
        const pbH = 8;
        const pbX = cx + 18;
        const pbY = cy + 148;
        ctx.fillStyle = 'rgba(130, 118, 102, 0.24)';
        roundRectPath(ctx, pbX, pbY, pbW, pbH, 4);
        ctx.fill();
        if (prog.ratio > 0) {
          ctx.fillStyle = b.color || '#8BA888';
          roundRectPath(ctx, pbX, pbY, Math.max(8, pbW * prog.ratio), pbH, 4);
          ctx.fill();
        }
        ctx.fillStyle = '#7A6854';
        app.drawFittedText(ctx, `${prog.current}/${prog.target}`, cx + cardW / 2, pbY + 4, pbW, 16, {
          fontSize: 11,
          minFontSize: 10,
          fontWeight: 'bold',
          fontFamily: app.font,
          maxLines: 1,
        });
      }
    }
  }

  const navY = gridTop + cardH * 2 + gapY + 18;
  const smallW = 132;
  rects.prevPage = drawWoodButton(ctx, app, { x: startX, y: navY, w: smallW, h: 88 }, '上一页', {
    variant: 'secondary',
    fontSize: 26,
  });
  rects.shareProfile = drawWoodButton(
    ctx,
    app,
    { x: startX + smallW + 12, y: navY, w: areaW - smallW * 2 - 24, h: 88 },
    '生成分享图',
    { variant: 'gold', fontSize: 28 }
  );
  rects.nextPage = drawWoodButton(ctx, app, { x: startX + areaW - smallW, y: navY, w: smallW, h: 88 }, '下一页', {
    variant: 'secondary',
    fontSize: 26,
  });

  const hist = Array.isArray(st.growthHistory) ? st.growthHistory : [];
  const histY = navY + 104;
  ctx.fillStyle = 'rgba(54, 38, 22, 0.72)';
  roundRectPath(ctx, startX, histY, areaW, 56, 20);
  ctx.fill();
  ctx.fillStyle = '#FFF6DC';
  const hText = hist.length > 0
    ? `最近旅途：${hist[0].label} · ${hist[0].score}分 · ${'★'.repeat(Math.max(0, Math.min(3, Number(hist[0].stars) || 0))) || '未通关'}`
    : '完成任意森林关卡，在此记录你的治愈旅途';
  app.drawFittedText(ctx, hText, app.W / 2, histY + 29, areaW - 24, 38, {
    fontSize: 22,
    minFontSize: 16,
    fontFamily: app.font,
    maxLines: 1,
  });

  ctx.restore();
  return rects;
}

/**
 * 分享海报页内预览与导出控制层。
 */
export function drawSharePreviewOverlay(ctx, app, session, payload) {
  const rects = {};
  if (!ctx || !app) return rects;

  const safe = app.safe;
  const band = app.centeredBand(safe.top + 16, safe.bottom - 16);

  ctx.save();
  app.resetTransform(ctx);
  ctx.fillStyle = 'rgba(28, 20, 14, 0.62)';
  ctx.fillRect(0, 0, app.canvas.width, app.canvas.height);
  app.applyDesignTransform(ctx);

  const maxPosterH = Math.max(480, safe.bottom - safe.top - 220);
  const maxPosterW = Math.min(band.width, 470);
  let pw = maxPosterW;
  let ph = Math.round((pw * 16) / 9);
  if (ph > maxPosterH) {
    ph = maxPosterH;
    pw = Math.round((ph * 9) / 16);
  }
  const px = Math.round(app.W / 2 - pw / 2);
  const py = Math.round(safe.top + 18 + Math.max(0, (maxPosterH - ph) / 2));

  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  roundRectPath(ctx, px + 6, py + 10, pw, ph, 20);
  ctx.fill();

  ctx.save();
  ctx.translate(px, py);
  renderSharePoster(ctx, pw, ph, payload);
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, pw, ph);
  ctx.restore();

  if (session.shareState && session.shareState.exportMessage) {
    const msgY = py + ph + 14;
    const msgW = Math.min(band.width, 480);
    ctx.fillStyle = 'rgba(72, 108, 52, 0.92)';
    roundRectPath(ctx, app.W / 2 - msgW / 2, msgY, msgW, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#FFFDF4';
    app.drawFittedText(ctx, session.shareState.exportMessage, app.W / 2, msgY + 25, msgW - 24, 34, {
      fontSize: 24,
      minFontSize: 18,
      fontWeight: 'bold',
      fontFamily: app.font,
      maxLines: 1,
    });
  }

  const btnY = safe.bottom - 108;
  const areaW = Math.min(band.width, 536);
  const bx0 = app.W / 2 - areaW / 2;
  const gap = 12;
  const bw = Math.floor((areaW - gap * 2) / 3);
  rects.switchType = drawWoodButton(
    ctx,
    app,
    { x: bx0, y: btnY, w: bw, h: 92 },
    session.shareState.cardType === 'achievement' ? '看处方卡' : '看成就卡',
    { variant: 'secondary', fontSize: 26 }
  );
  rects.savePoster = drawWoodButton(ctx, app, { x: bx0 + bw + gap, y: btnY, w: bw, h: 92 }, '保存海报', {
    variant: 'gold',
    fontSize: 28,
  });
  rects.close = drawWoodButton(ctx, app, { x: bx0 + (bw + gap) * 2, y: btnY, w: bw, h: 92 }, '返回', {
    variant: 'primary',
    fontSize: 30,
  });

  ctx.restore();
  return rects;
}

/**
 * 成就解锁瞬时轻量提示条（非弹窗，自动淡出）。
 */
export function drawAchievementToast(ctx, app, session) {
  const toast = session && session.achievementToast;
  if (!toast || !toast.badge || toast.timer <= 0) return;
  const alpha = Math.min(1, toast.timer < 0.4 ? toast.timer / 0.4 : 1);
  const w = Math.min(460, app.W - 140);
  const h = 76;
  const x = app.W / 2 - w / 2;
  const y = (app.safe ? app.safe.top : 220) + 110;

  ctx.save();
  ctx.globalAlpha = alpha;
  drawCreamPanel(ctx, x, y, w, h, 38, toast.badge.color || '#E6B84C');
  drawAchievementBadge(ctx, toast.badge, x + 44, y + h / 2, 26, true, session.time);
  ctx.fillStyle = '#4B3118';
  app.drawFittedText(ctx, `解锁成就：${toast.badge.title} (+${toast.badge.dewReward || 0}露珠)`, x + w * 0.56, y + h / 2 + 1, w - 104, 40, {
    fontSize: 26,
    minFontSize: 18,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  ctx.restore();
}

/**
 * 从后台切回时显示的轻量暂停提示条（非弹窗，轻点继续）。
 */
export function drawPauseBanner(ctx, app) {
  if (!ctx || !app) return null;
  const w = Math.min(440, app.W - 140);
  const h = 112;
  const x = app.W / 2 - w / 2;
  const y = app.H / 2 - h / 2;

  ctx.save();
  app.resetTransform(ctx);
  ctx.fillStyle = 'rgba(34, 24, 14, 0.28)';
  ctx.fillRect(0, 0, app.canvas.width, app.canvas.height);
  app.applyDesignTransform(ctx);
  drawCreamPanel(ctx, x, y, w, h, 32, '#D8B064');
  ctx.fillStyle = '#4B3118';
  app.drawFittedText(ctx, '已暂停，轻点继续', app.W / 2, y + h / 2 + 1, w - 40, h - 24, {
    fontSize: 36,
    minFontSize: 28,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  ctx.restore();
  return { x, y, w, h };
}

function clampVal(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
