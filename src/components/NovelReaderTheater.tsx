import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  NOVEL_EXCERPT_CHAPTERS,
  type MarginaliaNote
} from '../data/novelExcerpt';
import type { QuickEntityRef } from '../types/world';

interface NovelReaderTheaterProps {
  initialChapterIndex?: number;
  soundOn: boolean;
  onToggleSound: () => void;
  onBackToFlagship: () => void;
  onEnterArchive: (entity?: QuickEntityRef) => void;
}

export const NovelReaderTheater: React.FC<NovelReaderTheaterProps> = ({
  initialChapterIndex = 0,
  soundOn,
  onToggleSound,
  onBackToFlagship,
  onEnterArchive
}) => {
  const [chapterIdx, setChapterIdx] = useState(initialChapterIndex);
  const [activeNote, setActiveNote] = useState<MarginaliaNote | null>(null);
  const [progress, setProgress] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const chapter = NOVEL_EXCERPT_CHAPTERS[chapterIdx] ?? NOVEL_EXCERPT_CHAPTERS[0];

  const noteByTerm = useMemo(() => {
    const map = new Map<string, MarginaliaNote>();
    for (const m of chapter.marginalia) map.set(m.term, m);
    return map;
  }, [chapter]);

  const switchChapter = (nextIdx: number) => {
    setChapterIdx(nextIdx);
    setActiveNote(NOVEL_EXCERPT_CHAPTERS[nextIdx]?.marginalia[0] ?? null);
    if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    setProgress(Math.min(100, Math.round((el.scrollTop / max) * 100)));
  };

  const renderParagraph = (text: string, idx: number) => {
    const parts = text.split(/(【[^】]+】)/g);
    return (
      <p key={idx} className={`theater-p ${idx === 0 ? 'theater-p--lead' : ''}`}>
        {parts.map((part, i) => {
          if (part.startsWith('【') && part.endsWith('】')) {
            const term = part.slice(1, -1);
            const note = noteByTerm.get(term);
            if (note) {
              const isSelected = activeNote?.id === note.id;
              return (
                <button
                  key={i}
                  type="button"
                  className={`marginalia-trigger ${isSelected ? 'is-active' : ''}`}
                  data-cursor-label="NOTE"
                  onClick={() => setActiveNote(note)}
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
    <div className="theater-shell">
      {/* 顶部阅读进度发丝红线 */}
      <div className="theater-progress-bar">
        <i style={{ width: `${progress}%` }} />
      </div>

      {/* 极简精装阅读顶栏 */}
      <header className="theater-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            className="flagship-nav-btn"
            data-cursor-label="BACK"
            onClick={onBackToFlagship}
          >
            <ArrowLeft size={14} /> 返回宣传正厅
          </button>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10.5,
              letterSpacing: '0.16em',
              color: '#7c7164'
            }}
          >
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="flagship-nav-btn"
            onClick={onToggleSound}
            title="开启或关闭程序化风声微声景"
          >
            {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>{soundOn ? '声景 ON' : '声景'}</span>
          </button>
          <button
            type="button"
            className="flagship-nav-btn flagship-nav-btn--solid"
            data-cursor-label="ARCHIVE"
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
            <span className="theater-spine-no">CHAPTER {chapter.no}</span>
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

              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#7c7164' }}>
                {chapter.no} / 00{NOVEL_EXCERPT_CHAPTERS.length}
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
              <span>MARGINALIA // 页边批注</span>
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
                  className={`theater-marg-chip ${activeNote?.id === m.id ? 'is-active' : ''}`}
                  onClick={() => setActiveNote(m)}
                >
                  <span>{m.term}</span>
                  <span>→</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
