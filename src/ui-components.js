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
import { DEW_GUARANTEE_COST, WAVE_SPECS, getActiveClimate, getActiveTree } from './kacha-core.js';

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
  if (isDetail && session.mode !== 'opening') {
    const rowY = (actionsLayout && actionsLayout.y !== undefined) ? actionsLayout.y : topY + 4;
    const gap = 10;
    const btnH = 88;
    const maxW = Math.min(band.width, 540);
    const items = [
      { key: 'stump', label: '盲盒', active: session.mode === 'stump' || session.mode === 'playing' },
      { key: 'zen', label: '听声', active: session.mode === 'zen' },
      { key: 'specimens', label: '标本', active: session.mode === 'specimens' },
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
  }

  // 2. 局内极简波次进度条 + 解压值 + Fever 条（零倒计时！）
  if (session.mode === 'playing') {
    const panelY = isDetail ? topY + 104 : topY + 2;
    const panelW = Math.min(band.width, isDetail ? 520 : 420);
    const panelH = isDetail ? 106 : 92;
    const px = app.W / 2 - panelW / 2;

    drawCreamPanel(ctx, px, panelY, panelW, panelH, 24, session.isFever ? '#E8B84E' : 'rgba(128, 92, 52, 0.32)');

    const spec = WAVE_SPECS[session.wave - 1] || WAVE_SPECS[0];
    const totalInWave = session.kingSpawned ? 1 : spec.count;
    const doneInWave = session.kingSpawned ? (session.kingDefeated ? 1 : 0) : Math.min(spec.count, session.waveCleared);
    const ratio = totalInWave > 0 ? doneInWave / totalInWave : 0;

    // 左侧波次文字
    ctx.fillStyle = '#5B3D1F';
    app.drawFittedText(
      ctx,
      session.kingSpawned ? '树王巨叶' : `波次 ${session.wave}/3 · 剩 ${Math.max(0, totalInWave - doneInWave)}`,
      px + panelW * 0.34,
      panelY + 30,
      panelW * 0.56,
      36,
      { fontSize: 28, minFontSize: 22, fontWeight: 'bold', fontFamily: app.font, maxLines: 1 }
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

    // 每日气候与露珠芯片
    const chipY = titleY + 60;
    const chipText = `${climate.label} · 露珠 ${st.dewDrops || 0}`;
    const chipW = Math.min(band.width, 356);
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

/**
 * 治愈结算处方卡（「森林解压处方」）：
 * 去竞技化文案、植物冷知识、治愈签文、收集进度与动作按钮。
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
  const safe = app.safe;
  const band = app.centeredBand(safe.top + 16, safe.bottom - 16);

  const cardW = Math.min(band.width, isDetail ? 536 : 440);
  const cardH = isDetail ? 660 : 520;
  const cardX = app.W / 2 - cardW / 2;
  const cardY = clampVal(
    isDetail ? safe.top + 108 : safe.top + 28,
    safe.top + 10,
    safe.bottom - cardH - (isDetail ? 220 : 140)
  );

  ctx.save();
  drawCreamPanel(ctx, cardX, cardY, cardW, cardH, 34, 'rgba(134, 98, 52, 0.42)');

  // 处方抬头
  ctx.fillStyle = '#56783A';
  app.drawFittedText(ctx, '森林解压处方', app.W / 2, cardY + 50, cardW - 48, 52, {
    fontSize: 40,
    minFontSize: 32,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  // 细分割线
  ctx.strokeStyle = 'rgba(134, 98, 52, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 86);
  ctx.lineTo(cardX + cardW - 36, cardY + 86);
  ctx.stroke();

  // 小叶片印章 + 大解压值
  leafRenderer.drawLeaf(ctx, tree.id, tree.visual.leafColors[0], cardX + 94, cardY + 158, 0.56, -0.18, 0, false, {
    shadowAlpha: 0.14,
  });
  ctx.fillStyle = '#B87222';
  app.drawFittedText(ctx, `${s.score || 0}`, app.W / 2 + 24, cardY + 144, cardW - 180, 66, {
    fontSize: 56,
    minFontSize: 38,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  ctx.fillStyle = '#7C5D3B';
  app.drawFittedText(
    ctx,
    `捏碎 ${s.leavesCrunched || 0} 片 · 露珠 ${dewDrops} · 收集 ${unlockedCount}/14`,
    app.W / 2 + 24,
    cardY + 194,
    cardW - 160,
    40,
    { fontSize: 28, minFontSize: 20, fontFamily: app.font, maxLines: 1 }
  );

  // 治愈隐喻文案
  ctx.fillStyle = '#4B3118';
  app.drawFittedText(ctx, s.metaphor || '已完成今日林间深呼吸', app.W / 2, cardY + 266, cardW - 56, 84, {
    fontSize: 28,
    minFontSize: 22,
    fontWeight: 'bold',
    fontFamily: app.font,
    lineHeight: 1.28,
    maxLines: 2,
  });

  // 植物冷知识卡片条
  const noteX = cardX + 26;
  const noteW = cardW - 52;
  const noteY = cardY + 324;
  const noteH = isDetail ? 132 : 108;
  ctx.fillStyle = 'rgba(130, 152, 102, 0.14)';
  roundRectPath(ctx, noteX, noteY, noteW, noteH, 20);
  ctx.fill();
  ctx.fillStyle = '#4F6434';
  app.drawFittedText(ctx, `${tree.name} · ${s.trivia || tree.copy.trivia}`, app.W / 2, noteY + noteH / 2, noteW - 32, noteH - 18, {
    fontSize: 28,
    minFontSize: 20,
    fontFamily: app.font,
    lineHeight: 1.28,
    maxLines: 3,
  });

  if (isDetail) {
    // 治愈签文
    ctx.fillStyle = '#8C5B2C';
    app.drawFittedText(ctx, `“${s.healingQuote || tree.copy.healingQuote}”`, app.W / 2, cardY + 516, cardW - 56, 78, {
      fontSize: 28,
      minFontSize: 22,
      fontFamily: app.font,
      lineHeight: 1.25,
      maxLines: 2,
    });
  }

  // 操作按钮区域
  const btnGap = 14;
  if (isDetail) {
    const row1Y = cardY + cardH + 22;
    const halfW = Math.floor((cardW - btnGap) / 2);
    rects.drawAgain = drawWoodButton(ctx, app, { x: cardX, y: row1Y, w: canRedeem ? halfW : cardW, h: 92 }, '再抽一盒', {
      variant: 'primary',
      fontSize: 36,
    });
    if (canRedeem) {
      rects.redeemNew = drawWoodButton(ctx, app, { x: cardX + halfW + btnGap, y: row1Y, w: halfW, h: 92 }, '兑换新树', {
        variant: 'gold',
        fontSize: 32,
        subLabel: '消耗50露珠',
      });
    }
    const row2Y = row1Y + 108;
    rects.zen = drawWoodButton(ctx, app, { x: cardX, y: row2Y, w: halfW, h: 88 }, '静心听声', {
      variant: 'secondary',
      fontSize: 32,
    });
    rects.specimens = drawWoodButton(ctx, app, { x: cardX + halfW + btnGap, y: row2Y, w: halfW, h: 88 }, '标本音板', {
      variant: 'secondary',
      fontSize: 32,
    });
  } else {
    // Feed 模式保持克制：只放一个柔和次级「再抽一盒」按钮，把视觉重心留给底部唯一主入口「开启完整解压馆」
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
  // 标题与副标（深暖棕投影 + 圆角底衬确保在亮月/暖阳天光下清晰可读）
  const titleText = `压花标本音板 (${unlockedCount}/14)`;
  ctx.fillStyle = 'rgba(58, 38, 20, 0.55)';
  app.drawFittedText(ctx, titleText, app.W / 2 + 2, safe.top + 126 + 2, areaW, 46, {
    fontSize: 36,
    minFontSize: 28,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });
  ctx.fillStyle = '#FFF9E8';
  app.drawFittedText(ctx, titleText, app.W / 2, safe.top + 126, areaW, 46, {
    fontSize: 36,
    minFontSize: 28,
    fontWeight: 'bold',
    fontFamily: app.font,
    maxLines: 1,
  });

  const subPillW = Math.min(areaW, 470);
  const subPillH = 42;
  const subPillX = app.W / 2 - subPillW / 2;
  const subPillY = safe.top + 170 - subPillH / 2;
  ctx.fillStyle = 'rgba(74, 52, 34, 0.78)';
  roundRectPath(ctx, subPillX, subPillY, subPillW, subPillH, 21);
  ctx.fill();
  ctx.fillStyle = '#FFF8E6';
  app.drawFittedText(ctx, '轻点已解锁叶片，随时听 ASMR 脆响', app.W / 2, safe.top + 170, subPillW - 28, subPillH - 8, {
    fontSize: 28,
    minFontSize: 20,
    fontFamily: app.font,
    maxLines: 1,
  });

  // 2 列网格
  const cols = 2;
  const gapX = 16;
  const gapY = 16;
  const cardW = Math.floor((areaW - gapX) / cols);
  const gridTop = safe.top + 198;
  const isLegendPage = slice.length <= 2;
  const cardH = isLegendPage ? 310 : 196;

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
    app.drawFittedText(
      ctx,
      unlocked ? tree.copy.tag : `${rarity.label}`,
      leafCenterX,
      cy + cardH - (isLegendPage ? 42 : 22),
      cardW - 24,
      28,
      { fontSize: 22, minFontSize: 18, fontFamily: app.font, maxLines: 1 }
    );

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
