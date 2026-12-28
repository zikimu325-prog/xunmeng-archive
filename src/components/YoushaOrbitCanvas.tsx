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
  const hoveredIdxRef = useRef<number | null>(null);
  const activeIdxRef = useRef<number>(0);
  const pulseRef = useRef<{ idx: number; start: number } | null>(null);

  const [autoPlay, setAutoPlay] = useState(true);
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);

  const stops = WORLD_GLOBE_DATA.yousha.stops;

  useEffect(() => {
    activeIdxRef.current = seasonIdx;
  }, [seasonIdx]);

  const getStopPos = (u: number, w: number, h: number): [number, number] => {
    const a = u * Math.PI * 2 - Math.PI / 2;
    return [w / 2 + Math.cos(a) * w * 0.34, h / 2 + Math.sin(a) * h * 0.3];
  };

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

    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);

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
        const p = getStopPos(u, w, h);
        if (u === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // 四季停靠站（含选中与悬停高亮环）
      stops.forEach((s, i) => {
        const sp = getStopPos(i / stops.length, w, h);
        const isActive = i === activeIdxRef.current;
        const isHover = i === hoveredIdxRef.current;

        if (isActive || isHover) {
          const breathe = 0.5 + 0.5 * Math.sin(now / 320);
          ctx.save();
          ctx.strokeStyle = isHover
            ? 'rgba(217,121,63,0.92)'
            : `rgba(216,165,68,${(0.45 + 0.35 * breathe).toFixed(2)})`;
          ctx.lineWidth = dpr * (isHover ? 1.8 : 1.4);
          ctx.beginPath();
          ctx.arc(sp[0], sp[1], (isHover ? 11.5 : 9.5) * dpr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 点击切换平滑扩展高亮环
        if (pulseRef.current && pulseRef.current.idx === i) {
          const elapsed = (now - pulseRef.current.start) / 650;
          if (elapsed < 1) {
            ctx.save();
            ctx.strokeStyle = `rgba(217,121,63,${(1 - elapsed).toFixed(2)})`;
            ctx.lineWidth = dpr * 2 * (1 - elapsed * 0.4);
            ctx.beginPath();
            ctx.arc(sp[0], sp[1], (8 + elapsed * 18) * dpr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else {
            pulseRef.current = null;
          }
        }

        ctx.fillStyle = isHover || isActive ? '#e88b4e' : '#d8a544';
        ctx.beginPath();
        ctx.arc(sp[0], sp[1], (isHover ? 5.5 : isActive ? 4.8 : 3.8) * dpr, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `600 ${10.5 * dpr}px "Noto Sans SC", sans-serif`;
        ctx.fillStyle = isHover || isActive ? '#fff3df' : 'rgba(237,230,216,0.85)';
        ctx.textAlign = 'center';
        ctx.fillText(`${s.season} · ${s.name}`, sp[0], sp[1] - 13 * dpr);
      });

      // 巨兽刑弼 + 游沙城剪影
      const c = getStopPos(tRef.current, w, h);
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
    const loop = (now: number) => {
      if (autoRef.current) {
        tRef.current = (tRef.current + 0.001) % 1;
        const idx = Math.round(tRef.current * stops.length) % stops.length;
        if (idx !== lastIdx) {
          lastIdx = idx;
          activeIdxRef.current = idx;
          setSeasonIdx(idx);
        }
      }
      draw(now);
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
    activeIdxRef.current = idx;
    setSeasonIdx(idx);
    pulseRef.current = { idx, start: performance.now() };
  };

  const hitTestStop = (clientX: number, clientY: number): number | null => {
    const cv = canvasRef.current;
    if (!cv) return null;
    const rect = cv.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const dpr = cv.width / rect.width;
    const cx = (clientX - rect.left) * dpr;
    const cy = (clientY - rect.top) * dpr;
    const hitR = Math.max(20, 22 * dpr);

    let closest: number | null = null;
    let minD2 = hitR * hitR;
    for (let i = 0; i < stops.length; i++) {
      const sp = getStopPos(i / stops.length, cv.width, cv.height);
      const dx = cx - sp[0];
      const dy = cy - sp[1];
      const d2 = dx * dx + dy * dy;
      if (d2 <= minD2) {
        minD2 = d2;
        closest = i;
      }
    }
    return closest;
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = hitTestStop(e.clientX, e.clientY);
    if (hit !== hoveredIdxRef.current) {
      hoveredIdxRef.current = hit;
      setHoveredIdx(hit);
    }
    if (hit !== null && wrapRef.current) {
      const rect = wrapRef.current.getBoundingClientRect();
      setHoverPos({
        x: Math.max(54, Math.min(rect.width - 54, e.clientX - rect.left)),
        y: Math.max(28, e.clientY - rect.top - 14)
      });
    } else if (hoverPos) {
      setHoverPos(null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = hitTestStop(e.clientX, e.clientY);
    if (hit !== null) {
      jumpSeason(hit);
    }
  };

  return (
    <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-gold)', letterSpacing: '0.14em' }}>
            移动城邦 // 刑弼环形潜行轨迹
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
        className="yousha-orbit-stage"
        data-cursor="optical"
        data-cursor-label={hoveredIdx !== null ? '切换季候' : '星轨'}
        style={{
          position: 'relative',
          height: 220,
          background: '#17120e',
          border: '1px solid var(--border-medium)'
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            cursor: hoveredIdx !== null ? 'pointer' : 'default'
          }}
          aria-label="游沙城四季迁徙轨迹沙盘：可直接点击轨道上的四季停靠点切换季节"
          onPointerMove={handleCanvasMove}
          onPointerLeave={() => {
            hoveredIdxRef.current = null;
            setHoveredIdx(null);
            setHoverPos(null);
          }}
          onClick={handleCanvasClick}
        />

        {hoveredIdx !== null && hoverPos && (
          <div
            className="yousha-stop-tooltip"
            style={{
              left: hoverPos.x,
              top: hoverPos.y
            }}
          >
            {stops[hoveredIdx].season}季 · {stops[hoveredIdx].name}（点击切换停靠窗口）
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            right: 8,
            bottom: 6,
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'rgba(237,230,216,0.6)',
            pointerEvents: 'none'
          }}
        >
          点击轨道停靠点可直接切换季节
        </div>
      </div>

      <div className="yousha-stops-grid">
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
