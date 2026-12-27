/**
 * 《咔嚓森林：树叶捏压解压馆》v3.0
 * 社交分享海报生成器（9:16 高清导出，适配主流社交媒体传播）。
 *
 * 合规与性能准则：
 * - 零外链、零二维码、零诱导分享/点赞/关注文案。
 * - 严禁使用 URL.createObjectURL（改用 toDataURL）。
 * - 仅在用户主动点击「保存海报」时创建一次临时导出画布并立即释放，绝不逐帧分配。
 */

import { getBiomeById } from './biomes-data.js';
import { ACHIEVEMENTS, ACHIEVEMENTS_BY_ID, drawAchievementBadge } from './achievements.js';
import { leafRenderer } from './leaf-renderer.js';
import { TREES, TREES_BY_ID } from './trees-data.js';

function roundRect(ctx, x, y, w, h, r) {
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

function drawStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawWrappedText(ctx, text, cx, startY, maxWidth, lineHeight, maxLines = 3) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';
  for (let i = 0; i < chars.length; i++) {
    const next = line + chars[i];
    if (ctx.measureText(next).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = chars[i];
      if (lines.length >= maxLines - 1) {
        let rest = chars.slice(i).join('');
        if (ctx.measureText(rest).width > maxWidth) {
          const restChars = Array.from(rest);
          while (restChars.length > 0 && ctx.measureText(restChars.join('') + '…').width > maxWidth) {
            restChars.pop();
          }
          rest = restChars.join('') + '…';
        }
        lines.push(rest);
        line = '';
        break;
      }
    } else {
      line = next;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], cx, startY + i * lineHeight);
  }
  return startY + lines.length * lineHeight;
}

/**
 * 根据通关星级、图鉴完整度与单局高光数据，按优先级生成差异化分享海报文案。
 * 优先级：满星全图鉴 > 连击高光 (maxCombo >= 12) > 霜叶高光 (frostShattered >= 6) > 常规/首次通关兜底。
 */
export function resolveShareHighlightCopy(context = {}) {
  const safe = context && typeof context === 'object' ? context : {};
  const rank = safe.rankInfo && typeof safe.rankInfo === 'object' ? safe.rankInfo : {};
  const storeState = safe.storeState && typeof safe.storeState === 'object' ? safe.storeState : {};
  const rs = safe.roundStats && typeof safe.roundStats === 'object' ? safe.roundStats : {};

  const totalStars = Math.max(0, Number(rank.totalStars) || 0);
  const unlockedTreeCount = Array.isArray(storeState.unlockedTrees) ? new Set(storeState.unlockedTrees).size : 0;
  const maxCombo = Math.max(0, Math.floor(Number(rs.maxCombo ?? safe.maxCombo) || 0));
  const frostShattered = Math.max(0, Math.floor(Number(rs.frostShattered ?? safe.frostShattered) || 0));
  const stars = Math.max(0, Math.min(3, Math.floor(Number(safe.stars) || 0)));
  const roundsCompleted = Math.max(0, Math.floor(Number(storeState?.stats?.roundsCompleted) || 0));
  const listenStreak = Math.max(0, Math.floor(Number(storeState.listenStreak) || 0));

  if (totalStars >= 18 && unlockedTreeCount >= TREES.length) {
    return {
      variant: 'full_mastery',
      tag: '满星全图鉴',
      headline: '六境满星 · 万木归册',
      subline: `全部 6 章满 3 星，${TREES.length} 种森林标本已集齐`,
      footer: listenStreak > 0 ? `林深有风 · 连续听风 ${listenStreak} 天` : '林深有风 · 十八星已满',
    };
  }
  if (maxCombo >= 12) {
    return {
      variant: 'combo_highlight',
      tag: '连击高光',
      headline: `连击 ${maxCombo} · 一气呵成`,
      subline: '指尖脆响如骤雨落阶，解压节奏拉满',
      footer: listenStreak > 0 ? `顺风连击 · 连续听风 ${listenStreak} 天` : '顺风连击 · 咔嚓不停',
    };
  }
  if (frostShattered >= 6) {
    return {
      variant: 'frost_highlight',
      tag: '霜叶高光',
      headline: `破霜 ${frostShattered} 片 · 寒夜清脆`,
      subline: '冰晶随指尖轻碎，把冬夜烦恼留在林外',
      footer: listenStreak > 0 ? `霜落有声 · 连续听风 ${listenStreak} 天` : '霜落有声 · 心绪晴朗',
    };
  }

  const fallbackTag = stars >= 3 ? '三星通关' : roundsCompleted <= 1 ? '初入林间' : '林间处方';
  const regionSub = [safe.region, safe.subtitle].filter(Boolean).join(' · ');
  return {
    variant: 'default',
    tag: fallbackTag,
    headline: String(safe.levelName || safe.biomeName || '咔嚓森林'),
    subline: regionSub || '把烦躁化作林间脆响',
    footer: listenStreak > 0 ? `今日宜深呼吸 · 连续听风 ${listenStreak} 天` : '今日宜深呼吸 · 听一声干叶脆响',
  };
}

/**
 * 将 9:16 分享海报绘制到任意 Canvas 2D 上下文（同时用于页内预览与 1080×1920 高清导出）。
 */
export function renderSharePoster(ctx, width, height, payload = {}) {
  if (!ctx || width <= 0 || height <= 0) return;

  const s = width / 540; // 设计基准 540×960，1080×1920 下 s = 2
  const font = payload.font || 'sans-serif';
  const cardType = payload.cardType === 'achievement' ? 'achievement' : 'settlement';
  const biome = getBiomeById(payload.biomeId || 'jiangnan_grove');
  const bp = biome.posterPalette;
  const tree = TREES_BY_ID[payload.treeId] || TREES[0];
  const rank = payload.rankInfo || { level: 1, title: '林间访客', color: '#8BA888', totalStars: 0, clearedLevels: 0, xp: 0 };
  const storeState = payload.storeState || { unlockedTrees: ['ginkgo'], unlockedBadges: [], totalLeavesCrunched: 0, bestScore: 0 };

  ctx.save();

  // 1. 宣纸奶油底背景 + 精致内框
  const paperGrad = ctx.createLinearGradient(0, 0, 0, height);
  paperGrad.addColorStop(0, bp.top);
  paperGrad.addColorStop(0.32, bp.mid);
  paperGrad.addColorStop(0.42, '#FAF3E3');
  paperGrad.addColorStop(1, '#EFE2C6');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, width, height);

  // 顶部森林剪影带
  ctx.save();
  ctx.fillStyle = bp.ink;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(0, 320 * s);
  ctx.quadraticCurveTo(130 * s, 210 * s, 280 * s, 275 * s);
  ctx.quadraticCurveTo(420 * s, 220 * s, width, 290 * s);
  ctx.lineTo(width, 370 * s);
  ctx.lineTo(0, 370 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 纸张外缘细金线框
  ctx.strokeStyle = 'rgba(128, 92, 46, 0.35)';
  ctx.lineWidth = 3 * s;
  roundRect(ctx, 22 * s, 22 * s, width - 44 * s, height - 44 * s, 26 * s);
  ctx.stroke();

  // 顶部品牌题头
  ctx.fillStyle = '#FFF9E8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${22 * s}px ${font}`;
  ctx.fillText('咔嚓森林 · 树叶捏压解压馆', width / 2, 66 * s);

  const highlight = resolveShareHighlightCopy({
    rankInfo: rank,
    storeState,
    roundStats: payload.roundStats,
    stars: payload.stars,
    levelName: payload.levelName,
    biomeName: biome.name,
    region: biome.region,
    subtitle: biome.subtitle,
  });

  if (cardType === 'settlement') {
    // ===== 通关解压处方海报 =====
    ctx.font = `bold ${38 * s}px ${font}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(highlight.headline, width / 2, 124 * s, width - 88 * s);

    ctx.font = `${19 * s}px ${font}`;
    ctx.fillStyle = 'rgba(255, 248, 228, 0.92)';
    ctx.fillText(highlight.subline, width / 2, 164 * s, width - 88 * s);

    // 差异化高光角标胶囊
    ctx.fillStyle = highlight.variant === 'full_mastery'
      ? 'rgba(220, 164, 52, 0.92)'
      : highlight.variant === 'combo_highlight'
        ? 'rgba(204, 108, 62, 0.90)'
        : highlight.variant === 'frost_highlight'
          ? 'rgba(76, 152, 188, 0.90)'
          : 'rgba(66, 48, 28, 0.56)';
    roundRect(ctx, width / 2 - 74 * s, 180 * s, 148 * s, 26 * s, 13 * s);
    ctx.fill();
    ctx.fillStyle = '#FFF9E8';
    ctx.font = `bold ${14 * s}px ${font}`;
    ctx.fillText(highlight.tag, width / 2, 193 * s, 132 * s);

    // 星级徽章
    const stars = Math.max(0, Math.min(3, Number(payload.stars) || 0));
    if (stars > 0) {
      for (let i = 0; i < 3; i++) {
        const sx = width / 2 + (i - 1) * 56 * s;
        const sy = 224 * s + (i === 1 ? -10 * s : 0);
        drawStar(ctx, sx, sy, 22 * s, 10 * s, i < stars ? '#FFD65A' : 'rgba(255, 255, 255, 0.38)');
      }
    }

    // 中央奶油标本圆盘 + 真实 Path2D 叶片
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.arc(width / 2, 376 * s, 114 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(208, 164, 82, 0.65)';
    ctx.lineWidth = 4 * s;
    ctx.stroke();

    leafRenderer.drawLeaf(
      ctx,
      tree.id,
      tree?.visual?.leafColors?.[0] || '#E8C245',
      width / 2,
      376 * s,
      1.0 * s,
      -0.12,
      0,
      false,
      { isGolden: tree.rarity === 'SSR', shadowAlpha: 0.16 }
    );

    // 解压值主视觉
    ctx.fillStyle = '#8C5B2C';
    ctx.font = `bold ${20 * s}px ${font}`;
    ctx.fillText('本次解压值', width / 2, 526 * s);

    ctx.fillStyle = '#4B2F14';
    ctx.font = `bold ${68 * s}px ${font}`;
    ctx.fillText(String(payload.score || 0), width / 2, 588 * s, width - 120 * s);

    // 治愈处方文案卡片
    ctx.fillStyle = 'rgba(255, 250, 238, 0.92)';
    roundRect(ctx, 48 * s, 640 * s, width - 96 * s, 152 * s, 20 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 142, 86, 0.38)';
    ctx.lineWidth = 2 * s;
    ctx.stroke();

    ctx.fillStyle = '#52361A';
    ctx.font = `bold ${20 * s}px ${font}`;
    drawWrappedText(
      ctx,
      payload.metaphor || `已捏碎 ${payload.leavesCrunched || 0} 片 ${tree.name}，把烦躁化作林间脆响。`,
      width / 2,
      688 * s,
      width - 136 * s,
      32 * s,
      2
    );

    ctx.fillStyle = '#8C6238';
    ctx.font = `${18 * s}px ${font}`;
    drawWrappedText(ctx, `“${payload.healingQuote || tree.copy.healingQuote}”`, width / 2, 758 * s, width - 136 * s, 26 * s, 1);

    // 疗愈师称号与新解锁徽章
    ctx.fillStyle = rank.color || '#8BA888';
    roundRect(ctx, width / 2 - 126 * s, 816 * s, 252 * s, 44 * s, 22 * s);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${19 * s}px ${font}`;
    ctx.fillText(`Lv.${rank.level} ${rank.title}`, width / 2, 839 * s);
  } else {
    // ===== 森林疗愈师成就档案海报 =====
    ctx.font = `bold ${38 * s}px ${font}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`Lv.${rank.level} ${rank.title}`, width / 2, 128 * s);

    ctx.font = `${19 * s}px ${font}`;
    ctx.fillStyle = 'rgba(255, 248, 228, 0.9)';
    ctx.fillText(`成长经验 ${rank.xp} · 解压旅人档案`, width / 2, 170 * s);

    // 4 宫格成长数据卡
    const stats = [
      { label: '累计碎叶', val: String(storeState.totalLeavesCrunched || 0) },
      { label: '巡游星数', val: `${rank.totalStars || 0}/18` },
      { label: '树木标本', val: `${(storeState.unlockedTrees || []).length}/${TREES.length}` },
      { label: '成就徽章', val: `${(storeState.unlockedBadges || []).length}/${ACHIEVEMENTS.length}` },
    ];
    const gx0 = 48 * s;
    const gy0 = 232 * s;
    const gGap = 16 * s;
    const gw = (width - 96 * s - gGap) / 2;
    const gh = 104 * s;
    for (let i = 0; i < stats.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = gx0 + col * (gw + gGap);
      const by = gy0 + row * (gh + gGap);
      ctx.fillStyle = 'rgba(255, 250, 238, 0.94)';
      roundRect(ctx, bx, by, gw, gh, 20 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 142, 86, 0.35)';
      ctx.lineWidth = 2 * s;
      ctx.stroke();

      ctx.fillStyle = '#4B2F14';
      ctx.font = `bold ${36 * s}px ${font}`;
      ctx.fillText(stats[i].val, bx + gw / 2, by + 42 * s);
      ctx.fillStyle = '#7E5E3A';
      ctx.font = `${18 * s}px ${font}`;
      ctx.fillText(stats[i].label, bx + gw / 2, by + 80 * s);
    }

    // 代表成就徽章墙（展示 6 枚）
    ctx.fillStyle = '#52361A';
    ctx.font = `bold ${22 * s}px ${font}`;
    ctx.fillText('已点亮代表徽章', width / 2, 496 * s);

    const ownedSet = new Set(storeState.unlockedBadges || []);
    const ordered = ACHIEVEMENTS.slice().sort((a, b) => Number(ownedSet.has(b.id)) - Number(ownedSet.has(a.id)));
    const showBadges = ordered.slice(0, 6);
    for (let i = 0; i < showBadges.length; i++) {
      const b = showBadges[i];
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = width / 2 + (col - 1) * 144 * s;
      const by = 568 * s + row * 126 * s;
      drawAchievementBadge(ctx, b, bx, by, 38 * s, ownedSet.has(b.id), 0);
      ctx.fillStyle = ownedSet.has(b.id) ? '#4B3118' : '#8C8070';
      ctx.font = `bold ${16 * s}px ${font}`;
      ctx.fillText(b.title, bx, by + 56 * s);
    }

    // 代表标本叶片小印
    ctx.fillStyle = 'rgba(130, 96, 52, 0.85)';
    ctx.font = `${18 * s}px ${font}`;
    ctx.fillText(`挚爱标本：${tree.name} · 最高解压值 ${storeState.bestScore || 0}`, width / 2, 822 * s);
  }

  // 底部印章落款（合规无外链/无二维码/无诱导语）
  ctx.fillStyle = '#A84A36';
  ctx.beginPath();
  ctx.arc(width - 84 * s, height - 66 * s, 30 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFF0D8';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.fillStyle = '#FFF4E0';
  ctx.font = `bold ${13 * s}px ${font}`;
  ctx.fillText('咔嚓', width - 84 * s, height - 74 * s);
  ctx.fillText('认证', width - 84 * s, height - 56 * s);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E5032';
  ctx.font = `${16 * s}px ${font}`;
  ctx.fillText(highlight.footer, 48 * s, height - 66 * s, width - 172 * s);

  ctx.restore();
}

/**
 * 用户主动点击后导出 1080×1920 高清 PNG 分享图（不使用 URL.createObjectURL）。
 */
export function exportSharePosterPng(payload = {}) {
  try {
    if (typeof document === 'undefined' || !document.createElement) {
      return { ok: false, method: 'none', message: '海报已生成，可直接截屏保存分享' };
    }
    const tmp = document.createElement('canvas');
    tmp.width = 1080;
    tmp.height = 1920;
    const ctx = tmp.getContext('2d');
    if (!ctx) {
      return { ok: false, method: 'none', message: '海报已生成，可直接截屏保存分享' };
    }

    renderSharePoster(ctx, 1080, 1920, payload);
    const dataUrl = typeof tmp.toDataURL === 'function' ? tmp.toDataURL('image/png') : '';
    tmp.width = 0;
    tmp.height = 0;

    if (!dataUrl || !dataUrl.startsWith('data:image/png')) {
      return { ok: false, method: 'none', message: '海报已就绪，请截屏保存分享' };
    }

    // 浏览器/模拟器内尝试触发本地下载
    if (typeof document.body !== 'undefined' && document.body && typeof document.createElement === 'function') {
      try {
        const a = document.createElement('a');
        if (a && typeof a.click === 'function') {
          a.href = dataUrl;
          a.download = `kacha-forest-${payload.cardType === 'achievement' ? 'profile' : 'prescription'}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          return { ok: true, method: 'download', message: '已导出 1080×1920 高清分享海报' };
        }
      } catch {
        // 小游戏容器无 DOM 下载时回退温和提示
      }
    }

    return { ok: true, method: 'preview', message: '高清海报已生成，可截屏分享给好友' };
  } catch {
    return { ok: false, method: 'none', message: '海报已就绪，可截屏保存分享' };
  }
}

export function getBadgePreviewList(storeState = {}) {
  const owned = Array.isArray(storeState.unlockedBadges) ? storeState.unlockedBadges : [];
  return owned.map((id) => ACHIEVEMENTS_BY_ID[id]).filter(Boolean);
}
