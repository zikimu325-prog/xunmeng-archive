import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { WORLD_GLOBE_DATA } from '../data/globeData';

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const YoushaOrbitCanvas: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tRef = useRef<number>(0.08);
  const autoRef = useRef<boolean>(true);

  const [autoPlay, setAutoPlay] = useState(true);
  const [seasonIdx, setSeasonIdx] = useState(0);

  const stops = WORLD_GLOBE_DATA.yousha.stops;

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let raf = 0;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      cv.width = Math.max(4, Math.round((rect.width || 440) * dpr));
      cv.height = Math.max(4, Math.round((rect.height || 260) * dpr));
    };

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);

      const pos = (u: number): [number, number] => {
        const a = u * Math.PI * 2 - Math.PI / 2;
        return [w / 2 + Math.cos(a) * w * 0.34, h / 2 + Math.sin(a) * h * 0.3];
      };

      // 沙丘等高线纹
      const r = createRng(5);
      ctx.strokeStyle = 'rgba(180,71,43,0.18)';
      ctx.lineWidth = dpr;
      for (let i = 0; i < 22; i++) {
        const y = (i / 22) * h + r() * 10;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y - 12 * r(), w * 0.6, y + 12 * r(), w, y);
        ctx.stroke();
      }

      // 环形轨迹
      ctx.setLineDash([6 * dpr, 6 * dpr]);
      ctx.strokeStyle = 'rgba(216,165,68,0.55)';
      ctx.lineWidth = dpr * 1.25;
      ctx.beginPath();
      for (let u = 0; u <= 1.001; u += 0.01) {
        const p = pos(u);
        if (u === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // 四季停靠站
      stops.forEach((s, i) => {
        const sp = pos(i / stops.length);
        ctx.fillStyle = '#d8a544';
        ctx.beginPath();
        ctx.arc(sp[0], sp[1], 3.5 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `600 ${10.5 * dpr}px "Noto Sans SC", sans-serif`;
        ctx.fillStyle = 'rgba(237,230,216,0.85)';
        ctx.textAlign = 'center';
        ctx.fillText(`${s.season} · ${s.name}`, sp[0], sp[1] - 10 * dpr);
      });

      // 巨兽刑弼 + 游沙城剪影
      const c = pos(tRef.current);
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.fillStyle = '#3e291d';
      ctx.beginPath();
      ctx.ellipse(0, 4 * dpr, 26 * dpr, 10 * dpr, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a3b29';
      ctx.beginPath();
      ctx.ellipse(-22 * dpr, 7 * dpr, 9 * dpr, 6 * dpr, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#efe7d6';
      for (let k = -3; k <= 3; k++) {
        const hh = (6 + Math.abs((k * 7) % 5)) * dpr;
        ctx.fillRect(k * 6 * dpr - 2.5 * dpr, -4 * dpr - hh, 5 * dpr, hh);
      }
      ctx.beginPath();
      ctx.arc(0, -14 * dpr, 5 * dpr, Math.PI, 0);
      ctx.fill();
      ctx.restore();

      ctx.font = `700 ${11 * dpr}px "Noto Sans SC", sans-serif`;
      ctx.fillStyle = '#d9793f';
      ctx.textAlign = 'left';
      ctx.fillText('游沙城', c[0] + 32 * dpr, c[1] + 4 * dpr);
    };

    let lastIdx = -1;
    const loop = () => {
      if (autoRef.current) {
        tRef.current = (tRef.current + 0.001) % 1;
        const idx = Math.round(tRef.current * stops.length) % stops.length;
        if (idx !== lastIdx) {
          lastIdx = idx;
          setSeasonIdx(idx);
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    raf = requestAnimationFrame(loop);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [stops]);

  const jumpSeason = (idx: number) => {
    autoRef.current = false;
    setAutoPlay(false);
    tRef.current = idx / stops.length;
    setSeasonIdx(idx);
  };

  return (
    <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-gold)', letterSpacing: '0.14em' }}>
            MOBILE METROPOLIS // 刑弼环形潜行轨迹
          </div>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: '3px 0 0', fontSize: 17 }}>
            游沙城 · 四季迁徙沙盘
          </h3>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            autoRef.current = !autoPlay;
            setAutoPlay(!autoPlay);
          }}
        >
          {autoPlay ? <Pause size={12} /> : <Play size={12} />}
          {autoPlay ? '暂停巡行' : '继续巡行'}
        </button>
      </div>

      <div
        ref={wrapRef}
        style={{
          height: 220,
          background: '#17120e',
          border: '1px solid var(--border-medium)'
        }}
      >
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        {stops.map((s, idx) => (
          <button
            key={s.name}
            type="button"
            onClick={() => jumpSeason(idx)}
            style={{
              padding: '7px 8px',
              textAlign: 'left',
              border: `1px solid ${idx === seasonIdx ? 'var(--accent-signal)' : 'var(--border-subtle)'}`,
              background: idx === seasonIdx ? 'var(--bg-active)' : 'var(--bg-surface-2)',
              cursor: 'pointer'
            }}
          >
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-gold)' }}>
              {s.season}季
            </div>
            <div style={{ fontWeight: 700, fontSize: 12, marginTop: 2 }}>{s.name}</div>
          </button>
        ))}
      </div>

      <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        <strong>当前停靠窗口（{stops[seasonIdx].season} · {stops[seasonIdx].name}）：</strong>
        {stops[seasonIdx].note}
      </div>
    </div>
  );
};
