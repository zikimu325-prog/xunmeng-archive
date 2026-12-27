import React from 'react';
import { Crosshair, RotateCcw, Sparkles, X } from 'lucide-react';
import { THEME_OPTIONS, type ThemeMode } from '../utils/storage';
import {
  DREAM_LEVEL_TEXT,
  EGG_DEFS,
  useDreamEggs
} from './DreamEggsContext';

interface TopAtmosphereBarProps {
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  customCursor: boolean;
  onToggleCustomCursor: () => void;
}

export const TopAtmosphereBar: React.FC<TopAtmosphereBarProps> = ({
  theme,
  onSelectTheme,
  customCursor,
  onToggleCustomCursor
}) => {
  const { dream, dreamLevel, setDream, foundCount, setEggsOpen } = useDreamEggs();
  const isFullEggs = foundCount === EGG_DEFS.length;

  return (
    <>
      <header className="top-atmosphere-bar">
        {/* 双风格 & 五套主题快速切换条 */}
        <div className="top-atmo-group">
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              letterSpacing: '0.14em',
              color: 'var(--text-muted)',
              textTransform: 'uppercase'
            }}
          >
            SKIN //
          </span>
          <div className="skin-pill-bar" role="group" aria-label="视觉风格切换">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`skin-pill-btn ${theme === opt.id ? 'active' : ''}`}
                onClick={() => onSelectTheme(opt.id)}
                title={opt.label}
              >
                <span
                  className="skin-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${opt.swatchBg} 55%, ${opt.swatchAccent} 55%)`
                  }}
                />
                <span>{opt.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 梦质化滑杆 + 拾遗彩蛋图鉴 */}
        <div className="top-atmo-group">
          <div
            className="dream-control"
            title="梦质化预览：拖动后界面将逐渐变得不可靠，并在 31% 以上显形隐藏梦质批注；拉至 100% 触发失控接管"
          >
            <span className="dream-control-label">梦质化</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={dream}
              onChange={(e) => setDream(Number(e.target.value))}
              aria-label="梦质化程度"
            />
            <output
              className="dream-control-out"
              style={{
                color:
                  dreamLevel >= 2
                    ? 'var(--accent-signal)'
                    : dreamLevel === 1
                    ? 'var(--accent-abyss)'
                    : undefined
              }}
            >
              {dream}%
            </output>
          </div>

          <button
            type="button"
            className="egg-badge-btn"
            style={{
              borderColor: customCursor ? 'var(--accent-signal)' : undefined,
              color: customCursor ? 'var(--text-primary)' : undefined
            }}
            onClick={onToggleCustomCursor}
            title="切换自定义「相力星盘准星」指针与系统原生指针"
            data-cursor-label="CURSOR"
          >
            <Crosshair size={12} color={customCursor ? 'var(--accent-signal)' : undefined} />
            <span>{customCursor ? '星盘准星' : '原生指针'}</span>
          </button>

          <button
            type="button"
            className={`egg-badge-btn ${isFullEggs ? 'is-full' : ''}`}
            onClick={() => setEggsOpen(true)}
            title="打开「拾遗」彩蛋图鉴（7 枚隐藏交互秘密）"
            data-cursor-label="EGGS"
          >
            <Sparkles size={12} />
            <span>
              拾遗 {foundCount}/{EGG_DEFS.length}
            </span>
          </button>
        </div>
      </header>

      {dreamLevel > 0 && (
        <div className="dream-alert-bar" role="status" aria-live="polite">
          <span>
            [DREAM LV.{dreamLevel} · {dream}%] {DREAM_LEVEL_TEXT[dreamLevel]}
          </span>
          <button
            type="button"
            onClick={() => setDream(0)}
            style={{
              border: '1px solid rgba(245,241,232,0.45)',
              background: 'rgba(18,14,11,0.28)',
              color: '#f5f1e8',
              padding: '2px 10px',
              fontSize: 10.5,
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)'
            }}
          >
            净化归零
          </button>
        </div>
      )}
    </>
  );
};

export const AtmosphereOverlays: React.FC = () => {
  const {
    dreamLevel,
    setDream,
    foundEggs,
    foundCount,
    eggsOpen,
    setEggsOpen,
    resetEggs,
    toastMessage,
    sandCanvasRef
  } = useDreamEggs();

  return (
    <>
      {/* SVG 滤镜库：砂岩浅浮雕 / 文字压纹 / 厚涂油画 */}
      <svg className="svg-defs-hidden" aria-hidden="true" focusable="false">
        <defs>
          <filter
            id="f-relief"
            x="-4%"
            y="-4%"
            width="108%"
            height="108%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="3"
              seed="11"
              result="n"
            />
            <feDiffuseLighting
              in="n"
              lightingColor="#f3e6d2"
              surfaceScale="1.6"
              diffuseConstant="1.15"
              result="l"
            >
              <feDistantLight azimuth="52" elevation="58" />
            </feDiffuseLighting>
            <feComposite in="l" in2="SourceAlpha" operator="in" result="lit" />
            <feBlend in="lit" in2="SourceGraphic" mode="multiply" />
          </filter>

          <filter
            id="f-emboss"
            x="-4%"
            y="-4%"
            width="108%"
            height="108%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="1.1"
              numOctaves="2"
              seed="5"
              result="n"
            />
            <feDiffuseLighting
              in="n"
              lightingColor="#ffffff"
              surfaceScale="2.2"
              diffuseConstant="1.1"
              result="l"
            >
              <feDistantLight azimuth="48" elevation="62" />
            </feDiffuseLighting>
            <feComposite in="l" in2="SourceAlpha" operator="in" result="lit" />
            <feMerge>
              <feMergeNode in="lit" />
            </feMerge>
          </filter>

          <filter
            id="f-oil"
            x="-6%"
            y="-6%"
            width="112%"
            height="112%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.02"
              numOctaves="3"
              seed="3"
              result="t"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="t"
              scale="20"
              xChannelSelector="R"
              yChannelSelector="G"
              result="d"
            />
            <feGaussianBlur in="d" stdDeviation="0.5" />
          </filter>
        </defs>
      </svg>

      {/* 全局纸张颗粒 & 梦质紫赭薄纱 & 落沙粒子画布 */}
      <div className="grain-layer" aria-hidden="true" />
      <div className="dream-veil" aria-hidden="true" />
      <canvas ref={sandCanvasRef} className="egg-sand-canvas" aria-hidden="true" />

      {/* 梦质化 100% 失控接管屏 */}
      {dreamLevel >= 3 && (
        <div className="dream-takeover" role="dialog" aria-modal="true" aria-label="彻底梦质化">
          <div className="dream-takeover-inner">
            <div className="dream-takeover-kicker">DREAMIFICATION // 100%</div>
            <h2>彻底梦质化</h2>
            <p>
              你的大脑已化作失控的相力反应堆。档案馆界面不再可靠，周边文本的逻辑链正被陌生梦相强行覆写。
            </p>
            <button
              type="button"
              className="dream-purify-btn"
              onClick={() => setDream(0)}
            >
              净化 · 回到清醒态
            </button>
            <div
              style={{
                marginTop: 14,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: 'rgba(239,234,224,0.52)'
              }}
            >
              也可以按 Esc 或 D 键立即退出
            </div>
          </div>
        </div>
      )}

      {/* 拾遗彩蛋图鉴抽屉 */}
      {eggsOpen && (
        <div className="drawer-backdrop" onClick={() => setEggsOpen(false)}>
          <aside
            className="entity-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="拾遗彩蛋图鉴"
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: 12,
                borderBottom: '2px solid var(--text-primary)'
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    color: 'var(--accent-signal)',
                    letterSpacing: '0.18em'
                  }}
                >
                  EASTER EGGS // 拾遗录
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    margin: '4px 0 0',
                    fontSize: 22,
                    fontWeight: 800
                  }}
                >
                  拾遗 · 彩蛋图鉴（{foundCount} / {EGG_DEFS.length}）
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setEggsOpen(false)}
                aria-label="关闭拾遗图鉴"
              >
                <X size={14} />
              </button>
            </div>

            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              {foundCount === EGG_DEFS.length
                ? '全部七枚拾遗已集齐。这片土地没有更多秘密了——至少现在没有。'
                : '档案馆中藏着 7 个源自《寻梦大地》世界观的小秘密：不打断阅读，随时可用 Esc 退出。'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {EGG_DEFS.map((egg, idx) => {
                const isFound = Boolean(foundEggs[egg.id]);
                return (
                  <div
                    key={egg.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '34px minmax(0, 1fr)',
                      gap: 10,
                      padding: '12px 0',
                      borderBottom: '1px solid var(--border-subtle)'
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: isFound ? 'var(--accent-signal)' : 'var(--text-muted)',
                        paddingTop: 2
                      }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: isFound ? 'var(--accent-signal)' : 'var(--text-muted)',
                          letterSpacing: isFound ? '0.02em' : '0.24em'
                        }}
                      >
                        {isFound ? egg.name : '？？？'}
                      </div>
                      <div
                        style={{
                          marginTop: 4,
                          fontSize: 12.5,
                          lineHeight: 1.68,
                          color: 'var(--text-secondary)'
                        }}
                      >
                        {isFound ? egg.desc : `线索：${egg.hint}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {foundCount > 0 && (
              <div style={{ marginTop: 'auto', paddingTop: 12 }}>
                <button type="button" className="btn btn-sm" onClick={resetEggs}>
                  <RotateCcw size={12} /> 重置拾遗记录
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* 全局 Toast 浮条 */}
      {toastMessage && (
        <div className="somni-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </>
  );
};
