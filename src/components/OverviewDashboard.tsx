import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Gamepad2,
  Globe2,
  Layers,
  Map as MapIcon,
  Network,
  Palette
} from 'lucide-react';
import type { ArchiveDataset, QuickEntityRef, ViewId } from '../types/world';
import type { ThemeMode } from '../utils/storage';
import { PROJECT_META } from '../data/projectMeta';
import { IS_PUBLIC_SITE } from '../config/siteMode';
import { ImpastoFrame } from './ImpastoFrame';

interface OverviewDashboardProps {
  dataset: ArchiveDataset;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onNavigateView: (view: ViewId) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  dataset,
  theme,
  onSelectTheme,
  onNavigateView,
  onSelectEntity
}) => {
  const [rightPlate, setRightPlate] = useState<'blueprint' | 'relief'>('blueprint');
  const totalMarkers = dataset.maps.reduce((acc, m) => acc + m.markers.length, 0);
  const baseUrl = import.meta.env.BASE_URL;
  const isEosaraTheme = theme.startsWith('eosara-');

  return (
    <div className="page-container">
      {/* 瑞士现代主义顶部索引眉栏 */}
      <div className="swiss-masthead">
        <span>ARCHIVE // SOMNITERRA × EOSARA — DUAL-MEDIUM UNIVERSE</span>
        <span>
          REV {dataset.version} · {dataset.sourceFiles.length} SOURCES · {dataset.characters.length}{' '}
          ENTITIES
        </span>
      </div>

      {/* 深度融合首屏：生朝漠厚涂油画巨幕（光标透镜） × 瑞士结构主义海报 × CAD/砂岩浮雕双展板 */}
      <section className="fusion-hero-wrap">
        {/* 首屏底层：生朝漠厚涂印象派油画（支持右下角切换油画/浮雕/原画，鼠标移过出现清透透镜） */}
        <div className="fusion-hero-backdrop">
          <ImpastoFrame
            src={`${baseUrl}art/hero-desert.webp`}
            alt="生朝漠厚涂油画：黄沙与移动圣城日出"
            defaultMode="oil"
            showModeBar={false}
            seed={17}
            density={0.78}
            interactiveLens={true}
          />
        </div>
        <div className="fusion-hero-scrim" aria-hidden="true" />

        <div className="fusion-hero-left">
          <div>
            <div
              className="hero-eyebrow"
              style={{ color: '#d8a544', marginBottom: 10 }}
            >
              <span>00 // MASTER SPECIFICATION</span>
              <span style={{ color: 'rgba(243,236,221,0.45)' }}>—</span>
              <span style={{ color: 'rgba(243,236,221,0.72)' }}>
                BROKEN WORLD-EGG × IMPASTO DESERT
              </span>
            </div>

            <h1
              className="hero-title"
              style={{ color: '#f3ecdd', textShadow: '0 4px 28px rgba(0,0,0,0.48)' }}
            >
              {PROJECT_META.title}
            </h1>
            <div className="fusion-hero-stroke">SOMNITERRA · 生朝漠</div>

            <p
              className="hero-quote"
              style={{
                color: 'rgba(243,236,221,0.88)',
                borderLeftColor: '#d9793f',
                marginTop: 14
              }}
            >
              {PROJECT_META.heroQuote}
            </p>

            <div className="hero-tags" style={{ marginTop: 14 }}>
              {PROJECT_META.tags.map((tag) => (
                <span
                  key={tag}
                  className="chip"
                  style={{
                    borderColor: 'rgba(216,165,68,0.45)',
                    background: 'rgba(18,14,11,0.58)',
                    color: '#ede6d8'
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="hero-actions" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigateView('lore')}
            >
              <BookOpen size={14} />
              翻阅文本设定集
            </button>
            <button
              type="button"
              className="btn"
              style={{
                background: 'rgba(18,14,11,0.68)',
                color: '#f3ecdd',
                borderColor: 'rgba(243,236,221,0.34)'
              }}
              onClick={() => onNavigateView('characters')}
            >
              <Network size={14} />
              四卷人物关系图
            </button>
            <button
              type="button"
              className="btn"
              style={{
                background: 'rgba(18,14,11,0.68)',
                color: '#f3ecdd',
                borderColor: 'rgba(243,236,221,0.34)'
              }}
              onClick={() => onNavigateView('maps')}
            >
              <Globe2 size={14} />
              3D 扁球体与沙盘
            </button>
            <button
              type="button"
              className="btn"
              style={{
                background: isEosaraTheme
                  ? 'rgba(230,57,40,0.22)'
                  : 'rgba(216,165,68,0.22)',
                color: '#f3ecdd',
                borderColor: isEosaraTheme ? '#e63928' : '#d8a544'
              }}
              onClick={() =>
                onSelectTheme(isEosaraTheme ? 'observatory' : 'eosara-paper')
              }
            >
              <Palette size={14} />
              {isEosaraTheme ? '切回：黑曜石结构红' : '体验：生朝漠暖纸厚涂'}
            </button>
          </div>
        </div>

        {/* 右侧双展板：残壳世界蛋 CAD 剖面蓝图 ⇄ 砂岩浅浮雕画框（油画透镜 / 浮雕 / 原画） */}
        <div className="fusion-hero-right">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              paddingBottom: 8,
              borderBottom: '1px solid rgba(243,236,221,0.18)'
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                letterSpacing: '0.12em',
                color: 'rgba(243,236,221,0.75)'
              }}
            >
              {rightPlate === 'blueprint'
                ? 'FIG.A-01 // WORLD-EGG'
                : 'PLATE.02 // SANDSTONE RELIEF'}
            </span>
            <div style={{ display: 'inline-flex', border: '1px solid rgba(243,236,221,0.24)' }}>
              <button
                type="button"
                onClick={() => setRightPlate('blueprint')}
                style={{
                  padding: '2px 8px',
                  border: 'none',
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  background:
                    rightPlate === 'blueprint' ? '#b4472b' : 'transparent',
                  color: '#f3ecdd'
                }}
              >
                剖面蓝图
              </button>
              <button
                type="button"
                onClick={() => setRightPlate('relief')}
                style={{
                  padding: '2px 8px',
                  border: 'none',
                  borderLeft: '1px solid rgba(243,236,221,0.24)',
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  background: rightPlate === 'relief' ? '#b4472b' : 'transparent',
                  color: '#f3ecdd'
                }}
              >
                砂岩浮雕
              </button>
            </div>
          </div>

          {rightPlate === 'blueprint' ? (
            <svg
              viewBox="0 0 320 260"
              width="100%"
              height="245"
              aria-label="残壳世界蛋建筑结构剖面"
              style={{ margin: '4px 0' }}
            >
              <line
                x1="160"
                y1="10"
                x2="160"
                y2="250"
                stroke="rgba(243,236,221,0.18)"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
              <line
                x1="12"
                y1="138"
                x2="308"
                y2="138"
                stroke="rgba(243,236,221,0.18)"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
              <text
                x="16"
                y="22"
                fill="rgba(243,236,221,0.58)"
                fontSize="8"
                fontFamily="IBM Plex Mono, monospace"
              >
                +90° ZENITH
              </text>
              <text
                x="242"
                y="22"
                fill="rgba(243,236,221,0.58)"
                fontSize="8"
                fontFamily="IBM Plex Mono, monospace"
              >
                OUTER SUN
              </text>

              <line
                x1="160"
                y1="16"
                x2="122"
                y2="128"
                stroke="#d9793f"
                strokeWidth="0.9"
                strokeDasharray="2 3"
                opacity="0.85"
              />
              <line
                x1="160"
                y1="16"
                x2="198"
                y2="128"
                stroke="#d9793f"
                strokeWidth="0.9"
                strokeDasharray="2 3"
                opacity="0.85"
              />
              <circle cx="160" cy="18" r="4.2" fill="#d8a544" />

              <path
                d="M 102 62 A 104 92 0 1 0 218 62"
                fill="none"
                stroke="#f3ecdd"
                strokeWidth="2"
              />
              <path
                d="M 92 64 A 114 102 0 1 0 228 64"
                fill="none"
                stroke="rgba(243,236,221,0.3)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <path
                d="M 111 66 A 95 83 0 1 0 209 66"
                fill="none"
                stroke="#4f9aa8"
                strokeWidth="1.2"
                opacity="0.85"
              />

              <line x1="102" y1="54" x2="218" y2="54" stroke="#4f9aa8" strokeWidth="1.2" />
              <line x1="102" y1="50" x2="102" y2="58" stroke="#4f9aa8" strokeWidth="1.2" />
              <line x1="218" y1="50" x2="218" y2="58" stroke="#4f9aa8" strokeWidth="1.2" />
              <text
                x="160"
                y="48"
                textAnchor="middle"
                fill="#73cbd6"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                OCULUS CAELI // 天窗净空
              </text>

              {[
                [58, 120, 4],
                [70, 178, 3],
                [262, 122, 4],
                [248, 180, 3],
                [160, 226, 3.5]
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={r} fill="#15120f" stroke="#f3ecdd" strokeWidth="1.4" />
                  <circle cx={cx} cy={cy} r="1.2" fill="#d8a544" />
                </g>
              ))}

              <rect x="86" y="132" width="148" height="12" fill="#f3ecdd" />
              <path
                d="M 86 144 C 108 172, 212 172, 234 144 Z"
                fill="rgba(155,111,208,0.22)"
                stroke="#9b6fd0"
                strokeWidth="1.2"
              />
              <line x1="224" y1="132" x2="224" y2="158" stroke="#d9793f" strokeWidth="2" />
              <text x="231" y="157" fill="#d9793f" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                暗阶
              </text>

              <text
                x="160"
                y="141"
                textAnchor="middle"
                fill="#15120f"
                fontSize="8.5"
                fontWeight="800"
                letterSpacing="0.08em"
              >
                OBVERSE // 主大陆正面
              </text>
              <text
                x="160"
                y="164"
                textAnchor="middle"
                fill="#c2a4eb"
                fontSize="8"
                fontFamily="IBM Plex Mono, monospace"
              >
                TERRA OBSCURA // 背面往日城
              </text>
              <text
                x="160"
                y="210"
                textAnchor="middle"
                fill="rgba(243,236,221,0.62)"
                fontSize="8"
                fontFamily="IBM Plex Mono, monospace"
              >
                MARE TURBIDUM // 升空浊海蛋壳
              </text>
            </svg>
          ) : (
            <div style={{ height: 245, border: '1px solid rgba(243,236,221,0.2)' }}>
              <ImpastoFrame
                src={`${baseUrl}art/relief-sandstone.webp`}
                alt="砂岩浅浮雕：几何裂面、天窗与荒漠根系"
                defaultMode="oil"
                showModeBar={true}
                seed={29}
                density={0.9}
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: 9.5,
              color: 'rgba(243,236,221,0.6)',
              paddingTop: 8,
              borderTop: '1px solid rgba(243,236,221,0.16)'
            }}
          >
            <span>LOW-TIER BUBBLE · 64,000 YRS</span>
            <span>PHASE III: BROKEN SHELL</span>
          </div>
        </div>
      </section>

      {/* 梦质化 1 级显形的隐秘世界观批注（对公开版安全，不含创作者剧透关键词） */}
      <div className="dream-whisper" data-dream-min="1">
        <div className="dream-whisper-badge">DREAM ECHO // 仅梦质化 ≥ 31% 可见</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.8, color: 'var(--text-primary)' }}>
          <strong>【砂岩壁画背面的低语】</strong>
          「三万年前的生朝地并非自然枯竭。有人在红沙与绿洲的边缘看见过半截被沙丘掩埋的白色石门，门缝里渗出的不是地下水，而是像潮水一样倒流的相力回响——可第二天带着测绘仪折返时，那里只剩平整的风蚀岩。」
        </div>
      </div>

      {/* 梦质化 2 级显形的临界批注 */}
      <div className="dream-whisper" data-dream-min="2">
        <div className="dream-whisper-badge">CRITICAL RESONANCE // 仅梦质化 ≥ 71% 可见</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.8, color: 'var(--text-primary)' }}>
          <strong>【厄尼德 1170 年测绘日志缺页】</strong>
          「若你在舆图边缘反复凝视远曳渊的方向，指南针的指针会停止抖动，转而指向你自己。别在梦质化读数超过 90% 时试图背诵五相法口诀——你记起来的那一段，未必属于你自己的人生。」
        </div>
      </div>

      {/* 零间隙四格数据指标横条 */}
      <section className="stat-grid">
        <div className="stat-card" onClick={() => onNavigateView('lore')}>
          <div className="stat-index">
            <span>01 // LORE CODEX</span>
            <BookOpen size={14} />
          </div>
          <div className="stat-value">{String(dataset.loreEntries.length).padStart(2, '0')}</div>
          <div className="stat-label">结构化文本设定卷宗</div>
          <div className="stat-sub">MARKDOWN · TOC · [[双向链接]]</div>
        </div>

        <div className="stat-card" onClick={() => onNavigateView('characters')}>
          <div className="stat-index">
            <span>02 // PERSONAE GRAPH</span>
            <Network size={14} />
          </div>
          <div className="stat-value">{String(dataset.characters.length).padStart(2, '0')}</div>
          <div className="stat-label">四卷群像与 {dataset.relations.length} 条脉络</div>
          <div className="stat-sub">VOL.01–04 · 观测代号 · 力导向</div>
        </div>

        <div className="stat-card" onClick={() => onNavigateView('worldview')}>
          <div className="stat-index">
            <span>03 // WORLD MATRIX</span>
            <Layers size={14} />
          </div>
          <div className="stat-value">{String(dataset.factions.length).padStart(2, '0')}</div>
          <div className="stat-label">十强势力与交互法则实验室</div>
          <div className="stat-sub">相力折叠 · 游沙城 · 阿罗城汇牌</div>
        </div>

        <div className="stat-card" onClick={() => onNavigateView('maps')}>
          <div className="stat-index">
            <span>04 // TACTICAL ATLAS</span>
            <MapIcon size={14} />
          </div>
          <div className="stat-value">
            3D
            <span style={{ fontSize: 18, color: 'var(--text-muted)' }}>
              +0{dataset.maps.length}/{totalMarkers}
            </span>
          </div>
          <div className="stat-label">扁球体世界蛋 + 4 层平面图</div>
          <div className="stat-sub">年代轴 · 大圆测距 · 可编辑地标</div>
        </div>
      </section>

      {/* 双栖核心企划结构板 */}
      <section className="pillar-grid">
        {PROJECT_META.pillars.map((pillar, idx) => (
          <div key={pillar.id} className="pillar-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`chip ${idx === 0 ? 'chip-gold' : 'chip-phase'}`}>
                {idx === 0 ? (
                  'MEDIUM 01 // NOVEL'
                ) : (
                  <>
                    <Gamepad2 size={11} /> MEDIUM 02 // GAME
                  </>
                )}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                {pillar.era}
              </span>
            </div>
            <h3>{pillar.title}</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.78 }}>
              {pillar.summary}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {pillar.highlights.map((h) => (
                <span key={h} className="chip">
                  {h}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 'auto', paddingTop: 10 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  onSelectEntity({
                    kind: 'lore',
                    id: pillar.id === 'novel' ? 'lore-novel-structure' : 'lore-game-systems'
                  })
                }
              >
                查阅完整专题档案 <ArrowUpRight size={13} />
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* 最新核心卷宗矩阵 + 已接入源文档目录 */}
      <section style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 18 }}>
        <div className="panel panel-pad">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 12,
              marginBottom: 14,
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: 'var(--accent-signal)',
                  letterSpacing: '0.14em'
                }}
              >
                RECENT INDEX // 核心卷宗
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  margin: '2px 0 0',
                  fontSize: 18,
                  fontWeight: 800
                }}
              >
                最新录入专题档案
              </h3>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateView('lore')}>
              全部 {dataset.loreEntries.length} 篇 <ArrowUpRight size={13} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {dataset.loreEntries.slice(0, 6).map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectEntity({ kind: 'lore', id: entry.id })}
                style={{
                  textAlign: 'left',
                  padding: '13px 14px',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-2)',
                  cursor: 'pointer'
                }}
              >
                <div className="codex-code">{entry.code}</div>
                <div style={{ fontWeight: 700, fontSize: 13.5, margin: '4px 0', color: 'var(--text-primary)' }}>
                  {entry.title}
                </div>
                <div className="codex-card-summary">{entry.summary}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 12,
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: 'var(--accent-signal)',
                  letterSpacing: '0.14em'
                }}
              >
                SOURCE LOG // {dataset.sourceFiles.length} FILES
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  margin: '2px 0 0',
                  fontSize: 18,
                  fontWeight: 800
                }}
              >
                已同步本地源文档
              </h3>
            </div>
            {!IS_PUBLIC_SITE && (
              <button type="button" className="btn btn-sm" onClick={() => onNavigateView('studio')}>
                管理与导入
              </button>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              maxHeight: 330,
              overflowY: 'auto',
              paddingRight: 4
            }}
          >
            {dataset.sourceFiles.map((sf) => (
              <div
                key={sf.filename}
                style={{
                  padding: '10px 12px',
                  background: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                  borderLeft: '2px solid var(--border-medium)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 600,
                      fontSize: 12,
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    <FileText size={13} color="var(--accent-signal)" />
                    {sf.filename}
                  </span>
                  <span className="chip">{sf.importedAt}</span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.55 }}>
                  {sf.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
