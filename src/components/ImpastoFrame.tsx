import React, { useEffect, useRef, useState } from 'react';

export type FrameArtMode = 'oil' | 'relief' | 'original';

interface ImpastoFrameProps {
  src: string;
  alt: string;
  defaultMode?: FrameArtMode;
  showModeBar?: boolean;
  seed?: number;
  density?: number;
  interactiveLens?: boolean;
  className?: string;
}

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function jitterColor(rgb: [number, number, number], amt: number, r: () => number): [number, number, number] {
  const d = (r() - 0.5) * 2 * amt;
  return [
    Math.max(0, Math.min(255, rgb[0] + d + (r() - 0.5) * amt)),
    Math.max(0, Math.min(255, rgb[1] + d + (r() - 0.5) * amt)),
    Math.max(0, Math.min(255, rgb[2] + d + (r() - 0.5) * amt))
  ];
}

function coverBox(img: HTMLImageElement, w: number, h: number) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
}

function downsampleImage(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const sw = Math.max(2, Math.min(420, Math.round(w / 3)));
  const sh = Math.max(2, Math.round(sw * (h / Math.max(1, w))));
  cv.width = sw;
  cv.height = sh;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    const b = coverBox(img, sw, sh);
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
  }
  return cv;
}

function buildImpastoStrokes(
  srcCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  seed: number,
  density: number
): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w));
  cv.height = Math.max(2, Math.round(h));
  const ctx = cv.getContext('2d');
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !sctx) return cv;

  const r = createRng(seed);
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const data = sctx.getImageData(0, 0, sw, sh).data;
  const area = w * h;
  const D = Math.sqrt(w * w + h * h);
  const k = Math.max(0.22, Math.min(1.35, D / 1650));
  const total = Math.min(16000, Math.round((area / Math.max(1, D * D)) * 22000 * density));

  // 底色层（underpainting）
  ctx.globalAlpha = 0.88;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(srcCanvas, 0, 0, w, h);
  ctx.globalAlpha = 1;

  const passes = [
    { n: total * 0.22, len: [26 * k, 48 * k], wd: [6.5 * k, 13 * k], a: 0.84, j: 16 },
    { n: total * 0.34, len: [12 * k, 24 * k], wd: [3.4 * k, 7.5 * k], a: 0.88, j: 14 },
    { n: total * 0.44, len: [5 * k, 11 * k], wd: [1.5 * k, 3.4 * k], a: 0.9, j: 12 }
  ];

  for (const p of passes) {
    for (let i = 0; i < p.n; i++) {
      const x = r() * w;
      const y = r() * h;
      const px = Math.min(sw - 1, Math.floor((x / w) * sw));
      const py = Math.min(sh - 1, Math.floor((y / h) * sh));
      const idx = (py * sw + px) * 4;
      const col = jitterColor([data[idx], data[idx + 1], data[idx + 2]], p.j, r);
      const len = p.len[0] + r() * (p.len[1] - p.len[0]);
      const wd = p.wd[0] + r() * (p.wd[1] - p.wd[0]);
      const ang = (r() - 0.5) * 0.88 + (r() < 0.24 ? Math.PI / 2 : 0);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(${col[0].toFixed(0)},${col[1].toFixed(0)},${col[2].toFixed(0)},${p.a})`;
      ctx.fillRect(-len / 2, -wd / 2, len, wd);
      ctx.restore();
    }
  }
  return cv;
}

function buildSandstoneRelief(
  img: HTMLImageElement,
  w: number,
  h: number
): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const scale = Math.min(1, 760 / Math.max(1, Math.max(w, h)));
  const W = Math.max(2, Math.round(w * scale));
  const H = Math.max(2, Math.round(h * scale));
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true });
  if (!c) return cv;
  const b = coverBox(img, W, H);
  c.drawImage(img, b.x, b.y, b.w, b.h);
  const src = c.getImageData(0, 0, W, H);
  const d = src.data;
  const out = new Uint8ClampedArray(d.length);
  const tr = 216;
  const tg = 178;
  const tb = 138;

  const lum = (xx: number, yy: number) => {
    const k = (yy * W + xx) * 4;
    return 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const xm = x > 0 ? x - 1 : x;
      const xp = x < W - 1 ? x + 1 : x;
      const ym = y > 0 ? y - 1 : y;
      const yp = y < H - 1 ? y + 1 : y;
      const v =
        -lum(xm, ym) - lum(xm, y) - lum(x, ym) + lum(xp, y) + lum(x, yp) + lum(xp, yp);
      const bVal = Math.max(0, Math.min(255, 128 + v * 1.15));
      out[i] = (bVal / 255) * tr;
      out[i + 1] = (bVal / 255) * tg;
      out[i + 2] = (bVal / 255) * tb;
      out[i + 3] = 255;
    }
  }
  src.data.set(out);
  c.putImageData(src, 0, 0);
  return cv;
}

export const ImpastoFrame: React.FC<ImpastoFrameProps> = ({
  src,
  alt,
  defaultMode = 'oil',
  showModeBar = true,
  seed = 11,
  density = 0.85,
  interactiveLens = true,
  className = ''
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const strokesRef = useRef<HTMLCanvasElement | null>(null);
  const reliefRef = useRef<HTMLCanvasElement | null>(null);
  const lensRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number>(0);

  const [mode, setMode] = useState<FrameArtMode>(defaultMode);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const draw = React.useCallback(
    (activeMode: FrameArtMode) => {
      const cv = canvasRef.current;
      const img = imgRef.current;
      if (!cv || !img) return;
      const w = cv.width;
      const h = cv.height;
      const ctx = cv.getContext('2d');
      if (!ctx || w < 2 || h < 2) return;

      ctx.clearRect(0, 0, w, h);

      if (activeMode === 'original') {
        const b = coverBox(img, w, h);
        ctx.drawImage(img, b.x, b.y, b.w, b.h);
        return;
      }

      if (activeMode === 'relief') {
        if (!reliefRef.current) {
          reliefRef.current = buildSandstoneRelief(img, w, h);
        }
        ctx.drawImage(reliefRef.current, 0, 0, w, h);
        return;
      }

      if (!strokesRef.current) {
        strokesRef.current = buildImpastoStrokes(
          downsampleImage(img, w, h),
          w,
          h,
          seed,
          density
        );
      }
      ctx.drawImage(strokesRef.current, 0, 0, w, h);

      // 印象派油画下的圆形清透透镜
      const ptr = pointerRef.current;
      if (interactiveLens && ptr) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const R = Math.max(w, h) * 0.17;
        const px = ptr.x * w;
        const py = ptr.y * h;
        const lr = Math.max(2, Math.round(R * 2));
        if (!lensRef.current) lensRef.current = document.createElement('canvas');
        const lens = lensRef.current;
        if (lens.width !== lr || lens.height !== lr) {
          lens.width = lr;
          lens.height = lr;
        }
        const lc = lens.getContext('2d');
        if (lc) {
          lc.clearRect(0, 0, lr, lr);
          const bb = coverBox(img, w, h);
          lc.drawImage(img, bb.x - (px - R), bb.y - (py - R), bb.w, bb.h);
          lc.globalCompositeOperation = 'destination-in';
          const grad = lc.createRadialGradient(R, R, R * 0.48, R, R, R);
          grad.addColorStop(0, 'rgba(0,0,0,1)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          lc.fillStyle = grad;
          lc.fillRect(0, 0, lr, lr);
          lc.globalCompositeOperation = 'source-over';
          ctx.drawImage(lens, px - R, py - R);
          ctx.strokeStyle = 'rgba(243,236,221,0.58)';
          ctx.lineWidth = Math.max(1, dpr);
          ctx.beginPath();
          ctx.arc(px, py, R * 0.98, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    },
    [density, interactiveLens, seed]
  );

  // 加载图片
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    setLoadFailed(false);
    const im = new Image();
    im.onload = () => {
      if (cancelled) return;
      imgRef.current = im;
      strokesRef.current = null;
      reliefRef.current = null;
      setLoaded(true);
    };
    im.onerror = () => {
      if (cancelled) return;
      setLoadFailed(true);
    };
    im.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  // 尺寸监听 + 重绘
  useEffect(() => {
    if (!loaded) return;
    const shell = shellRef.current;
    const cv = canvasRef.current;
    if (!shell || !cv) return;

    const rebuild = () => {
      const rect = shell.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.4);
      const nw = Math.max(4, Math.round((rect.width || 480) * dpr));
      const nh = Math.max(4, Math.round((rect.height || 300) * dpr));
      if (Math.abs(cv.width - nw) > 6 || Math.abs(cv.height - nh) > 6) {
        cv.width = nw;
        cv.height = nh;
        strokesRef.current = null;
        reliefRef.current = null;
      }
      draw(mode);
    };

    rebuild();
    const ro = new ResizeObserver(() => rebuild());
    ro.observe(shell);
    return () => {
      ro.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [draw, loaded, mode]);

  useEffect(() => {
    if (loaded) draw(mode);
  }, [draw, loaded, mode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactiveLens || mode !== 'oil') return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height)
    };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        draw(mode);
      });
    }
  };

  const handlePointerLeave = () => {
    pointerRef.current = null;
    if (mode === 'oil') draw(mode);
  };

  return (
    <div ref={shellRef} className={`impasto-frame-shell ${className}`} data-cursor-label="星镜">
      <canvas
        ref={canvasRef}
        className="impasto-frame-canvas"
        aria-label={alt}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      />
      {!loaded && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            color: 'rgba(243,236,221,0.68)',
            background: 'rgba(18,14,11,0.72)',
            pointerEvents: 'none'
          }}
        >
          {loadFailed ? `图版暂未加载：${alt}` : '画布底稿载入中…'}
        </div>
      )}
      {showModeBar && (
        <div className="impasto-mode-bar" role="group" aria-label="画框材质模式">
          {(
            [
              ['oil', '油画透镜'],
              ['relief', '砂岩浮雕'],
              ['original', '原画']
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`impasto-mode-btn ${mode === id ? 'active' : ''}`}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
