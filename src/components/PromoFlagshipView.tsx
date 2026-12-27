import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Copy,
  Gamepad2,
  Sparkles,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { ArchiveDataset, QuickEntityRef, ViewId } from '../types/world';
import { PROJECT_META } from '../data/projectMeta';
import { ImpastoFrame } from './ImpastoFrame';
import { OblateGlobeView } from './OblateGlobeView';
import { PhaseFoldCanvas } from './PhaseFoldCanvas';
import { YoushaOrbitCanvas } from './YoushaOrbitCanvas';
import { AroExchangeTicker } from './AroExchangeTicker';
import { useDreamEggs } from './DreamEggsContext';

interface PromoFlagshipViewProps {
  dataset: ArchiveDataset;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenReader: (chapterIndex?: number) => void;
  onEnterArchive: (view?: ViewId, entity?: QuickEntityRef) => void;
}

interface FeaturedCastItem {
  id: string;
  no: string;
  name: string;
  en: string;
  role: string;
  tag: string;
  verdict: string;
  motif: string;
}

const FEATURED_CAST: FeaturedCastItem[] = [
  {
    id: 'char-linxi',
    no: '01',
    name: '林希',
    en: 'LINXI · VAR-000',
    role: '偏远北林区走出的“世界”梦相持有者',
    tag: '相术：幽幕 / 内内规则',
    verdict: '用木片幻化二银五铜的市井少年，最终以一介凡心在旧规则之内编译出自由度更高的世界定理。',
    motif: '玄钢长剑 · 木片银币'
  },
  {
    id: 'char-xiaoyun',
    no: '02',
    name: '肖芸',
    en: 'XIAOYUN · PORTA-VII',
    role: '强融《永相录》第七位“远构之门”的空间少女',
    tag: '多元梦相 · 远构之门',
    verdict: '从救济所灰白童年一路走来，孤身跃入半碎之门夺取空间权柄，手握镂空旋转三角之剑。',
    motif: '银发海蓝缕 · 冰晶镂空剑'
  },
  {
    id: 'char-ang',
    no: '03',
    name: '昂繁宿',
    en: 'ANG FANSU · SCH-001',
    role: '学院城实际执掌者 · 昂大学创办人',
    tag: '长生人种 · 恒相守夜人',
    verdict: '平日顶着年轻面孔打牌出老千坑徒弟，却在 1368 年秋雁惨案档案上用红笔批下“风已经起了”。',
    motif: '昂大学印信 · 百年文明之辩'
  },
  {
    id: 'char-dongshanbai',
    no: '04',
    name: '东山白',
    en: 'SHIRO · MONOCHROME ARROW',
    role: '暗墟新暗族万年难遇的双血共生异数',
    tag: '天使双翼背纹 × 灰黑暗血',
    verdict: '明媚自由的外壳下封着死寂冰湖，背负亡姐遗弓流亡诸地，一箭划出二维平面黑白分割线。',
    motif: '亡姐遗弓 · 黑白分割之箭'
  },
  {
    id: 'char-anna',
    no: '05',
    name: '安娜 ca003',
    en: 'KODA ANNA · NUCLEAR-HEART',
    role: '从相力压缩逆推核子物理的机械飞升先驱',
    tag: '零排异 · 核聚变约束装甲',
    verdict: '打破唯相论百年嘲讽，以冷钛机械身躯与人工核聚变光焰证明纯粹凡人理性同样可撼动恒相。',
    motif: '三代冷钛义体 · 核能约束环'
  },
  {
    id: 'char-adeline',
    no: '06',
    name: '爱德琳',
    en: 'ADELINE · ASTRO-001',
    role: '人类历史上第一位垂直冲破穹顶天窗的逐星者',
    tag: '远视主义孤独者 · 下落不明',
    verdict: '在无人欢呼的黎明独自点燃核推火箭刺向天顶净空，成为凡人献给浩瀚宇宙最浪漫的一封情书。',
    motif: '核推航天舱 · 穹顶天窗'
  }
];

const SCRIPT_SPECIMENS = [
  {
    polity: '中央王国',
    name: '辉纹字 · 金相墨',
    detail: '百余单结构会意文字，笔画蕴含相力流向；北境缄默方言称相力为「烬」，东南海疆以「船」暗喻逃离命运。'
  },
  {
    polity: '戒律空庭',
    name: '圣律语 · 云相墨水',
    detail: '严守「神—人—物」等级语序；32 符冰凌文字刻于冰石板，典籍经高空云相墨水书写，唯在月光下浮现隐文。'
  },
  {
    polity: '学院城',
    name: '理言 · 万识码',
    detail: '脱胎于数理术语（熵变、弦跃），刻意剥除一切情感修饰；万识码兼容全息投影与机械指令。'
  },
  {
    polity: '回归线',
    name: '坍缩文（13 符）',
    detail: '十三枚基础符文随组词呈宇宙爆炸般向外辐射变形，直观映射教团「轮回坍缩与重塑」之秘义。'
  },
  {
    polity: '生朝漠',
    name: '灼沙文 · 楔形象形',
    detail: '卡泰与新城两大语系交错，傩相城 28 字母圆润灼沙文与灿金地潮音楔形文在数千城邦间流转。'
  }
];

export const PromoFlagshipView: React.FC<PromoFlagshipViewProps> = ({
  dataset,
  soundOn,
  onToggleSound,
  onOpenReader,
  onEnterArchive
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const { dream, dreamLevel, setDream, foundCount, setEggsOpen } = useDreamEggs();

  const [tone, setTone] = useState<'dark' | 'paper' | 'deep'>('dark');
  const [activeAct, setActiveAct] = useState<string>('act-hero');
  const [scrollPct, setScrollPct] = useState(0);
  const [atHeroTop, setAtHeroTop] = useState(true);
  const [copiedPitch, setCopiedPitch] = useState(false);

  const baseUrl = import.meta.env.BASE_URL;

  // 滚动色调流（暗夜 → 暖纸 → 终幕深墨） + 章节入场显影
  useEffect(() => {
    const rootEl = shellRef.current;
    if (!rootEl) return;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
          }
        }
      },
      { root: rootEl, threshold: 0.1 }
    );

    rootEl.querySelectorAll('.flagship-reveal').forEach((el) => revealObserver.observe(el));

    const actObserver = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            const target = en.target as HTMLElement;
            const actTone = (target.dataset.tone as 'dark' | 'paper' | 'deep') || 'dark';
            setTone(actTone);
            if (target.id) setActiveAct(target.id);
          }
        }
      },
      { root: rootEl, rootMargin: '-32% 0px -48% 0px', threshold: 0.02 }
    );

    rootEl.querySelectorAll('[data-tone]').forEach((el) => actObserver.observe(el));

    return () => {
      revealObserver.disconnect();
      actObserver.disconnect();
    };
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    setScrollPct(Math.min(100, (el.scrollTop / max) * 100));
    setAtHeroTop(el.scrollTop < window.innerHeight * 0.55);
  };

  const scrollToAct = (id: string) => {
    const target = shellRef.current?.querySelector(`#${id}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const copyOfficialPitch = () => {
    const snippet = PROJECT_META.promoSnippets[1]?.text ?? PROJECT_META.heroQuote;
    navigator.clipboard?.writeText(snippet);
    setCopiedPitch(true);
    window.setTimeout(() => setCopiedPitch(false), 2000);
  };

  return (
    <div
      ref={shellRef}
      className="flagship-shell"
      data-act-tone={tone}
      onScroll={handleScroll}
    >
      {/* 极简悬浮顶栏（无侧边栏、无开发控制台） */}
      <header className={`flagship-topbar ${atHeroTop ? 'is-hero-top' : ''}`}>
        <button
          type="button"
          className="flagship-brand"
          onClick={() => scrollToAct('act-hero')}
        >
          <span className="flagship-brand-zh">寻梦大地</span>
          <span className="flagship-brand-en">SOMNITERRA</span>
        </button>

        <nav className="flagship-anchors" aria-label="展厅幕次导航">
          {[
            ['act-world', '世界奇观'],
            ['act-laws', '法则手感'],
            ['act-cast', '众生画廊'],
            ['act-works', '小说 × 游戏']
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`flagship-anchor ${activeAct === id ? 'is-active' : ''}`}
              onClick={() => scrollToAct(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flagship-topbar-actions">
          <button
            type="button"
            className="flagship-nav-btn"
            onClick={onToggleSound}
            title="开启或关闭程序化荒漠风声与黄铜刻度微声景"
            data-cursor-label="SOUND"
          >
            {soundOn ? <span className="sound-pulse-dot" /> : null}
            {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>{soundOn ? '声景' : '静音'}</span>
          </button>

          <button
            type="button"
            className="flagship-nav-btn"
            data-cursor-label="READ"
            onClick={() => onOpenReader(0)}
          >
            <BookOpen size={13} /> 试读首章
          </button>

          <button
            type="button"
            className="flagship-nav-btn flagship-nav-btn--solid"
            data-magnetic="true"
            data-cursor-label="ARCHIVE"
            onClick={() => onEnterArchive('overview')}
          >
            <Compass size={13} /> 推开档案馆
          </button>
        </div>

        <div className="flagship-scroll-line" style={{ width: `${scrollPct}%` }} />
      </header>

      <div className="flagship-stage-inner">
        {/* ================================================================
            ACT 00：100svh 电影级巨幕序章（纯净情绪钩子 + 厚涂油画光标透镜）
            ================================================================ */}
        <section id="act-hero" className="flagship-hero" data-tone="dark">
          <div className="flagship-hero-art">
            <ImpastoFrame
              src={`${baseUrl}art/hero-desert.webp`}
              alt="生朝漠厚涂油画：黄沙、红霞与移动圣城"
              defaultMode="oil"
              showModeBar={false}
              seed={17}
              density={0.82}
              interactiveLens={true}
            />
          </div>
          <div className="flagship-hero-veil" aria-hidden="true" />

          <div className="flagship-hero-content">
            <div>
              <div className="flagship-hero-kicker">
                ORIGINAL DUAL-MEDIUM UNIVERSE · NOVEL × INDIE GAME
              </div>
              <h1 className="flagship-hero-title">寻梦大地</h1>
              <div className="flagship-hero-stroke">SOMNITERRA · 生朝漠</div>
            </div>

            <div className="flagship-hero-vertical" aria-hidden="true">
              残壳世界蛋 · 群像奇幻史诗 · 荒漠沙盒独立游戏
            </div>
          </div>

          <div className="flagship-hero-bottom">
            <p className="flagship-hook-line">
              旧日超凡正在锈蚀，内燃浓烟升起于荒原。当梦境化作吞噬理智的能源，在头顶裂开天窗的残壳世界蛋之下——你选择以钢铁铸就新秩序，还是以自由之梦重写规则？
            </p>

            <div className="flagship-cta-row">
              <button
                type="button"
                className="flagship-cta-primary"
                data-magnetic="true"
                data-cursor-label="ENTER"
                onClick={() => scrollToAct('act-world')}
              >
                坠入此界 <ArrowDown size={15} />
              </button>
              <button
                type="button"
                className="flagship-cta-ghost"
                data-magnetic="true"
                data-cursor-label="CH.001"
                onClick={() => onOpenReader(0)}
              >
                <BookOpen size={15} /> 试读第 001 章
              </button>
            </div>

            <div className="flagship-scroll-cue" aria-hidden="true">
              <span>SCROLL</span>
              <i />
            </div>
          </div>
        </section>

        {/* ================================================================
            ACT 01：宇宙奇观——残壳世界蛋 3D 可旋转舆图（直接作为第一幕主角）
            ================================================================ */}
        <section id="act-world" className="flagship-act" data-tone="dark">
          <div className="act-header-grid flagship-reveal">
            <div className="act-vertical-tag">第壹幕 · 残壳天窗</div>
            <div>
              <div className="act-plate-code">
                PLATE I // OBLATE WORLD-EGG · ERNID PROJECTION 1170
              </div>
              <h2 className="act-title">头顶升空浊海，脚下永夜暗域</h2>
              <p className="act-lead">
                这并非寻常星球，而是一枚顶部破开天窗的巨型「残壳世界蛋」。拖拽下方扁球体，亲自翻转至永恒晦暗的大地背面「往日城」，或开启大圆测距——测算一支驼队穿越生朝漠要消耗多少升净水与口粮。
              </p>
            </div>
            <button
              type="button"
              className="flagship-nav-btn"
              data-cursor-label="4 MAPS"
              onClick={() => onEnterArchive('maps')}
            >
              展开 4 层平面地图 <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="flagship-reveal">
            <OblateGlobeView
              onOpenFlatMap={() => onEnterArchive('maps')}
              onSelectEntity={(ref) => onEnterArchive('lore', ref)}
            />
          </div>
        </section>

        {/* ================================================================
            ACT 02：法则手感——亲手折叠相力键 × 试探梦质化失真
            ================================================================ */}
        <section id="act-laws" className="flagship-act" data-tone="dark">
          <div className="act-header-grid flagship-reveal">
            <div className="act-vertical-tag">第贰幕 · 梦相代价</div>
            <div>
              <div className="act-plate-code">
                PLATE II // PHASE FOLDING &amp; DREAMIFICATION
              </div>
              <h2 className="act-title">相力如蛋白折叠，而梦会反噬大脑</h2>
              <p className="act-lead">
                弥散于荒原的无序相在梯度下盘旋咬合成有序梦相；然而过度催动会令大脑不可逆相力化——试着按住左侧画布折叠相力键，或向右拖动「梦质试探」，亲眼观察界面如何滑向不可靠。
              </p>
            </div>
          </div>

          <div className="flagship-laws-grid flagship-reveal">
            <PhaseFoldCanvas />

            <div className="dream-probe-card plate-marks">
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.2em',
                    color: '#c4a6f2',
                    marginBottom: 8
                  }}
                >
                  PERCEPTUAL EXPERIMENT // 梦质化现场试探
                </div>
                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 22,
                    fontWeight: 900,
                    margin: '0 0 10px'
                  }}
                >
                  当前感知失真度：{dream}%
                </h3>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.82, color: 'var(--fl-ink-2)' }}>
                  超过 31% 进入异感态，隐藏墙壁与残页低语开始显形；超过 71% 步入坠梦临界，标题发生赭青色散；拉满 100% 触发失控接管（按 Esc 或点净化随时脱出）。
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={dream}
                  onChange={(e) => setDream(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#d9793f', cursor: 'ew-resize' }}
                  aria-label="梦质试探滑杆"
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {[
                    [0, '清醒 0%'],
                    [48, '异感 48%'],
                    [82, '临界 82%'],
                    [100, '失控 100%']
                  ].map(([val, lbl]) => (
                    <button
                      key={lbl}
                      type="button"
                      className="flagship-nav-btn"
                      style={{
                        justifyContent: 'center',
                        borderColor:
                          dream === val ? 'var(--fl-accent)' : 'rgba(243,236,221,0.22)',
                        color: dream === val ? 'var(--fl-accent)' : undefined
                      }}
                      onClick={() => setDream(Number(val))}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderLeft: '2px solid #9b6fd0',
                  background: 'rgba(107,63,160,0.14)',
                  fontSize: 12.2,
                  lineHeight: 1.72,
                  color: dreamLevel >= 1 ? '#efe6ff' : 'var(--fl-mute)'
                }}
              >
                {dreamLevel >= 2
                  ? '【临界回响】「别在梦质读数超过 90% 时背诵五相口诀——你记起的那一段，未必属于你自己的人生。」'
                  : dreamLevel === 1
                  ? '【异感低语】「生朝漠红沙下埋着半截白色石门，缝隙里渗出的不是水，而是倒流的相力回响。」'
                  : '（清醒态下此栏保持静默；拖动上方滑杆至 31% 以上以窥见隐藏回响。）'}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            ACT 03：众生画廊——背景丝滑翻开暖羊皮纸本（#EFEAE0），横移错落群像长卷
            ================================================================ */}
        <section id="act-cast" className="flagship-act" data-tone="paper">
          <div className="act-header-grid flagship-reveal">
            <div className="act-vertical-tag">第叁幕 · 众生画廊</div>
            <div>
              <div className="act-plate-code">
                PLATE III // SELECTED PERSONAE · SIX FRACTURED SOULS
              </div>
              <h2 className="act-title">没有非黑即白的工具人，只有各自的执念</h2>
              <p className="act-lead">
                从偏远平原的市井少年，到背负双血遗弓的暗墟流亡者，再到逆推核子物理的机械飞升先驱与独闯天窗的太空孤独者。横向滑动长卷，点选任意人物直抵四卷全息关系星图。
              </p>
            </div>
            <button
              type="button"
              className="flagship-nav-btn flagship-nav-btn--solid"
              data-magnetic="true"
              data-cursor-label="61 NODES"
              onClick={() => onEnterArchive('characters')}
            >
              探索全部 {dataset.characters.length} 位群像 <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="flagship-gallery-rail flagship-reveal">
            {FEATURED_CAST.map((c) => (
              <button
                key={c.id}
                type="button"
                className="flagship-char-card plate-marks"
                data-cursor-label="PROFILE"
                onClick={() => onEnterArchive('characters', { kind: 'character', id: c.id })}
              >
                <span className="flagship-char-no">{c.no}</span>

                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 10,
                      letterSpacing: '0.18em',
                      color: 'var(--fl-accent)',
                      marginBottom: 8
                    }}
                  >
                    {c.en}
                  </div>
                  <h3 className="flagship-char-name">{c.name}</h3>
                  <div style={{ fontSize: 12.5, color: 'var(--fl-mute)', marginTop: 6 }}>
                    {c.role}
                  </div>
                </div>

                <p className="flagship-char-verdict">{c.verdict}</p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 12,
                    borderTop: '1px solid var(--fl-rule)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    color: 'var(--fl-mute)'
                  }}
                >
                  <span>{c.motif}</span>
                  <span style={{ color: 'var(--fl-accent)', fontWeight: 700 }}>查看脉络 →</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ================================================================
            ACT 04：双栖裂变——长篇小说试读摘页 × 《生朝漠》游沙城/阿罗城实时沙盘
            ================================================================ */}
        <section id="act-works" className="flagship-act" data-tone="paper">
          <div className="act-header-grid flagship-reveal">
            <div className="act-vertical-tag">第肆幕 · 双栖宇宙</div>
            <div>
              <div className="act-plate-code">
                PLATE IV // TRANSMEDIA · LONG-FORM NOVEL × DESERT SANDBOX GAME
              </div>
              <h2 className="act-title">一部长篇群像史诗，与一款荒漠沙盒独立游戏</h2>
              <p className="act-lead">
                两条并行却深度互文的叙事线：在长篇小说里从新历 1424 年北林区见证整个大陆的崩解与重构；在独立游戏《生朝漠》里踏入相力枯竭、火药横行的法外荒漠，于巨兽城邦与金融赌局间杀出血路。
              </p>
            </div>
          </div>

          <div className="flagship-dual-grid flagship-reveal">
            {/* 左：长篇小说《寻梦大地》精美摘页 + 直读入口 */}
            <article className="flagship-novel-slab plate-marks">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    letterSpacing: '0.2em',
                    color: 'var(--fl-accent)',
                    fontWeight: 700
                  }}
                >
                  MEDIUM 01 // 长篇群像奇幻小说
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--fl-mute)' }}>
                  新历 1424 年 · 开篇五章开放试读
                </span>
              </div>

              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 32,
                  fontWeight: 900,
                  margin: 0,
                  letterSpacing: '-0.025em'
                }}
              >
                《寻梦大地》
              </h3>

              <blockquote className="flagship-poem-excerpt">
                “炊唱芦花歌，阡陌一尾河。<br />
                满穗万粒紫，天上星孕何？”
                <div style={{ marginTop: 8, fontSize: 11.5, color: 'var(--fl-mute)', fontFamily: 'var(--font-mono)' }}>
                  —— 摘自《寻梦大地》第 002 章 · 北林区北郊夜行
                </div>
              </blockquote>

              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.9, color: 'var(--fl-ink-2)' }}>
                去数值化的沉郁史诗与鲜活群像交织：没有系统面板，只有燃煤车黑烟里的偏远小城、老医生案头的岩檀香、骤然撕裂夜空的远构之门，以及远方学院城那艘格格不入的流光隧空船。
              </p>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 8 }}>
                <button
                  type="button"
                  className="flagship-cta-primary"
                  data-magnetic="true"
                  data-cursor-label="READ 001"
                  onClick={() => onOpenReader(0)}
                >
                  <BookOpen size={15} /> 进入 001–005 章沉浸试读剧场
                </button>
                <button
                  type="button"
                  className="flagship-nav-btn"
                  style={{ height: 46, padding: '0 18px' }}
                  onClick={() => onEnterArchive('lore', { kind: 'lore', id: 'lore-novel-structure' })}
                >
                  小说全境脉络 <ArrowUpRight size={13} />
                </button>
              </div>
            </article>

            {/* 右：独立游戏《寻梦大地：生朝漠》实时互动切片 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    letterSpacing: '0.2em',
                    color: 'var(--fl-accent)',
                    fontWeight: 700
                  }}
                >
                  <Gamepad2 size={13} /> MEDIUM 02 // 2D 策略探索 × 类跑团独立游戏
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--fl-mute)' }}>
                  生朝漠 · 实时世界切片
                </span>
              </div>

              <YoushaOrbitCanvas />
              <AroExchangeTicker />
            </div>
          </div>
        </section>

        {/* ================================================================
            ACT 05：砂岩拓片与失落语系（古典博物馆图版展墙）
            ================================================================ */}
        <section id="act-plates" className="flagship-act" data-tone="paper">
          <div className="act-header-grid flagship-reveal">
            <div className="act-vertical-tag">第伍幕 · 铭文拓片</div>
            <div>
              <div className="act-plate-code">
                PLATE V // RELIEF FRAGMENT &amp; FIVE SCRIPTS OF THE CONTINENT
              </div>
              <h2 className="act-title">刻在砂岩与冰板上的五种文明呼吸</h2>
              <p className="act-lead">
                用光标滑过左侧砂岩浅浮雕，在「油画透镜 / 砂岩浮雕 / 原画」三态间切换；右侧则是横跨主大陆与法外荒漠的五种文字与密语拓本。
              </p>
            </div>
          </div>

          <div className="flagship-artifact-grid flagship-reveal">
            <div
              className="plate-marks"
              style={{ minHeight: 380, border: '1px solid var(--fl-rule-strong)' }}
            >
              <ImpastoFrame
                src={`${baseUrl}art/relief-sandstone.webp`}
                alt="砂岩浅浮雕：几何裂面、穹顶天窗与荒漠根系"
                defaultMode="oil"
                showModeBar={true}
                seed={29}
                density={0.88}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  letterSpacing: '0.2em',
                  color: 'var(--fl-mute)',
                  paddingBottom: 10,
                  borderBottom: '2px solid var(--fl-ink)'
                }}
              >
                EXHIBITION PLACARD // 大陆五语拓片摘录
              </div>
              {SCRIPT_SPECIMENS.map((sp) => (
                <div key={sp.polity} className="script-specimen-row">
                  <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--fl-accent)' }}>
                    {sp.polity}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{sp.name}</div>
                    <div style={{ fontSize: 12.6, lineHeight: 1.72, color: 'var(--fl-ink-2)' }}>
                      {sp.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            ACT 06：终幕纪念碑与三大转化通道（回归深焦土暗夜）
            ================================================================ */}
        <section id="act-finale" className="flagship-finale" data-tone="deep">
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              letterSpacing: '0.28em',
              color: '#d8a544',
              textTransform: 'uppercase'
            }}
          >
            FINALE // SOMNITERRA UNIVERSE
          </div>

          <h2 className="finale-quote">“宇宙很大，但绝不会无趣。”</h2>

          <p
            style={{
              maxWidth: '50ch',
              margin: '0 auto',
              fontSize: 14.5,
              lineHeight: 1.88,
              color: 'rgba(243,236,221,0.72)'
            }}
          >
            无论你想读一部慢热沉郁的群像长篇，在荒漠乱世打一局高自由度策略博弈，还是亲手翻阅 61 位人物与 4 层沙盘构成的庞大档案——请从这里选择你的入口。
          </p>

          <div className="finale-portals">
            <div className="finale-portal-card">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.18em', color: '#d8a544' }}>
                  PORTAL 01 // NOVEL
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '10px 0 8px' }}>
                  沉浸直读开篇五章
                </h3>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.75, color: 'rgba(243,236,221,0.7)' }}>
                  带古籍页边批注的暖纸单栏阅读剧场，从北林区绿漆铁门一路读至远构之门与昂繁宿现身。
                </p>
              </div>
              <button
                type="button"
                className="flagship-cta-ghost"
                data-magnetic="true"
                onClick={() => onOpenReader(0)}
              >
                <BookOpen size={14} /> 翻开第 001 章 →
              </button>
            </div>

            <div className="finale-portal-card">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.18em', color: '#4f9aa8' }}>
                  PORTAL 02 // GAME &amp; DISPATCH
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '10px 0 8px' }}>
                  关注《生朝漠》开发动态
                </h3>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.75, color: 'rgba(243,236,221,0.7)' }}>
                  独立游戏垂直切片持续打磨中（Steam 商店 / B 站 / 小红书官方频道筹备开放）。可一键复制官方简介分享给同好。
                </p>
              </div>
              <button
                type="button"
                className="flagship-cta-ghost"
                onClick={copyOfficialPitch}
              >
                {copiedPitch ? <Check size={14} /> : <Copy size={14} />}
                {copiedPitch ? '已复制官方安利文案' : '复制《寻梦大地》安利卡片'}
              </button>
            </div>

            <div className="finale-portal-card finale-portal-card--archive">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.18em', color: '#d9793f' }}>
                  PORTAL 03 // DEEP ARCHIVE
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '10px 0 8px' }}>
                  推开完整世界档案馆
                </h3>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.75, color: 'rgba(243,236,221,0.78)' }}>
                  深入检索 {dataset.loreEntries.length} 篇专题卷宗、{dataset.characters.length} 位人物交互关系星图、模块化世界观与 4 层 2D 可缩放地图。
                </p>
              </div>
              <button
                type="button"
                className="flagship-cta-primary"
                data-magnetic="true"
                data-cursor-label="OPEN"
                onClick={() => onEnterArchive('overview')}
              >
                <Compass size={14} /> ENTER THE ARCHIVE →
              </button>
            </div>
          </div>

          <footer
            style={{
              marginTop: 64,
              paddingTop: 22,
              borderTop: '1px solid rgba(243,236,221,0.14)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'rgba(243,236,221,0.52)'
            }}
          >
            <span>SOMNITERRA // 寻梦大地原创双栖幻想宇宙</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="flagship-nav-btn"
                onClick={() => setEggsOpen(true)}
                title="查看藏在站内的 7 枚互动彩蛋"
              >
                <Sparkles size={12} /> 拾遗 {foundCount} / 7
              </button>
              <button
                type="button"
                className="flagship-nav-btn"
                onClick={() => scrollToAct('act-hero')}
              >
                回到序幕 ↑
              </button>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
};
