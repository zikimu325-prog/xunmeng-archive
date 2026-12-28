import React, { useEffect, useRef } from 'react';
import { soundscape } from '../utils/soundscape';

interface AstrolabeCursorProps {
  enabled: boolean;
}

type CursorMode = 'default' | 'action' | 'text' | 'optical';

interface PulseItem {
  el: HTMLDivElement;
  timer: number;
}

/**
 * 相力星盘准星（Astrolabe Reticle Cursor）
 * - 零延迟核心菱形准星 + 弹簧阻尼外轨道刻度环
 * - 语境自适应变形：按钮锁定为建筑取景四角框 [ ]；画布/3D球体展开为制图光学镜并显示实时坐标；文本区收拢为精细竖线笔尖
 * - 点击释放极细相力微涟漪；触屏与降动效环境自动静默回退
 */
export const AstrolabeCursor: React.FC<AstrolabeCursorProps> = ({ enabled }) => {
  const coreRef = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);
  const pulseHostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!enabled || !isFinePointer) {
      root.classList.remove('has-custom-cursor');
      return;
    }

    let visible = false;
    let mode: CursorMode = 'default';
    let pressed = false;
    let tx = -120;
    let ty = -120;
    let ox = -120;
    let oy = -120;
    let raf = 0;
    let magneticEl: HTMLElement | null = null;
    const pulses: PulseItem[] = [];

    const releaseMagnetic = () => {
      if (magneticEl) {
        magneticEl.style.transform = '';
        magneticEl = null;
      }
    };

    const setMode = (nextMode: CursorMode, label: string) => {
      if (mode !== nextMode) {
        mode = nextMode;
        if (coreRef.current) coreRef.current.dataset.mode = nextMode;
        if (orbitRef.current) orbitRef.current.dataset.mode = nextMode;
      }
      if (labelRef.current) {
        labelRef.current.textContent = label;
        labelRef.current.style.opacity = label ? '1' : '0';
      }
    };

    const detectContext = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el || !el.closest) {
        setMode('default', '');
        return;
      }

      const explicit = el.closest('[data-cursor]') as HTMLElement | null;
      if (explicit) {
        const c = explicit.dataset.cursor;
        const lbl = explicit.dataset.cursorLabel || '';
        if (c === 'optical' || c === 'lens' || c === 'grab') {
          setMode('optical', lbl || (c === 'lens' ? '星镜' : '星轨'));
          return;
        }
        if (c === 'action') {
          setMode('action', lbl);
          return;
        }
        if (c === 'text') {
          setMode('text', '');
          return;
        }
      }

      if (el.closest('input:not([type="range"]):not([type="checkbox"]), textarea, [contenteditable="true"]')) {
        setMode('text', '');
        return;
      }

      const canvasHost = el.closest(
        '.impasto-frame-canvas, .globe-canvas-wrap canvas, .canvas-stage svg, .graph-svg, .phase-fold-stage canvas, .yousha-orbit-stage canvas'
      );
      if (canvasHost) {
        const isGlobe = Boolean(el.closest('.globe-canvas-wrap'));
        const isImpasto = Boolean(el.closest('.impasto-frame-shell'));
        const explicitLbl =
          (el.closest('[data-cursor-label]') as HTMLElement | null)?.dataset.cursorLabel || '';
        setMode('optical', explicitLbl || (isGlobe ? '星轨 ⇄' : isImpasto ? '星镜' : '测绘'));
        return;
      }

      if (
        el.closest(
          'button, a, [role="button"], select, input[type="range"], input[type="checkbox"], .stat-card, .pillar-card, .feature-card, .asymmetric-tile, .editorial-lore-card, .flagship-char-card'
        )
      ) {
        const customLbl =
          (el.closest('[data-cursor-label]') as HTMLElement | null)?.dataset.cursorLabel || '';
        setMode('action', customLbl);
        return;
      }

      if (el.closest('.flagship-gallery-rail')) {
        setMode('optical', '拖拽 ⇄');
        return;
      }

      if (el.closest('.md-p, .md-list li, .md-quote p, .theater-p')) {
        setMode('text', '');
        return;
      }

      setMode('default', '');
    };

    const tick = () => {
      ox += (tx - ox) * 0.19;
      oy += (ty - oy) * 0.19;

      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
      if (orbitRef.current) {
        orbitRef.current.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${
          pressed ? 0.84 : 1
        })`;
      }

      if (
        visible &&
        (Math.abs(tx - ox) > 0.15 || Math.abs(ty - oy) > 0.15)
      ) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const ensureLoop = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const showCursor = () => {
      if (visible) return;
      visible = true;
      root.classList.add('has-custom-cursor');
      if (coreRef.current) coreRef.current.style.opacity = '1';
      if (orbitRef.current) orbitRef.current.style.opacity = '1';
    };

    const hideCursor = () => {
      visible = false;
      releaseMagnetic();
      root.classList.remove('has-custom-cursor');
      if (coreRef.current) coreRef.current.style.opacity = '0';
      if (orbitRef.current) orbitRef.current.style.opacity = '0';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        hideCursor();
        return;
      }
      if (!visible) {
        ox = e.clientX;
        oy = e.clientY;
        showCursor();
      }
      tx = e.clientX;
      ty = e.clientY;
      detectContext(e.target);

      // 主按钮磁吸微引力（最大 ±4.5px）
      const targetEl = e.target as HTMLElement | null;
      const mag = targetEl?.closest?.('[data-magnetic="true"]') as HTMLElement | null;
      if (mag) {
        if (magneticEl && magneticEl !== mag) releaseMagnetic();
        magneticEl = mag;
        const rect = mag.getBoundingClientRect();
        const dx = ((tx - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2)) * 4.5;
        const dy = ((ty - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2)) * 3.5;
        mag.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      } else if (magneticEl) {
        releaseMagnetic();
      }

      if (coordRef.current) {
        if (mode === 'optical') {
          coordRef.current.textContent = `${String(Math.round(tx)).padStart(4, '0')}·${String(
            Math.round(ty)
          ).padStart(4, '0')}`;
          coordRef.current.style.opacity = '1';
        } else {
          coordRef.current.style.opacity = '0';
        }
      }

      ensureLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!visible || e.pointerType !== 'mouse') return;
      pressed = true;
      if (coreRef.current) coreRef.current.dataset.pressed = 'true';
      if (orbitRef.current) orbitRef.current.dataset.pressed = 'true';
      if (mode === 'action' || mode === 'optical') {
        soundscape.playBrassTick(mode === 'optical' ? 620 : 780);
      }
      ensureLoop();

      // 释放相力波纹脉冲（限制最大并发节点数并在结束后移除引用）
      if (pulseHostRef.current) {
        const MAX_PULSES = 12;
        while (pulses.length >= MAX_PULSES) {
          const oldest = pulses.shift();
          if (oldest) {
            window.clearTimeout(oldest.timer);
            oldest.el.remove();
          }
        }
        const ring = document.createElement('div');
        ring.className = 'astrolabe-pulse';
        ring.style.left = `${e.clientX}px`;
        ring.style.top = `${e.clientY}px`;
        pulseHostRef.current.appendChild(ring);
        const item: PulseItem = {
          el: ring,
          timer: 0
        };
        item.timer = window.setTimeout(() => {
          ring.remove();
          const idx = pulses.indexOf(item);
          if (idx !== -1) pulses.splice(idx, 1);
        }, 460);
        pulses.push(item);
      }
    };

    const onPointerUp = () => {
      pressed = false;
      if (coreRef.current) coreRef.current.dataset.pressed = 'false';
      if (orbitRef.current) orbitRef.current.dataset.pressed = 'false';
      ensureLoop();
    };

    const onWindowLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) hideCursor();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseout', onWindowLeave);
    window.addEventListener('blur', hideCursor);

    return () => {
      hideCursor();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseout', onWindowLeave);
      window.removeEventListener('blur', hideCursor);
      for (const p of pulses) {
        window.clearTimeout(p.timer);
        p.el.remove();
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      {/* 阻尼外轨：平时为星盘刻度圆环，悬停交互项锁定为建筑取景四角框，悬停画布展开为测绘光学镜 */}
      <div
        ref={orbitRef}
        className="astrolabe-orbit"
        data-mode="default"
        aria-hidden="true"
      >
        <div className="astrolabe-ring" />
        <span className="astrolabe-bracket tl" />
        <span className="astrolabe-bracket tr" />
        <span className="astrolabe-bracket bl" />
        <span className="astrolabe-bracket br" />
        <span ref={labelRef} className="astrolabe-label" />
        <span ref={coordRef} className="astrolabe-coord" />
      </div>

      {/* 零延迟内芯：精确菱形准星（文本区切换为纤细竖线） */}
      <div
        ref={coreRef}
        className="astrolabe-core"
        data-mode="default"
        aria-hidden="true"
      >
        <span className="astrolabe-diamond" />
        <span className="astrolabe-hairline-h" />
        <span className="astrolabe-hairline-v" />
      </div>

      {/* 点击相力波纹容器 */}
      <div ref={pulseHostRef} className="astrolabe-pulse-host" aria-hidden="true" />
    </>
  );
};
