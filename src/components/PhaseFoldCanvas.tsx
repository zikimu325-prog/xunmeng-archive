import React, { useEffect, useRef, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface FoldParticle {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  ph: number;
  sp: number;
  delay: number;
  size: number;
}

export const PhaseFoldCanvas: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef<number>(0);
  const lockedRef = useRef<boolean>(false);

  const [locked, setLocked] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const N = 78;
    let pts: FoldParticle[] = [];
    let p = 0;
    let raf = 0;
    const t0 = performance.now();
    let lastReport = 0;

    const layout = () => {
      const w = cv.width;
      const h = cv.height;
      const r = createRng(23);
      pts = [];
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const ang = u * Math.PI * 4.2;
        const rad = Math.min(w, h) * (0.21 + 0.12 * Math.sin(u * Math.PI * 2));
        const tx = w / 2 + Math.cos(ang) * rad * 1.25;
        const ty = h / 2 + Math.sin(ang) * rad * 0.76 + (u - 0.5) * h * 0.18;
        pts.push({
          sx: r() * w,
          sy: r() * h,
          tx,
          ty,
          ph: r() * Math.PI * 2,
          sp: 0.4 + r() * 0.9,
          delay: r() * 0.35,
          size: 1.5 + r() * 2.2
        });
      }
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      cv.width = Math.max(4, Math.round((rect.width || 460) * dpr));
      cv.height = Math.max(4, Math.round((rect.height || 260) * dpr));
      layout();
    };

    const frame = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const w = cv.width;
      const h = cv.height;
      const tt = (now - t0) / 1000;
      const target = lockedRef.current ? 1 : targetRef.current;
      p += (target - p) * 0.055;
      ctx.clearRect(0, 0, w, h);

      // 细工程网格
      ctx.strokeStyle = 'rgba(148,140,128,0.12)';
      ctx.lineWidth = 1;
      const step = Math.max(20, Math.round(Math.min(w, h) / 10));
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const pos: Array<[number, number, number, FoldParticle]> = [];
      for (const q of pts) {
        const k = Math.max(0, Math.min(1, (p - q.delay) / (1 - q.delay)));
        const e = k * k * (3 - 2 * k);
        const driftX = Math.cos(tt * q.sp + q.ph) * (1 - e) * 14 * dpr;
        const driftY = Math.sin(tt * q.sp * 1.3 + q.ph) * (1 - e) * 14 * dpr;
        pos.push([
          q.sx + (q.tx - q.sx) * e + driftX,
          q.sy + (q.ty - q.sy) * e + driftY,
          e,
          q
        ]);
      }

      // 相力键连线
      ctx.lineWidth = Math.max(1, dpr * 0.9);
      for (let a = 0; a < pos.length; a++) {
        for (let b = a + 1; b < pos.length; b++) {
          const dx = pos[a][0] - pos[b][0];
          const dy = pos[a][1] - pos[b][1];
          const d2 = dx * dx + dy * dy;
          const lim =
            pos[a][2] > 0.5 && pos[b][2] > 0.5
              ? (Math.min(w, h) * 0.1) ** 2
              : (Math.min(w, h) * 0.065) ** 2;
          if (d2 < lim) {
            const al = (1 - d2 / lim) * (0.16 + 0.54 * Math.min(pos[a][2], pos[b][2]));
            ctx.strokeStyle = `rgba(180,71,43,${al.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(pos[a][0], pos[a][1]);
            ctx.lineTo(pos[b][0], pos[b][1]);
            ctx.stroke();
          }
        }
      }

      // 粒子节点
      for (const pt of pos) {
        const rad = pt[3].size * dpr * (1 + pt[2] * 0.45);
        ctx.fillStyle = pt[2] > 0.58 ? 'rgba(217,121,63,0.95)' : 'rgba(160,152,140,0.65)';
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], rad, 0, Math.PI * 2);
        ctx.fill();
      }

      if (now - lastReport > 90) {
        lastReport = now;
        setProgress(Math.round(p * 100));
      }
      raf = requestAnimationFrame(frame);
    };

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    raf = requestAnimationFrame(frame);

    const onUp = () => {
      targetRef.current = 0;
    };
    window.addEventListener('pointerup', onUp);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const stageIdx = progress < 25 ? 0 : progress < 78 ? 1 : 2;
  const stages = [
    { k: '无序态', d: '游离无序相弥散于空气与岩石表层，呈惰性热运动' },
    { k: '折叠中', d: '相力键在梯度扰动下盘旋咬合，构建三维拓扑片层' },
    { k: '有序梦相', d: '形成稳定闭环与双螺旋结构，开始涌现类生物本能' }
  ];

  return (
    <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.16em' }}>
            PHASE FOLDING LAB // 按住画布折叠 · 松开解构
          </div>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: '3px 0 0', fontSize: 18 }}>
            从无序到有序：相力键分子折叠实验
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="chip chip-gold" style={{ fontFamily: 'var(--font-mono)' }}>
            有序度 {progress}%
          </span>
          <button
            type="button"
            className={`btn btn-sm ${locked ? 'btn-primary' : ''}`}
            onClick={() => {
              lockedRef.current = !locked;
              setLocked(!locked);
            }}
          >
            {locked ? <Lock size={12} /> : <Unlock size={12} />}
            {locked ? '解除折叠锁定' : '锁定有序态'}
          </button>
        </div>
      </div>

      <div
        ref={wrapRef}
        data-cursor="optical"
        data-cursor-label="HOLD"
        onPointerDown={(e) => {
          e.preventDefault();
          targetRef.current = 1;
        }}
        style={{
          position: 'relative',
          height: 240,
          border: '1px solid var(--border-medium)',
          background: 'var(--bg-surface-2)',
          cursor: 'pointer',
          userSelect: 'none'
        }}
      >
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        <div
          style={{
            position: 'absolute',
            right: 10,
            bottom: 8,
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'var(--text-muted)',
            pointerEvents: 'none'
          }}
        >
          HOLD TO FOLD // 按住任意处施加相力梯度
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {stages.map((st, idx) => (
          <div
            key={st.k}
            style={{
              padding: '9px 11px',
              border: `1px solid ${idx === stageIdx ? 'var(--accent-signal)' : 'var(--border-subtle)'}`,
              background: idx === stageIdx ? 'var(--bg-active)' : 'var(--bg-surface-2)'
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 12.5, color: idx === stageIdx ? 'var(--accent-signal)' : 'var(--text-primary)' }}>
              0{idx + 1} · {st.k}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.55 }}>
              {st.d}
            </div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', borderLeft: '2px solid var(--accent-rust)', paddingLeft: 10 }}>
        警告：错误折叠会转化为类似「朊病毒」的畸变体（朊相），并像传染病一样诱导周边正常相跟着错误折叠。
      </div>
    </div>
  );
};
