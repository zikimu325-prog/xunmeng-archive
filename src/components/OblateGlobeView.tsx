import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  Map as MapIcon,
  RotateCcw,
  Ruler,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  WORLD_GLOBE_DATA,
  type GlobeLayerDef,
  type GlobePin
} from '../data/globeData';
import type { QuickEntityRef } from '../types/world';

interface OblateGlobeViewProps {
  onOpenFlatMap: (mapId: string) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
}

const PIN_COLORS: Record<GlobePin['kind'], string> = {
  main: '#d9793f',
  outer: '#d8a544',
  edge: '#9b6fd0',
  back: '#4f9aa8',
  beyond: '#ede6d8',
  yousha: '#ede6d8'
};

const ROUTE_STYLES = {
  land: { dash: [] as number[], w: 1.4, op: 0.65 },
  sea: { dash: [5, 4], w: 1.2, op: 0.58 },
  under: { dash: [2, 3], w: 1.2, op: 0.55 }
};

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function greatCircle(a: { lon: number; lat: number }, b: { lon: number; lat: number }, n: number) {
  const la1 = (a.lat * Math.PI) / 180;
  const lo1 = (a.lon * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const lo2 = (b.lon * Math.PI) / 180;
  const v1 = [Math.cos(la1) * Math.cos(lo1), Math.cos(la1) * Math.sin(lo1), Math.sin(la1)];
  const v2 = [Math.cos(la2) * Math.cos(lo2), Math.cos(la2) * Math.sin(lo2), Math.sin(la2)];
  const dot = Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
  const om = Math.acos(dot);
  const so = Math.sin(om);
  const pts: Array<{ lon: number; lat: number }> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const k1 = so < 1e-6 ? 1 - t : Math.sin((1 - t) * om) / so;
    const k2 = so < 1e-6 ? t : Math.sin(t * om) / so;
    const vx = v1[0] * k1 + v2[0] * k2;
    const vy = v1[1] * k1 + v2[1] * k2;
    const vz = v1[2] * k1 + v2[2] * k2;
    pts.push({
      lon: (Math.atan2(vy, vx) * 180) / Math.PI,
      lat: (Math.asin(Math.max(-1, Math.min(1, vz))) * 180) / Math.PI
    });
  }
  return { pts, deg: (om * 180) / Math.PI };
}

function aetherAt(lon: number, lat: number): number {
  let v = 0;
  for (const a of WORLD_GLOBE_DATA.aether) {
    let dx = lon - a.lon;
    const dy = lat - a.lat;
    if (dx > 180) dx -= 360;
    else if (dx < -180) dx += 360;
    const d2 = dx * dx + dy * dy;
    const rr = a.r * a.r;
    if (d2 > rr * 2.6) continue;
    v = Math.max(v, a.v * Math.exp(-d2 / (rr * 0.55)));
  }
  return v;
}

export const OblateGlobeView: React.FC<OblateGlobeViewProps> = ({
  onOpenFlatMap,
  onSelectEntity
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [eraIdx, setEraIdx] = useState<number>(WORLD_GLOBE_DATA.eras.length - 1);
  const [layers, setLayers] = useState<Record<GlobeLayerDef['id'], boolean>>(() => {
    const init = {} as Record<GlobeLayerDef['id'], boolean>;
    for (const l of WORLD_GLOBE_DATA.layers) init[l.id] = l.defaultOn;
    return init;
  });
  const [activePin, setActivePin] = useState<GlobePin>(WORLD_GLOBE_DATA.items[5]); // 默认聚焦生朝漠
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePins, setMeasurePins] = useState<GlobePin[]>([]);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [viewHint, setViewHint] = useState('常规球体巡航');

  useEffect(() => {
    if (!measureMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMeasureMode(false);
        setMeasurePins([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [measureMode]);

  // 球体相机与交互 ref
  const camRef = useRef({
    rotY: 0.05,
    rotX: 0.18,
    targetY: 0.05,
    targetX: 0.18,
    zoom: 1,
    targetZoom: 1,
    dragging: false,
    moved: false,
    lx: 0,
    ly: 0,
    raf: 0
  });
  const hitTableRef = useRef<{
    pins: Array<{ pin: GlobePin; sx: number; sy: number; z: number }>;
    stops: Array<{ pin: GlobePin; sx: number; sy: number }>;
  }>({ pins: [], stops: [] });

  const currentEra = WORLD_GLOBE_DATA.eras[eraIdx] ?? WORLD_GLOBE_DATA.eras[0];
  const knownSet = useMemo(() => new Set(currentEra.reveal), [currentEra]);

  const isPinKnown = React.useCallback(
    (pin: GlobePin) => pin.kind === 'yousha' || pin.face === 'beyond' || knownSet.has(pin.id),
    [knownSet]
  );

  // 行程估算
  const travelEstimate = useMemo(() => {
    if (measurePins.length !== 2) return null;
    const [a, b] = measurePins;
    const gc = greatCircle(a, b, 2);
    const t = WORLD_GLOBE_DATA.travel;
    const km = gc.deg * t.kmPerDeg;
    const li = km * t.liPerKm;
    const days = t.speeds.map((s) => ({
      ...s,
      d: Math.max(1, Math.round(li / s.v))
    }));
    const refDays = days[0]?.d ?? 1;
    const worstAether = Math.min(aetherAt(a.lon, a.lat), aetherAt(b.lon, b.lat));
    return {
      deg: gc.deg,
      km,
      li,
      days,
      water: Math.round(refDays * t.waterPerDay),
      food: Math.round(refDays * t.foodPerDay),
      aether: worstAether,
      aetherPenalty: worstAether < 0.25 ? t.aetherPenalty : 0
    };
  }, [measurePins]);

  // 绘制扁球体
  const drawGlobe = React.useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const w = cv.width;
    const h = cv.height;
    const FLAT = 0.84;
    const cam = camRef.current;
    const R = Math.min(w, h) * 0.42 * cam.zoom;
    const cx = w / 2;
    const cy = h / 2;

    const project = (lon: number, lat: number) => {
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180 - cam.rotY;
      const x = Math.cos(la) * Math.sin(lo);
      const y = Math.sin(la);
      const z = Math.cos(la) * Math.cos(lo);
      const y2 = y * Math.cos(cam.rotX) - z * Math.sin(cam.rotX);
      const z2 = y * Math.sin(cam.rotX) + z * Math.cos(cam.rotX);
      return { x, y: y2, z: z2 };
    };

    const strokeGeo = (
      pts: Array<{ lon: number; lat: number }>,
      style: { dash?: number[]; w?: number; op?: number },
      color: string
    ) => {
      let started = false;
      ctx.beginPath();
      for (const pt of pts) {
        const p = project(pt.lon, pt.lat);
        if (p.z < 0.02) {
          started = false;
          continue;
        }
        const sx = cx + p.x * R;
        const sy = cy - p.y * R * FLAT;
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.setLineDash((style.dash ?? []).map((d) => d * dpr));
      ctx.lineWidth = (style.w ?? 1) * dpr;
      ctx.strokeStyle = color;
      ctx.globalAlpha = style.op ?? 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    };

    ctx.clearRect(0, 0, w, h);

    // 扁球体三层径向渐变
    const g = ctx.createRadialGradient(
      cx - R * 0.35,
      cy - R * 0.4,
      R * 0.1,
      cx,
      cy,
      R * 1.05
    );
    g.addColorStop(0, '#3d2e23');
    g.addColorStop(0.55, '#241a14');
    g.addColorStop(1, '#0f0b09');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R, R * FLAT, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. 相力浓度场点阵
    if (layers.aether) {
      for (let la = -78; la <= 78; la += 6) {
        for (let lo = -180; lo < 180; lo += 6) {
          const pp = project(lo, la);
          if (pp.z < 0.02) continue;
          const v = aetherAt(lo, la);
          if (v < 0.08) continue;
          const ax = cx + pp.x * R;
          const ay = cy - pp.y * R * FLAT;
          ctx.globalAlpha = Math.min(0.52, v * 0.56);
          ctx.fillStyle = '#d8a544';
          ctx.fillRect(ax - 1.1 * dpr, ay - 1.1 * dpr, 2.2 * dpr, 2.2 * dpr);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 2. 威胁带同心虚线环
    if (layers.threat) {
      for (const t of WORLD_GLOBE_DATA.threats) {
        for (let k = 1; k <= 3; k++) {
          const rr = (t.r * k) / 3;
          const pts: Array<{ lon: number; lat: number }> = [];
          for (let a = 0; a <= 96; a++) {
            const ang = (a / 96) * Math.PI * 2;
            const rlat = t.lat + Math.sin(ang) * rr * 0.9;
            pts.push({
              lon: t.lon + Math.cos(ang) * rr,
              lat: Math.max(-85, Math.min(85, rlat))
            });
          }
          strokeGeo(
            pts,
            {
              dash: t.kind === 'seep' ? [2, 5] : t.kind === 'front' ? [7, 4] : [1, 4],
              w: 1,
              op: 0.44 - k * 0.08
            },
            '#c94d2f'
          );
        }
      }
    }

    // 经纬线网
    ctx.lineWidth = Math.max(1, dpr * 0.6);
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const p = project(lon, lat);
        if (p.z < 0) {
          started = false;
          continue;
        }
        const sx = cx + p.x * R;
        const sy = cy - p.y * R * FLAT;
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = 'rgba(237,230,216,0.13)';
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -80; lat <= 80; lat += 5) {
        const p = project(lon, lat);
        if (p.z < 0) {
          started = false;
          continue;
        }
        const sx = cx + p.x * R;
        const sy = cy - p.y * R * FLAT;
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = 'rgba(237,230,216,0.1)';
      ctx.stroke();
    }

    // 正面大陆噪点陆块轮廓
    const rng = createRng(91);
    const blob: Array<[number, number]> = [];
    for (let b = 0; b < 64; b++) {
      const ang = (b / 64) * Math.PI * 2;
      const rr =
        1 +
        0.16 * Math.sin(ang * 3 + 1.2) +
        0.1 * Math.sin(ang * 7) +
        (rng() - 0.5) * 0.08;
      blob.push([Math.cos(ang) * 62 * rr, Math.sin(ang) * 46 * rr]);
    }
    ctx.beginPath();
    let first = true;
    for (let i = 0; i <= blob.length; i++) {
      const q = blob[i % blob.length];
      const pb = project(q[0], q[1]);
      if (pb.z < 0) {
        first = true;
        continue;
      }
      const bx = cx + pb.x * R;
      const by = cy - pb.y * R * FLAT;
      if (first) {
        ctx.moveTo(bx, by);
        first = false;
      } else {
        ctx.lineTo(bx, by);
      }
    }
    ctx.fillStyle = 'rgba(192,138,46,0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(216,165,68,0.58)';
    ctx.lineWidth = Math.max(1, dpr);
    ctx.stroke();

    // 3. 大圆弧商路
    const pinById = (id: string) => WORLD_GLOBE_DATA.items.find((p) => p.id === id);
    if (layers.route) {
      for (const rt of WORLD_GLOBE_DATA.routes) {
        const A = pinById(rt.a);
        const B = pinById(rt.b);
        if (!A || !B) continue;
        if (!isPinKnown(A) && !isPinKnown(B)) continue;
        const gc = greatCircle(A, B, 28);
        strokeGeo(gc.pts, ROUTE_STYLES[rt.kind], '#d8a544');
      }
    }

    // 4. 游沙城环形轨迹 + 四季停靠点
    const seasonMarks: Array<{ pin: GlobePin; sx: number; sy: number }> = [];
    if (layers.yousha) {
      const y = WORLD_GLOBE_DATA.yousha;
      const ypts: Array<{ lon: number; lat: number }> = [];
      const cr = Math.cos((y.rot * Math.PI) / 180);
      const sr = Math.sin((y.rot * Math.PI) / 180);
      for (let ya = 0; ya <= 72; ya++) {
        const t = (ya / 72) * Math.PI * 2;
        const ox = Math.cos(t) * y.rx;
        const oy = Math.sin(t) * y.ry;
        ypts.push({ lon: y.cx + ox * cr - oy * sr, lat: y.cy + ox * sr + oy * cr });
      }
      strokeGeo(ypts, { dash: [6, 3], w: 1.3, op: 0.85 }, '#ede6d8');

      y.stops.forEach((s, si) => {
        const ang = s.at * Math.PI * 2;
        const ox = Math.cos(ang) * y.rx;
        const oy = Math.sin(ang) * y.ry;
        const sp = project(y.cx + ox * cr - oy * sr, y.cy + ox * sr + oy * cr);
        if (sp.z < 0.02) return;
        const qx = cx + sp.x * R;
        const qy = cy - sp.y * R * FLAT;
        const stopId = `yousha-${si}`;
        const isAct = activePin.id === stopId;
        ctx.strokeStyle = '#ede6d8';
        ctx.lineWidth = isAct ? 1.6 * dpr : dpr;
        ctx.beginPath();
        ctx.arc(qx, qy, (isAct ? 5.2 : 3.4) * dpr, 0, Math.PI * 2);
        if (isAct) {
          ctx.fillStyle = 'rgba(237,230,216,0.34)';
          ctx.fill();
        }
        ctx.stroke();
        seasonMarks.push({
          sx: qx,
          sy: qy,
          pin: {
            id: stopId,
            kind: 'yousha',
            face: 'front',
            lon: y.cx + ox * cr - oy * sr,
            lat: y.cy + ox * sr + oy * cr,
            name: `${s.name}（游沙城）`,
            tag: `移动巨兽城邦 · ${s.season}季停靠点`,
            summary: s.note,
            body: '刑弼沿近乎永恒不变的周期性环形轨迹缓慢潜行。游沙城的位置决定了登城、补给、贸易与限时事件的窗口。',
            flatMapId: 'map-eosara'
          }
        });
      });
    }

    // 5. 古传送阵菱形
    const taken: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    if (layers.portal) {
      for (const pt of WORLD_GLOBE_DATA.portals) {
        const pp = project(pt.lon, pt.lat);
        if (pp.z < 0.02) continue;
        const px = cx + pp.x * R;
        const py = cy - pp.y * R * FLAT;
        const s2 = 4.2 * dpr;
        const ok = pt.state === 'ok';
        taken.push({ x1: px - s2 - 2, y1: py - s2 - 2, x2: px + s2 + 2, y2: py + s2 + 2 });
        ctx.setLineDash(ok ? [] : [3 * dpr, 3 * dpr]);
        ctx.strokeStyle = ok ? 'rgba(237,230,216,0.9)' : 'rgba(237,230,216,0.52)';
        ctx.lineWidth = dpr;
        ctx.beginPath();
        ctx.moveTo(px, py - s2);
        ctx.lineTo(px + s2, py);
        ctx.lineTo(px, py + s2);
        ctx.lineTo(px - s2, py);
        ctx.closePath();
        if (ok) {
          ctx.fillStyle = 'rgba(237,230,216,0.36)';
          ctx.fill();
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 外轮廓线
    ctx.beginPath();
    ctx.ellipse(cx, cy, R, R * FLAT, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(237,230,216,0.46)';
    ctx.lineWidth = Math.max(1, dpr);
    ctx.stroke();

    // 测距大圆弧
    if (measureMode && measurePins.length === 2) {
      const gc2 = greatCircle(measurePins[0], measurePins[1], 44);
      strokeGeo(gc2.pts, { dash: [], w: 2.2, op: 0.96 }, '#ff4788');
    }

    // 地点标点 + 标签避让
    const placeLabel = (text: string, sx: number, sy: number) => {
      const fs = 11 * dpr;
      const pad = 3 * dpr;
      ctx.font = `600 ${fs}px "Noto Sans SC", sans-serif`;
      const tw = ctx.measureText(text).width;
      const tries: Array<[number, number]> = [
        [sx + 7 * dpr, sy + 4 * dpr],
        [sx - tw - 7 * dpr, sy + 4 * dpr],
        [sx - tw / 2, sy - 9 * dpr],
        [sx - tw / 2, sy + 18 * dpr]
      ];
      for (const [x, y] of tries) {
        const box = { x1: x - pad, y1: y - fs, x2: x + tw + pad, y2: y + pad };
        if (box.x1 < 0 || box.x2 > w || box.y1 < 0 || box.y2 > h) continue;
        const hit = taken.some(
          (t) => !(box.x2 < t.x1 || box.x1 > t.x2 || box.y2 < t.y1 || box.y1 > t.y2)
        );
        if (!hit) {
          taken.push(box);
          return { x, y };
        }
      }
      return null;
    };

    const projPins: Array<{ pin: GlobePin; sx: number; sy: number; z: number }> = [];
    for (const pin of WORLD_GLOBE_DATA.items) {
      let sx: number;
      let sy: number;
      let z: number;
      if (pin.face === 'beyond') {
        sx = cx + R * 0.96;
        sy = cy - R * 0.84;
        z = 1;
      } else {
        const p3 = project(pin.lon, pin.lat);
        sx = cx + p3.x * R;
        sy = cy - p3.y * R * FLAT;
        z = p3.z;
      }
      projPins.push({ pin, sx, sy, z });
      const vis = z > 0.02;
      const isAct = activePin.id === pin.id;
      const col = PIN_COLORS[pin.kind];
      const known = isPinKnown(pin);

      ctx.globalAlpha = vis ? 1 : 0.26;
      if (known) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, (isAct ? 5.4 : 3.3) * dpr, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = col;
        ctx.lineWidth = dpr;
        ctx.setLineDash([2 * dpr, 2 * dpr]);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6 * dpr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (isAct) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.arc(sx, sy, 10.5 * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (measureMode && measurePins.some((mp) => mp.id === pin.id)) {
        ctx.strokeStyle = '#ff4788';
        ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath();
        ctx.arc(sx, sy, 8.5 * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }

      if ((vis || isAct) && known) {
        const pos = placeLabel(pin.name, sx, sy);
        if (pos) {
          ctx.font = `600 ${11 * dpr}px "Noto Sans SC", sans-serif`;
          ctx.textAlign = 'left';
          ctx.fillStyle = 'rgba(237,230,216,0.92)';
          ctx.fillText(pin.name, pos.x, pos.y);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 界外引线
    ctx.strokeStyle = 'rgba(237,230,216,0.3)';
    ctx.setLineDash([3 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.72, cy - R * 0.6);
    ctx.lineTo(cx + R * 0.96, cy - R * 0.84);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 ${10 * dpr}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = 'rgba(237,230,216,0.68)';
    ctx.fillText('界外域 // 观测盲区', cx + R * 0.96 - 68 * dpr, cy - R * 0.84 - 11 * dpr);

    hitTableRef.current = { pins: projPins, stops: seasonMarks };
  }, [activePin.id, isPinKnown, layers, measureMode, measurePins]);

  const kickAnim = React.useCallback(() => {
    const cam = camRef.current;
    setZoomPercent(Math.round(cam.targetZoom * 100));
    if (cam.raf) return;
    const tick = () => {
      cam.rotY += (cam.targetY - cam.rotY) * 0.13;
      cam.rotX += (cam.targetX - cam.rotX) * 0.13;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.16;
      drawGlobe();
      if (
        Math.abs(cam.targetY - cam.rotY) > 0.001 ||
        Math.abs(cam.targetX - cam.rotX) > 0.001 ||
        Math.abs(cam.targetZoom - cam.zoom) > 0.002
      ) {
        cam.raf = requestAnimationFrame(tick);
      } else {
        cam.raf = 0;
      }
    };
    cam.raf = requestAnimationFrame(tick);
  }, [drawGlobe]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      cv.width = Math.max(4, Math.round((rect.width || 560) * dpr));
      cv.height = Math.max(4, Math.round((rect.height || 460) * dpr));
      drawGlobe();
    };

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      if (camRef.current.raf) {
        cancelAnimationFrame(camRef.current.raf);
        camRef.current.raf = 0;
      }
    };
  }, [drawGlobe]);

  useEffect(() => {
    drawGlobe();
  }, [drawGlobe]);

  const focusPin = (pin: GlobePin) => {
    if (measureMode) {
      if (!isPinKnown(pin)) return;
      setMeasurePins((prev) => {
        if (prev.some((p) => p.id === pin.id)) return prev;
        if (prev.length >= 2) return [pin];
        return [...prev, pin];
      });
      return;
    }
    setActivePin(pin);
    const cam = camRef.current;
    if (pin.kind === 'yousha') return;
    if (pin.face === 'back') {
      cam.targetY = Math.PI - (pin.lon * Math.PI) / 180;
    } else if (pin.face === 'beyond') {
      cam.targetY = -0.35;
      cam.targetX = 0.2;
    } else {
      cam.targetY = (pin.lon * Math.PI) / 180;
      cam.targetX = ((pin.lat * Math.PI) / 180) * 0.5;
    }
    kickAnim();
  };

  const setPresetView = (view: 'front' | 'back' | 'outer' | 'reset') => {
    const cam = camRef.current;
    if (view === 'back') {
      cam.targetY = Math.PI;
      cam.targetX = 0.2;
      setViewHint('已转向：大地背面暗域');
    } else if (view === 'outer') {
      cam.targetY = -0.9;
      cam.targetX = -0.5;
      setViewHint('已转向：外域与极缘视野');
    } else if (view === 'reset') {
      cam.targetY = 0.05;
      cam.targetX = 0.18;
      cam.targetZoom = 1;
      setViewHint('已复位至标准正面视角');
    } else {
      cam.targetY = 0.05;
      cam.targetX = 0.18;
      setViewHint('已转向：正面主大陆');
    }
    kickAnim();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = camRef.current;
    cam.dragging = true;
    cam.moved = false;
    cam.lx = e.clientX;
    cam.ly = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = camRef.current;
    if (!cam.dragging) return;
    const dx = e.clientX - cam.lx;
    const dy = e.clientY - cam.ly;
    if (Math.abs(dx) + Math.abs(dy) > 3) cam.moved = true;
    cam.lx = e.clientX;
    cam.ly = e.clientY;
    cam.targetY -= dx * 0.008;
    cam.targetX = Math.max(-0.9, Math.min(0.9, cam.targetX + dy * 0.006));
    kickAnim();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = camRef.current;
    cam.dragging = false;
    if (cam.moved) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const rect = cv.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * dpr;
    const my = (e.clientY - rect.top) * dpr;

    let best: GlobePin | null = null;
    let bd = 1e9;
    for (const s of hitTableRef.current.stops) {
      const d = (s.sx - mx) ** 2 + (s.sy - my) ** 2;
      if (d < bd) {
        bd = d;
        best = s.pin;
      }
    }
    if (best && bd < (15 * dpr * Math.max(1, cam.zoom * 0.9)) ** 2) {
      focusPin(best);
      return;
    }

    best = null;
    bd = 1e9;
    for (const o of hitTableRef.current.pins) {
      if (o.z <= 0.02 && o.pin.face !== 'beyond') continue;
      const d = (o.sx - mx) ** 2 + (o.sy - my) ** 2;
      if (d < bd) {
        bd = d;
        best = o.pin;
      }
    }
    if (best && bd < (28 * dpr * Math.max(1, cam.zoom * 0.9)) ** 2) {
      if (isPinKnown(best)) focusPin(best);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const cam = camRef.current;
    cam.targetZoom = Math.max(0.7, Math.min(2.4, cam.targetZoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    setViewHint('Ctrl + 滚轮缩放中');
    kickAnim();
  };

  return (
    <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 扁球体概览条 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          padding: '12px 16px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              color: 'var(--accent-signal)',
              letterSpacing: '0.16em'
            }}
          >
            扁球体世界蛋立体舆图 // {WORLD_GLOBE_DATA.projectionNote}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
            {WORLD_GLOBE_DATA.note}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setPresetView('front')}>
            正面主大陆
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setPresetView('back')}>
            翻转：背面暗域
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setPresetView('outer')}>
            外域视野
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              camRef.current.targetZoom = Math.min(2.4, camRef.current.targetZoom * 1.18);
              kickAnim();
            }}
            title="放大"
          >
            <ZoomIn size={13} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              camRef.current.targetZoom = Math.max(0.7, camRef.current.targetZoom * 0.84);
              kickAnim();
            }}
            title="缩小"
          >
            <ZoomOut size={13} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setPresetView('reset')}>
            <RotateCcw size={13} /> 重置
          </button>
        </div>
      </div>

      <div className="globe-workspace">
        {/* 左侧 3D 球面交互舞台 */}
        <div className="globe-stage-card">
          {/* 图例即开关（继承 shengzhaomo 的 rule-legend-is-the-switch 设计约束） */}
          <div className="globe-legend-bar">
            {WORLD_GLOBE_DATA.layers.map((layer) => (
              <button
                key={layer.id}
                type="button"
                className={`globe-layer-btn ${layers[layer.id] ? 'is-on' : ''}`}
                onClick={() =>
                  setLayers((prev) => ({ ...prev, [layer.id]: !prev[layer.id] }))
                }
                title={layer.desc}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: layer.id === 'portal' ? 0 : '50%',
                    transform: layer.id === 'portal' ? 'rotate(45deg)' : undefined,
                    background: layers[layer.id]
                      ? layer.id === 'threat'
                        ? '#c94d2f'
                        : layer.id === 'yousha'
                        ? '#ede6d8'
                        : '#d8a544'
                      : 'transparent',
                    border: '1px solid currentColor'
                  }}
                />
                <span>{layer.name}</span>
              </button>
            ))}

            <button
              type="button"
              className={`globe-layer-btn ${measureMode ? 'is-measure' : ''}`}
              style={{ marginLeft: 'auto' }}
              onClick={() => {
                setMeasureMode((v) => !v);
                setMeasurePins([]);
              }}
            >
              <Ruler size={12} />
              <span>{measureMode ? '退出测距（Esc）' : '大圆测距 & 补给估算'}</span>
            </button>
          </div>

          <div ref={wrapRef} className="globe-canvas-wrap">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              aria-label="可拖拽旋转的扁球体世界蛋 3D 舆图"
            />
          </div>

          <div className={`globe-status-bar ${measureMode ? 'is-measure' : ''}`}>
            <span>
              {measureMode
                ? `测距模式已开启（已选 ${measurePins.length} / 2 个已探明地标 · 点击球面或右侧索引选取 · 按 Esc 退出）`
                : `${viewHint} · 拖拽旋转球体 · Ctrl+滚轮或右上角按钮缩放`}
            </span>
            <span>缩放：{zoomPercent}%</span>
          </div>

          {/* 认知年代轴滑块（1068 — 1306） */}
          <div className="globe-era-strip">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  color: '#d8a544',
                  fontWeight: 600
                }}
              >
                认知边界年代轴 · 新历 {currentEra.year} 年「{currentEra.label}」
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(237,230,216,0.65)' }}>
                已探明 {currentEra.reveal.length} / {WORLD_GLOBE_DATA.items.length - 1} 区域
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={WORLD_GLOBE_DATA.eras.length - 1}
              step={1}
              value={eraIdx}
              onChange={(e) => setEraIdx(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#d9793f', cursor: 'ew-resize' }}
              aria-label="人类地理认知年代轴"
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'rgba(237,230,216,0.6)'
              }}
            >
              {WORLD_GLOBE_DATA.eras.map((era, i) => (
                <button
                  key={era.year}
                  type="button"
                  onClick={() => setEraIdx(i)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: i === eraIdx ? '#d8a544' : 'inherit',
                    fontWeight: i === eraIdx ? 700 : 400,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  {era.short}
                </button>
              ))}
            </div>

            <div style={{ fontSize: 12, color: 'rgba(237,230,216,0.78)', lineHeight: 1.65 }}>
              {currentEra.note}
            </div>
          </div>
        </div>

        {/* 右侧：地点卷宗卡 / 测距补给面板 / 全地标快速定位 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {measureMode ? (
            <div className="panel panel-pad" style={{ borderTop: '3px solid #ff4788' }}>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: '#ff4788',
                  letterSpacing: '0.14em'
                }}
              >
                大圆行程测距器 // 距离与生存补给估算
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', margin: '6px 0 8px', fontSize: 17 }}>
                {measurePins.length === 0
                  ? '请在左侧球面或下方列表中依次点选 2 个已探明地点'
                  : measurePins.length === 1
                  ? `起点：${measurePins[0].name} → 请选择终点`
                  : `${measurePins[0].name} ⇄ ${measurePins[1].name}`}
              </h3>

              {travelEstimate && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={{ padding: 10, background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>大圆球面距离</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent-signal)' }}>
                        {Math.round(travelEstimate.li)} 里
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        约 {Math.round(travelEstimate.km)} km（{travelEstimate.deg.toFixed(1)}°）
                      </div>
                    </div>
                    <div style={{ padding: 10, background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>单人基础补给</div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>
                        净水 {travelEstimate.water} L · 口粮 {travelEstimate.food} 份
                      </div>
                      <div style={{ fontSize: 11, color: travelEstimate.aetherPenalty ? 'var(--accent-signal)' : 'var(--text-muted)' }}>
                        {travelEstimate.aetherPenalty
                          ? '荒漠枯竭带：相力恢复速率 -70%'
                          : `沿途相力浓度：${Math.round(travelEstimate.aether * 100)}%`}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {travelEstimate.days.map((d) => (
                      <div
                        key={d.k}
                        style={{
                          padding: 8,
                          background: 'var(--bg-surface-2)',
                          border: '1px solid var(--border-subtle)'
                        }}
                      >
                        <div style={{ fontWeight: 700 }}>{d.k}</div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent-gold)' }}>
                          {d.d} 天
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{d.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="panel panel-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="chip chip-gold">{activePin.tag}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {activePin.face === 'beyond'
                    ? '界外高维域'
                    : `${activePin.lon}°E, ${activePin.lat}°N`}
                </span>
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  margin: '10px 0 6px',
                  fontSize: 22,
                  fontWeight: 800
                }}
              >
                {activePin.name}
              </h3>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
                {activePin.summary}
              </p>
              <p style={{ margin: 0, fontSize: 12.8, color: 'var(--text-secondary)', lineHeight: 1.78 }}>
                {activePin.body}
              </p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                {activePin.flatMapId && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenFlatMap(activePin.flatMapId!)}
                  >
                    <MapIcon size={12} /> 切入对应 2D 可编辑平面图
                  </button>
                )}
                {activePin.loreId && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onSelectEntity({ kind: 'lore', id: activePin.loreId! })}
                  >
                    阅读专题卷宗 <ArrowUpRight size={12} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 16 个世界区域快速聚焦清单 */}
          <div className="panel panel-pad" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'var(--font-mono)',
                fontSize: 10.5,
                color: 'var(--text-muted)',
                letterSpacing: '0.12em'
              }}
            >
              <Compass size={13} color="var(--accent-signal)" />
              <span>全境区域索引 // 点击快速转向定位</span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 6,
                maxHeight: 270,
                overflowY: 'auto'
              }}
            >
              {WORLD_GLOBE_DATA.items.map((pin) => {
                const known = isPinKnown(pin);
                const isAct = activePin.id === pin.id;
                const isPicked = measurePins.some((m) => m.id === pin.id);
                return (
                  <button
                    key={pin.id}
                    type="button"
                    disabled={!known}
                    onClick={() => focusPin(pin)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '7px 9px',
                      border: `1px solid ${
                        isPicked
                          ? '#ff4788'
                          : isAct
                          ? 'var(--accent-signal)'
                          : 'var(--border-subtle)'
                      }`,
                      background: isAct ? 'var(--bg-active)' : 'var(--bg-surface-2)',
                      color: known ? 'var(--text-primary)' : 'var(--text-muted)',
                      opacity: known ? 1 : 0.45,
                      cursor: known ? 'pointer' : 'not-allowed',
                      textAlign: 'left',
                      fontSize: 12
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: PIN_COLORS[pin.kind]
                        }}
                      />
                      <span style={{ fontWeight: isAct ? 700 : 500 }}>{pin.name}</span>
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--text-muted)' }}>
                      {pin.face === 'back' ? '背面' : pin.face === 'beyond' ? '界外' : known ? '正面' : '未探'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
