import React from 'react';
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Gamepad2,
  Layers,
  Map as MapIcon,
  Network
} from 'lucide-react';
import type { ArchiveDataset, QuickEntityRef, ViewId } from '../types/world';
import { PROJECT_META } from '../data/projectMeta';
import { IS_PUBLIC_SITE } from '../config/siteMode';

interface OverviewDashboardProps {
  dataset: ArchiveDataset;
  onNavigateView: (view: ViewId) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  dataset,
  onNavigateView,
  onSelectEntity
}) => {
  const totalMarkers = dataset.maps.reduce((acc, m) => acc + m.markers.length, 0);

  return (
    <div className="page-container">
      {/* 瑞士现代主义顶部索引眉栏 */}
      <div className="swiss-masthead">
        <span>ARCHIVE // SOMNITERRA — DUAL-MEDIUM UNIVERSE</span>
        <span>
          REV {dataset.version} · {dataset.sourceFiles.length} SOURCES · {dataset.characters.length} ENTITIES
        </span>
      </div>

      {/* 不对称结构主义海报 Hero + CAD 建筑线框残壳世界蛋图 */}
      <section className="hero-banner">
        <div className="hero-left">
          <div>
            <div className="hero-eyebrow">
              <span>00 // MASTER SPECIFICATION</span>
              <span style={{ color: 'var(--text-muted)' }}>—</span>
              <span style={{ color: 'var(--text-muted)' }}>BROKEN WORLD-EGG TOPOLOGY</span>
            </div>
            <h1 className="hero-title">{PROJECT_META.title}</h1>
            <div className="hero-en-sub">SOMNITERRA · ONEIRIA · EOSARA</div>
            <p className="hero-quote">{PROJECT_META.heroQuote}</p>
            <div className="hero-tags">
              {PROJECT_META.tags.map((tag) => (
                <span key={tag} className="chip chip-gold">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="hero-actions">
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
              onClick={() => onNavigateView('characters')}
            >
              <Network size={14} />
              四卷人物关系图
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigateView('maps')}
            >
              <MapIcon size={14} />
              多层交互沙盘
            </button>
          </div>
        </div>

        {/* 结构主义精密建筑蓝图风：残壳世界蛋剖面技术图 */}
        <div className="egg-diagram-wrap">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              letterSpacing: '0.12em',
              color: 'var(--text-muted)',
              paddingBottom: 8,
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            <span>FIG.A-01 // WORLD-EGG</span>
            <span style={{ color: 'var(--accent-signal)' }}>+ CROSS-SECTION</span>
          </div>

          <svg
            viewBox="0 0 320 260"
            width="100%"
            height="245"
            aria-label="残壳世界蛋建筑结构剖面"
            style={{ margin: '10px 0' }}
          >
            {/* 正交构造坐标轴与准星 */}
            <line x1="160" y1="10" x2="160" y2="250" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 4" />
            <line x1="12" y1="138" x2="308" y2="138" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 4" />
            <text x="16" y="22" fill="var(--text-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              +90° ZENITH
            </text>
            <text x="242" y="22" fill="var(--text-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              OUTER SUN
            </text>

            {/* 蛋外巨阳射线 */}
            <line x1="160" y1="16" x2="122" y2="128" stroke="var(--accent-signal)" strokeWidth="0.9" strokeDasharray="2 3" opacity="0.7" />
            <line x1="160" y1="16" x2="198" y2="128" stroke="var(--accent-signal)" strokeWidth="0.9" strokeDasharray="2 3" opacity="0.7" />
            <circle cx="160" cy="18" r="4" fill="var(--accent-signal)" />

            {/* 残壳流体浊海双圈线框（顶部开口） */}
            <path
              d="M 102 62 A 104 92 0 1 0 218 62"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="2"
            />
            <path
              d="M 92 64 A 114 102 0 1 0 228 64"
              fill="none"
              stroke="var(--border-medium)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <path
              d="M 111 66 A 95 83 0 1 0 209 66"
              fill="none"
              stroke="var(--accent-phase)"
              strokeWidth="1.2"
              opacity="0.75"
            />

            {/* 天窗净空标尺 */}
            <line x1="102" y1="54" x2="218" y2="54" stroke="var(--accent-phase)" strokeWidth="1.2" />
            <line x1="102" y1="50" x2="102" y2="58" stroke="var(--accent-phase)" strokeWidth="1.2" />
            <line x1="218" y1="50" x2="218" y2="58" stroke="var(--accent-phase)" strokeWidth="1.2" />
            <text x="160" y="48" textAnchor="middle" fill="var(--accent-phase)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
              OCULUS CAELI // 天窗净空
            </text>

            {/* 散乱星球几何标点（30°-60°环带） */}
            {[
              [58, 120, 4],
              [70, 178, 3],
              [262, 122, 4],
              [248, 180, 3],
              [160, 226, 3.5]
            ].map(([cx, cy, r], i) => (
              <g key={i}>
                <circle cx={cx} cy={cy} r={r} fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth="1.4" />
                <circle cx={cx} cy={cy} r="1.2" fill="var(--accent-signal)" />
              </g>
            ))}

            {/* 主大陆扁球截面与背面暗域 */}
            <rect x="86" y="132" width="148" height="12" fill="var(--text-primary)" />
            <path
              d="M 86 144 C 108 172, 212 172, 234 144 Z"
              fill="var(--accent-abyss-soft)"
              stroke="var(--accent-abyss)"
              strokeWidth="1.2"
            />
            {/* 暗阶垂线 */}
            <line x1="224" y1="132" x2="224" y2="158" stroke="var(--accent-signal)" strokeWidth="2" />
            <text x="231" y="157" fill="var(--accent-signal)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              暗阶
            </text>

            <text x="160" y="141" textAnchor="middle" fill="var(--bg-app)" fontSize="8.5" fontWeight="800" letterSpacing="0.08em">
              OBVERSE // 主大陆正面
            </text>
            <text x="160" y="164" textAnchor="middle" fill="var(--accent-abyss)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              TERRA OBSCURA // 背面往日城
            </text>
            <text x="160" y="210" textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              MARE TURBIDUM // 升空浊海蛋壳
            </text>
          </svg>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: 9.5,
              color: 'var(--text-muted)',
              paddingTop: 8,
              borderTop: '1px solid var(--border-subtle)'
            }}
          >
            <span>LOW-TIER BUBBLE</span>
            <span>PHASE III: BROKEN SHELL</span>
          </div>
        </div>
      </section>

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
          <div className="stat-label">十强势力与多元法则</div>
          <div className="stat-sub">五相七阶 · 外规则 · 译名起名器</div>
        </div>

        <div className="stat-card" onClick={() => onNavigateView('maps')}>
          <div className="stat-index">
            <span>04 // TACTICAL ATLAS</span>
            <MapIcon size={14} />
          </div>
          <div className="stat-value">
            0{dataset.maps.length}
            <span style={{ fontSize: 18, color: 'var(--text-muted)' }}>/{totalMarkers}</span>
          </div>
          <div className="stat-label">多层交互沙盘与地标</div>
          <div className="stat-sub">表世界 · 暗域 · 生朝漠 · 学院城</div>
        </div>
      </section>

      {/* 双栖核心企划结构板 */}
      <section className="pillar-grid">
        {PROJECT_META.pillars.map((pillar, idx) => (
          <div key={pillar.id} className="pillar-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`chip ${idx === 0 ? 'chip-gold' : 'chip-phase'}`}>
                {idx === 0 ? 'MEDIUM 01 // NOVEL' : <><Gamepad2 size={11} /> MEDIUM 02 // GAME</>}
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

      {/* 最新核心卷宗矩阵 + 已接入 19 份源文档目录 */}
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
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.14em' }}>
                RECENT INDEX // 核心卷宗
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', margin: '2px 0 0', fontSize: 18, fontWeight: 800 }}>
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
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.14em' }}>
                SOURCE LOG // {dataset.sourceFiles.length} FILES
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', margin: '2px 0 0', fontSize: 18, fontWeight: 800 }}>
                已同步本地源文档
              </h3>
            </div>
            {!IS_PUBLIC_SITE && (
              <button type="button" className="btn btn-sm" onClick={() => onNavigateView('studio')}>
                管理与导入
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 330, overflowY: 'auto', paddingRight: 4 }}>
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
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 12, fontFamily: 'var(--font-mono)' }}>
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
