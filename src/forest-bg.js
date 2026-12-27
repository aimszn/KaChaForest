/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0
 * 全屏手绘分层森林背景 + 摇曳树冠 + 森林树叶盲盒绘制器。
 *
 * 关键规范：
 * - drawFullScreenBackground 始终先执行 ctx.setTransform(1,0,0,1,0,0) 并铺满 100% canvas.width x canvas.height。
 * - 零黑边、零画中画框、零离屏 Canvas、零高级 blend mode（仅使用 'source-over'）。
 * - 兼容 9:16（720x1280）与更长全面屏 9:19.5（720x1560）及高 DPR 视口。
 */

import { getTodayClimate } from './trees-data.js';
import { getBiomeById } from './biomes-data.js';

// bgTheme -> 真实世界 6 大森林生态区映射（自动区分地貌/树形/地标/光影）
const THEME_TO_BIOME = {
  autumn_avenue: 'jiangnan_grove',
  riverside_mist: 'jiangnan_grove',
  old_alley_shade: 'jiangnan_grove',
  ancient_temple_gold: 'jiangnan_grove',
  maple_sunset: 'kyoto_arashiyama',
  golden_ginkgo_road: 'kyoto_arashiyama',
  zen_garden: 'kyoto_arashiyama',
  tropical_mist_house: 'monteverde_cloud',
  southern_courtyard: 'monteverde_cloud',
  redwood_sunset_lake: 'california_redwood',
  northern_woods: 'california_redwood',
  botanical_valley: 'california_redwood',
  snowy_pine_night: 'black_forest',
  moonlit_sakura_night: 'yoshino_sakura',
};

// 14 种树木场景专属配色微调（在每日气候基调上叠合对应森林氛围）
const THEME_TINTS = {
  autumn_avenue: {
    skyTop: '#96AEAC',
    skyMid: '#DFDCC6',
    skyBottom: '#F2D8B4',
    canopyDark: '#6A4E29',
    canopyMid: '#A87033',
    canopyLight: '#D8A24E',
    accent: '#C99352',
    isNight: false,
  },
  riverside_mist: {
    skyTop: '#88AEB0',
    skyMid: '#CFE1DC',
    skyBottom: '#EAF0E4',
    canopyDark: '#5A6D4A',
    canopyMid: '#8C9E63',
    canopyLight: '#C5CA84',
    accent: '#D4CC8E',
    isNight: false,
  },
  northern_woods: {
    skyTop: '#86A5B8',
    skyMid: '#D8DEC8',
    skyBottom: '#F5E4BE',
    canopyDark: '#6F5B2B',
    canopyMid: '#B28F3A',
    canopyLight: '#E0C06B',
    accent: '#DEC071',
    isNight: false,
  },
  southern_courtyard: {
    skyTop: '#8BA89E',
    skyMid: '#D7DEC6',
    skyBottom: '#F2DFC2',
    canopyDark: '#554735',
    canopyMid: '#8B5C41',
    canopyLight: '#C47552',
    accent: '#C47552',
    isNight: false,
  },
  old_alley_shade: {
    skyTop: '#90A69D',
    skyMid: '#D9DEC4',
    skyBottom: '#F0E1BE',
    canopyDark: '#5C5B31',
    canopyMid: '#948640',
    canopyLight: '#CCB86A',
    accent: '#CCB86A',
    isNight: false,
  },
  golden_ginkgo_road: {
    skyTop: '#9BB0B0',
    skyMid: '#EADBA8',
    skyBottom: '#FAF0C8',
    canopyDark: '#87631D',
    canopyMid: '#CC9A2A',
    canopyLight: '#F4D565',
    accent: '#FFE070',
    isNight: false,
  },
  maple_sunset: {
    skyTop: '#8A5D6E',
    skyMid: '#DC8B68',
    skyBottom: '#FAD0A2',
    canopyDark: '#61251E',
    canopyMid: '#A63A2A',
    canopyLight: '#E06B50',
    accent: '#F08B6B',
    isNight: false,
  },
  botanical_valley: {
    skyTop: '#86AA9E',
    skyMid: '#D6DFBD',
    skyBottom: '#F5E4B8',
    canopyDark: '#6B5227',
    canopyMid: '#B57F32',
    canopyLight: '#E6B760',
    accent: '#E8B761',
    isNight: false,
  },
  zen_garden: {
    skyTop: '#92A8A4',
    skyMid: '#DCDAC8',
    skyBottom: '#F4E8D4',
    canopyDark: '#594734',
    canopyMid: '#8A6744',
    canopyLight: '#BA946A',
    accent: '#D8C2A2',
    isNight: false,
  },
  snowy_pine_night: {
    skyTop: '#29394D',
    skyMid: '#4A637A',
    skyBottom: '#93ACC0',
    canopyDark: '#263D3A',
    canopyMid: '#3E5E59',
    canopyLight: '#B4CFD0',
    accent: '#EAF4FA',
    isNight: true,
    snowOverlay: true,
  },
  tropical_mist_house: {
    skyTop: '#567872',
    skyMid: '#8EB0A4',
    skyBottom: '#CBE0D4',
    canopyDark: '#304D36',
    canopyMid: '#517348',
    canopyLight: '#8CA368',
    accent: '#9CA86E',
    isNight: false,
  },
  redwood_sunset_lake: {
    skyTop: '#6A4E5E',
    skyMid: '#CE7E56',
    skyBottom: '#F5CA96',
    canopyDark: '#4D2B22',
    canopyMid: '#8E412A',
    canopyLight: '#D0724E',
    accent: '#E09266',
    isNight: false,
  },
  ancient_temple_gold: {
    skyTop: '#8C6E42',
    skyMid: '#DFB662',
    skyBottom: '#FCECB4',
    canopyDark: '#7C5314',
    canopyMid: '#C99022',
    canopyLight: '#FFE068',
    accent: '#FFF0A0',
    isNight: false,
  },
  moonlit_sakura_night: {
    skyTop: '#232846',
    skyMid: '#4B446C',
    skyBottom: '#9B758E',
    canopyDark: '#4B2F48',
    canopyMid: '#8C5874',
    canopyLight: '#EAB4C4',
    accent: '#FFE0EA',
    isNight: true,
    sakuraPetals: true,
  },
};

// 固定位置林间树木配置（以宽度百分比 [0..1] 布局）
const MID_TREES = [
  { x: 0.08, w: 0.055, h: 0.72, tilt: 0.03, depth: 0.85 },
  { x: 0.24, w: 0.04, h: 0.66, tilt: -0.02, depth: 0.55 },
  { x: 0.74, w: 0.044, h: 0.68, tilt: 0.02, depth: 0.6 },
  { x: 0.92, w: 0.06, h: 0.74, tilt: -0.035, depth: 0.9 },
];

const FAR_TREES = [
  { x: 0.16, w: 0.022, h: 0.56 },
  { x: 0.36, w: 0.026, h: 0.52 },
  { x: 0.52, w: 0.018, h: 0.5 },
  { x: 0.64, w: 0.024, h: 0.54 },
  { x: 0.83, w: 0.022, h: 0.57 },
];

const AMBIENT_POOL_SIZE = 42;

function mixHex(hexA, hexB, t) {
  const a = hexA || '#888888';
  const b = hexB || '#888888';
  const clamped = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - clamped) + ((pb >> 16) & 255) * clamped);
  const g = Math.round(((pa >> 8) & 255) * (1 - clamped) + ((pb >> 8) & 255) * clamped);
  const bl = Math.round((pa & 255) * (1 - clamped) + (pb & 255) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

export class ForestBackdrop {
  constructor() {
    this.time = 0;
    this.canopyShake = 0;
    this.canopyShakeVel = 0;
    this.canopyShakeX = 0.5;
    this.canopyBounce = 0;
    this.lastClimateId = 'autumn_clear';
    this.lastBgTheme = null;
    this._pool = new Array(AMBIENT_POOL_SIZE);
    this._initPool();
  }

  _initPool() {
    for (let i = 0; i < AMBIENT_POOL_SIZE; i++) {
      this._pool[i] = {
        x: Math.random(),
        y: Math.random(),
        speed: 0.03 + Math.random() * 0.08,
        drift: (Math.random() - 0.5) * 0.04,
        size: 1.5 + Math.random() * 3.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.55,
      };
    }
  }

  update(dt, climateId, bgTheme) {
    const safeDt = Math.max(0, Math.min(0.05, Number(dt) || 0.016));
    this.time += safeDt;

    if (climateId) this.lastClimateId = climateId;
    if (bgTheme !== undefined) this.lastBgTheme = bgTheme;

    // 树冠晃动阻尼弹簧（含速度与微回弹）
    if (this.canopyShake > 0.001 || Math.abs(this.canopyShakeVel) > 0.001) {
      const stiffness = 28;
      const damping = 7.2;
      const accel = -stiffness * this.canopyShake - damping * this.canopyShakeVel;
      this.canopyShakeVel += accel * safeDt;
      this.canopyShake += this.canopyShakeVel * safeDt;
      if (Math.abs(this.canopyShake) < 0.002 && Math.abs(this.canopyShakeVel) < 0.002) {
        this.canopyShake = 0;
        this.canopyShakeVel = 0;
      }
      this.canopyBounce = Math.max(0, this.canopyBounce - safeDt * 2.2);
    }

    const climate = getTodayClimate(this.lastClimateId);
    const tint = THEME_TINTS[this.lastBgTheme] || null;
    const biomeId = THEME_TO_BIOME[this.lastBgTheme] || 'jiangnan_grove';
    const { isRain, isSnow, isSakura } = this._resolveAmbientMode(climate, tint, biomeId);
    const shakeBoost = 1 + Math.abs(this.canopyShake) * 2.6;

    for (let i = 0; i < AMBIENT_POOL_SIZE; i++) {
      const p = this._pool[i];
      if (isRain) {
        p.y += (0.55 + p.speed * 4.5) * safeDt;
        p.x -= 0.08 * safeDt;
      } else if (isSakura && i % 2 === 0) {
        p.y += (0.036 + p.speed * 0.58) * safeDt * shakeBoost;
        p.x += (p.drift * 1.4 + Math.sin(this.time * 1.45 + p.phase) * 0.038) * safeDt;
      } else if (isSnow) {
        p.y += (0.045 + p.speed * 0.85) * safeDt * shakeBoost;
        p.x += Math.sin(this.time * 1.2 + p.phase) * 0.025 * safeDt;
      } else {
        p.y += (0.016 + p.speed * 0.35) * safeDt * shakeBoost;
        p.x += (p.drift + Math.sin(this.time * 0.9 + p.phase) * 0.018) * safeDt;
      }

      if (p.y > 1.06) {
        p.y = -0.05;
        p.x = Math.random();
      }
      if (p.x < -0.08) p.x = 1.05;
      if (p.x > 1.08) p.x = -0.05;
    }
  }

  shakeCanopy(normX = 0.5) {
    this.canopyShake = 1.0;
    this.canopyShakeVel = 1.6;
    this.canopyBounce = 1.0;
    this.canopyShakeX = Math.max(0, Math.min(1, Number.isFinite(Number(normX)) ? Number(normX) : 0.5));
    // 让靠近点击点的氛围微尘轻轻下抖
    for (let i = 0; i < AMBIENT_POOL_SIZE; i++) {
      const p = this._pool[i];
      if (Math.abs(p.x - this.canopyShakeX) < 0.25 && p.y < 0.45) {
        p.y += 0.012;
      }
    }
  }

  /**
   * 完整铺满 canvas.width x canvas.height 的手绘分层森林背景。
   */
  drawFullScreenBackground(ctx, canvas, state = {}) {
    if (!ctx || !canvas) return;
    const cw = canvas.width;
    const ch = canvas.height;
    if (cw <= 0 || ch <= 0) return;

    const climate = getTodayClimate(state.climateId || this.lastClimateId);
    const themeId = state.bgTheme || this.lastBgTheme || null;
    const tint = themeId ? THEME_TINTS[themeId] : null;
    const biomeId = state.biomeId || (themeId && THEME_TO_BIOME[themeId]) || 'jiangnan_grove';
    const biome = getBiomeById(biomeId);
    const t = state.time !== undefined ? state.time : this.time;
    const showStump = state.showStump !== false;
    const feverAlpha = Math.max(0, Math.min(1, Number(state.feverAlpha) || 0));
    const dimAlpha = Math.max(0, Math.min(0.65, Number(state.dimAlpha) || 0));

    // 基于物理像素计算等比单位，适配 9:16 与 9:19.5
    const unit = Math.min(cw / 720, ch / 1280);
    const isNight = biomeId === 'black_forest' || biomeId === 'yoshino_sakura' || Boolean(tint && tint.isNight);
    const pal = climate.palette;
    const bp = biome.posterPalette;

    const skyTop = tint ? mixHex(bp.top, tint.skyTop, isNight ? 0.52 : 0.34) : bp.top;
    const skyMid = tint ? mixHex(bp.mid, tint.skyMid, isNight ? 0.52 : 0.34) : bp.mid;
    const skyBottom = tint
      ? mixHex(bp.bottom, tint.skyBottom, isNight ? 0.5 : 0.34)
      : bp.bottom;

    const canopyDark = tint ? mixHex(pal.canopyDark, tint.canopyDark, 0.78) : pal.canopyDark;
    const canopyMid = tint ? mixHex(pal.canopyMid, tint.canopyMid, 0.78) : pal.canopyMid;
    const canopyLight = tint ? mixHex(pal.canopyLight, tint.canopyLight, 0.8) : pal.canopyLight;

    const groundY = ch * 0.805;

    ctx.save();
    // 强制重置为单位矩阵，确保 100% 铺满物理画布无黑边
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1. 大气层天空渐变
    const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(0.46, skyMid);
    skyGrad.addColorStop(0.84, skyBottom);
    skyGrad.addColorStop(1, isNight ? '#151D2B' : pal.groundBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, cw, ch);

    // 2. 柔光星点（夜樱/黑森林冬夜）
    if (isNight) {
      ctx.fillStyle = 'rgba(255, 250, 236, 0.82)';
      for (let i = 0; i < 24; i++) {
        const sx = (((i * 197 + 43) % 1000) / 1000) * cw;
        const sy = (((i * 131 + 29) % 440) / 1000) * ch + ch * 0.03;
        const twinkle = 0.4 + 0.6 * Math.sin(t * 2.1 + i * 1.7);
        ctx.globalAlpha = twinkle * 0.85;
        ctx.beginPath();
        ctx.arc(sx, sy, (1.3 + (i % 3) * 0.8) * unit, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 3. 暖阳 / 明月光球
    const orbX = cw * (biomeId === 'black_forest' ? 0.72 : biomeId === 'yoshino_sakura' ? 0.68 : biomeId === 'california_redwood' ? 0.34 : 0.62);
    const orbY = ch * (isNight ? 0.21 : 0.25);
    const orbR = (biomeId === 'yoshino_sakura' ? 74 : biomeId === 'black_forest' ? 58 : 64) * unit;
    const orbGlow = ctx.createRadialGradient(orbX, orbY, orbR * 0.15, orbX, orbY, orbR * 4.0);
    orbGlow.addColorStop(0, isNight ? 'rgba(244, 240, 255, 0.54)' : pal.orbGlow);
    orbGlow.addColorStop(0.45, isNight ? 'rgba(218, 224, 255, 0.18)' : 'rgba(255, 242, 200, 0.16)');
    orbGlow.addColorStop(1, 'rgba(255, 245, 210, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isNight ? '#FAF6EE' : pal.orbColor;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();

    // 4-9. 按 6 大真实世界森林生态区分别绘制地形、地标、树形、植被与光影
    const swayAmt = Math.sin(t * 1.15) * 6 * unit;
    const shakeWave =
      this.canopyShake > 0.001
        ? Math.sin(t * 36) * 14 * this.canopyShake * unit
        : 0;
    const bounceY =
      this.canopyBounce > 0.001
        ? Math.sin(t * 28) * 6 * this.canopyBounce * unit
        : 0;
    const canopySway = swayAmt + shakeWave;

    if (biomeId === 'kyoto_arashiyama') {
      this._drawKyotoScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY);
    } else if (biomeId === 'monteverde_cloud') {
      this._drawMonteverdeScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY);
    } else if (biomeId === 'california_redwood') {
      this._drawRedwoodScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY);
    } else if (biomeId === 'black_forest') {
      this._drawBlackForestScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY);
    } else if (biomeId === 'yoshino_sakura') {
      this._drawYoshinoScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY);
    } else {
      this._drawJiangnanScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY);
    }

    // 7.5 斑驳林间光柱与贴地雾气纵深层（零 shadowBlur，轻量呼吸）
    this._drawSunbeamsAndGroundMist(ctx, cw, ch, groundY, unit, t, pal, isNight, biomeId, climate ? climate.id : 'autumn_clear', Boolean(state && state.isFever));

    // 8. 前景苔藓老树桩（承载盲盒，依生态区自适应青苔/积雪/樱瓣）
    if (showStump) {
      const stumpX = state.stumpX !== undefined ? state.stumpX * cw : cw * 0.48;
      const stumpY = state.stumpY !== undefined ? state.stumpY * ch : Math.min(ch * 0.785, groundY + 18 * unit);
      this._drawMossyStump(ctx, stumpX, stumpY, unit, pal, isNight, biomeId);
    }

    // 10. 氛围微粒（微尘/细雨/暖阳金屑/初雪/樱瓣）
    this._drawAmbientParticles(ctx, cw, ch, unit, climate, tint, pal, biomeId);

    // 11. Fever 极度酥脆金色边缘柔光
    if (feverAlpha > 0.01) {
      const fg = ctx.createRadialGradient(
        cw * 0.5,
        ch * 0.48,
        Math.min(cw, ch) * 0.24,
        cw * 0.5,
        ch * 0.5,
        Math.max(cw, ch) * 0.72
      );
      fg.addColorStop(0, 'rgba(255, 218, 92, 0)');
      fg.addColorStop(1, `rgba(255, 198, 72, ${0.28 * feverAlpha})`);
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 12. 柔和结算/揭晓虚化氛围遮罩
    if (dimAlpha > 0.01) {
      ctx.fillStyle = isNight
        ? `rgba(22, 24, 38, ${dimAlpha * 0.72})`
        : `rgba(248, 240, 224, ${dimAlpha * 0.65})`;
      ctx.fillRect(0, 0, cw, ch);
    }

    ctx.restore();
  }

  // ==================== 6 大真实世界森林生态区专用渲染 ====================

  // 1) 中国江南 · 烟雨古道（水墨远山、飞檐亭台、石板古道、垂柳丝绦）
  _drawJiangnanScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY) {
    this._drawHillLayer(ctx, cw, ch, ch * 0.56, 54 * unit, 0.2, '#6A8384', 0.55);
    this._drawMistBand(ctx, cw, ch * 0.56, 130 * unit, 'rgba(242, 248, 244, 0.45)');
    this._drawHillLayer(ctx, cw, ch, ch * 0.65, 38 * unit, 2.0, '#5B746E', 0.7);

    // 远方江南飞檐古亭剪影
    const px = cw * 0.76;
    const py = ch * 0.635;
    ctx.save();
    ctx.fillStyle = 'rgba(54, 72, 68, 0.58)';
    // 亭基与柱
    ctx.fillRect(px - 28 * unit, py, 56 * unit, 24 * unit);
    ctx.fillRect(px - 20 * unit, py - 24 * unit, 5 * unit, 24 * unit);
    ctx.fillRect(px + 15 * unit, py - 24 * unit, 5 * unit, 24 * unit);
    // 飞檐黛瓦
    ctx.beginPath();
    ctx.moveTo(px - 44 * unit, py - 20 * unit);
    ctx.quadraticCurveTo(px - 22 * unit, py - 24 * unit, px, py - 46 * unit);
    ctx.quadraticCurveTo(px + 22 * unit, py - 24 * unit, px + 44 * unit, py - 20 * unit);
    ctx.lineTo(px + 34 * unit, py - 14 * unit);
    ctx.lineTo(px - 34 * unit, py - 14 * unit);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this._drawMistBand(ctx, cw, ch * 0.71, 90 * unit, 'rgba(240, 246, 240, 0.42)');
    this._drawHillLayer(ctx, cw, ch, ch * 0.74, 24 * unit, 3.8, '#5E725E', 0.85);

    // 柔和丁达尔烟雨光束
    ctx.fillStyle = pal.rayColor;
    const rayBase = Math.sin(t * 0.45) * 10 * unit;
    ctx.beginPath();
    ctx.moveTo(cw * 0.48 + rayBase, 0);
    ctx.lineTo(cw * 0.68 + rayBase, 0);
    ctx.lineTo(cw * 0.34 + rayBase * 0.5, ch);
    ctx.lineTo(cw * 0.10 + rayBase * 0.5, ch);
    ctx.closePath();
    ctx.fill();

    // 远景水墨细树
    ctx.fillStyle = 'rgba(66, 76, 68, 0.25)';
    for (let i = 0; i < FAR_TREES.length; i++) {
      const tr = FAR_TREES[i];
      ctx.fillRect(tr.x * cw - tr.w * cw * 0.3, groundY - tr.h * ch, tr.w * cw * 0.6, tr.h * ch);
    }

    // 中景古树
    for (let i = 0; i < MID_TREES.length; i++) {
      const tr = MID_TREES[i];
      this._drawMidTree(ctx, tr.x * cw, groundY + 12 * unit, tr.w * cw, tr.h * ch, tr.tilt, '#4D473C', '#7A6E5B', canopyMid, canopyLight, unit, t + i * 1.1, 'ginkgo');
    }

    // 地面青石板古道与碧绿岸草
    const gGrad = ctx.createLinearGradient(0, groundY - 22 * unit, 0, ch);
    gGrad.addColorStop(0, '#7F916C');
    gGrad.addColorStop(0.5, '#647656');
    gGrad.addColorStop(1, '#3D4D38');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 4 * unit);
    ctx.bezierCurveTo(cw * 0.28, groundY - 30 * unit, cw * 0.68, groundY - 22 * unit, cw, groundY + 6 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    // 青石板古道（一点透视收敛、错缝、石纹与边缘青苔，零 shadowBlur）
    this._drawJiangnanStoneSteps(ctx, cw, ch, groundY, unit, pal);

    // 垂柳丝绦（江南最具辨识度植被）
    ctx.save();
    ctx.strokeStyle = mixHex(canopyMid, '#A6B86C', 0.4);
    ctx.lineWidth = Math.max(2, 3.2 * unit);
    ctx.lineCap = 'round';
    const willowAnchors = [0.06, 0.14, 0.21, 0.80, 0.87, 0.94];
    for (let i = 0; i < willowAnchors.length; i++) {
      const ax = willowAnchors[i] * cw;
      const len = (210 + (i % 3) * 85) * unit;
      const sw = canopySway * (0.9 + (i % 2) * 0.35) + Math.sin(t * 1.4 + i) * 10 * unit;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.quadraticCurveTo(ax + sw * 0.45, len * 0.5, ax + sw, len);
      ctx.stroke();
      // 小柳叶点缀
      ctx.fillStyle = mixHex(canopyLight, '#BFC77E', 0.4);
      for (let k = 1; k <= 5; k++) {
        const u = k / 5.5;
        const lx = ax + sw * u * u;
        const ly = len * u;
        ctx.beginPath();
        ctx.ellipse(lx + (k % 2 === 0 ? 5 : -5) * unit, ly, 4.5 * unit, 10 * unit, k % 2 === 0 ? 0.35 : -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    this._drawGroundLeaves(ctx, cw, groundY, unit, tint ? tint.accent : canopyLight, 10);
    this._drawTopCanopy(ctx, cw, unit, canopyDark, canopyMid, canopyLight, canopySway, bounceY, false);
  }

  // 2) 日本京都 · 岚山秋林（红枫层峦、苔径石灯笼、朱红木拱桥）
  _drawKyotoScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY) {
    this._drawHillLayer(ctx, cw, ch, ch * 0.57, 46 * unit, 0.7, '#7A474A', 0.62);
    this._drawMistBand(ctx, cw, ch * 0.58, 95 * unit, 'rgba(255, 224, 188, 0.28)');
    this._drawHillLayer(ctx, cw, ch, ch * 0.66, 36 * unit, 2.2, '#6A3229', 0.8);

    // 岚山朱红拱桥剪影
    ctx.save();
    const bY = groundY - 36 * unit;
    ctx.strokeStyle = '#B83A2D';
    ctx.lineWidth = 10 * unit;
    ctx.beginPath();
    ctx.moveTo(cw * 0.08, bY + 26 * unit);
    ctx.quadraticCurveTo(cw * 0.5, bY - 46 * unit, cw * 0.92, bY + 26 * unit);
    ctx.stroke();
    ctx.lineWidth = 4 * unit;
    ctx.strokeStyle = '#E0644B';
    ctx.beginPath();
    ctx.moveTo(cw * 0.08, bY + 12 * unit);
    ctx.quadraticCurveTo(cw * 0.5, bY - 60 * unit, cw * 0.92, bY + 12 * unit);
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      const rx = cw * (0.08 + u * 0.84);
      const arch = 4 * u * (1 - u);
      const ryTop = bY + 12 * unit - arch * 42 * unit;
      const ryBot = bY + 26 * unit - arch * 42 * unit;
      ctx.beginPath();
      ctx.moveTo(rx, ryTop);
      ctx.lineTo(rx, ryBot);
      ctx.stroke();
    }
    ctx.restore();

    // 夕阳暖金丁达尔光束
    ctx.fillStyle = 'rgba(255, 206, 128, 0.14)';
    const rb = Math.sin(t * 0.4) * 12 * unit;
    ctx.beginPath();
    ctx.moveTo(cw * 0.52 + rb, 0);
    ctx.lineTo(cw * 0.72 + rb, 0);
    ctx.lineTo(cw * 0.42 + rb * 0.5, ch);
    ctx.lineTo(cw * 0.12 + rb * 0.5, ch);
    ctx.closePath();
    ctx.fill();

    // 蜿蜒枫树枝干
    for (let i = 0; i < MID_TREES.length; i++) {
      const tr = MID_TREES[i];
      this._drawMidTree(ctx, tr.x * cw, groundY + 14 * unit, tr.w * cw * 0.9, tr.h * ch, tr.tilt * 1.45, '#4A2B24', '#8A5240', '#A83828', '#E06844', unit, t + i * 1.3, 'maple');
    }

    // 地面深苔秋叶毯
    const gGrad = ctx.createLinearGradient(0, groundY - 22 * unit, 0, ch);
    gGrad.addColorStop(0, '#6B5C3A');
    gGrad.addColorStop(0.45, '#593A28');
    gGrad.addColorStop(1, '#362118');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 6 * unit);
    ctx.bezierCurveTo(cw * 0.3, groundY - 24 * unit, cw * 0.7, groundY - 28 * unit, cw, groundY + 4 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    // 右侧日式苔藓石灯笼（雪见灯笼特征）
    const lx = cw * 0.18;
    const ly = groundY + 4 * unit;
    ctx.save();
    ctx.fillStyle = '#807C72';
    ctx.fillRect(lx - 12 * unit, ly - 48 * unit, 24 * unit, 48 * unit);
    ctx.fillRect(lx - 20 * unit, ly - 6 * unit, 40 * unit, 10 * unit);
    ctx.fillRect(lx - 22 * unit, ly - 54 * unit, 44 * unit, 10 * unit);
    // 灯芯暖光
    const lg = ctx.createRadialGradient(lx, ly - 66 * unit, 2 * unit, lx, ly - 66 * unit, 38 * unit);
    lg.addColorStop(0, 'rgba(255, 224, 146, 0.92)');
    lg.addColorStop(0.5, 'rgba(255, 178, 86, 0.36)');
    lg.addColorStop(1, 'rgba(255, 178, 86, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly - 66 * unit, 38 * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6E6B62';
    ctx.fillRect(lx - 14 * unit, ly - 78 * unit, 28 * unit, 24 * unit);
    ctx.fillStyle = '#FFD982';
    ctx.fillRect(lx - 7 * unit, ly - 72 * unit, 14 * unit, 12 * unit);
    // 笠顶
    ctx.fillStyle = '#66635B';
    ctx.beginPath();
    ctx.moveTo(lx - 32 * unit, ly - 78 * unit);
    ctx.quadraticCurveTo(lx, ly - 102 * unit, lx + 32 * unit, ly - 78 * unit);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this._drawGroundLeaves(ctx, cw, groundY, unit, '#D95338', 14);
    this._drawTopCanopy(ctx, cw, unit, '#5B1F19', '#9E3224', '#DF6544', canopySway, bounceY, false);
  }

  // 3) 哥斯达黎加 · 蒙特韦德云雾雨林（板根巨木、气生垂藤、层叠云雾、巨大蕨叶）
  _drawMonteverdeScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY) {
    this._drawHillLayer(ctx, cw, ch, ch * 0.52, 62 * unit, 0.4, '#36584D', 0.55);
    this._drawMistBand(ctx, cw, ch * 0.54, 150 * unit, 'rgba(218, 240, 232, 0.46)');
    this._drawHillLayer(ctx, cw, ch, ch * 0.64, 44 * unit, 1.9, '#2A4B3D', 0.78);
    this._drawMistBand(ctx, cw, ch * 0.68, 130 * unit, 'rgba(208, 236, 224, 0.36)');

    // 翡翠透光林隙
    ctx.fillStyle = 'rgba(208, 248, 214, 0.12)';
    const rb = Math.sin(t * 0.5) * 10 * unit;
    ctx.beginPath();
    ctx.moveTo(cw * 0.42 + rb, 0);
    ctx.lineTo(cw * 0.66 + rb, 0);
    ctx.lineTo(cw * 0.54 + rb * 0.4, ch);
    ctx.lineTo(cw * 0.24 + rb * 0.4, ch);
    ctx.closePath();
    ctx.fill();

    // 热带高大板根巨木（底部明显宽阔外扩）
    const giants = [
      { x: 0.12, w: 0.08, h: 0.84 },
      { x: 0.88, w: 0.085, h: 0.86 },
      { x: 0.34, w: 0.045, h: 0.72 },
      { x: 0.68, w: 0.048, h: 0.74 },
    ];
    for (let i = 0; i < giants.length; i++) {
      const tr = giants[i];
      const tx = tr.x * cw;
      const tw = tr.w * cw;
      const th = tr.h * ch;
      ctx.fillStyle = i < 2 ? '#2B3F2E' : '#364F3C';
      ctx.beginPath();
      ctx.moveTo(tx - tw * 1.45, groundY + 18 * unit);
      ctx.quadraticCurveTo(tx - tw * 0.55, groundY - 90 * unit, tx - tw * 0.42, groundY - th);
      ctx.lineTo(tx + tw * 0.42, groundY - th);
      ctx.quadraticCurveTo(tx + tw * 0.55, groundY - 90 * unit, tx + tw * 1.45, groundY + 18 * unit);
      ctx.closePath();
      ctx.fill();
    }

    // 气生垂藤
    ctx.save();
    ctx.strokeStyle = '#385C3A';
    ctx.lineWidth = Math.max(2.5, 4.5 * unit);
    const vines = [0.22, 0.29, 0.73, 0.81];
    for (let i = 0; i < vines.length; i++) {
      const vx = vines[i] * cw;
      const vl = (240 + (i % 2) * 140) * unit;
      const sw = canopySway * 0.7 + Math.sin(t * 1.3 + i * 2) * 12 * unit;
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.bezierCurveTo(vx + sw, vl * 0.35, vx - sw * 0.6, vl * 0.7, vx + sw * 0.8, vl);
      ctx.stroke();
    }
    ctx.restore();

    // 地面热带腐殖苔藓地
    const gGrad = ctx.createLinearGradient(0, groundY - 22 * unit, 0, ch);
    gGrad.addColorStop(0, '#41613B');
    gGrad.addColorStop(0.5, '#2E492D');
    gGrad.addColorStop(1, '#1B2D1C');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 4 * unit);
    ctx.bezierCurveTo(cw * 0.32, groundY - 32 * unit, cw * 0.7, groundY - 20 * unit, cw, groundY + 6 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    // 左右前景硕大热带蕨叶丛
    this._drawFernFrond(ctx, cw * 0.04, groundY + 34 * unit, 132 * unit, -0.55, '#4F7A42', '#7BA65C');
    this._drawFernFrond(ctx, cw * 0.14, groundY + 42 * unit, 100 * unit, -0.22, '#3D6334', '#699450');
    this._drawFernFrond(ctx, cw * 0.96, groundY + 36 * unit, 138 * unit, Math.PI + 0.52, '#4F7A42', '#7BA65C');
    this._drawFernFrond(ctx, cw * 0.86, groundY + 42 * unit, 104 * unit, Math.PI + 0.2, '#3D6334', '#699450');

    this._drawGroundLeaves(ctx, cw, groundY, unit, '#8FA35D', 9);
    this._drawTopCanopy(ctx, cw, unit, '#234229', '#3D663E', '#6B9458', canopySway, bounceY, false);
  }

  // 4) 美国加州 · 红杉国家公园（百米直立深纵裂巨干、圣光晨雾、剑蕨林下）
  _drawRedwoodScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY) {
    this._drawHillLayer(ctx, cw, ch, ch * 0.56, 36 * unit, 1.2, '#5F433E', 0.55);
    this._drawMistBand(ctx, cw, ch * 0.58, 135 * unit, 'rgba(255, 224, 192, 0.34)');

    // 远景巨杉阵列
    ctx.fillStyle = 'rgba(72, 42, 34, 0.38)';
    for (let i = 0; i < 6; i++) {
      const tx = ((i + 0.5) / 6) * cw;
      const tw = (22 + (i % 3) * 8) * unit;
      ctx.fillRect(tx - tw * 0.5, 0, tw, groundY + 10 * unit);
    }

    // 太平洋破雾晨光神圣光柱
    ctx.fillStyle = 'rgba(255, 226, 166, 0.19)';
    const rb = Math.sin(t * 0.38) * 14 * unit;
    const rays = [
      { x0: 0.22, x1: 0.38, bx0: 0.08, bx1: 0.38 },
      { x0: 0.40, x1: 0.54, bx0: 0.34, bx1: 0.66 },
      { x0: 0.58, x1: 0.68, bx0: 0.60, bx1: 0.86 },
    ];
    for (let i = 0; i < rays.length; i++) {
      const r = rays[i];
      ctx.beginPath();
      ctx.moveTo(r.x0 * cw + rb, 0);
      ctx.lineTo(r.x1 * cw + rb, 0);
      ctx.lineTo(r.bx1 * cw + rb * 0.4, ch);
      ctx.lineTo(r.bx0 * cw + rb * 0.4, ch);
      ctx.closePath();
      ctx.fill();
    }

    // 两侧极具压迫与治愈感的红褐深纹巨杉树干
    const trunks = [
      { x: 0.06, w: 0.15, shade: '#5A2B1E', hi: '#9C4D34' },
      { x: 0.94, w: 0.155, shade: '#54261B', hi: '#944730' },
      { x: 0.25, w: 0.075, shade: '#4D2B22', hi: '#7E412D' },
      { x: 0.77, w: 0.078, shade: '#4D2B22', hi: '#7E412D' },
    ];
    for (let i = 0; i < trunks.length; i++) {
      const tr = trunks[i];
      const tx = tr.x * cw;
      const tw = tr.w * cw;
      const tg = ctx.createLinearGradient(tx - tw * 0.5, 0, tx + tw * 0.5, 0);
      tg.addColorStop(0, tr.shade);
      tg.addColorStop(0.65, tr.shade);
      tg.addColorStop(1, tr.hi);
      ctx.fillStyle = tg;
      ctx.fillRect(tx - tw * 0.5, 0, tw, groundY + 24 * unit);

      // 纵裂粗树皮沟壑纹理
      ctx.strokeStyle = 'rgba(38, 16, 10, 0.34)';
      ctx.lineWidth = Math.max(2, 2.5 * unit);
      for (let g = -2; g <= 2; g++) {
        const gx = tx + g * tw * 0.18;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx + Math.sin(i + g) * 4 * unit, groundY + 24 * unit);
        ctx.stroke();
      }
    }

    // 地面厚重红杉针叶地毯
    const gGrad = ctx.createLinearGradient(0, groundY - 18 * unit, 0, ch);
    gGrad.addColorStop(0, '#6B422B');
    gGrad.addColorStop(0.55, '#4E2E1E');
    gGrad.addColorStop(1, '#2D1A11');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 8 * unit);
    ctx.bezierCurveTo(cw * 0.3, groundY - 26 * unit, cw * 0.72, groundY - 20 * unit, cw, groundY + 6 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    // 林下剑蕨丛
    this._drawFernFrond(ctx, cw * 0.08, groundY + 28 * unit, 108 * unit, -0.45, '#586A36', '#869A4B');
    this._drawFernFrond(ctx, cw * 0.92, groundY + 28 * unit, 112 * unit, Math.PI + 0.45, '#586A36', '#869A4B');

    this._drawGroundLeaves(ctx, cw, groundY, unit, '#C9663D', 12);
    this._drawTopCanopy(ctx, cw, unit, '#40261D', '#7C3A26', '#C26642', canopySway, bounceY, false);
  }

  // 5) 德国黑森林 · 冬夜针叶林（陡峭雪峰、尖塔状覆雪冷杉、暖窗木屋）
  _drawBlackForestScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY) {
    // 阿尔卑斯锯齿雪山
    ctx.save();
    ctx.fillStyle = '#2B3E57';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(cw * 0.14, ch * 0.48);
    ctx.lineTo(cw * 0.30, ch * 0.57);
    ctx.lineTo(cw * 0.52, ch * 0.44);
    ctx.lineTo(cw * 0.74, ch * 0.56);
    ctx.lineTo(cw * 0.90, ch * 0.46);
    ctx.lineTo(cw, ch * 0.58);
    ctx.lineTo(cw, groundY);
    ctx.closePath();
    ctx.fill();

    // 雪峰亮面
    ctx.fillStyle = 'rgba(220, 238, 252, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cw * 0.52, ch * 0.44);
    ctx.lineTo(cw * 0.58, ch * 0.52);
    ctx.lineTo(cw * 0.46, ch * 0.54);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this._drawMistBand(ctx, cw, ch * 0.62, 110 * unit, 'rgba(182, 208, 232, 0.22)');

    // 远方暖光森林小木屋
    const hx = cw * 0.22;
    const hy = groundY - 22 * unit;
    ctx.save();
    ctx.fillStyle = '#2A252D';
    ctx.fillRect(hx - 24 * unit, hy - 22 * unit, 48 * unit, 26 * unit);
    ctx.beginPath();
    ctx.moveTo(hx - 32 * unit, hy - 22 * unit);
    ctx.lineTo(hx, hy - 48 * unit);
    ctx.lineTo(hx + 32 * unit, hy - 22 * unit);
    ctx.closePath();
    ctx.fill();
    // 屋顶积雪
    ctx.fillStyle = '#DDEBF5';
    ctx.beginPath();
    ctx.moveTo(hx - 34 * unit, hy - 21 * unit);
    ctx.lineTo(hx, hy - 49 * unit);
    ctx.lineTo(hx + 34 * unit, hy - 21 * unit);
    ctx.lineTo(hx + 24 * unit, hy - 21 * unit);
    ctx.lineTo(hx, hy - 40 * unit);
    ctx.lineTo(hx - 24 * unit, hy - 21 * unit);
    ctx.closePath();
    ctx.fill();
    // 温暖黄光窗
    const wg = ctx.createRadialGradient(hx, hy - 12 * unit, 2 * unit, hx, hy - 12 * unit, 42 * unit);
    wg.addColorStop(0, 'rgba(255, 224, 134, 0.85)');
    wg.addColorStop(0.5, 'rgba(255, 188, 92, 0.22)');
    wg.addColorStop(1, 'rgba(255, 188, 92, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(hx, hy - 12 * unit, 42 * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE08A';
    ctx.fillRect(hx - 6 * unit, hy - 16 * unit, 12 * unit, 10 * unit);
    ctx.restore();

    // 尖塔状覆雪冷杉群（真实针叶林剪影，彻底区别于圆团阔叶树）
    const pines = [
      { x: 0.08, h: 0.56, w: 0.24 },
      { x: 0.20, h: 0.42, w: 0.18 },
      { x: 0.78, h: 0.46, w: 0.20 },
      { x: 0.92, h: 0.58, w: 0.25 },
      { x: 0.36, h: 0.36, w: 0.15 },
      { x: 0.65, h: 0.38, w: 0.16 },
    ];
    for (let i = 0; i < pines.length; i++) {
      const p = pines[i];
      this._drawSnowPine(ctx, p.x * cw, groundY + 14 * unit, p.w * cw, p.h * ch, i >= 4 ? 0.65 : 0.95);
    }

    // 冰蓝厚雪地基
    const gGrad = ctx.createLinearGradient(0, groundY - 22 * unit, 0, ch);
    gGrad.addColorStop(0, '#D4E4F0');
    gGrad.addColorStop(0.45, '#A7C0D6');
    gGrad.addColorStop(1, '#6C8AA8');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 4 * unit);
    ctx.bezierCurveTo(cw * 0.28, groundY - 30 * unit, cw * 0.72, groundY - 24 * unit, cw, groundY + 6 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    // 顶部覆雪针叶拱檐
    this._drawTopCanopy(ctx, cw, unit, '#1D3338', '#2F4D52', '#5A7B80', canopySway * 0.45, bounceY * 0.6, true);
  }

  // 6) 日本吉野山 · 月夜樱花谷（一目千本梯田山丘、夜樱繁枝、暖色纸灯笼）
  _drawYoshinoScene(ctx, cw, ch, groundY, unit, t, pal, tint, canopyDark, canopyMid, canopyLight, canopySway, bounceY) {
    // 梯田状粉紫月夜樱谷丘陵
    this._drawHillLayer(ctx, cw, ch, ch * 0.56, 40 * unit, 0.5, '#4A3A63', 0.68);
    this._drawHillLayer(ctx, cw, ch, ch * 0.65, 34 * unit, 2.1, '#66466A', 0.8);
    this._drawMistBand(ctx, cw, ch * 0.66, 98 * unit, 'rgba(248, 214, 232, 0.24)');
    this._drawHillLayer(ctx, cw, ch, ch * 0.73, 28 * unit, 3.4, '#47304C', 0.92);

    // 曲折深色樱木枝干 + 满树樱花云
    for (let i = 0; i < MID_TREES.length; i++) {
      const tr = MID_TREES[i];
      this._drawMidTree(ctx, tr.x * cw, groundY + 12 * unit, tr.w * cw, tr.h * ch, tr.tilt * 1.4, '#2A1D2B', '#543A52', '#A86284', '#F4BED0', unit, t + i * 0.9, 'sakura');
    }

    // 悬垂纸灯笼暖光点缀（左右两侧安全带上方）
    const lanterns = [
      { x: 0.14, y: ch * 0.36 },
      { x: 0.86, y: ch * 0.34 },
    ];
    for (let i = 0; i < lanterns.length; i++) {
      const lt = lanterns[i];
      const lx = lt.x * cw + canopySway * 0.5;
      const ly = lt.y + Math.sin(t * 1.6 + i) * 4 * unit;
      ctx.strokeStyle = 'rgba(72, 46, 62, 0.65)';
      ctx.lineWidth = 2 * unit;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 56 * unit);
      ctx.lineTo(lx, ly - 16 * unit);
      ctx.stroke();

      const glow = ctx.createRadialGradient(lx, ly, 2 * unit, lx, ly, 58 * unit);
      glow.addColorStop(0, 'rgba(255, 224, 186, 0.65)');
      glow.addColorStop(0.45, 'rgba(255, 168, 192, 0.22)');
      glow.addColorStop(1, 'rgba(255, 168, 192, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 58 * unit, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE4D8';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15 * unit, 19 * unit, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3C2234';
      ctx.fillRect(lx - 9 * unit, ly - 21 * unit, 18 * unit, 4 * unit);
      ctx.fillRect(lx - 9 * unit, ly + 17 * unit, 18 * unit, 4 * unit);
    }

    // 落英草坪基座
    const gGrad = ctx.createLinearGradient(0, groundY - 20 * unit, 0, ch);
    gGrad.addColorStop(0, '#44354F');
    gGrad.addColorStop(0.5, '#33253E');
    gGrad.addColorStop(1, '#1E1529');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 4 * unit);
    ctx.bezierCurveTo(cw * 0.28, groundY - 30 * unit, cw * 0.68, groundY - 22 * unit, cw, groundY + 6 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    this._drawGroundLeaves(ctx, cw, groundY, unit, '#F7BED2', 16);
    this._drawTopCanopy(ctx, cw, unit, '#4E2A44', '#945276', '#F2BDD0', canopySway, bounceY, false);
  }

  _drawSnowPine(ctx, cx, baseY, width, height, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const u = i / tiers;
      const tierY = baseY - u * height * 0.72;
      const tierH = height * (0.42 - u * 0.05);
      const tierW = width * (1.0 - u * 0.22);
      ctx.fillStyle = i % 2 === 0 ? '#1C353B' : '#244248';
      ctx.beginPath();
      ctx.moveTo(cx, tierY - tierH);
      ctx.lineTo(cx - tierW * 0.5, tierY);
      ctx.lineTo(cx + tierW * 0.5, tierY);
      ctx.closePath();
      ctx.fill();

      // 覆雪层
      ctx.fillStyle = 'rgba(232, 244, 252, 0.78)';
      ctx.beginPath();
      ctx.moveTo(cx, tierY - tierH);
      ctx.lineTo(cx - tierW * 0.28, tierY - tierH * 0.45);
      ctx.lineTo(cx - tierW * 0.1, tierY - tierH * 0.36);
      ctx.lineTo(cx + tierW * 0.1, tierY - tierH * 0.46);
      ctx.lineTo(cx + tierW * 0.28, tierY - tierH * 0.42);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawFernFrond(ctx, x, y, len, angle, darkCol, lightCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = Math.max(2.5, len * 0.032);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.16, len, -len * 0.04);
    ctx.stroke();

    const pairs = 6;
    for (let i = 1; i <= pairs; i++) {
      const u = i / (pairs + 1);
      const px = len * u;
      const py = -len * 0.12 * Math.sin(u * Math.PI);
      const leafL = len * (0.28 - u * 0.16);
      ctx.fillStyle = i % 2 === 0 ? lightCol : darkCol;
      ctx.beginPath();
      ctx.ellipse(px, py - leafL * 0.45, leafL * 0.24, leafL * 0.55, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px, py + leafL * 0.45, leafL * 0.24, leafL * 0.55, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawJiangnanStoneSteps(ctx, cw, ch, groundY, unit) {
    ctx.save();
    const stepCount = 7;
    const horizonY = groundY + 14 * unit;
    const bottomY = Math.min(ch - 36 * unit, groundY + 295 * unit);
    const vanishX = cw * 0.49;

    for (let i = 0; i < stepCount; i += 1) {
      const t = i / (stepCount - 1);
      const depth = Math.pow(t, 1.48);
      const sy = horizonY + (bottomY - horizonY) * depth;
      const halfWTop = (42 + depth * 112) * unit;
      const halfWBot = (48 + depth * 126) * unit;
      const stepH = (11 + depth * 20) * unit;
      const driftX = Math.sin(i * 1.15) * (6 + depth * 10) * unit;
      const cx = vanishX + driftX;

      // 接地软暗边 AO（偏右下 35°）
      ctx.fillStyle = `rgba(38, 46, 36, ${(0.20 + depth * 0.14).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx - halfWTop + 2 * unit, sy + 3 * unit);
      ctx.lineTo(cx + halfWTop + 4 * unit, sy + 3 * unit);
      ctx.lineTo(cx + halfWBot + 5 * unit, sy + stepH + 6 * unit);
      ctx.lineTo(cx - halfWBot + 2 * unit, sy + stepH + 6 * unit);
      ctx.closePath();
      ctx.fill();

      // 主石板梯形（左上方受光更亮）
      const sg = ctx.createLinearGradient(cx - halfWBot, sy, cx + halfWBot, sy + stepH);
      sg.addColorStop(0, i % 2 === 0 ? 'rgba(202, 206, 194, 0.84)' : 'rgba(190, 196, 184, 0.82)');
      sg.addColorStop(0.65, 'rgba(164, 170, 158, 0.78)');
      sg.addColorStop(1, 'rgba(132, 140, 128, 0.74)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(cx - halfWTop, sy);
      ctx.lineTo(cx + halfWTop, sy + (i % 2 === 0 ? 1 : -1) * 1.4 * unit);
      ctx.lineTo(cx + halfWBot, sy + stepH);
      ctx.lineTo(cx - halfWBot, sy + stepH + (i % 2 === 0 ? -1 : 1) * 1.2 * unit);
      ctx.closePath();
      ctx.fill();

      // 错缝分割线与细石裂纹（确定性种子，无闪烁）
      ctx.strokeStyle = 'rgba(72, 80, 68, 0.32)';
      ctx.lineWidth = Math.max(1, 1.4 * unit);
      const splitRatio = i % 2 === 0 ? -0.22 : 0.24;
      const sxTop = cx + halfWTop * splitRatio;
      const sxBot = cx + halfWBot * (splitRatio * 1.08);
      ctx.beginPath();
      ctx.moveTo(sxTop, sy + 1 * unit);
      ctx.lineTo(sxBot, sy + stepH - 1 * unit);
      ctx.stroke();

      // 石阶边缘青苔簇（破除直线塑料感）
      ctx.fillStyle = 'rgba(84, 114, 68, 0.56)';
      const mossSide = i % 2 === 0 ? -1 : 1;
      const mx = cx + mossSide * (halfWBot * 0.78);
      ctx.beginPath();
      ctx.ellipse(mx, sy + stepH * 0.82, (12 + depth * 10) * unit, (4 + depth * 3.5) * unit, mossSide * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawGroundLeaves(ctx, cw, groundY, unit, color, count) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const depth = ((i * 53) % 96) / 96;
      const lx = (((i * 113 + 35) % 90) + 5) / 100 * cw;
      const ly = groundY + (22 + depth * 124) * unit;
      const scale = 0.72 + depth * 0.58;
      const rot = (i % 2 === 0 ? 1 : -1) * (0.20 + (i % 5) * 0.15);
      const rw = (11 + (i % 3) * 3) * unit * scale;
      const rh = (5.2 + (i % 2) * 1.6) * unit * scale;

      ctx.save();
      ctx.translate(lx, ly);
      // 接地压影（统一左上主光 -> 投影偏右下）
      ctx.fillStyle = 'rgba(32, 36, 26, 0.24)';
      ctx.beginPath();
      ctx.ellipse(3.2 * unit * scale, 2.8 * unit * scale, rw * 0.96, rh * 0.82, rot, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.62 + depth * 0.22;
      ctx.beginPath();
      ctx.moveTo(-rw, 0);
      ctx.quadraticCurveTo(-rw * 0.2, -rh * 1.15, rw, 0);
      ctx.quadraticCurveTo(-rw * 0.1, rh * 1.05, -rw, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawHillLayer(ctx, cw, ch, baseY, amp, phase, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const ridgeY = (u) => (
      baseY
      + Math.sin(u * Math.PI * 2.2 + phase) * amp
      + Math.cos(u * Math.PI * 4.7 - phase * 1.3) * amp * 0.42
      + Math.sin(u * Math.PI * 8.3 + phase * 0.7) * amp * 0.16
    );
    ctx.beginPath();
    ctx.moveTo(0, ch);
    ctx.lineTo(0, ridgeY(0));
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const mu = (i - 0.5) / steps;
      ctx.quadraticCurveTo(mu * cw, ridgeY(mu), u * cw, ridgeY(u));
    }
    ctx.lineTo(cw, ch);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawMistBand(ctx, cw, cy, h, mistColor) {
    const mg = ctx.createLinearGradient(0, cy - h * 0.5, 0, cy + h * 0.5);
    mg.addColorStop(0, 'rgba(255,255,255,0)');
    mg.addColorStop(0.5, mistColor);
    mg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, cy - h * 0.5, cw, h);
  }

  _drawMidTree(ctx, x, baseY, trunkW, height, tilt, darkCol, lightCol, canopyMid, canopyLight, unit, phase, speciesStyle = 'ginkgo') {
    const topX = x + Math.sin(tilt) * height;
    const topY = baseY - height;
    const sway = Math.sin(phase * 0.8) * 3.5 * unit;
    const curveScale = speciesStyle === 'sakura' ? 0.56 : speciesStyle === 'maple' ? 0.46 : 0.34;
    const flareScale = speciesStyle === 'sakura' ? 1.12 : speciesStyle === 'maple' ? 0.88 : 0.96;
    const curveShift = Math.sin(phase * 1.7 + tilt * 3) * (trunkW * curveScale);

    ctx.save();
    // 接地根部 AO 暗影（纯椭圆渐变叠加，零 shadowBlur）
    ctx.fillStyle = 'rgba(28, 30, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + trunkW * 0.16, baseY + 10 * unit, trunkW * 1.18, 12 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    // 有机微曲树干主体（根部喇叭口 root flare + 统一左上主光）
    const tg = ctx.createLinearGradient(x - trunkW * 0.7, baseY, x + trunkW * 0.7, baseY);
    tg.addColorStop(0, lightCol);
    tg.addColorStop(0.28, darkCol);
    tg.addColorStop(1, darkCol);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(x - trunkW * flareScale, baseY + 12 * unit);
    ctx.bezierCurveTo(
      x - trunkW * 0.56 + curveShift * 0.3,
      baseY - height * 0.18,
      x - trunkW * 0.44 + curveShift,
      baseY - height * 0.58,
      topX - trunkW * 0.28,
      topY
    );
    ctx.lineTo(topX + trunkW * 0.28, topY);
    ctx.bezierCurveTo(
      x + trunkW * 0.44 + curveShift,
      baseY - height * 0.58,
      x + trunkW * 0.56 + curveShift * 0.3,
      baseY - height * 0.18,
      x + trunkW * (flareScale + 0.02),
      baseY + 12 * unit
    );
    ctx.closePath();
    ctx.fill();

    // 纵向确定性树皮裂纹与左上边缘受光反光
    ctx.strokeStyle = 'rgba(24, 18, 14, 0.28)';
    ctx.lineWidth = Math.max(1, 1.8 * unit);
    for (let f = -1; f <= 1; f += 1) {
      const fx = x + f * trunkW * 0.22;
      ctx.beginPath();
      ctx.moveTo(fx, baseY - height * (0.10 + (f + 1) * 0.08));
      ctx.quadraticCurveTo(fx + curveShift * 0.45 + f * 3 * unit, baseY - height * 0.44, topX + f * trunkW * 0.10, topY + height * 0.22);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(248, 224, 182, 0.26)';
    ctx.lineWidth = Math.max(1.2, 2.2 * unit);
    ctx.beginPath();
    ctx.moveTo(x - trunkW * 0.80, baseY + 6 * unit);
    ctx.bezierCurveTo(
      x - trunkW * 0.46 + curveShift * 0.3,
      baseY - height * 0.18,
      x - trunkW * 0.36 + curveShift,
      baseY - height * 0.58,
      topX - trunkW * 0.24,
      topY
    );
    ctx.stroke();

    // 一级/二级自然分叉枝条
    const branchDir = tilt >= 0 ? 1 : -1;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = Math.max(3.5, trunkW * 0.24);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(topX, topY + height * 0.28);
    ctx.quadraticCurveTo(
      topX + branchDir * 42 * unit,
      topY + height * 0.17,
      topX + branchDir * 86 * unit + sway,
      topY + height * 0.07
    );
    ctx.stroke();

    ctx.lineWidth = Math.max(2.2, trunkW * 0.14);
    ctx.beginPath();
    ctx.moveTo(topX - branchDir * trunkW * 0.1, topY + height * 0.38);
    ctx.quadraticCurveTo(
      topX - branchDir * 36 * unit,
      topY + height * 0.28,
      topX - branchDir * 68 * unit + sway * 0.6,
      topY + height * 0.18
    );
    ctx.stroke();

    // 按树种差异化叶冠轮廓（银杏层叠扇团 / 枫树扁展秋冠 / 夜樱横斜云簇）
    const clusterRX = speciesStyle === 'sakura' ? 66 : speciesStyle === 'maple' ? 60 : 54;
    const clusterRY = speciesStyle === 'sakura' ? 28 : speciesStyle === 'maple' ? 24 : 36;
    ctx.globalAlpha = speciesStyle === 'sakura' ? 0.88 : 0.84;
    ctx.fillStyle = canopyMid;
    ctx.beginPath();
    ctx.ellipse(topX + branchDir * 74 * unit + sway, topY + height * 0.06, clusterRX * unit, clusterRY * unit, branchDir * 0.12, 0, Math.PI * 2);
    ctx.ellipse(topX + branchDir * 22 * unit + sway * 0.7, topY + height * 0.01, (clusterRX - 8) * unit, (clusterRY - 2) * unit, -0.08, 0, Math.PI * 2);
    ctx.ellipse(topX - branchDir * 60 * unit + sway * 0.6, topY + height * 0.16, (clusterRX - 14) * unit, (clusterRY - 6) * unit, -branchDir * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = canopyLight;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(topX + branchDir * 52 * unit + sway, topY + height * 0.02, 34 * unit, 20 * unit, 0.12, 0, Math.PI * 2);
    ctx.ellipse(topX - branchDir * 50 * unit + sway * 0.5, topY + height * 0.13, 24 * unit, 14 * unit, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _drawTopCanopy(ctx, cw, unit, darkCol, midCol, lightCol, swayX, bounceY, snowOverlay) {
    ctx.save();
    const baseR = 92 * unit;

    // 后层深色叶簇（错落椭圆 + 自然透光间隙，破除规则云朵圆弧）
    ctx.fillStyle = darkCol;
    const backCount = 9;
    for (let i = -1; i <= backCount; i++) {
      const jitter = Math.sin(i * 2.7 + 0.4) * 16 * unit;
      const cx = (i / backCount) * cw + swayX * 0.65 + jitter;
      const cy = -24 * unit + Math.sin(i * 2.1) * 28 * unit + bounceY * 0.6;
      const rx = baseR * (0.86 + (Math.abs(i % 3) * 0.18));
      const ry = baseR * (0.58 + (Math.abs((i + 1) % 3) * 0.14));
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, Math.sin(i * 1.4) * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // 中层主体叶簇
    ctx.fillStyle = midCol;
    const midCount = 7;
    for (let i = 0; i <= midCount; i++) {
      const cx = (i / midCount) * cw + swayX * 0.9;
      const cy = -44 * unit + Math.cos(i * 1.6) * 22 * unit + bounceY;
      const r = baseR * (0.86 + (Math.abs(i % 2) * 0.16));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 两侧垂坠叶团形成自然拱框
    ctx.fillStyle = lightCol;
    const sideClusters = [
      { x: 0.04, y: 12, r: 58 },
      { x: 0.18, y: -12, r: 52 },
      { x: 0.34, y: -32, r: 44 },
      { x: 0.66, y: -30, r: 46 },
      { x: 0.82, y: -10, r: 54 },
      { x: 0.96, y: 14, r: 60 },
    ];
    for (let i = 0; i < sideClusters.length; i++) {
      const c = sideClusters[i];
      ctx.beginPath();
      ctx.arc(c.x * cw + swayX * 1.15, c.y * unit + bounceY * 1.15, c.r * unit, 0, Math.PI * 2);
      ctx.fill();
    }

    if (snowOverlay) {
      ctx.fillStyle = 'rgba(240, 248, 255, 0.72)';
      for (let i = 0; i < sideClusters.length; i++) {
        const c = sideClusters[i];
        ctx.beginPath();
        ctx.ellipse(
          c.x * cw + swayX * 1.1,
          (c.y - c.r * 0.42) * unit + bounceY,
          c.r * 0.72 * unit,
          c.r * 0.24 * unit,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawMossyStump(ctx, cx, cy, unit, pal, isNight, biomeId = 'jiangnan_grove') {
    const rw = 128 * unit;
    const rh = 34 * unit;
    const h = 76 * unit;

    ctx.save();

    // 树桩接地柔影
    ctx.fillStyle = isNight ? 'rgba(10, 12, 20, 0.48)' : 'rgba(42, 34, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 6 * unit, cy + h + 6 * unit, rw * 1.18, rh * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // 树桩木质侧身
    const sideGrad = ctx.createLinearGradient(cx - rw, cy, cx + rw, cy);
    sideGrad.addColorStop(0, isNight ? '#3E3230' : '#5B3D26');
    sideGrad.addColorStop(0.55, isNight ? '#57463F' : pal.stumpSide);
    sideGrad.addColorStop(1, isNight ? '#3A2E2B' : '#4E3320');
    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.92, cy);
    ctx.quadraticCurveTo(cx - rw * 0.98, cy + h * 0.72, cx - rw * 1.1, cy + h + 2 * unit);
    ctx.quadraticCurveTo(cx, cy + h + rh * 0.95, cx + rw * 1.1, cy + h + 2 * unit);
    ctx.quadraticCurveTo(cx + rw * 0.98, cy + h * 0.72, cx + rw * 0.92, cy);
    ctx.closePath();
    ctx.fill();

    // 树皮竖纹
    ctx.strokeStyle = 'rgba(38, 22, 12, 0.34)';
    ctx.lineWidth = Math.max(2, 2.5 * unit);
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const bx = cx + i * rw * 0.25;
      ctx.beginPath();
      ctx.moveTo(bx, cy + rh * 0.6);
      ctx.quadraticCurveTo(bx + i * 3 * unit, cy + h * 0.55, bx + i * 6 * unit, cy + h + 2 * unit);
      ctx.stroke();
    }

    // 顶面年轮截面
    const topGrad = ctx.createRadialGradient(cx - 18 * unit, cy - 6 * unit, 8 * unit, cx, cy, rw);
    topGrad.addColorStop(0, isNight ? '#C8B8A2' : '#EFE0BE');
    topGrad.addColorStop(0.75, isNight ? '#A08F78' : pal.stumpTop);
    topGrad.addColorStop(1, isNight ? '#7E6E59' : pal.stumpRing);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw * 0.96, rh, 0, 0, Math.PI * 2);
    ctx.fill();

    // 年轮同心圈
    ctx.strokeStyle = 'rgba(130, 88, 46, 0.32)';
    ctx.lineWidth = Math.max(1.5, 2 * unit);
    const rings = [0.76, 0.54, 0.32];
    for (let i = 0; i < rings.length; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw * 0.96 * rings[i], rh * rings[i], 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 柔和青苔软垫 / 黑森林积雪 / 夜樱花瓣（按生态区区分）
    const mossCol = biomeId === 'black_forest' ? '#D6E8F4' : biomeId === 'yoshino_sakura' ? '#5E4460' : isNight ? '#4A6356' : '#738C4D';
    const mossHi = biomeId === 'black_forest' ? '#F4FAFF' : biomeId === 'yoshino_sakura' ? '#F2BED0' : isNight ? '#688574' : '#96AF63';
    ctx.fillStyle = mossCol;
    ctx.beginPath();
    ctx.arc(cx - rw * 0.86, cy + h * 0.72, 24 * unit, 0, Math.PI * 2);
    ctx.arc(cx - rw * 0.62, cy + h * 0.85, 20 * unit, 0, Math.PI * 2);
    ctx.arc(cx + rw * 0.78, cy + h * 0.74, 26 * unit, 0, Math.PI * 2);
    ctx.arc(cx + rw * 0.56, cy + h * 0.88, 18 * unit, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = mossHi;
    ctx.beginPath();
    ctx.arc(cx - rw * 0.86, cy + h * 0.68, 14 * unit, 0, Math.PI * 2);
    ctx.arc(cx + rw * 0.76, cy + h * 0.7, 15 * unit, 0, Math.PI * 2);
    ctx.fill();

    // 右侧可爱小红蘑菇点缀
    const mx = cx + rw * 0.96;
    const my = cy + h * 0.72;
    ctx.fillStyle = '#F5E7CE';
    ctx.fillRect(mx - 4 * unit, my - 10 * unit, 8 * unit, 16 * unit);
    ctx.fillStyle = '#C95D42';
    ctx.beginPath();
    ctx.arc(mx, my - 10 * unit, 14 * unit, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF5E0';
    ctx.beginPath();
    ctx.arc(mx - 5 * unit, my - 16 * unit, 2.6 * unit, 0, Math.PI * 2);
    ctx.arc(mx + 4 * unit, my - 14 * unit, 2.0 * unit, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawSunbeamsAndGroundMist(ctx, cw, ch, groundY, unit, t, pal, isNight, biomeId, climateId = 'autumn_clear', isFever = false) {
    ctx.save();
    // 依据生态区、气候与极度酥脆 Fever 态自适应色温与光柱强度
    let beamColor = '255, 246, 206';
    let baseAlpha = 0.072;
    if (isNight || biomeId === 'black_forest' || biomeId === 'yoshino_sakura') {
      beamColor = biomeId === 'yoshino_sakura' ? '238, 224, 255' : '210, 230, 255';
      baseAlpha = 0.044;
    } else if (climateId === 'misty_rain' || biomeId === 'monteverde_cloud') {
      beamColor = '204, 232, 224';
      baseAlpha = 0.056;
    } else if (biomeId === 'kyoto_arashiyama' || climateId === 'golden_sun') {
      beamColor = '255, 218, 158';
      baseAlpha = 0.088;
    } else if (climateId === 'quiet_snow') {
      beamColor = '226, 240, 255';
      baseAlpha = 0.058;
    }
    if (isFever) {
      beamColor = '255, 230, 156';
      baseAlpha = Math.min(0.135, baseAlpha + 0.036);
    }
    const beamOffsets = [0.18, 0.48, 0.74];
    for (let i = 0; i < beamOffsets.length; i += 1) {
      const pulse = 0.72 + 0.28 * Math.sin(t * 0.42 + i * 1.9);
      const bx = cw * beamOffsets[i];
      const topW = (62 + i * 14) * unit;
      const botW = (156 + i * 24) * unit;
      // 统一左上方 ~35° 主光源方向（自然穿出树冠隙间）
      const slant = (isNight ? 96 : 168) * unit;
      const grad = ctx.createLinearGradient(bx, ch * 0.05, bx + slant, groundY + 40 * unit);
      grad.addColorStop(0, `rgba(${beamColor}, ${(baseAlpha * pulse).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${beamColor}, ${(baseAlpha * 0.48 * pulse).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${beamColor}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - topW * 0.5, ch * 0.02);
      ctx.lineTo(bx + topW * 0.5, ch * 0.02);
      ctx.lineTo(bx + slant + botW * 0.5, groundY + 48 * unit);
      ctx.lineTo(bx + slant - botW * 0.5, groundY + 48 * unit);
      ctx.closePath();
      ctx.fill();
    }

    // 贴地雾气纵深渐变（突出前景树桩与飘落树叶）
    const mistRgb = isNight ? '26, 32, 54' : biomeId === 'monteverde_cloud' ? '196, 224, 210' : '240, 236, 220';
    const mistAlpha = biomeId === 'monteverde_cloud' ? 0.28 : isNight ? 0.16 : 0.18;
    const mist = ctx.createLinearGradient(0, groundY - 96 * unit, 0, groundY + 52 * unit);
    mist.addColorStop(0, `rgba(${mistRgb}, 0)`);
    mist.addColorStop(0.55, `rgba(${mistRgb}, ${mistAlpha})`);
    mist.addColorStop(1, `rgba(${mistRgb}, 0)`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, groundY - 96 * unit, cw, 148 * unit);
    ctx.restore();
  }

  _resolveAmbientMode(climate, tint, biomeId = 'jiangnan_grove') {
    const pType = climate ? climate.particleType : 'leaves';
    const isRain = pType === 'rain' || biomeId === 'monteverde_cloud';
    const isSakura = !isRain && (biomeId === 'yoshino_sakura' || Boolean(tint && tint.sakuraPetals));
    const isSnow = !isRain && !isSakura && (pType === 'snow' || biomeId === 'black_forest');
    return { pType, isRain, isSnow, isSakura };
  }

  _drawAmbientParticles(ctx, cw, ch, unit, climate, tint, pal, biomeId = 'jiangnan_grove') {
    const { pType, isRain, isSnow, isSakura } = this._resolveAmbientMode(climate, tint, biomeId);

    ctx.save();
    for (let i = 0; i < AMBIENT_POOL_SIZE; i++) {
      const p = this._pool[i];
      const px = p.x * cw;
      const py = p.y * ch;
      ctx.globalAlpha = p.alpha;

      if (isRain) {
        ctx.strokeStyle = pal.ambientColor;
        ctx.lineWidth = Math.max(1.2, 1.5 * unit);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 5 * unit, py + (18 + p.size * 3.5) * unit);
        ctx.stroke();
      } else if (isSakura && i % 2 === 0) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(this.time + p.phase);
        ctx.fillStyle = '#FFD6E4';
        ctx.beginPath();
        ctx.ellipse(0, 0, (4.2 + p.size * 0.65) * unit, (2.2 + p.size * 0.35) * unit, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (isSnow) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, (p.size * 0.85 + 1.0) * unit, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pType === 'sunbeam_dust' ? '#FFF1B2' : pal.ambientColor;
        ctx.beginPath();
        ctx.arc(px, py, p.size * unit, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * 绘制树桩上的森林树叶盲盒（idle / shaking / reveal 三态）。
   */
  drawBlindBox(ctx, cx, cy, scale = 1, boxState = {}) {
    if (!ctx) return;
    const phase = boxState.phase || 'idle';
    const progress = Math.max(0, Math.min(1, Number(boxState.progress) || 0));
    const rarityColor = boxState.rarityColor || '#E6B85C';
    const pulseTime = boxState.pulseTime !== undefined ? boxState.pulseTime : this.time;

    const breath = 0.5 + 0.5 * Math.sin(pulseTime * 2.8);
    let bobY = -Math.sin(pulseTime * 2.4) * 5 * scale;
    let rot = Math.sin(pulseTime * 1.4) * 0.025;
    let lidLift = 0;
    let lidTilt = 0;
    let bodyScaleX = 1;
    let bodyScaleY = 1;

    if (phase === 'shaking') {
      const intensity = 0.4 + progress * 0.9;
      rot = Math.sin(pulseTime * 38) * 0.14 * intensity;
      bobY = -Math.abs(Math.sin(pulseTime * 22)) * 12 * intensity * scale;
      bodyScaleX = 1 + Math.sin(pulseTime * 40) * 0.06 * intensity;
      bodyScaleY = 1 - Math.sin(pulseTime * 40) * 0.05 * intensity;
      lidLift = progress * 14 * scale;
    } else if (phase === 'reveal') {
      const easeOut = 1 - Math.pow(1 - progress, 3);
      bobY = -10 * scale;
      rot = 0;
      lidLift = (22 + easeOut * 88) * scale;
      lidTilt = -0.35 * easeOut;
    }

    ctx.save();
    ctx.translate(cx, cy + bobY);

    // 1. 盲盒底部温暖呼吸光晕 / 揭晓稀有度光束
    if (phase === 'reveal') {
      const beamH = (260 + progress * 220) * scale;
      const beamW = (92 + progress * 150) * scale;
      const beamGrad = ctx.createLinearGradient(0, 10 * scale, 0, -beamH);
      beamGrad.addColorStop(0, rarityColor);
      beamGrad.addColorStop(0.55, 'rgba(255, 246, 206, 0.42)');
      beamGrad.addColorStop(1, 'rgba(255, 250, 224, 0)');
      ctx.globalAlpha = Math.max(0, 1 - progress * 0.25) * 0.8;
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(-58 * scale, 18 * scale);
      ctx.lineTo(58 * scale, 18 * scale);
      ctx.lineTo(beamW, -beamH);
      ctx.lineTo(-beamW, -beamH);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // 旋风飞舞叶片花瓣
      for (let i = 0; i < 8; i++) {
        const ang = pulseTime * 3.8 + (i * Math.PI) / 4;
        const r = (58 + progress * 110 + (i % 2) * 18) * scale;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r * 0.45 - progress * 85 * scale;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang + 0.6);
        ctx.fillStyle = i % 2 === 0 ? rarityColor : '#FFF2BE';
        ctx.globalAlpha = Math.max(0, 1 - progress * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, 13 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else {
      const auraR = (108 + breath * 18 + (phase === 'shaking' ? progress * 28 : 0)) * scale;
      const aura = ctx.createRadialGradient(0, -14 * scale, auraR * 0.14, 0, -14 * scale, auraR);
      aura.addColorStop(0, phase === 'shaking' ? 'rgba(255, 224, 128, 0.56)' : 'rgba(255, 232, 160, 0.36)');
      aura.addColorStop(0.6, 'rgba(232, 194, 96, 0.12)');
      aura.addColorStop(1, 'rgba(232, 194, 96, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -14 * scale, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 树桩上的接地阴影
    ctx.fillStyle = 'rgba(54, 34, 16, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 50 * scale - bobY * 0.35, 76 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(rot);
    ctx.scale(scale * bodyScaleX, scale * bodyScaleY);

    // 2. 盒身（暖木牛皮礼盒）
    const bw = 136;
    const bh = 96;
    const bx = -bw / 2;
    const by = -44;

    const boxGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    boxGrad.addColorStop(0, '#E8C690');
    boxGrad.addColorStop(0.55, '#CFA062');
    boxGrad.addColorStop(1, '#AD7B42');
    ctx.fillStyle = boxGrad;
    this._roundRect(ctx, bx, by, bw, bh, 18);
    ctx.fill();

    ctx.strokeStyle = 'rgba(84, 52, 22, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 盒身手绘绿叶包裹瓣
    ctx.fillStyle = '#6E8F52';
    ctx.beginPath();
    ctx.moveTo(bx + 4, by + 34);
    ctx.quadraticCurveTo(bx + 36, by + 68, 0, by + 56);
    ctx.quadraticCurveTo(bx + bw * 0.25, by + 88, bx + 6, by + bh - 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5F8046';
    ctx.beginPath();
    ctx.moveTo(bx + bw - 4, by + 34);
    ctx.quadraticCurveTo(bx + bw - 36, by + 68, 0, by + 56);
    ctx.quadraticCurveTo(bx + bw * 0.75, by + 88, bx + bw - 6, by + bh - 8);
    ctx.closePath();
    ctx.fill();

    // 竖向奶油金丝带
    ctx.fillStyle = '#F7E7BE';
    ctx.fillRect(-11, by + 2, 22, bh - 4);
    ctx.strokeStyle = 'rgba(182, 138, 66, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-11, by + 2, 22, bh - 4);

    // 盒前金色树叶火漆印章
    ctx.fillStyle = '#E5B44D';
    ctx.beginPath();
    ctx.arc(0, by + 52, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF3C4';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 印章内小叶剪影
    ctx.fillStyle = '#7D511A';
    ctx.beginPath();
    ctx.moveTo(0, by + 61);
    ctx.bezierCurveTo(-9, by + 55, -8, by + 44, 0, by + 41);
    ctx.bezierCurveTo(8, by + 44, 9, by + 55, 0, by + 61);
    ctx.closePath();
    ctx.fill();

    // 3. 盒盖（开盒时向上弹起旋转）
    ctx.save();
    ctx.translate(0, by - lidLift / scale);
    ctx.rotate(lidTilt);
    const lidW = 154;
    const lidH = 34;
    const lidGrad = ctx.createLinearGradient(-lidW / 2, -lidH, lidW / 2, 4);
    lidGrad.addColorStop(0, '#F0D39F');
    lidGrad.addColorStop(1, '#C49254');
    ctx.fillStyle = lidGrad;
    this._roundRect(ctx, -lidW / 2, -lidH + 10, lidW, lidH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(84, 52, 22, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 盒盖顶部丝带
    ctx.fillStyle = '#F7E7BE';
    ctx.fillRect(-12, -lidH + 12, 24, lidH - 4);

    // 双叶蝴蝶结装饰
    ctx.fillStyle = '#80A85B';
    ctx.beginPath();
    ctx.moveTo(0, -lidH + 10);
    ctx.bezierCurveTo(-22, -lidH - 22, -46, -lidH - 8, -32, -lidH + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#92B86A';
    ctx.beginPath();
    ctx.moveTo(0, -lidH + 10);
    ctx.bezierCurveTo(22, -lidH - 22, 46, -lidH - 8, 32, -lidH + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F5DF9A';
    ctx.beginPath();
    ctx.arc(0, -lidH + 10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. 漂浮小光点（待机与晃动）
    if (phase !== 'reveal') {
      ctx.fillStyle = '#FFF5C8';
      for (let i = 0; i < 4; i++) {
        const ang = pulseTime * 1.4 + i * 1.57;
        const sx = Math.cos(ang) * (88 + (i % 2) * 12);
        const sy = -18 + Math.sin(ang * 1.3) * 42;
        const sr = 2.6 + Math.sin(pulseTime * 3.5 + i) * 1.4;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(pulseTime * 3.2 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, sr), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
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
}

export const forestBackdrop = new ForestBackdrop();
