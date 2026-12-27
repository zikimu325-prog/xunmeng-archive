/**
 * 群像星盘谱系仪 · 程序化 2× 高分屏天球星盘 / 羊皮谱系底版引擎
 * - starlight（星穹星盘印版）：深曜石靛夜天球、细微星尘、黄铜度环、12 宫罗马刻度与古典角饰
 * - parchment（羊皮谱系印版）：陈年羊皮纸纤维、氧化褐斑、铁胆墨同心谱系环与朱砂「群像录」篆印
 */

import {
  GRAPH_CX,
  GRAPH_CY,
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
  type GraphLayoutMode
} from './constellationLayout';

export type GraphPlateStyle = 'starlight' | 'parchment';

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const PLATE_CACHE = new Map<string, string>();

const ROMAN_HOURS = [
  'XII',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI'
];

export function renderConstellationPlate(
  plateStyle: GraphPlateStyle,
  layoutMode: GraphLayoutMode,
  charCount: number,
  relCount: number,
  fontReady: boolean
): string {
  const key = `${plateStyle}|${layoutMode}|${charCount}|${relCount}|${fontReady ? 1 : 0}`;
  const cached = PLATE_CACHE.get(key);
  if (cached) return cached;

  const scale = 1.5; // 2400 × 1590 锐度与性能最佳平衡
  const cv = document.createElement('canvas');
  cv.width = GRAPH_WIDTH * scale;
  cv.height = GRAPH_HEIGHT * scale;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);
  const rng = createRng(plateStyle === 'parchment' ? 7711 : 9931);
  const isParchment = plateStyle === 'parchment';

  // 1. 纸基 / 深空底色
  const bg = ctx.createRadialGradient(
    GRAPH_CX,
    GRAPH_CY * 0.94,
    120,
    GRAPH_CX,
    GRAPH_CY,
    GRAPH_WIDTH * 0.65
  );
  if (isParchment) {
    bg.addColorStop(0, '#F1E7D1');
    bg.addColorStop(0.72, '#E6D6B8');
    bg.addColorStop(1, '#CEBA93');
  } else {
    bg.addColorStop(0, '#121826');
    bg.addColorStop(0.6, '#0B0E17');
    bg.addColorStop(1, '#05070B');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);

  // 2. 纸纤维 / 星尘粒子层
  if (isParchment) {
    // 老化水渍晕云
    for (let i = 0; i < 28; i++) {
      const x = rng() * GRAPH_WIDTH;
      const y = rng() * GRAPH_HEIGHT;
      const r = 90 + rng() * 180;
      const g = ctx.createRadialGradient(x, y, 5, x, y, r);
      g.addColorStop(0, `rgba(128, 88, 34, ${(0.025 + rng() * 0.04).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 纤维短纹
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 2200; i++) {
      const x = rng() * GRAPH_WIDTH;
      const y = rng() * GRAPH_HEIGHT;
      const l = 2 + rng() * 5.5;
      const a = rng() * Math.PI * 2;
      ctx.strokeStyle = `rgba(92, 66, 36, ${(0.03 + rng() * 0.05).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
    // 氧化褐斑
    ctx.fillStyle = 'rgba(94, 56, 22, 0.14)';
    for (let i = 0; i < 140; i++) {
      ctx.beginPath();
      ctx.arc(rng() * GRAPH_WIDTH, rng() * GRAPH_HEIGHT, 0.6 + rng() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 星云柔和星光晕
    const neb1 = ctx.createRadialGradient(540, 360, 20, 540, 360, 420);
    neb1.addColorStop(0, 'rgba(44, 196, 203, 0.075)');
    neb1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);

    const neb2 = ctx.createRadialGradient(1180, 690, 20, 1180, 690, 430);
    neb2.addColorStop(0, 'rgba(156, 130, 240, 0.085)');
    neb2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);

    // 细微星尘（380 颗）
    for (let i = 0; i < 380; i++) {
      const x = 36 + rng() * (GRAPH_WIDTH - 72);
      const y = 36 + rng() * (GRAPH_HEIGHT - 72);
      const r = 0.45 + rng() * 1.3;
      const alpha = 0.12 + rng() * 0.42;
      ctx.fillStyle =
        rng() > 0.72
          ? `rgba(214, 178, 94, ${alpha.toFixed(2)})`
          : `rgba(232, 238, 248, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const ink = isParchment ? '#2A1E15' : '#D6B25E';
  const inkSoft = isParchment ? 'rgba(42, 30, 21, 0.24)' : 'rgba(214, 178, 94, 0.16)';
  const inkFaint = isParchment ? 'rgba(42, 30, 21, 0.11)' : 'rgba(214, 178, 94, 0.08)';
  const vermilion = isParchment ? '#A63A28' : '#E6533E';

  // 3. 天球星盘同心刻度环与 12 宫方位放射线
  ctx.save();
  ctx.beginPath();
  ctx.rect(28, 28, GRAPH_WIDTH - 56, GRAPH_HEIGHT - 56);
  ctx.clip();

  // 12 宫放射子午线
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const major = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(GRAPH_CX + Math.cos(a) * 65, GRAPH_CY + Math.sin(a) * 65);
    ctx.lineTo(GRAPH_CX + Math.cos(a) * 980, GRAPH_CY + Math.sin(a) * 980);
    ctx.strokeStyle = major ? inkSoft : inkFaint;
    ctx.lineWidth = major ? 0.85 : 0.5;
    ctx.stroke();
  }

  // 同心天球轨道（Ego / Orbital 模式下轨道更明晰）
  const rings =
    layoutMode === 'ego'
      ? [
          { rx: 280, ry: 235, dash: [] as number[], alpha: 0.36 },
          { rx: 485, ry: 375, dash: [6, 6], alpha: 0.26 },
          { rx: 690, ry: 465, dash: [3, 7], alpha: 0.14 }
        ]
      : [
          { rx: 200, ry: 155, dash: [4, 5], alpha: 0.22 },
          { rx: 405, ry: 300, dash: [] as number[], alpha: 0.2 },
          { rx: 630, ry: 435, dash: [7, 7], alpha: 0.18 },
          { rx: 720, ry: 482, dash: [] as number[], alpha: 0.26 }
        ];

  for (const rg of rings) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(GRAPH_CX, GRAPH_CY, rg.rx, rg.ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ink;
    ctx.globalAlpha = rg.alpha;
    ctx.lineWidth = 1;
    ctx.setLineDash(rg.dash);
    ctx.stroke();
    ctx.restore();
  }

  // 精雕黄铜外度盘刻度（72 刻度 + 12 罗马数字宫位）
  const outerRx = 720;
  const outerRy = 482;
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.32;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 6 === 0;
    const k0 = isMajor ? 0.975 : 0.988;
    const k1 = 1.005;
    ctx.lineWidth = isMajor ? 1.3 : 0.7;
    ctx.beginPath();
    ctx.moveTo(GRAPH_CX + Math.cos(a) * outerRx * k0, GRAPH_CY + Math.sin(a) * outerRy * k0);
    ctx.lineTo(GRAPH_CX + Math.cos(a) * outerRx * k1, GRAPH_CY + Math.sin(a) * outerRy * k1);
    ctx.stroke();
  }

  ctx.font = '700 10.5px "Cinzel", "IBM Plex Mono", Georgia, serif';
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.45;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(
      ROMAN_HOURS[i],
      GRAPH_CX + Math.cos(a) * (outerRx + 18),
      GRAPH_CY + Math.sin(a) * (outerRy + 16)
    );
  }
  ctx.restore();

  // 4. 古典双线经纬框与四角饰印
  const mOuter = 16;
  const mInner = 26;
  ctx.save();
  ctx.strokeStyle = isParchment ? '#2F2217' : 'rgba(214, 178, 94, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mOuter, mOuter, GRAPH_WIDTH - mOuter * 2, GRAPH_HEIGHT - mOuter * 2);
  ctx.lineWidth = 0.85;
  ctx.strokeRect(mInner, mInner, GRAPH_WIDTH - mInner * 2, GRAPH_HEIGHT - mInner * 2);

  // 四角朱砂/鎏金角印
  const cs = mInner - mOuter;
  const corners = [
    [mOuter, mOuter],
    [GRAPH_WIDTH - mInner, mOuter],
    [mOuter, GRAPH_HEIGHT - mInner],
    [GRAPH_WIDTH - mInner, GRAPH_HEIGHT - mInner]
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = vermilion;
    ctx.fillRect(cx, cy, cs, cs);
  }
  ctx.restore();

  // 5. 左上角天球星图雕花铭牌（轻量紧凑，不占星域空间）
  const px = 42;
  const py = 40;
  const pw = 258;
  const ph = 84;
  ctx.save();
  ctx.fillStyle = isParchment ? 'rgba(244, 236, 218, 0.9)' : 'rgba(13, 18, 28, 0.88)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = isParchment ? '#2A1E15' : 'rgba(214, 178, 94, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(px, py, pw, ph);
  ctx.strokeStyle = isParchment ? '#9B7028' : 'rgba(214, 178, 94, 0.28)';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '700 8.5px "Cinzel", "IBM Plex Mono", Georgia, serif';
  ctx.fillStyle = isParchment ? '#9B7028' : '#D6B25E';
  ctx.fillText('SOMNITERRA · ASTROLABIUM PERSONARUM', px + 13, py + 11);

  ctx.font = '800 17px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillStyle = isParchment ? '#241810' : '#F3EBDC';
  ctx.fillText('群像星盘谱系仪', px + 13, py + 26);

  ctx.font = '500 10px "IBM Plex Mono", "Noto Sans SC", sans-serif';
  ctx.fillStyle = isParchment ? 'rgba(42,30,21,0.68)' : 'rgba(232,226,214,0.65)';
  ctx.fillText(`${charCount} 位群像星辰 · ${relCount} 条因果连线`, px + 13, py + 53);

  // 朱砂方印
  const sx = px + pw - 40;
  const sy = py + ph - 40;
  ctx.strokeStyle = vermilion;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(sx, sy, 28, 28);
  ctx.fillStyle = isParchment ? 'rgba(166, 58, 40, 0.1)' : 'rgba(230, 83, 62, 0.14)';
  ctx.fillRect(sx, sy, 28, 28);
  ctx.fillStyle = vermilion;
  ctx.font = '700 9.5px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('群', sx + 19, sy + 9);
  ctx.fillText('像', sx + 19, sy + 19.5);
  ctx.fillText('星', sx + 9, sy + 9);
  ctx.fillText('录', sx + 9, sy + 19.5);
  ctx.restore();

  const url = cv.toDataURL('image/png');
  if (PLATE_CACHE.size > 12) {
    const firstKey = PLATE_CACHE.keys().next().value;
    if (firstKey) PLATE_CACHE.delete(firstKey);
  }
  PLATE_CACHE.set(key, url);
  return url;
}
