import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  Search,
  Type,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import {
  NOVEL_EXCERPT_CHAPTERS,
  type MarginaliaNote
} from '../data/novelExcerpt';
import type { QuickEntityRef } from '../types/world';
import { loadReaderState, saveReaderState } from '../utils/storage';

interface NovelReaderTheaterProps {
  initialChapterIndex?: number;
  soundOn: boolean;
  onToggleSound: () => void;
  onBackToFlagship: () => void;
  onEnterArchive: (entity?: QuickEntityRef) => void;
  onOpenSearch?: () => void;
}

const LEADING_PUNCT_RE = /^[“”‘’「」『』【】《》〈〉（）()[\]"'—…·]/;

function clampChapterIndex(idx: number): number {
  if (!Number.isFinite(idx)) return 0;
  return Math.max(0, Math.min(NOVEL_EXCERPT_CHAPTERS.length - 1, Math.floor(idx)));
}

function shouldUseDropCap(text: string): boolean {
  const firstChar = text.trimStart().charAt(0);
  if (!firstChar) return false;
  return !LEADING_PUNCT_RE.test(firstChar);
}

export const NovelReaderTheater: React.FC<NovelReaderTheaterProps> = ({
  initialChapterIndex,
  soundOn,
  onToggleSound,
  onBackToFlagship,
  onEnterArchive,
  onOpenSearch
}) => {
  const initialPrefs = useMemo(() => {
    const saved = loadReaderState();
    const resolvedIdx =
      typeof initialChapterIndex === 'number'
        ? clampChapterIndex(initialChapterIndex)
        : clampChapterIndex(saved?.chapterIdx ?? 0);
    const resolvedScale = saved?.fontScale ?? 'standard';
    return { resolvedIdx, resolvedScale };
  }, [initialChapterIndex]);

  const [chapterIdx, setChapterIdx] = useState<number>(initialPrefs.resolvedIdx);
  const [fontScale, setFontScale] = useState<'standard' | 'relaxed'>(
    initialPrefs.resolvedScale
  );
  const [activeNote, setActiveNote] = useState<MarginaliaNote | null>(
    () => NOVEL_EXCERPT_CHAPTERS[initialPrefs.resolvedIdx]?.marginalia[0] ?? null
  );
  const [readNoteIds, setReadNoteIds] = useState<Set<string>>(() => {
    const firstId = NOVEL_EXCERPT_CHAPTERS[initialPrefs.resolvedIdx]?.marginalia[0]?.id;
    return firstId ? new Set([firstId]) : new Set();
  });
  const [mobileNoteOpen, setMobileNoteOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const chapter = NOVEL_EXCERPT_CHAPTERS[chapterIdx] ?? NOVEL_EXCERPT_CHAPTERS[0];

  useEffect(() => {
    saveReaderState({ chapterIdx, fontScale });
  }, [chapterIdx, fontScale]);

  const noteByTerm = useMemo(() => {
    const map = new Map<string, MarginaliaNote>();
    for (const m of chapter.marginalia) map.set(m.term, m);
    return map;
  }, [chapter]);

  const selectNote = useCallback((note: MarginaliaNote, openSheetOnNarrow = false) => {
    setActiveNote(note);
    setReadNoteIds((prev) => {
      if (prev.has(note.id)) return prev;
      const next = new Set(prev);
      next.add(note.id);
      return next;
    });
    if (
      openSheetOnNarrow &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1080px)').matches
    ) {
      setMobileNoteOpen(true);
    }
  }, []);

  const switchChapter = useCallback((nextIdx: number) => {
    const clamped = clampChapterIndex(nextIdx);
    const firstNote = NOVEL_EXCERPT_CHAPTERS[clamped]?.marginalia[0] ?? null;
    setChapterIdx(clamped);
    setActiveNote(firstNote);
    setMobileNoteOpen(false);
    setProgress(0);
    if (firstNote) {
      setReadNoteIds((prev) => {
        if (prev.has(firstNote.id)) return prev;
        const next = new Set(prev);
        next.add(firstNote.id);
        return next;
      });
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // 键盘 ArrowLeft / ArrowRight 切章（非输入框与非弹窗态） & Esc 关闭窄屏批注浮卡
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileNoteOpen) {
        e.preventDefault();
        setMobileNoteOpen(false);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName?.toUpperCase();
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        activeEl?.isContentEditable
      ) {
        return;
      }
      if (mobileNoteOpen) return;
      if (
        document.querySelector(
          '[role="dialog"], .search-modal-backdrop, .modal-backdrop, .drawer-backdrop, .entity-drawer'
        )
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && chapterIdx > 0) {
        e.preventDefault();
        switchChapter(chapterIdx - 1);
      } else if (
        e.key === 'ArrowRight' &&
        chapterIdx < NOVEL_EXCERPT_CHAPTERS.length - 1
      ) {
        e.preventDefault();
        switchChapter(chapterIdx + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chapterIdx, mobileNoteOpen, switchChapter]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    setProgress(Math.min(100, Math.round((el.scrollTop / max) * 100)));
  };

  const renderParagraph = (text: string, idx: number) => {
    const parts = text.split(/(【[^】]+】)/g);
    const applyDropCap = idx === 0 && shouldUseDropCap(text);
    return (
      <p key={idx} className={`theater-p ${applyDropCap ? 'theater-p--lead' : ''}`}>
        {parts.map((part, i) => {
          if (part.startsWith('【') && part.endsWith('】')) {
            const term = part.slice(1, -1);
            const note = noteByTerm.get(term);
            if (note) {
              const isSelected = activeNote?.id === note.id;
              const isRead = readNoteIds.has(note.id);
              return (
                <button
                  key={i}
                  type="button"
                  className={`marginalia-trigger ${isSelected ? 'is-active' : ''} ${isRead && !isSelected ? 'is-read' : ''}`}
                  data-cursor-label="批注"
                  onClick={() => selectNote(note, true)}
                >
                  {term}
                  <sup>*</sup>
                </button>
              );
            }
            return <strong key={i}>{term}</strong>;
          }
          return <React.Fragment key={i}>{part}</React.Fragment>;
        })}
      </p>
    );
  };

  return (
    <div className={`theater-shell ${fontScale === 'relaxed' ? 'is-font-relaxed' : ''}`}>
      {/* 顶部阅读进度发丝红线 */}
      <div className="theater-progress-bar">
        <i style={{ width: `${progress}%` }} />
      </div>

      {/* 极简精装阅读顶栏 */}
      <header className="theater-topbar">
        <div className="theater-topbar-left">
          <button
            type="button"
            className="flagship-nav-btn"
            data-cursor-label="返回"
            onClick={onBackToFlagship}
          >
            <ArrowLeft size={14} /> 返回宣传正厅
          </button>
          <span className="theater-topbar-subtitle">
            SOMNITERRA // 序幕试读本 · 001–005
          </span>
        </div>

        <nav className="theater-chapter-pills" aria-label="试读章节切换">
          {NOVEL_EXCERPT_CHAPTERS.map((ch, idx) => (
            <button
              key={ch.no}
              type="button"
              className={`theater-ch-pill ${idx === chapterIdx ? 'is-active' : ''}`}
              onClick={() => switchChapter(idx)}
            >
              {ch.no}
            </button>
          ))}
        </nav>

        <div className="theater-topbar-right">
          <div className="theater-font-switch" role="group" aria-label="正文字号切换">
            <Type size={12} style={{ marginLeft: 6, color: '#7c7164' }} />
            <button
              type="button"
              className={`theater-font-btn ${fontScale === 'standard' ? 'is-active' : ''}`}
              onClick={() => setFontScale('standard')}
            >
              标准
            </button>
            <button
              type="button"
              className={`theater-font-btn ${fontScale === 'relaxed' ? 'is-active' : ''}`}
              onClick={() => setFontScale('relaxed')}
            >
              舒朗
            </button>
          </div>

          {onOpenSearch && (
            <button
              type="button"
              className="flagship-nav-btn"
              onClick={onOpenSearch}
              title="全局检索设定与词条（Ctrl+K）"
              data-cursor-label="检索"
            >
              <Search size={13} />
              <span>检索</span>
            </button>
          )}

          <button
            type="button"
            className="flagship-nav-btn"
            onClick={onToggleSound}
            title="开启或关闭程序化风声微声景"
            data-cursor-label="声景"
          >
            {soundOn ? <span className="sound-pulse-dot" /> : null}
            {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>{soundOn ? '声景已开' : '声景'}</span>
          </button>

          <button
            type="button"
            className="flagship-nav-btn flagship-nav-btn--solid"
            data-cursor-label="档案馆"
            onClick={() => onEnterArchive({ kind: 'lore', id: 'lore-novel-ch01-05' })}
          >
            <Compass size={13} /> 进入档案馆
          </button>
        </div>
      </header>

      {/* 单栏精装主体 + 右侧古籍边注（Marginalia） */}
      <div ref={scrollRef} className="theater-scroll" onScroll={handleScroll}>
        <div className="theater-grid">
          {/* 左侧竖排章题印记 */}
          <aside className="theater-spine" aria-hidden="true">
            <span className="theater-spine-no">第 {chapter.no} 章</span>
            <span className="theater-spine-rule" />
            <span className="theater-spine-zh">
              寻梦大地 · 第{chapter.no}章 · {chapter.location}
            </span>
          </aside>

          {/* 中央黄金 64ch 阅读正文 */}
          <article className="theater-article">
            <div className="theater-chapter-meta">
              <span>{chapter.location}</span>
              <span>{chapter.dateStamp}</span>
            </div>

            <div className="theater-chapter-num">{chapter.no}</div>
            <h1 className="theater-chapter-title">{chapter.title}</h1>
            <p className="theater-chapter-sub">{chapter.subtitle}</p>

            {chapter.epigraph && (
              <blockquote className="theater-epigraph">{chapter.epigraph}</blockquote>
            )}

            <div className="theater-body">
              {chapter.paragraphs.map((p, i) => renderParagraph(p, i))}
            </div>

            {/* 章节底部翻页条 */}
            <footer className="theater-footer-nav">
              <button
                type="button"
                className="theater-turn-btn"
                disabled={chapterIdx === 0}
                onClick={() => switchChapter(chapterIdx - 1)}
              >
                <ArrowLeft size={14} /> 上一章
              </button>

              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#665c50' }}>
                {chapter.no} / 00{NOVEL_EXCERPT_CHAPTERS.length} · ← / → 键翻章
              </span>

              {chapterIdx < NOVEL_EXCERPT_CHAPTERS.length - 1 ? (
                <button
                  type="button"
                  className="theater-turn-btn theater-turn-btn--next"
                  data-magnetic="true"
                  onClick={() => switchChapter(chapterIdx + 1)}
                >
                  下一章 · {NOVEL_EXCERPT_CHAPTERS[chapterIdx + 1].no} <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="theater-turn-btn theater-turn-btn--next"
                  data-magnetic="true"
                  onClick={() => onEnterArchive({ kind: 'lore', id: 'lore-novel-ch01-05' })}
                >
                  查阅完整档案库 <ArrowUpRight size={14} />
                </button>
              )}
            </footer>
          </article>

          {/* 右侧边注栏（Marginalia） */}
          <aside className="theater-marginalia" aria-label="古籍边注">
            <div className="theater-marg-head">
              <BookOpen size={13} color="#b4472b" />
              <span>页边批注 // 古籍注疏</span>
            </div>

            {activeNote ? (
              <div className="theater-marg-card">
                <div className="theater-marg-plate">{activeNote.plate}</div>
                <h4>{activeNote.title}</h4>
                <p>{activeNote.body}</p>
                {activeNote.archiveHint && (
                  <button
                    type="button"
                    className="theater-marg-jump"
                    onClick={() => onEnterArchive(activeNote.archiveHint as QuickEntityRef)}
                  >
                    在档案馆中深挖此条目 <ArrowUpRight size={12} />
                  </button>
                )}
              </div>
            ) : (
              <div className="theater-marg-hint">
                点击正文中带有赭红下划线的词条（如「{chapter.marginalia[0]?.term}」），即可在此展开古籍边注，无需离开阅读视野。
              </div>
            )}

            <div className="theater-marg-list">
              <div className="theater-marg-list-title">本章词条索引</div>
              {chapter.marginalia.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`theater-marg-chip ${activeNote?.id === m.id ? 'is-active' : ''} ${readNoteIds.has(m.id) ? 'is-read' : ''}`}
                  onClick={() => selectNote(m, false)}
                >
                  <span>{m.term}</span>
                  <span>{activeNote?.id === m.id ? '当前' : readNoteIds.has(m.id) ? '已阅' : '→'}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>

      {/* <=1080px 窄屏古籍批注浮卡（点击正文批注词条即刻弹出，无需下翻页面） */}
      {mobileNoteOpen && activeNote && (
        <div
          className="theater-mobile-marg-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`古籍批注：${activeNote.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNoteOpen(false);
          }}
        >
          <div className="theater-mobile-marg-sheet">
            <div className="theater-mobile-marg-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <BookOpen size={13} color="#b4472b" />
                <span className="theater-marg-plate">{activeNote.plate}</span>
              </div>
              <button
                type="button"
                className="theater-mobile-marg-close"
                aria-label="关闭批注浮卡"
                onClick={() => setMobileNoteOpen(false)}
              >
                <X size={15} /> 关闭
              </button>
            </div>

            <h4>{activeNote.title}</h4>
            <p>{activeNote.body}</p>

            <div className="theater-mobile-marg-actions">
              {activeNote.archiveHint ? (
                <button
                  type="button"
                  className="flagship-nav-btn flagship-nav-btn--solid"
                  onClick={() => {
                    setMobileNoteOpen(false);
                    onEnterArchive(activeNote.archiveHint as QuickEntityRef);
                  }}
                >
                  深挖档案馆 <ArrowUpRight size={13} />
                </button>
              ) : (
                <span style={{ fontSize: 11.5, color: '#665c50' }}>按 Esc 或点外部关闭</span>
              )}

              <div style={{ display: 'flex', gap: 6 }}>
                {chapter.marginalia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`theater-ch-pill ${activeNote.id === m.id ? 'is-active' : ''}`}
                    style={{ border: '1px solid rgba(23,19,15,0.2)', padding: '3px 8px' }}
                    onClick={() => selectNote(m, false)}
                  >
                    {m.term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
