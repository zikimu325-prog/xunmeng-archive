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

  const leadLore =
    dataset.loreEntries.find((e) => e.id === 'lore-chars-vol3') ?? dataset.loreEntries[0];
  const secondaryLores = dataset.loreEntries
    .filter((e) => e.id !== leadLore?.id)
    .slice(0, 4);

  return (
    <div className="page-container">
      <style>{`
        .overview-curated-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 720px) {
          .overview-curated-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
      {/* 瑞士现代主义顶部索引眉栏 */}
      <div className="swiss-masthead">
        <span>档案中枢 // SOMNITERRA × 生朝漠 — 策展总览</span>
        <span>
          版本 {dataset.version} · {dataset.sourceFiles.length} 份源文档 · {dataset.characters.length}{' '}
          位人物档案
        </span>
      </div>

      {/* 破格空间外框：左侧 44px 竖排中文书脊 + 右侧非对称开放展陈流 */}
      <div className="editorial-spread">
        <aside className="vertical-spine" aria-hidden="true">
          <span className="vertical-spine-code">REV.{dataset.version}</span>
          <span className="vertical-spine-line" />
          <span className="vertical-spine-text">
            残壳世界蛋 · 寻梦大地档案全编 · 双栖宇宙中枢
          </span>
          <span className="vertical-spine-line" />
          <span className="vertical-spine-code">1170·ERNID</span>
        </aside>

        <div style={{ minWidth: 0 }}>
          {/* 1. 悬挑错位首屏：厚涂印象派油画巨幕 × 右侧浮出破线双展板 */}
          <section className="cantilever-hero">
            <div className="cantilever-stage">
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

              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  paddingBottom: 12,
                  borderBottom: '1px solid rgba(243,236,221,0.18)'
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.22em',
                    color: '#d8a544',
                    textTransform: 'uppercase'
                  }}
                >
                  00 // 宇宙总纲 · 残壳世界蛋
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.16em',
                    color: 'rgba(243,236,221,0.62)'
                  }}
                >
                  六万四千年 · 第三纪相
                </span>
              </div>

              <div style={{ position: 'relative', zIndex: 2, margin: '24px 0 18px' }}>
                <h1 className="monument-title">{PROJECT_META.title}</h1>
                <div className="monument-sublock" aria-label="SOMNITERRA · 生朝漠">
                  <span className="monument-latin">SOMNITERRA</span>
                  <span className="monument-rule" aria-hidden="true" />
                  <span className="monument-subzh">生朝漠</span>
                  <span className="monument-eosara" aria-hidden="true">EOSARA</span>
                </div>
                <p
                  className="hero-quote"
                  style={{
                    color: 'rgba(243,236,221,0.88)',
                    borderLeftColor: '#d9793f',
                    marginTop: 18,
                    marginBottom: 16,
                    maxWidth: '52ch'
                  }}
                >
                  {PROJECT_META.heroQuote}
                </p>
                <div className="hero-tags" style={{ marginBottom: 0 }}>
                  {PROJECT_META.tags.map((tag) => (
                    <span
                      key={tag}
                      className="chip"
                      style={{
                        borderColor: 'rgba(216,165,68,0.44)',
                        background: 'rgba(18,14,11,0.62)',
                        color: '#ede6d8'
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className="hero-actions"
                style={{
                  position: 'relative',
                  zIndex: 2,
                  paddingTop: 14,
                  borderTop: '1px solid rgba(243,236,221,0.18)'
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  data-cursor-label="设定集"
                  onClick={() => onNavigateView('lore')}
                >
                  <BookOpen size={14} />
                  翻阅文本设定集
                </button>
                <button
                  type="button"
                  className="btn"
                  data-cursor-label="星图"
                  style={{
                    background: 'rgba(18,14,11,0.68)',
                    color: '#f3ecdd',
                    borderColor: 'rgba(243,236,221,0.34)'
                  }}
                  onClick={() => onNavigateView('characters')}
                >
                  <Network size={14} />
                  四卷人物星图
                </button>
                <button
                  type="button"
                  className="btn"
                  data-cursor-label="舆图"
                  style={{
                    background: 'rgba(18,14,11,0.68)',
                    color: '#f3ecdd',
                    borderColor: 'rgba(243,236,221,0.34)'
                  }}
                  onClick={() => onNavigateView('maps')}
                >
                  <Globe2 size={14} />
                  3D 扁球体沙盘
                </button>
                <button
                  type="button"
                  className="btn"
                  data-cursor-label="换肤"
                  style={{
                    background: isEosaraTheme
                      ? 'rgba(230,57,40,0.24)'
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

            {/* 错位悬挑展板：向左叠压画幅、向下突破底边基准线 */}
            <div className="cantilever-plate plate-marks">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  paddingBottom: 10,
                  borderBottom: '1px solid var(--border-subtle)'
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.14em',
                    color: 'var(--text-muted)'
                  }}
                >
                  {rightPlate === 'blueprint'
                    ? '图 A-01 // 残壳世界蛋'
                    : '图版 02 // 砂岩浅浮雕'}
                </span>
                <div style={{ display: 'inline-flex', border: '1px solid var(--border-medium)' }}>
                  <button
                    type="button"
                    data-cursor-label="工程图"
                    onClick={() => setRightPlate('blueprint')}
                    style={{
                      padding: '3px 9px',
                      border: 'none',
                      fontSize: 10,
                      fontFamily: 'var(--font-mono)',
                      cursor: 'pointer',
                      background:
                        rightPlate === 'blueprint' ? 'var(--accent-signal)' : 'transparent',
                      color:
                        rightPlate === 'blueprint' ? '#ffffff' : 'var(--text-secondary)'
                    }}
                  >
                    剖面蓝图
                  </button>
                  <button
                    type="button"
                    data-cursor-label="浮雕"
                    onClick={() => setRightPlate('relief')}
                    style={{
                      padding: '3px 9px',
                      border: 'none',
                      borderLeft: '1px solid var(--border-medium)',
                      fontSize: 10,
                      fontFamily: 'var(--font-mono)',
                      cursor: 'pointer',
                      background: rightPlate === 'relief' ? 'var(--accent-signal)' : 'transparent',
                      color: rightPlate === 'relief' ? '#ffffff' : 'var(--text-secondary)'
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
                  height="262"
                  aria-label="残壳世界蛋建筑结构剖面"
                  style={{ margin: '4px 0' }}
                >
                  <line
                    x1="160"
                    y1="10"
                    x2="160"
                    y2="250"
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1="12"
                    y1="138"
                    x2="308"
                    y2="138"
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                  <text
                    x="14"
                    y="22"
                    fill="var(--text-muted)"
                    fontSize="8"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    +90° 天顶
                  </text>
                  <text
                    x="252"
                    y="22"
                    fill="var(--text-muted)"
                    fontSize="8"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    蛋外巨阳
                  </text>

                  <line
                    x1="160"
                    y1="16"
                    x2="122"
                    y2="128"
                    stroke="var(--accent-signal)"
                    strokeWidth="0.9"
                    strokeDasharray="2 3"
                    opacity="0.78"
                  />
                  <line
                    x1="160"
                    y1="16"
                    x2="198"
                    y2="128"
                    stroke="var(--accent-signal)"
                    strokeWidth="0.9"
                    strokeDasharray="2 3"
                    opacity="0.78"
                  />
                  <circle cx="160" cy="18" r="4.2" fill="var(--accent-signal)" />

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
                    opacity="0.82"
                  />

                  <line x1="102" y1="54" x2="218" y2="54" stroke="var(--accent-phase)" strokeWidth="1.2" />
                  <line x1="102" y1="50" x2="102" y2="58" stroke="var(--accent-phase)" strokeWidth="1.2" />
                  <line x1="218" y1="50" x2="218" y2="58" stroke="var(--accent-phase)" strokeWidth="1.2" />
                  <text
                    x="160"
                    y="48"
                    textAnchor="middle"
                    fill="var(--accent-phase)"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    天窗净空
                  </text>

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

                  <rect x="86" y="132" width="148" height="12" fill="var(--text-primary)" />
                  <path
                    d="M 86 144 C 108 172, 212 172, 234 144 Z"
                    fill="var(--accent-abyss-soft)"
                    stroke="var(--accent-abyss)"
                    strokeWidth="1.2"
                  />
                  <line x1="224" y1="132" x2="224" y2="158" stroke="var(--accent-signal)" strokeWidth="2" />
                  <text x="231" y="157" fill="var(--accent-signal)" fontSize="8" fontFamily="JetBrains Mono, monospace">
                    暗阶
                  </text>

                  <text
                    x="160"
                    y="141"
                    textAnchor="middle"
                    fill="var(--bg-app)"
                    fontSize="8.5"
                    fontWeight="800"
                    letterSpacing="0.08em"
                  >
                    正面 // 主大陆
                  </text>
                  <text
                    x="160"
                    y="164"
                    textAnchor="middle"
                    fill="var(--accent-abyss)"
                    fontSize="8"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    背面 // 往日城
                  </text>
                  <text
                    x="160"
                    y="210"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="8"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    升空浊海蛋壳
                  </text>
                </svg>
              ) : (
                <div style={{ height: 262, border: '1px solid var(--border-medium)' }}>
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
                  color: 'var(--text-muted)',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)'
                }}
              >
                <span>低维稳态泡域</span>
                <span style={{ color: 'var(--accent-signal)' }}>+ 结构剖面</span>
              </div>
            </div>
          </section>

          {/* 梦质化显形批注块（≥ 31% 与 ≥ 71% 自动浮现） */}
          <div className="dream-whisper" data-dream-min="1" style={{ marginBottom: 20 }}>
            <div className="dream-whisper-badge">梦境回响 // 仅梦质化 ≥ 31% 可见</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.85, color: 'var(--text-primary)' }}>
              <strong>【砂岩壁画背面的低语】</strong>
              「三万年前的生朝地并非自然枯竭。有人在红沙与绿洲的边缘看见过半截被沙丘掩埋的白色石门，门缝里渗出的不是地下水，而是像潮水一样倒流的相力回响——可第二天带着测绘仪折返时，那里只剩平整的风蚀岩。」
            </div>
          </div>

          <div className="dream-whisper" data-dream-min="2" style={{ marginBottom: 24 }}>
            <div className="dream-whisper-badge">临界共鸣 // 仅梦质化 ≥ 71% 可见</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.85, color: 'var(--text-primary)' }}>
              <strong>【厄尼德 1170 年测绘日志缺页】</strong>
              「若你在舆图边缘反复凝视远曳渊的方向，指南针的指针会停止抖动，转而指向你自己。别在梦质化读数超过 90% 时试图背诵五相法口诀——你记起来的那一段，未必属于你自己的人生。」
            </div>
          </div>

          {/* 2. 非对称 12 列瑞士海报步进指标矩阵（打破 4 等分卡片模板） */}
          <section className="asymmetric-ledger">
            <div
              className="asymmetric-tile asymmetric-tile--tall plate-marks"
              data-cursor-label="设定集"
              onClick={() => onNavigateView('lore')}
            >
              <span className="tile-ghost-num">{String(dataset.loreEntries.length).padStart(2, '0')}</span>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="editorial-kicker">01 // 文本设定集</span>
                <BookOpen size={15} color="var(--accent-signal)" />
              </div>

              <div style={{ margin: '18px 0 8px' }}>
                <div className="tile-stat-num">
                  {String(dataset.loreEntries.length).padStart(2, '0')}
                  <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-muted)', marginLeft: 8 }}>
                    卷宗
                  </span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, marginTop: 10, letterSpacing: '-0.01em' }}>
                  结构化文本设定卷宗全编
                </div>
                <p style={{ margin: '8px 0 0', fontSize: 12.8, color: 'var(--text-secondary)', lineHeight: 1.78, maxWidth: '42ch' }}>
                  完整收录世界拓扑上下卷、群像人物全四卷、生朝漠全境详志、小说试读五章及早期草案参考，支持 <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>[[双向词条抽屉]]</code> 即点即查。
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <div className="tile-rule-bar" />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)' }}>
                  Markdown · 目录大纲 · 草案标记 →
                </span>
              </div>
            </div>

            <div className="asymmetric-right-stack">
              <div
                className="asymmetric-tile asymmetric-tile--wide"
                data-cursor-label="星图"
                onClick={() => onNavigateView('characters')}
              >
                <span className="tile-ghost-num">{String(dataset.characters.length).padStart(2, '0')}</span>
                <div>
                  <span className="editorial-kicker">02 // 人物星图</span>
                  <div className="tile-stat-num" style={{ marginTop: 10 }}>
                    {String(dataset.characters.length).padStart(2, '0')}
                    <span style={{ fontSize: 20, color: 'var(--text-muted)', fontWeight: 600 }}>
                      /{dataset.relations.length}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 16 }}>全四卷群像人物与关系星图</strong>
                    <Network size={15} color="var(--accent-phase)" />
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.68 }}>
                    按卷一至卷四、阵营与关系脉络筛选，支持阵营星阵 / 同心星盘 / 力导向实时物理展开。
                  </div>
                  <div className="tile-rule-bar" style={{ marginTop: 4 }} />
                </div>
              </div>

              <div
                className="asymmetric-tile"
                data-cursor-label="矩阵"
                onClick={() => onNavigateView('worldview')}
              >
                <span className="tile-ghost-num">{String(dataset.factions.length).padStart(2, '0')}</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="editorial-kicker">03 // 法则矩阵</span>
                  <Layers size={14} color="var(--accent-gold)" />
                </div>
                <div>
                  <div className="tile-stat-num">{String(dataset.factions.length).padStart(2, '0')}</div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 6 }}>势力与交互法则实验室</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    相力折叠 · 游沙城 · 汇牌 · 语系
                  </div>
                </div>
                <div className="tile-rule-bar" />
              </div>

              <div
                className="asymmetric-tile"
                data-cursor-label="舆图"
                onClick={() => onNavigateView('maps')}
              >
                <span className="tile-ghost-num">3D</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="editorial-kicker">04 // 立体舆图</span>
                  <MapIcon size={14} color="var(--accent-signal)" />
                </div>
                <div>
                  <div className="tile-stat-num">
                    3D
                    <span style={{ fontSize: 19, color: 'var(--text-muted)' }}>+0{dataset.maps.length}</span>
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 6 }}>
                    扁球体世界蛋 + {totalMarkers} 地标
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    1068–1306 年代轴 · 大圆测距
                  </div>
                </div>
                <div className="tile-rule-bar" />
              </div>
            </div>
          </section>

          {/* 3. 非对称错位杂志跨页：双栖核心企划（1.52fr : 1fr + 纵深错落） */}
          <section className="dual-medium-spread">
            {PROJECT_META.pillars.map((pillar, idx) => (
              <article
                key={pillar.id}
                className={`editorial-pillar ${idx === 1 ? 'editorial-pillar--offset plate-marks' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span className={`chip ${idx === 0 ? 'chip-gold' : 'chip-phase'}`}>
                    {idx === 0 ? (
                      '媒介 01 // 长篇小说编年'
                    ) : (
                      <>
                        <Gamepad2 size={11} /> 媒介 02 // 独立游戏企划
                      </>
                    )}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)' }}>
                    {pillar.era}
                  </span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: idx === 0 ? 28 : 23,
                    fontWeight: 900,
                    letterSpacing: '-0.025em',
                    margin: '2px 0 0',
                    lineHeight: 1.18
                  }}
                >
                  {pillar.title}
                </h3>

                <p
                  style={{
                    margin: 0,
                    color: 'var(--text-secondary)',
                    fontSize: 13.8,
                    lineHeight: 1.84,
                    maxWidth: '58ch'
                  }}
                >
                  {pillar.summary}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {pillar.highlights.map((h) => (
                    <span key={h} className="chip">
                      {h}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    data-cursor-label="打开"
                    onClick={() =>
                      onSelectEntity({
                        kind: 'lore',
                        id: pillar.id === 'novel' ? 'lore-novel-structure' : 'lore-game-systems'
                      })
                    }
                  >
                    查阅完整专题档案 <ArrowUpRight size={13} />
                  </button>
                  {idx === 0 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-phase"
                      data-cursor-label="第1–5章"
                      onClick={() => onSelectEntity({ kind: 'lore', id: 'lore-novel-ch01-05' })}
                    >
                      阅读开篇试读（001–005） <ArrowUpRight size={13} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </section>

          {/* 4. 策展杂志双栏：左侧头版卷宗+错落阵列，右侧点线编目册 */}
          <section className="archive-magazine-grid">
            <div className="panel panel-pad">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  paddingBottom: 14,
                  marginBottom: 16,
                  borderBottom: '2px solid var(--text-primary)'
                }}
              >
                <div>
                  <span className="editorial-kicker">精选卷宗 // 头版重点档案</span>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      margin: '5px 0 0',
                      fontSize: 22,
                      fontWeight: 900,
                      letterSpacing: '-0.02em'
                    }}
                  >
                    核心档案速览
                  </h3>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  data-cursor-label="全部"
                  onClick={() => onNavigateView('lore')}
                >
                  全部 {dataset.loreEntries.length} 篇 <ArrowUpRight size={13} />
                </button>
              </div>

              <div className="overview-curated-grid">
                {leadLore && (
                  <button
                    type="button"
                    className="editorial-lore-card editorial-lore-lead"
                    data-cursor-label="阅读"
                    onClick={() => onSelectEntity({ kind: 'lore', id: leadLore.id })}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span className="codex-code">{leadLore.code} // 头版推荐</span>
                      <span className="chip chip-gold">{leadLore.updatedAt}</span>
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: 17,
                        color: 'var(--text-primary)',
                        lineHeight: 1.35,
                        marginBottom: 8
                      }}
                    >
                      {leadLore.title}
                    </div>
                    <div style={{ fontSize: 12.8, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                      {leadLore.summary}
                    </div>
                  </button>
                )}

                {secondaryLores.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className="editorial-lore-card"
                    data-cursor-label="阅读"
                    onClick={() => onSelectEntity({ kind: 'lore', id: entry.id })}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="codex-code">{entry.code}</span>
                      {entry.status === 'draft' && (
                        <span className="chip" style={{ fontSize: 9.5 }}>草案</span>
                      )}
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 13.8,
                        margin: '6px 0 5px',
                        color: 'var(--text-primary)',
                        lineHeight: 1.4
                      }}
                    >
                      {entry.title}
                    </div>
                    <div className="codex-card-summary">{entry.summary}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 右侧：博物馆编目册风格的源文档清单 */}
            <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  paddingBottom: 14,
                  borderBottom: '2px solid var(--text-primary)'
                }}
              >
                <div>
                  <span className="editorial-kicker">源文档编目册 // 共 {dataset.sourceFiles.length} 份</span>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      margin: '5px 0 0',
                      fontSize: 20,
                      fontWeight: 900
                    }}
                  >
                    已同步源文档编目
                  </h3>
                </div>
                {!IS_PUBLIC_SITE && (
                  <button type="button" className="btn btn-sm" onClick={() => onNavigateView('studio')}>
                    导入管理
                  </button>
                )}
              </div>

              <div style={{ maxHeight: 388, overflowY: 'auto', paddingRight: 4 }}>
                {dataset.sourceFiles.map((sf, idx) => (
                  <div key={sf.filename} className="ledger-row">
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontWeight: 600,
                          fontSize: 11.8,
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--text-primary)'
                        }}
                      >
                        <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <FileText size={12} color="var(--accent-signal)" style={{ flex: 'none' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {sf.filename}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.2, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.55 }}>
                        {sf.note}
                      </div>
                    </div>
                    <span className="chip" style={{ alignSelf: 'start', fontSize: 9.5 }}>
                      {sf.importedAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
