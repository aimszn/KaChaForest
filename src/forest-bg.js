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

    // 树冠晃动阻尼弹簧
    if (this.canopyShake > 0.001 || Math.abs(this.canopyShakeVel) > 0.001) {
      this.canopyShake = Math.max(0, this.canopyShake - safeDt * 1.45);
      this.canopyBounce = Math.max(0, this.canopyBounce - safeDt * 2.2);
    }

    const climate = getTodayClimate(this.lastClimateId);
    const pType = climate.particleType;
    const isRain = pType === 'rain';
    const isSnow = pType === 'snow';
    const shakeBoost = 1 + this.canopyShake * 2.6;

    for (let i = 0; i < AMBIENT_POOL_SIZE; i++) {
      const p = this._pool[i];
      if (isRain) {
        p.y += (0.55 + p.speed * 4.5) * safeDt;
        p.x -= 0.08 * safeDt;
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
    this.canopyBounce = 1.0;
    this.canopyShakeX = Math.max(0, Math.min(1, Number(normX) || 0.5));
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
    const t = state.time !== undefined ? state.time : this.time;
    const showStump = state.showStump !== false;
    const feverAlpha = Math.max(0, Math.min(1, Number(state.feverAlpha) || 0));
    const dimAlpha = Math.max(0, Math.min(0.65, Number(state.dimAlpha) || 0));

    // 基于物理像素计算等比单位，适配 9:16 与 9:19.5
    const unit = Math.min(cw / 720, ch / 1280);
    const isNight = Boolean(tint && tint.isNight);
    const pal = climate.palette;

    const skyTop = tint ? mixHex(pal.skyTop, tint.skyTop, isNight ? 0.85 : 0.58) : pal.skyTop;
    const skyMid = tint ? mixHex(pal.skyMid, tint.skyMid, isNight ? 0.85 : 0.58) : pal.skyMid;
    const skyBottom = tint
      ? mixHex(pal.skyBottom, tint.skyBottom, isNight ? 0.82 : 0.58)
      : pal.skyBottom;

    const canopyDark = tint ? mixHex(pal.canopyDark, tint.canopyDark, 0.72) : pal.canopyDark;
    const canopyMid = tint ? mixHex(pal.canopyMid, tint.canopyMid, 0.72) : pal.canopyMid;
    const canopyLight = tint ? mixHex(pal.canopyLight, tint.canopyLight, 0.75) : pal.canopyLight;

    const groundY = ch * 0.805;

    ctx.save();
    // 强制重置为单位矩阵，确保 100% 铺满物理画布无黑边
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1. 大气层天空渐变
    const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(0.46, skyMid);
    skyGrad.addColorStop(0.84, skyBottom);
    skyGrad.addColorStop(1, pal.groundBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, cw, ch);

    // 2. 柔光星点（夜樱/雪夜模式）
    if (isNight) {
      ctx.fillStyle = 'rgba(255, 250, 236, 0.75)';
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 197 + 43) % 1000) / 1000 * cw;
        const sy = ((i * 131 + 29) % 420) / 1000 * ch + ch * 0.04;
        const twinkle = 0.45 + 0.55 * Math.sin(t * 2.1 + i * 1.7);
        ctx.globalAlpha = twinkle * 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, (1.4 + (i % 3) * 0.8) * unit, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 3. 暖阳 / 明月光球
    const orbX = cw * (isNight ? 0.68 : 0.62);
    const orbY = ch * (isNight ? 0.20 : 0.25);
    const orbR = 64 * unit;
    const orbGlow = ctx.createRadialGradient(orbX, orbY, orbR * 0.15, orbX, orbY, orbR * 3.8);
    orbGlow.addColorStop(0, isNight ? 'rgba(244, 240, 255, 0.52)' : pal.orbGlow);
    orbGlow.addColorStop(0.45, isNight ? 'rgba(218, 224, 255, 0.16)' : 'rgba(255, 242, 200, 0.14)');
    orbGlow.addColorStop(1, 'rgba(255, 245, 210, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isNight ? '#FAF6EE' : pal.orbColor;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();

    // 4. 远景柔雾山丘（三层景深）
    this._drawHillLayer(ctx, cw, ch, ch * 0.58, 42 * unit, 0.0, isNight ? '#39465D' : pal.hillFar, 0.62);
    this._drawMistBand(ctx, cw, ch * 0.58, 120 * unit, pal.mistColor);

    this._drawHillLayer(ctx, cw, ch, ch * 0.66, 36 * unit, 1.8, isNight ? '#2D3A4C' : pal.hillMid, 0.78);

    // 远景树干剪影
    ctx.fillStyle = isNight ? 'rgba(32, 38, 52, 0.45)' : 'rgba(72, 66, 56, 0.24)';
    for (let i = 0; i < FAR_TREES.length; i++) {
      const tr = FAR_TREES[i];
      const tx = tr.x * cw;
      const tw = tr.w * cw;
      const th = tr.h * ch;
      ctx.beginPath();
      ctx.moveTo(tx - tw * 0.55, groundY);
      ctx.lineTo(tx - tw * 0.3, groundY - th);
      ctx.lineTo(tx + tw * 0.3, groundY - th);
      ctx.lineTo(tx + tw * 0.55, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // 5. 丁达尔暖光束
    if (!isNight && climate.particleType !== 'rain') {
      ctx.fillStyle = pal.rayColor;
      const rayBase = Math.sin(t * 0.45) * 14 * unit;
      const rays = [
        { x0: 0.50, x1: 0.66, bx0: 0.06, bx1: 0.30 },
        { x0: 0.64, x1: 0.78, bx0: 0.28, bx1: 0.54 },
        { x0: 0.76, x1: 0.88, bx0: 0.52, bx1: 0.76 },
      ];
      for (let i = 0; i < rays.length; i++) {
        const r = rays[i];
        ctx.beginPath();
        ctx.moveTo(r.x0 * cw + rayBase, 0);
        ctx.lineTo(r.x1 * cw + rayBase, 0);
        ctx.lineTo(r.bx1 * cw + rayBase * 0.5, ch);
        ctx.lineTo(r.bx0 * cw + rayBase * 0.5, ch);
        ctx.closePath();
        ctx.fill();
      }
    }

    this._drawHillLayer(ctx, cw, ch, ch * 0.73, 30 * unit, 3.6, isNight ? '#24313D' : pal.hillNear, 0.9);
    this._drawMistBand(ctx, cw, ch * 0.74, 96 * unit, isNight ? 'rgba(204, 198, 224, 0.16)' : pal.mistColor);

    // 6. 中景树干（含木皮暖光高光与侧枝）
    for (let i = 0; i < MID_TREES.length; i++) {
      const tr = MID_TREES[i];
      this._drawMidTree(
        ctx,
        tr.x * cw,
        groundY + 12 * unit,
        tr.w * cw,
        tr.h * ch,
        tr.tilt,
        isNight ? '#29222C' : pal.trunkDark,
        isNight ? '#4F4252' : pal.trunkLight,
        canopyMid,
        canopyLight,
        unit,
        t + i * 1.1
      );
    }

    // 7. 温暖草地基座（延伸到底部，零露底）
    const groundGrad = ctx.createLinearGradient(0, groundY - 22 * unit, 0, ch);
    groundGrad.addColorStop(0, isNight ? '#33424E' : pal.groundTop);
    groundGrad.addColorStop(0.42, isNight ? '#26313B' : mixHex(pal.groundTop, pal.groundBottom, 0.55));
    groundGrad.addColorStop(1, isNight ? '#1B222C' : pal.groundBottom);
    ctx.fillStyle = groundGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 4 * unit);
    ctx.bezierCurveTo(cw * 0.28, groundY - 34 * unit, cw * 0.68, groundY - 24 * unit, cw, groundY + 6 * unit);
    ctx.lineTo(cw, ch);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();

    // 柔和草丛纹理笔触
    ctx.strokeStyle = isNight ? 'rgba(130, 152, 168, 0.25)' : 'rgba(218, 224, 154, 0.28)';
    ctx.lineWidth = Math.max(2, 2.5 * unit);
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const gx = ((i * 83 + 19) % 100) / 100 * cw;
      const gy = groundY + (22 + ((i * 37) % 110)) * unit;
      const sway = Math.sin(t * 1.6 + i) * 4 * unit;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + sway, gy - 14 * unit, gx + sway * 1.4 - 3 * unit, gy - 20 * unit);
      ctx.moveTo(gx + 6 * unit, gy + 2 * unit);
      ctx.quadraticCurveTo(gx + 8 * unit + sway, gy - 10 * unit, gx + 12 * unit + sway, gy - 15 * unit);
      ctx.stroke();
    }

    // 散落前景小落叶点缀
    const groundLeafColor = tint ? tint.accent : canopyLight;
    ctx.fillStyle = groundLeafColor;
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 10; i++) {
      const lx = ((i * 113 + 35) % 92 + 4) / 100 * cw;
      const ly = groundY + (26 + ((i * 53) % 90)) * unit;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((i % 2 === 0 ? 1 : -1) * (0.25 + (i % 4) * 0.14));
      ctx.beginPath();
      ctx.ellipse(0, 0, (11 + (i % 3) * 3) * unit, (5 + (i % 2) * 1.5) * unit, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 8. 前景苔藓老树桩（承载盲盒）
    if (showStump) {
      const stumpX = state.stumpX !== undefined ? state.stumpX * cw : cw * 0.48;
      const stumpY = state.stumpY !== undefined ? state.stumpY * ch : Math.min(ch * 0.785, groundY + 18 * unit);
      this._drawMossyStump(ctx, stumpX, stumpY, unit, pal, isNight);
    }

    // 9. 顶部摇曳繁茂树冠（可轻点摇落彩蛋叶！）
    const swayAmt = Math.sin(t * 1.15) * 6 * unit;
    const shakeWave =
      this.canopyShake > 0.001
        ? Math.sin(t * 36) * 14 * this.canopyShake * unit
        : 0;
    const bounceY =
      this.canopyBounce > 0.001
        ? Math.sin(t * 28) * 6 * this.canopyBounce * unit
        : 0;
    this._drawTopCanopy(
      ctx,
      cw,
      unit,
      canopyDark,
      canopyMid,
      canopyLight,
      swayAmt + shakeWave,
      bounceY,
      Boolean(tint && tint.snowOverlay)
    );

    // 10. 氛围微粒（微尘/细雨/暖阳金屑/初雪/樱瓣）
    this._drawAmbientParticles(ctx, cw, ch, unit, climate, tint, pal);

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

  _drawHillLayer(ctx, cw, ch, baseY, amp, phase, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, ch);
    ctx.lineTo(0, baseY + Math.sin(phase) * amp * 0.4);
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const x = u * cw;
      const y = baseY + Math.sin(u * Math.PI * 2.1 + phase) * amp + Math.cos(u * Math.PI * 3.4 - phase) * amp * 0.35;
      const px = ((i - 0.5) / steps) * cw;
      const py = baseY + Math.sin(((i - 0.5) / steps) * Math.PI * 2.1 + phase) * amp * 1.15;
      ctx.quadraticCurveTo(px, py, x, y);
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

  _drawMidTree(ctx, x, baseY, trunkW, height, tilt, darkCol, lightCol, canopyMid, canopyLight, unit, phase) {
    const topX = x + Math.sin(tilt) * height;
    const topY = baseY - height;
    const sway = Math.sin(phase * 0.8) * 3 * unit;

    ctx.save();
    // 树干主体
    const tg = ctx.createLinearGradient(x - trunkW * 0.5, baseY, x + trunkW * 0.5, baseY);
    tg.addColorStop(0, darkCol);
    tg.addColorStop(0.7, darkCol);
    tg.addColorStop(1, lightCol);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(x - trunkW * 0.78, baseY + 12 * unit);
    ctx.quadraticCurveTo(x - trunkW * 0.48, baseY - height * 0.35, topX - trunkW * 0.28, topY);
    ctx.lineTo(topX + trunkW * 0.28, topY);
    ctx.quadraticCurveTo(x + trunkW * 0.48, baseY - height * 0.35, x + trunkW * 0.78, baseY + 12 * unit);
    ctx.closePath();
    ctx.fill();

    // 侧枝
    const branchDir = tilt >= 0 ? 1 : -1;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = Math.max(4, trunkW * 0.26);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(topX, topY + height * 0.26);
    ctx.quadraticCurveTo(
      topX + branchDir * 44 * unit,
      topY + height * 0.16,
      topX + branchDir * 82 * unit + sway,
      topY + height * 0.08
    );
    ctx.stroke();

    // 柔和远枝树叶团
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = canopyMid;
    ctx.beginPath();
    ctx.arc(topX + branchDir * 68 * unit + sway, topY + height * 0.06, 56 * unit, 0, Math.PI * 2);
    ctx.arc(topX + branchDir * 24 * unit + sway * 0.7, topY + height * 0.01, 48 * unit, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = canopyLight;
    ctx.beginPath();
    ctx.arc(topX + branchDir * 56 * unit + sway, topY + height * 0.03, 36 * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _drawTopCanopy(ctx, cw, unit, darkCol, midCol, lightCol, swayX, bounceY, snowOverlay) {
    ctx.save();
    const baseR = 92 * unit;

    // 后层深色叶簇
    ctx.fillStyle = darkCol;
    const backCount = 8;
    for (let i = -1; i <= backCount; i++) {
      const cx = (i / backCount) * cw + swayX * 0.65;
      const cy = -18 * unit + Math.sin(i * 1.9) * 24 * unit + bounceY * 0.6;
      const r = baseR * (0.95 + (Math.abs(i % 3) * 0.14));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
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

  _drawMossyStump(ctx, cx, cy, unit, pal, isNight) {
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

    // 柔和青苔软垫（左右边缘）
    const mossCol = isNight ? '#4A6356' : '#738C4D';
    const mossHi = isNight ? '#688574' : '#96AF63';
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

  _drawAmbientParticles(ctx, cw, ch, unit, climate, tint, pal) {
    const pType = climate.particleType;
    const isRain = pType === 'rain';
    const isSnow = pType === 'snow';
    const isSakura = Boolean(tint && tint.sakuraPetals);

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
