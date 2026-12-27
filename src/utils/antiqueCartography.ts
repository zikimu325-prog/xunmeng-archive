/**
 * 程序化历史古图 & 中世纪手绘地图渲染引擎（2× 高分屏 Canvas 底版）
 * 融合美学：14–17 世纪羊皮纸典籍 × 波特兰海图斜航网 × 铜版海岸水纹 × 1602《坤舆万国全图》山脉皴法与卷浪
 */

import type { WorldMapLayer } from '../types/world';
import {
  MAP_GEOGRAPHY_BLUEPRINTS,
  type BiomeClusterSpec,
  type CurvedRegionLabelSpec,
  type LandPolygonSpec,
  type MapGeographyBlueprint,
  type MountainChainSpec,
  type MythicGarnishSpec,
  type Pt,
  type RiverSpec
} from '../data/mapGeography';

export type AtlasPlateStyle = 'parchment' | 'copperplate';

export interface AtlasRenderOptions {
  plateStyle: AtlasPlateStyle;
  showZones: boolean;
  showTerrain: boolean;
  showWaterAndRhumb: boolean;
  showGrid: boolean;
  fontReady?: boolean;
}

interface Palette {
  paperBase: string;
  paperEdge: string;
  oceanTint: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  vermilion: string;
  gold: string;
  waterline: string;
  waveInk: string;
  mountainLit: string;
  mountainShade: string;
  riverFill: string;
  riverGlow: string;
  forestFill: string;
  duneInk: string;
  cartoucheBg: string;
  neatlineDark: string;
  neatlineLight: string;
  vignetteColor: string;
  foxingColor: string;
}

const PARCHMENT_PALETTE: Palette = {
  paperBase: '#EFE4CC',
  paperEdge: '#CDB78C',
  oceanTint: 'rgba(130, 152, 154, 0.14)',
  ink: '#2A1E15',
  inkSoft: 'rgba(42, 30, 21, 0.62)',
  inkFaint: 'rgba(42, 30, 21, 0.2)',
  vermilion: '#A63A28',
  gold: '#9B7028',
  waterline: 'rgba(54, 72, 76, 0.42)',
  waveInk: 'rgba(56, 72, 74, 0.34)',
  mountainLit: '#F4ECDA',
  mountainShade: 'rgba(84, 62, 42, 0.24)',
  riverFill: 'rgba(72, 118, 128, 0.55)',
  riverGlow: 'rgba(92, 168, 168, 0.48)',
  forestFill: 'rgba(88, 118, 78, 0.28)',
  duneInk: 'rgba(128, 84, 42, 0.52)',
  cartoucheBg: 'rgba(244, 236, 216, 0.92)',
  neatlineDark: '#2F2217',
  neatlineLight: '#EFE4CC',
  vignetteColor: 'rgba(52, 32, 14, 0.34)',
  foxingColor: 'rgba(96, 58, 22, 0.16)'
};

const COPPER_PALETTE: Palette = {
  paperBase: '#111620',
  paperEdge: '#07090F',
  oceanTint: 'rgba(22, 42, 62, 0.36)',
  ink: '#E2D4B7',
  inkSoft: 'rgba(226, 212, 183, 0.62)',
  inkFaint: 'rgba(214, 178, 94, 0.16)',
  vermilion: '#E06C58',
  gold: '#D6B25E',
  waterline: 'rgba(130, 182, 198, 0.3)',
  waveInk: 'rgba(140, 186, 204, 0.24)',
  mountainLit: '#1B222E',
  mountainShade: 'rgba(214, 178, 94, 0.2)',
  riverFill: 'rgba(92, 182, 196, 0.52)',
  riverGlow: 'rgba(122, 224, 226, 0.62)',
  forestFill: 'rgba(76, 138, 98, 0.24)',
  duneInk: 'rgba(216, 166, 98, 0.46)',
  cartoucheBg: 'rgba(17, 22, 32, 0.9)',
  neatlineDark: '#C9A456',
  neatlineLight: '#141A26',
  vignetteColor: 'rgba(4, 6, 10, 0.65)',
  foxingColor: 'rgba(214, 178, 94, 0.08)'
};

function createRng(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** 分形中点位移：把硬朗多边形变成自然侵蚀的手绘锯齿海岸线 */
function fractalizePolygon(
  points: Pt[],
  subdivisions: number,
  roughness: number,
  rng: () => number
): Pt[] {
  let pts = points.slice();
  for (let iter = 0; iter < subdivisions; iter++) {
    const next: Pt[] = [];
    const amp = roughness * Math.pow(0.62, iter);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push(a);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len > 4) {
        const nx = -dy / len;
        const ny = dx / len;
        const jitter = (rng() - 0.5) * 2 * len * amp;
        next.push([(a[0] + b[0]) * 0.5 + nx * jitter, (a[1] + b[1]) * 0.5 + ny * jitter]);
      }
    }
    pts = next;
  }
  return pts;
}

/** 向外法线扩张多边形（用于多层铜版沿岸平行波纹 waterlining） */
function offsetPolygonOutward(pts: Pt[], distance: number): Pt[] {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  cx /= pts.length;
  cy /= pts.length;

  return pts.map((p, i) => {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const next = pts[(i + 1) % pts.length];
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    let nx = ty / len;
    let ny = -tx / len;
    // 确保法线朝向多边形外侧
    if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    return [p[0] + nx * distance, p[1] + ny * distance];
  });
}

function traceClosedPath(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

/** 1. 纸基纤维 + 老化水渍 + 氧化褐斑（Foxing）+ 折痕 + 四周焦暗边 */
function drawPaperSubstrate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  blueprint: MapGeographyBlueprint,
  plateStyle: AtlasPlateStyle,
  rng: () => number
) {
  // 径向老化纸底
  const bg = ctx.createRadialGradient(w * 0.48, h * 0.46, w * 0.12, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, pal.paperBase);
  bg.addColorStop(1, pal.paperEdge);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 海域/暗域氛围底染
  if (blueprint.backdropKind === 'ocean') {
    ctx.fillStyle = pal.oceanTint;
    ctx.fillRect(0, 0, w, h);
  } else if (blueprint.backdropKind === 'abyss') {
    ctx.fillStyle =
      plateStyle === 'parchment' ? 'rgba(92, 82, 114, 0.16)' : 'rgba(26, 18, 52, 0.52)';
    ctx.fillRect(0, 0, w, h);
  } else if (blueprint.backdropKind === 'continental') {
    // 南部海域冷灰微染
    const seaGrad = ctx.createLinearGradient(0, h * 0.58, 0, h);
    seaGrad.addColorStop(0, 'rgba(0,0,0,0)');
    seaGrad.addColorStop(
      1,
      plateStyle === 'parchment' ? 'rgba(94, 124, 134, 0.22)' : 'rgba(26, 52, 72, 0.45)'
    );
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // 陈年水渍斑云
  for (let i = 0; i < 36; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 65 + rng() * 170;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const tint =
      plateStyle === 'parchment'
        ? `rgba(132, 92, 38, ${(0.025 + rng() * 0.045).toFixed(3)})`
        : `rgba(196, 154, 72, ${(0.015 + rng() * 0.025).toFixed(3)})`;
    g.addColorStop(0, tint);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 海流与域外气候专属水彩晕染（升空浊海、赤浊暖流、灰潮寒流等）
  if (blueprint.seaWashes) {
    for (const sw of blueprint.seaWashes) {
      const grad = ctx.createRadialGradient(sw.cx, sw.cy, sw.r * 0.12, sw.cx, sw.cy, sw.r);
      grad.addColorStop(0, plateStyle === 'parchment' ? sw.parchmentColor : sw.copperColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sw.cx, sw.cy, sw.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 纸浆短纤维微痕
  ctx.save();
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 2400; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 2 + rng() * 6;
    const ang = rng() * Math.PI * 2;
    ctx.strokeStyle =
      plateStyle === 'parchment'
        ? `rgba(92, 66, 36, ${(0.03 + rng() * 0.055).toFixed(3)})`
        : `rgba(220, 202, 165, ${(0.02 + rng() * 0.035).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();

  // 氧化褐斑（Foxing）
  ctx.fillStyle = pal.foxingColor;
  for (let i = 0; i < 180; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.5 + rng() * 1.9;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 古卷折叠微折痕（一横一竖）
  ctx.save();
  ctx.strokeStyle =
    plateStyle === 'parchment' ? 'rgba(66, 44, 22, 0.09)' : 'rgba(214, 178, 94, 0.06)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 28);
  ctx.lineTo(w * 0.5, h - 28);
  ctx.moveTo(28, h * 0.5);
  ctx.lineTo(w - 28, h * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** 2. 波特兰 16/32 方位斜航网（Rhumb Lines）与经纬观测弧线 */
function drawPortolanRhumbLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  origins: Pt[],
  showGrid: boolean
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(28, 28, w - 56, h - 56);
  ctx.clip();

  // 斜航放射线
  for (let oIdx = 0; oIdx < origins.length; oIdx++) {
    const [ox, oy] = origins[oIdx];
    const rays = oIdx === 0 ? 32 : 16;
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * Math.PI * 2;
      const isCardinal = i % (rays / 4) === 0;
      const isIntercardinal = i % (rays / 8) === 0;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang) * 1600, oy + Math.sin(ang) * 1600);
      ctx.strokeStyle = isCardinal
        ? pal.vermilion
        : isIntercardinal
        ? pal.gold
        : pal.ink;
      ctx.globalAlpha = isCardinal ? 0.16 : isIntercardinal ? 0.11 : 0.065;
      ctx.lineWidth = isCardinal ? 0.9 : 0.55;
      ctx.stroke();
    }
  }

  // 古典微弯经纬网（Graticule）
  if (showGrid) {
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 0.65;
    for (let x = 120; x < w - 60; x += 120) {
      const curve = ((x - w / 2) / (w / 2)) * 22;
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.quadraticCurveTo(x + curve, h / 2, x, h - 28);
      ctx.stroke();
    }
    for (let y = 110; y < h - 50; y += 110) {
      const curve = ((y - h / 2) / (h / 2)) * 12;
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.quadraticCurveTo(w / 2, y + curve, w - 28, y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** 3. 东亚《坤舆万国全图》风格卷浪水纹（散布于开阔海域） */
function drawMingOceanWaves(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  rng: () => number
) {
  ctx.save();
  ctx.strokeStyle = pal.waveInk;
  ctx.lineWidth = 0.85;
  ctx.lineCap = 'round';
  for (let i = 0; i < 82; i++) {
    const x = 52 + rng() * (w - 104);
    const y = 52 + rng() * (h - 104);
    const segs = 2 + Math.floor(rng() * 3);
    const segW = 8 + rng() * 5;
    const amp = 2.6 + rng() * 1.8;
    ctx.beginPath();
    for (let s = 0; s < segs; s++) {
      const sx = x + s * segW;
      ctx.moveTo(sx, y);
      ctx.quadraticCurveTo(sx + segW * 0.5, y - amp, sx + segW, y);
    }
    ctx.stroke();
    // 偶尔在下方叠第二重轻波
    if (rng() > 0.45) {
      ctx.beginPath();
      for (let s = 0; s < segs - 1; s++) {
        const sx = x + segW * 0.4 + s * segW;
        ctx.moveTo(sx, y + 4.2);
        ctx.quadraticCurveTo(sx + segW * 0.5, y + 4.2 - amp * 0.75, sx + segW, y + 4.2);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** 4. 分形手绘陆地、水彩晕染与 3 层铜版沿岸平行波纹（Waterlining） */
function drawLandmasses(
  ctx: CanvasRenderingContext2D,
  landmasses: LandPolygonSpec[],
  pal: Palette,
  plateStyle: AtlasPlateStyle,
  showWaterline: boolean,
  rng: () => number
) {
  const fractalPolys = landmasses.map((spec) => ({
    spec,
    pts: fractalizePolygon(spec.points, spec.subdivisions ?? 3, spec.roughness ?? 0.18, rng)
  }));

  // 先绘所有海浪平行波纹（放在陆地底部，避免盖住陆地）
  if (showWaterline) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const { spec, pts } of fractalPolys) {
      if (!spec.waterline) continue;
      const tiers = [
        { dist: 6, alpha: 0.48, width: 0.9, dash: [] as number[] },
        { dist: 13, alpha: 0.3, width: 0.75, dash: [14, 5] },
        { dist: 21, alpha: 0.17, width: 0.6, dash: [9, 8] }
      ];
      for (const tier of tiers) {
        const outPts = offsetPolygonOutward(pts, tier.dist);
        traceClosedPath(ctx, outPts);
        ctx.strokeStyle = pal.waterline;
        ctx.globalAlpha = tier.alpha;
        ctx.lineWidth = tier.width;
        ctx.setLineDash(tier.dash);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 再绘水彩底染 + 手绘铁胆墨海岸线
  for (const { spec, pts } of fractalPolys) {
    ctx.save();
    traceClosedPath(ctx, pts);

    // 陆地底纸遮挡（遮掉下面的海浪与斜航线，使陆地浮出纸面）
    if (spec.waterline) {
      ctx.fillStyle = pal.paperBase;
      ctx.fill();
    }

    // 柔和水彩晕染
    ctx.fillStyle = plateStyle === 'parchment' ? spec.parchmentFill : spec.copperFill;
    ctx.fill();

    // 边缘内阴影水彩层次
    if (spec.waterline || spec.isWaterOrVoid) {
      ctx.save();
      ctx.clip();
      traceClosedPath(ctx, pts);
      ctx.strokeStyle =
        plateStyle === 'parchment' ? 'rgba(92, 62, 30, 0.18)' : 'rgba(214, 178, 94, 0.16)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.restore();
    }

    // 铁胆墨水海岸主轮廓（带毛细微渗）
    if (spec.waterline || spec.isWaterOrVoid) {
      traceClosedPath(ctx, pts);
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = spec.isWaterOrVoid ? 1.35 : 1.75;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = pal.ink;
      ctx.shadowBlur = 1.6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 海岸短排线阴影（Watabou 式内/外短绒影线）
      ctx.strokeStyle = pal.inkSoft;
      ctx.lineWidth = 0.6;
      const step = Math.max(2, Math.floor(pts.length / 72));
      for (let i = 0; i < pts.length; i += step) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const hLen = 2.8 + rng() * 3.4;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(a[0] + nx * hLen, a[1] + ny * hLen);
        ctx.stroke();
      }
    } else if (spec.isCityWall) {
      // 16 世纪欧洲名城图鉴风格：双线石砌城垣与微缩菱堡垛齿
      traceClosedPath(ctx, pts);
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      traceClosedPath(ctx, pts);
      ctx.strokeStyle = pal.paperBase;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // 沿城垣外缘均匀点缀防御菱堡（Bastions）
      const bastionStep = Math.max(3, Math.floor(pts.length / 18));
      ctx.fillStyle = pal.ink;
      for (let i = 0; i < pts.length; i += bastionStep) {
        const [bx, by] = pts[i];
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    } else {
      // 生态板块柔和虚线疆界
      traceClosedPath(ctx, pts);
      ctx.strokeStyle = pal.inkFaint;
      ctx.lineWidth = 0.85;
      ctx.setLineDash([4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
}

/** 5. 蜿蜒渐宽双岸河流 */
function drawRivers(
  ctx: CanvasRenderingContext2D,
  rivers: RiverSpec[],
  pal: Palette,
  rng: () => number
) {
  for (const r of rivers) {
    // 对河道节点做柔和微扰，使其蜿蜒自然
    const dense: Pt[] = [];
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const segs = 5;
      for (let s = 0; s < segs; s++) {
        const t = s / segs;
        const mx = a[0] + (b[0] - a[0]) * t;
        const my = a[1] + (b[1] - a[1]) * t;
        const wiggle = Math.sin(t * Math.PI) * (rng() - 0.5) * 9;
        dense.push([mx + wiggle, my - wiggle * 0.6]);
      }
    }
    dense.push(r.points[r.points.length - 1]);

    const w0 = r.widthStart ?? 0.8;
    const w1 = r.widthEnd ?? 2.4;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 河道柔和发光/水彩带
    for (let i = 0; i < dense.length - 1; i++) {
      const t = i / Math.max(1, dense.length - 1);
      const width = w0 + (w1 - w0) * t;
      ctx.beginPath();
      ctx.moveTo(dense[i][0], dense[i][1]);
      ctx.lineTo(dense[i + 1][0], dense[i + 1][1]);
      ctx.strokeStyle = r.glow ? pal.riverGlow : pal.riverFill;
      ctx.lineWidth = width + 2.2;
      ctx.stroke();

      // 主墨河岸细纹
      ctx.strokeStyle = pal.inkSoft;
      ctx.lineWidth = Math.max(0.55, width * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** 6. 托尔金 × 《坤舆万国全图》西北光源单侧排线山脉（Hachure Mountains） */
function drawSingleMountain(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  pal: Palette,
  variant: MountainChainSpec['variant'],
  rng: () => number
) {
  const apexX = cx + (rng() - 0.5) * w * 0.16;
  const apexY = cy - h;
  const leftX = cx - w * 0.52;
  const rightX = cx + w * 0.54;
  const baseY = cy + (rng() - 0.5) * 3;
  const ridgeMidX = cx + (rng() - 0.35) * w * 0.12;
  const ridgeMidY = cy - h * 0.42;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 先用纸底色遮住后排山峰，形成真实叠压层次
  ctx.beginPath();
  ctx.moveTo(leftX, baseY);
  ctx.quadraticCurveTo(leftX + w * 0.24, cy - h * 0.46, apexX, apexY);
  ctx.quadraticCurveTo(rightX - w * 0.22, cy - h * 0.48, rightX, baseY);
  ctx.closePath();
  ctx.fillStyle = pal.mountainLit;
  ctx.fill();

  // 东南背阴面水彩底影
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(ridgeMidX, ridgeMidY);
  ctx.lineTo(cx + w * 0.04, baseY);
  ctx.lineTo(rightX, baseY);
  ctx.quadraticCurveTo(rightX - w * 0.22, cy - h * 0.48, apexX, apexY);
  ctx.closePath();
  ctx.fillStyle = pal.mountainShade;
  ctx.fill();

  // 东南受影面紧密单侧排线皴法（Hachures）
  ctx.strokeStyle = pal.inkSoft;
  ctx.lineWidth = 0.72;
  const lines = variant === 'crag' ? 7 : 5;
  for (let i = 1; i <= lines; i++) {
    const f = i / (lines + 1);
    const sx = apexX + (ridgeMidX - apexX) * f + (i > lines * 0.55 ? (cx - ridgeMidX) * (f - 0.4) : 0);
    const sy = apexY + (baseY - apexY) * f * 0.85;
    const ex = sx + (rightX - sx) * (0.58 + rng() * 0.28);
    const ey = Math.min(baseY, sy + h * (0.24 + rng() * 0.16));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // 外廓主墨线 + 中央曲折脊线
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = variant === 'crag' ? 1.25 : 1.1;
  ctx.beginPath();
  ctx.moveTo(leftX, baseY);
  ctx.quadraticCurveTo(leftX + w * 0.24, cy - h * 0.46, apexX, apexY);
  ctx.quadraticCurveTo(rightX - w * 0.22, cy - h * 0.48, rightX, baseY);
  ctx.stroke();

  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(ridgeMidX, ridgeMidY);
  ctx.lineTo(cx + w * 0.04, baseY - 1);
  ctx.stroke();

  // 山麓点画（Stippling）把山体稳稳锚在纸面上
  ctx.fillStyle = pal.inkSoft;
  for (let d = 0; d < 7; d++) {
    const dx = leftX + rng() * (rightX - leftX);
    const dy = baseY + 1 + rng() * 4.5;
    ctx.fillRect(dx, dy, 1.1, 1.1);
  }
  ctx.restore();
}

function drawMountainChains(
  ctx: CanvasRenderingContext2D,
  chains: MountainChainSpec[],
  pal: Palette,
  rng: () => number
) {
  for (const chain of chains) {
    const scale = chain.scale ?? 1;
    const density = chain.density ?? 1;
    const peaks: Array<{ x: number; y: number; w: number; h: number }> = [];

    for (let i = 0; i < chain.points.length - 1; i++) {
      const a = chain.points[i];
      const b = chain.points[i + 1];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(3, Math.round((dist / 22) * density));
      for (let k = 0; k <= count; k++) {
        const t = k / count;
        const bx = a[0] + (b[0] - a[0]) * t;
        const by = a[1] + (b[1] - a[1]) * t;
        // 主脊大山
        peaks.push({
          x: bx + (rng() - 0.5) * 14,
          y: by + (rng() - 0.5) * 10,
          w: (24 + rng() * 14) * scale,
          h: (16 + rng() * 12) * scale
        });
        // 前后副峰丘陵
        if (rng() > 0.28) {
          peaks.push({
            x: bx + (rng() - 0.5) * 32,
            y: by + (rng() > 0.5 ? 10 : -8) + (rng() - 0.5) * 8,
            w: (15 + rng() * 10) * scale,
            h: (9 + rng() * 7) * scale
          });
        }
      }
    }

    // 严格按 Y 由北向南排序绘制，产生真实的透视遮挡感！
    peaks.sort((p1, p2) => p1.y - p2.y);
    for (const pk of peaks) {
      drawSingleMountain(ctx, pk.x, pk.y, pk.w, pk.h, pal, chain.variant, rng);
    }
  }
}

/** 7. 生态群落手绘笔触：阔叶林、松针林、风成沙丘、毒沼芦苇、红树林、草原、废墟与古城区 */
function drawBiomeClusters(
  ctx: CanvasRenderingContext2D,
  biomes: BiomeClusterSpec[],
  pal: Palette,
  rng: () => number
) {
  for (const b of biomes) {
    const density = b.density ?? 1;
    ctx.save();

    if (b.kind === 'forest-deciduous') {
      const count = Math.round(((b.rx * b.ry) / 145) * density);
      const trees: Array<{ x: number; y: number; r: number }> = [];
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        trees.push({
          x: b.cx + Math.cos(ang) * b.rx * rad,
          y: b.cy + Math.sin(ang) * b.ry * rad,
          r: 5.5 + rng() * 4.5
        });
      }
      trees.sort((t1, t2) => t1.y - t2.y);
      for (const tr of trees) {
        // 树荫地面点画
        ctx.fillStyle = pal.inkFaint;
        ctx.beginPath();
        ctx.ellipse(tr.x + 2, tr.y + tr.r * 0.72, tr.r * 0.9, tr.r * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        // 云团状阔叶树冠
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r, Math.PI * 0.85, Math.PI * 2.18);
        ctx.arc(tr.x + tr.r * 0.46, tr.y + 1, tr.r * 0.65, -Math.PI * 0.4, Math.PI * 0.5);
        ctx.arc(tr.x - tr.r * 0.46, tr.y + 1, tr.r * 0.62, Math.PI * 0.5, Math.PI * 1.4);
        ctx.closePath();
        ctx.fillStyle = pal.forestFill;
        ctx.fill();
        ctx.strokeStyle = pal.inkSoft;
        ctx.lineWidth = 0.85;
        ctx.stroke();

        // 右下树冠排线
        ctx.beginPath();
        ctx.moveTo(tr.x + 1, tr.y + tr.r * 0.25);
        ctx.lineTo(tr.x + tr.r * 0.62, tr.y + tr.r * 0.45);
        ctx.moveTo(tr.x + 2, tr.y - tr.r * 0.1);
        ctx.lineTo(tr.x + tr.r * 0.7, tr.y + tr.r * 0.1);
        ctx.strokeStyle = pal.inkSoft;
        ctx.lineWidth = 0.55;
        ctx.stroke();

        // 细小树干
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y + tr.r * 0.5);
        ctx.lineTo(tr.x, tr.y + tr.r * 0.96);
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    } else if (b.kind === 'forest-pine') {
      const count = Math.round(((b.rx * b.ry) / 115) * density);
      const pines: Array<{ x: number; y: number; h: number }> = [];
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        pines.push({
          x: b.cx + Math.cos(ang) * b.rx * rad,
          y: b.cy + Math.sin(ang) * b.ry * rad,
          h: 9 + rng() * 6
        });
      }
      pines.sort((p1, p2) => p1.y - p2.y);
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 0.85;
      for (const p of pines) {
        const w = p.h * 0.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.h);
        ctx.lineTo(p.x - w * 0.65, p.y - p.h * 0.52);
        ctx.lineTo(p.x - w * 0.3, p.y - p.h * 0.52);
        ctx.lineTo(p.x - w, p.y);
        ctx.lineTo(p.x + w, p.y);
        ctx.lineTo(p.x + w * 0.3, p.y - p.h * 0.52);
        ctx.lineTo(p.x + w * 0.65, p.y - p.h * 0.52);
        ctx.closePath();
        ctx.fillStyle = pal.forestFill;
        ctx.fill();
        ctx.stroke();
      }
    } else if (b.kind === 'dunes') {
      // 新月形风成沙丘弧线 + 背风面点画（Stippling）
      const count = Math.round(((b.rx * b.ry) / 420) * density);
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        const len = 18 + rng() * 24;
        const rise = 4 + rng() * 5;
        ctx.strokeStyle = pal.duneInk;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(x - len * 0.5, y + rise * 0.3);
        ctx.quadraticCurveTo(x - len * 0.12, y - rise, x + len * 0.5, y + rise * 0.1);
        ctx.stroke();

        // 背风面稀疏点画沙粒
        ctx.fillStyle = pal.duneInk;
        for (let s = 0; s < 14; s++) {
          const sx = x - len * 0.38 + rng() * len * 0.76;
          const sy = y + rng() * 7;
          ctx.fillRect(sx, sy, 1, 1);
        }
      }
    } else if (b.kind === 'marsh') {
      // 曲水毒沼：水平浅水横线 + 三叉芦苇簇 + 瘴气点画
      const count = Math.round(((b.rx * b.ry) / 210) * density);
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        // 水平水面细线
        ctx.strokeStyle = pal.waterline;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(x - 10, y);
        ctx.lineTo(x + 10, y);
        ctx.stroke();
        // 三叉芦苇草
        ctx.strokeStyle = pal.inkSoft;
        ctx.lineWidth = 0.72;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 6.5);
        ctx.moveTo(x - 2, y);
        ctx.lineTo(x - 5.5, y - 5);
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + 5.5, y - 5);
        ctx.stroke();
      }
    } else if (b.kind === 'mangrove') {
      // 西南红树林：高脚气根树团 + 水面涟漪
      const count = Math.round(((b.rx * b.ry) / 230) * density);
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        ctx.strokeStyle = pal.inkSoft;
        ctx.lineWidth = 0.8;
        // 拱形气根
        ctx.beginPath();
        ctx.moveTo(x - 5, y + 5);
        ctx.quadraticCurveTo(x - 2, y - 1, x, y);
        ctx.quadraticCurveTo(x + 2, y - 1, x + 5, y + 5);
        ctx.stroke();
        // 冠顶
        ctx.beginPath();
        ctx.arc(x, y - 3.5, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = pal.forestFill;
        ctx.fill();
        ctx.stroke();
        // 浅水波痕
        ctx.strokeStyle = pal.waterline;
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 6.5);
        ctx.lineTo(x + 8, y + 6.5);
        ctx.stroke();
      }
    } else if (b.kind === 'steppe') {
      // 无垠大草原：顺风细草撇线
      const count = Math.round(((b.rx * b.ry) / 180) * density);
      ctx.strokeStyle = pal.inkSoft;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.quadraticCurveTo(x - 2, y - 3.5, x, y - 5);
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 2, y - 4, x + 4.5, y - 5.5);
        ctx.stroke();
      }
    } else if (b.kind === 'ruins') {
      // 光落白地 / 珐埃裂隙：残破巨构尖碑与断柱
      const count = Math.max(5, Math.round(((b.rx * b.ry) / 360) * density));
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 0.95;
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        const h = 8 + rng() * 11;
        // 断裂石柱
        ctx.fillStyle = pal.mountainLit;
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y);
        ctx.lineTo(x - 2.2, y - h);
        ctx.lineTo(x + 2.4, y - h + 3.2);
        ctx.lineTo(x + 2.8, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 散落碎石点
        ctx.fillStyle = pal.inkSoft;
        ctx.fillRect(x + 4.5, y - 1.5, 2, 1.5);
        ctx.fillRect(x - 6, y - 1, 1.8, 1.4);
      }
    } else if (b.kind === 'mist-basin') {
      // 白镜泽：极浅水面同心细纹 + 飘逸雾带
      ctx.strokeStyle = pal.waterline;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 24; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        const len = 14 + rng() * 24;
        ctx.beginPath();
        ctx.moveTo(x - len / 2, y);
        ctx.quadraticCurveTo(x, y - 2.5, x + len / 2, y);
        ctx.stroke();
      }
    } else if (b.kind === 'city-blocks') {
      // 16 世纪名城鸟瞰手绘街区与排线屋顶（学院城 & 往日城）
      const count = Math.round(((b.rx * b.ry) / 220) * density);
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const x = b.cx + Math.cos(ang) * b.rx * rad;
        const y = b.cy + Math.sin(ang) * b.ry * rad;
        const rw = 8 + rng() * 12;
        const rh = 5 + rng() * 7;
        const rot = (rng() - 0.5) * 0.35;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = pal.mountainLit;
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.strokeStyle = pal.inkSoft;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);
        // 屋顶脊线
        ctx.beginPath();
        ctx.moveTo(-rw / 2, 0);
        ctx.lineTo(rw / 2, 0);
        ctx.stroke();
        ctx.restore();
      }
    } else if (b.kind === 'farm-plots') {
      // 学院城 980 协议开放实验田网格（手绘田垄）
      ctx.strokeStyle = pal.inkFaint;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 11; i++) {
        const x = b.cx - b.rx * 0.72 + (i % 4) * 42 + (rng() - 0.5) * 8;
        const y = b.cy - b.ry * 0.6 + Math.floor(i / 4) * 34 + (rng() - 0.5) * 6;
        const pw = 32 + rng() * 10;
        const ph = 20 + rng() * 8;
        ctx.strokeRect(x, y, pw, ph);
        // 田垄排线
        for (let k = 4; k < ph; k += 5) {
          ctx.beginPath();
          ctx.moveTo(x + 2, y + k);
          ctx.lineTo(x + pw - 2, y + k);
          ctx.stroke();
        }
      }
    } else if (b.kind === 'fissure') {
      // 永夜地热裂隙微光
      ctx.strokeStyle = pal.vermilion;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 8; i++) {
        const x = b.cx + (rng() - 0.5) * b.rx * 1.4;
        const y = b.cy + (rng() - 0.5) * b.ry * 1.2;
        ctx.beginPath();
        ctx.moveTo(x - 10, y);
        ctx.lineTo(x - 2, y - 3);
        ctx.lineTo(x + 5, y + 2);
        ctx.lineTo(x + 12, y - 1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}

/** 8. Carta Marina 风格古图秘境插画（海怪行迹者、散乱星环、铁甲帆船、天窗星环） */
function drawMythicGarnishes(
  ctx: CanvasRenderingContext2D,
  garnishes: MythicGarnishSpec[],
  pal: Palette,
  rng: () => number
) {
  for (const g of garnishes) {
    const s = g.scale ?? 1;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.scale(s, s);

    if (g.kind === 'sky-oculus') {
      // 穹顶天窗：天体同心星盘刻度圈
      ctx.strokeStyle = pal.gold;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.0;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, 118, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 108, Math.sin(a) * 108);
        ctx.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
        ctx.stroke();
      }
    } else if (g.kind === 'leviathan') {
      // 远曳渊太古巨兽“行迹者”：Carta Marina 古典盘曲海兽白描
      ctx.strokeStyle = pal.inkSoft;
      ctx.fillStyle = pal.mountainLit;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.bezierCurveTo(-24, -18, -10, -18, 0, 2);
      ctx.bezierCurveTo(10, -14, 22, -14, 32, 3);
      ctx.bezierCurveTo(39, -6, 46, -2, 42, 6);
      ctx.stroke();
      // 背鳍小棘
      for (let i = -24; i <= 26; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, -4);
        ctx.lineTo(i + 2, -11);
        ctx.lineTo(i + 5, -4);
        ctx.stroke();
      }
      // 环绕水纹
      ctx.strokeStyle = pal.waveInk;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-46, 9);
      ctx.quadraticCurveTo(-20, 4, 0, 9);
      ctx.quadraticCurveTo(22, 13, 48, 8);
      ctx.stroke();
    } else if (g.kind === 'planets') {
      // 升空浊海散乱星球与引力环纹
      ctx.strokeStyle = pal.gold;
      ctx.fillStyle = pal.gold;
      const orbs: Array<[number, number, number, boolean]> = [
        [-220, -18, 5.5, true],
        [-120, 14, 3.8, false],
        [-15, 22, 6.2, true],
        [95, 16, 4.4, false],
        [205, -6, 5.8, true],
        [305, -34, 4.0, false]
      ];
      for (const [ox, oy, r, ringed] of orbs) {
        ctx.globalAlpha = 0.56;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.25;
        ctx.fill();
        if (ringed) {
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.ellipse(ox, oy, r * 2.1, r * 0.6, -0.32, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (g.kind === 'ship') {
      // 古海图蒸汽铁甲帆船白描
      ctx.strokeStyle = pal.inkSoft;
      ctx.fillStyle = pal.mountainLit;
      ctx.lineWidth = 1.05;
      // 船身
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.lineTo(18, 4);
      ctx.lineTo(12, 11);
      ctx.lineTo(-13, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 主桅与鼓风帆
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(13, -7, 1, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 旗帜与水波
      ctx.strokeStyle = pal.vermilion;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(9, -16);
      ctx.lineTo(0, -14);
      ctx.stroke();
      ctx.strokeStyle = pal.waveInk;
      ctx.beginPath();
      ctx.moveTo(-24, 13);
      ctx.quadraticCurveTo(0, 10, 24, 13);
      ctx.stroke();
    } else if (g.kind === 'obelisk-ring') {
      // 回归线沙漏方尖碑群
      ctx.strokeStyle = pal.inkSoft;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        const ox = (i - 1) * 14;
        const oy = (i % 2) * 5;
        ctx.beginPath();
        ctx.moveTo(ox - 2.5, oy + 10);
        ctx.lineTo(ox, oy - 12);
        ctx.lineTo(ox + 2.5, oy + 10);
        ctx.closePath();
        ctx.stroke();
      }
    } else if (g.kind === 'abyss-spiral') {
      // 暗域深空涡纹
      ctx.strokeStyle = pal.gold;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) {
        const rr = 3 + a * 2.2;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // 避免未使用 rng 警告
    if (rng() < 0) ctx.closePath();
    ctx.restore();
  }
}

/** 9. 沿地形微弧排布的古图大区题字（避免僵硬水平黑块） */
function drawCurvedRegionLabels(
  ctx: CanvasRenderingContext2D,
  labels: CurvedRegionLabelSpec[],
  pal: Palette
) {
  for (const lb of labels) {
    if (lb.points.length < 3) continue;
    const [p0, p1, p2] = lb.points;
    const chars = Array.from(lb.text);
    const size = lb.size ?? 16;

    ctx.save();
    ctx.font = `${lb.italic ? 'italic ' : ''}700 ${size}px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 二次贝塞尔曲线采样放置每个字
    for (let i = 0; i < chars.length; i++) {
      const t = chars.length === 1 ? 0.5 : i / (chars.length - 1);
      const u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
      const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
      const ang = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = pal.paperBase;
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = pal.paperBase;
      ctx.lineWidth = 4;
      ctx.strokeText(chars[i], 0, 0);
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = pal.ink;
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }

    if (lb.sub) {
      ctx.font = `italic 600 ${Math.max(9.5, size * 0.56)}px "IBM Plex Mono", Georgia, serif`;
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = pal.ink;
      ctx.fillText(lb.sub, p1[0], p1[1] + size * 0.95);
    }

    ctx.restore();
  }
}

/** 10. 16 瓣雕花罗盘玫瑰（含北向百合花饰 Fleur-de-lis） */
function drawOrnateCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  pal: Palette
) {
  ctx.save();
  ctx.translate(cx, cy);

  // 纸底托盘
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
  ctx.fillStyle = pal.cartoucheBg;
  ctx.fill();

  // 双层刻度外环
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  // 32 方位细刻度
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
    ctx.stroke();
  }

  // 8 副星芒 + 4 主星芒（明暗对半填充）
  const drawStarSet = (count: number, outerR: number, innerR: number, offsetAng: number) => {
    for (let i = 0; i < count; i++) {
      const a = offsetAng + (i / count) * Math.PI * 2 - Math.PI / 2;
      const aL = a - Math.PI / count;
      const aR = a + Math.PI / count;
      const tipX = Math.cos(a) * outerR;
      const tipY = Math.sin(a) * outerR;
      const leftX = Math.cos(aL) * innerR;
      const leftY = Math.sin(aL) * innerR;
      const rightX = Math.cos(aR) * innerR;
      const rightY = Math.sin(aR) * innerR;

      // 亮半瓣
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(leftX, leftY);
      ctx.lineTo(tipX, tipY);
      ctx.closePath();
      ctx.fillStyle = pal.paperBase;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // 暗半瓣（主北瓣染朱砂）
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX, rightY);
      ctx.closePath();
      ctx.fillStyle = count === 4 && i === 0 ? pal.vermilion : pal.ink;
      ctx.fill();
      ctx.stroke();
    }
  };

  drawStarSet(8, r * 0.72, r * 0.2, Math.PI / 8);
  drawStarSet(4, r * 0.98, r * 0.22, 0);

  // 中心铜铆点
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = pal.gold;
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // 北向 N / 东 E / 南 S / 西 W 字母标
  ctx.font = '700 10px "IBM Plex Mono", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.vermilion;
  ctx.fillText('N', 0, -r * 1.24);
  ctx.fillStyle = pal.inkSoft;
  ctx.fillText('S', 0, r * 1.24);
  ctx.fillText('E', r * 1.24, 0);
  ctx.fillText('W', -r * 1.24, 0);

  ctx.restore();
}

/** 11. 16 世纪黑白交替经纬饰框（Blaeu / 坤舆 Neatline）与四周老化暗角 */
function drawAntiqueNeatline(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette
) {
  // 边缘老化暗角
  const rad = Math.hypot(w, h) * 0.54;
  const vig = ctx.createRadialGradient(w / 2, h / 2, rad * 0.62, w / 2, h / 2, rad);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, pal.vignetteColor);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const mOuter = 14;
  const mInner = 26;
  const seg = 48;

  ctx.save();
  // 外框线 & 内框线
  ctx.strokeStyle = pal.neatlineDark;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(mOuter, mOuter, w - mOuter * 2, h - mOuter * 2);
  ctx.lineWidth = 1.15;
  ctx.strokeRect(mInner, mInner, w - mInner * 2, h - mInner * 2);

  // 黑白交替经纬刻度条（顶/底）
  for (let x = mInner, idx = 0; x < w - mInner; x += seg, idx++) {
    const sw = Math.min(seg, w - mInner - x);
    ctx.fillStyle = idx % 2 === 0 ? pal.neatlineDark : pal.neatlineLight;
    ctx.fillRect(x, mOuter + 2, sw, mInner - mOuter - 4);
    ctx.fillRect(x, h - mInner + 2, sw, mInner - mOuter - 4);
  }
  // 黑白交替经纬刻度条（左/右）
  for (let y = mInner, idx = 0; y < h - mInner; y += seg, idx++) {
    const sh = Math.min(seg, h - mInner - y);
    ctx.fillStyle = idx % 2 === 0 ? pal.neatlineDark : pal.neatlineLight;
    ctx.fillRect(mOuter + 2, y, mInner - mOuter - 4, sh);
    ctx.fillRect(w - mInner + 2, y, mInner - mOuter - 4, sh);
  }

  // 四角雕花方印
  const corners: Pt[] = [
    [mOuter, mOuter],
    [w - mInner, mOuter],
    [mOuter, h - mInner],
    [w - mInner, h - mInner]
  ];
  const cs = mInner - mOuter;
  for (const [cx, cy] of corners) {
    ctx.fillStyle = pal.vermilion;
    ctx.fillRect(cx, cy, cs, cs);
    ctx.strokeStyle = pal.neatlineLight;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(cx + 2.5, cy + 2.5, cs - 5, cs - 5);
  }

  ctx.restore();
}

/** 12. 雕花古图铭牌（Cartouche）+ 东西方合璧朱砂方印 + 古地图比例尺 */
function drawCartouchePlaque(
  ctx: CanvasRenderingContext2D,
  cart: MapGeographyBlueprint['cartouche'],
  pal: Palette
) {
  const bw = 242;
  const bh = 94;
  const x = cart.x;
  const y = cart.y;

  ctx.save();
  // 铭牌柔影与纸底
  ctx.fillStyle = pal.cartoucheBg;
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 10;
  ctx.fillRect(x, y, bw, bh);
  ctx.shadowBlur = 0;

  // 双层雕花线框 + 四角凹折角饰
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, bw, bh);
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 0.85;
  ctx.strokeRect(x + 4.5, y + 4.5, bw - 9, bh - 9);

  // 左上/右下小三角饰角
  const cornerSz = 7;
  ctx.fillStyle = pal.gold;
  ctx.beginPath();
  ctx.moveTo(x + 4.5, y + 4.5);
  ctx.lineTo(x + 4.5 + cornerSz, y + 4.5);
  ctx.lineTo(x + 4.5, y + 4.5 + cornerSz);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x + bw - 4.5, y + bh - 4.5);
  ctx.lineTo(x + bw - 4.5 - cornerSz, y + bh - 4.5);
  ctx.lineTo(x + bw - 4.5, y + bh - 4.5 - cornerSz);
  ctx.closePath();
  ctx.fill();

  // 古典罗马衬线拉丁眉题
  ctx.font = '700 8px "Cinzel", "IBM Plex Mono", Georgia, serif';
  ctx.fillStyle = pal.gold;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(cart.latin, x + 13, y + 11);

  // 中文典籍雕版宋体大标题
  ctx.font = '800 16.5px "Noto Serif SC", "Songti SC", "STSong", serif';
  ctx.fillStyle = pal.ink;
  ctx.fillText(cart.title, x + 13, y + 24);

  // 副记
  ctx.font = '500 9.5px "Noto Sans SC", sans-serif';
  ctx.fillStyle = pal.inkSoft;
  ctx.fillText(cart.credit, x + 13, y + 47);

  // 黑白交替古比例尺条
  const barX = x + 13;
  const barY = y + 66;
  const barW = 104;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? pal.ink : pal.paperBase;
    ctx.fillRect(barX + i * (barW / 4), barY, barW / 4, 4);
  }
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.75;
  ctx.strokeRect(barX, barY, barW, 4);

  ctx.font = '600 8px "IBM Plex Mono", sans-serif';
  ctx.fillStyle = pal.inkSoft;
  ctx.fillText(cart.scaleText, barX, barY + 7.5);

  // 东亚朱砂篆意方印（呼应《坤舆万国全图》落款！）
  const sx = x + bw - 43;
  const sy = y + bh - 42;
  ctx.strokeStyle = pal.vermilion;
  ctx.lineWidth = 1.35;
  ctx.strokeRect(sx, sy, 30, 30);
  ctx.fillStyle = 'rgba(166, 58, 40, 0.1)';
  ctx.fillRect(sx, sy, 30, 30);
  ctx.fillStyle = pal.vermilion;
  ctx.font = '700 10px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const sealChars = Array.from(cart.seal);
  if (sealChars.length >= 4) {
    ctx.fillText(sealChars[0], sx + 21, sy + 9.5);
    ctx.fillText(sealChars[1], sx + 21, sy + 20.5);
    ctx.fillText(sealChars[2], sx + 9.5, sy + 9.5);
    ctx.fillText(sealChars[3], sx + 9.5, sy + 20.5);
  } else {
    ctx.fillText(cart.seal, sx + 15, sy + 15);
  }

  ctx.restore();
}

// 纹理缓存，确保 60fps 零卡顿切换
const PLATE_CACHE = new Map<string, string>();

/**
 * 渲染并缓存指定地图的 2× 高分屏古地图手绘底版 DataURL
 */
export function renderAntiqueAtlasPlate(
  map: WorldMapLayer,
  opts: AtlasRenderOptions
): string {
  const cacheKey = `${map.id}|${opts.plateStyle}|${opts.showZones ? 1 : 0}|${
    opts.showTerrain ? 1 : 0
  }|${opts.showWaterAndRhumb ? 1 : 0}|${opts.showGrid ? 1 : 0}|${opts.fontReady ? 1 : 0}`;
  const cached = PLATE_CACHE.get(cacheKey);
  if (cached) return cached;

  const scale = 2; // 2400 × 1560 视网膜级锐度
  const cv = document.createElement('canvas');
  cv.width = map.width * scale;
  cv.height = map.height * scale;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);

  const pal = opts.plateStyle === 'parchment' ? PARCHMENT_PALETTE : COPPER_PALETTE;
  const blueprint: MapGeographyBlueprint = MAP_GEOGRAPHY_BLUEPRINTS[map.id] ?? {
    mapId: map.id,
    seed: map.id.length * 997,
    backdropKind: 'ocean',
    cartouche: {
      x: 54,
      y: 52,
      title: map.name,
      latin: map.subtitle,
      credit: map.scaleLabel,
      seal: '寻梦藏',
      scaleText: 'CUSTOM SCALE'
    },
    compass: { x: map.width - 90, y: map.height - 90, radius: 40 },
    rhumbOrigins: [[map.width - 90, map.height - 90]],
    landmasses: [],
    mountains: [],
    rivers: [],
    biomes: [],
    regionLabels: [],
    garnishes: []
  };

  const rng = createRng(blueprint.seed);

  // 1. 老化羊皮纸 / 暗夜铜版纸底
  drawPaperSubstrate(ctx, map.width, map.height, pal, blueprint, opts.plateStyle, rng);

  // 2. 波特兰斜航网 & 微弯经纬线
  if (opts.showWaterAndRhumb) {
    drawPortolanRhumbLines(ctx, map.width, map.height, pal, blueprint.rhumbOrigins, opts.showGrid);
    if (blueprint.backdropKind === 'ocean' || blueprint.backdropKind === 'continental') {
      drawMingOceanWaves(ctx, map.width, map.height, pal, rng);
    }
  } else if (opts.showGrid) {
    drawPortolanRhumbLines(ctx, map.width, map.height, pal, [], true);
  }

  // 3. 分形手绘陆地、水彩晕染与 3 层铜版沿岸海浪纹
  if (opts.showZones && blueprint.landmasses.length > 0) {
    drawLandmasses(
      ctx,
      blueprint.landmasses,
      pal,
      opts.plateStyle,
      opts.showWaterAndRhumb,
      rng
    );
  }

  // 4. 山脉、河流、森林、沙丘、毒沼与古图秘境插画
  if (opts.showTerrain) {
    drawRivers(ctx, blueprint.rivers, pal, rng);
    drawBiomeClusters(ctx, blueprint.biomes, pal, rng);
    drawMountainChains(ctx, blueprint.mountains, pal, rng);
    drawMythicGarnishes(ctx, blueprint.garnishes, pal, rng);
  }

  // 5. 沿地形微弧排布的大区古图书法标题
  if (opts.showZones) {
    drawCurvedRegionLabels(ctx, blueprint.regionLabels, pal);
  }

  // 6. 16 瓣雕花罗盘玫瑰
  if (opts.showWaterAndRhumb) {
    drawOrnateCompassRose(
      ctx,
      blueprint.compass.x,
      blueprint.compass.y,
      blueprint.compass.radius,
      pal
    );
  }

  // 7. 黑白交替经纬饰框 + 雕花图题铭牌与朱砂印
  drawAntiqueNeatline(ctx, map.width, map.height, pal);
  drawCartouchePlaque(ctx, blueprint.cartouche, pal);

  const url = cv.toDataURL('image/png');
  // 控制缓存上限，防止内存膨胀
  if (PLATE_CACHE.size > 16) {
    const firstKey = PLATE_CACHE.keys().next().value;
    if (firstKey) PLATE_CACHE.delete(firstKey);
  }
  PLATE_CACHE.set(cacheKey, url);
  return url;
}
