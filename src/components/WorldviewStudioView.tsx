import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  Check,
  Clock,
  Copy,
  Dices,
  Edit3,
  Flame,
  Gamepad2,
  Globe2,
  Languages,
  Layers,
  Lock,
  MapPin,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2
} from 'lucide-react';
import type {
  ArchiveDataset,
  CustomWorldModule,
  Faction,
  PlaceNameEntry,
  QuickEntityRef,
  TimelineEvent
} from '../types/world';
import {
  BRAIN_RULES,
  FUSION_SCHOOLS,
  GAME_FEATURES,
  PHASE_TIERS,
  TECH_COMPARISONS
} from '../data/worldviewModules';
import {
  EOSARA_NAMING_POOLS,
  LANGUAGE_SYSTEMS_DRAFT,
  PLACE_NAME_DICTIONARY
} from '../data/namingData';
import { PROJECT_META } from '../data/projectMeta';
import { IS_PUBLIC_SITE, IS_STUDIO_SITE } from '../config/siteMode';
import { STUDIO_BACK_CARDS } from '../config/studioSecretData';
import { StudioInlineHint } from './studio/StudioInlineHint';
import { useDreamEggs } from './DreamEggsContext';
import { PhaseFoldCanvas } from './PhaseFoldCanvas';
import { YoushaOrbitCanvas } from './YoushaOrbitCanvas';
import { AroExchangeTicker } from './AroExchangeTicker';

export type WorldTab =
  | 'cosmology'
  | 'power'
  | 'factions'
  | 'timeline'
  | 'naming'
  | 'game'
  | 'modules';

interface WorldviewStudioViewProps {
  dataset: ArchiveDataset;
  creatorMode: boolean;
  onSelectEntity: (ref: QuickEntityRef) => void;
  requestedTab?: { tab: WorldTab; nonce: number } | null;
  onAddTimelineEvent: (ev: TimelineEvent) => void;
  onUpdateTimelineEvent?: (ev: TimelineEvent) => void;
  onDeleteTimelineEvent?: (evId: string) => void;
  onAddCustomModule: (mod: CustomWorldModule) => void;
  onUpdateCustomModule?: (mod: CustomWorldModule) => void;
  onDeleteCustomModule: (id: string) => void;
  studioSpotlight?: string | null;
  onOpenStudioGuide?: (workflowId: string) => void;
}

const CANON_ANGEL_PATTERN = /天使|戒律空庭|惩戒院|Curia\s*Disciplinae/i;

function parseListTags(raw: string, fallback: string[] = []): string[] {
  const list = raw
    .split(/[,，、\s]+/)
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean);
  return list.length > 0 ? Array.from(new Set(list)) : fallback;
}

export const WorldviewStudioView: React.FC<WorldviewStudioViewProps> = ({
  dataset,
  creatorMode,
  onSelectEntity,
  requestedTab,
  onAddTimelineEvent,
  onUpdateTimelineEvent,
  onDeleteTimelineEvent,
  onAddCustomModule,
  onUpdateCustomModule,
  onDeleteCustomModule,
  studioSpotlight,
  onOpenStudioGuide
}) => {
  const [activeTab, setActiveTab] = useState<WorldTab>('cosmology');
  const [eggSide, setEggSide] = useState<'front' | 'back'>('front');
  const [activePhaseRank, setActivePhaseRank] = useState(2);
  const { reportPhaseTickClick, jitterPhaseRank } = useDreamEggs();
  const [factionFilter, setFactionFilter] = useState<Faction['orientation'] | 'all'>('all');
  const [timelineScope, setTimelineScope] = useState<'all' | 'world' | 'novel' | 'game'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 译名词典与生朝漠随机造名状态
  const [placeFilter, setPlaceFilter] = useState<PlaceNameEntry['regionGroup'] | 'all'>('all');
  const [placeSearch, setPlaceSearch] = useState('');
  const [generatedNames, setGeneratedNames] = useState<
    Array<{ track: string; name: string; sub: string }>
  >([
    { track: '体系乙 · 汉风复姓', name: '墨羽·温斯顿', sub: 'Moyu Winston · 墨城地下黑金掮客' },
    { track: '体系乙 · 和风复姓', name: '月见·夏洛特', sub: 'Tsukimi Charlotte · 西北大商会女执事' },
    { track: '体系甲 · 古生朝遗民', name: '阿罗的 塞赫美', sub: 'Sekhmet · 武装清算队队长' }
  ]);

  // 新增 & 编辑编年史表单
  const [showAddTimeline, setShowAddTimeline] = useState(false);
  const [tlEra, setTlEra] = useState('新历纪元');
  const [tlYear, setTlYear] = useState('');
  const [tlTitle, setTlTitle] = useState('');
  const [tlScope, setTlScope] = useState<'world' | 'novel' | 'game'>('world');
  const [tlTags, setTlTags] = useState('');
  const [tlCreatorSecret, setTlCreatorSecret] = useState(false);
  const [tlSummary, setTlSummary] = useState('');

  const [editingTlId, setEditingTlId] = useState<string | null>(null);
  const [editTlEra, setEditTlEra] = useState('');
  const [editTlYear, setEditTlYear] = useState('');
  const [editTlTitle, setEditTlTitle] = useState('');
  const [editTlScope, setEditTlScope] = useState<'world' | 'novel' | 'game'>('world');
  const [editTlTags, setEditTlTags] = useState('');
  const [editTlSecret, setEditTlSecret] = useState(false);
  const [editTlSummary, setEditTlSummary] = useState('');
  const [confirmDeleteTlId, setConfirmDeleteTlId] = useState<string | null>(null);

  // 新增 & 编辑自定义世界观模块表单
  const [showAddModule, setShowAddModule] = useState(false);
  const [modTitle, setModTitle] = useState('');
  const [modCategory, setModCategory] = useState('自定义设定模块');
  const [modSummary, setModSummary] = useState('');
  const [modBullets, setModBullets] = useState('');
  const [modColor, setModColor] = useState('#4CC3C8');
  const [modCreatorSecret, setModCreatorSecret] = useState(false);

  const [editingModId, setEditingModId] = useState<string | null>(null);
  const [editModTitle, setEditModTitle] = useState('');
  const [editModCategory, setEditModCategory] = useState('');
  const [editModSummary, setEditModSummary] = useState('');
  const [editModBullets, setEditModBullets] = useState('');
  const [editModColor, setEditModColor] = useState('#4CC3C8');
  const [editModSecret, setEditModSecret] = useState(false);
  const [confirmDeleteModId, setConfirmDeleteModId] = useState<string | null>(null);

  useEffect(() => {
    if (requestedTab?.tab) {
      setActiveTab(requestedTab.tab);
    }
  }, [requestedTab?.nonce, requestedTab?.tab]);

  useEffect(() => {
    if (!studioSpotlight) return;
    if (studioSpotlight !== 'timeline-add' && studioSpotlight !== 'module-add') return;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(
        `[data-studio-target="${studioSpotlight}"]`
      ) as HTMLElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [studioSpotlight, activeTab]);

  const activePhase = PHASE_TIERS.find((p) => p.rank === activePhaseRank) ?? PHASE_TIERS[0];

  const filteredFactions = dataset.factions.filter(
    (f) => factionFilter === 'all' || f.orientation === factionFilter
  );

  const filteredTimeline = dataset.timeline.filter(
    (e) => timelineScope === 'all' || e.scope === timelineScope
  );

  const filteredPlaces = useMemo(() => {
    const q = placeSearch.trim().toLowerCase();
    return PLACE_NAME_DICTIONARY.filter((item) => {
      if (placeFilter !== 'all' && item.regionGroup !== placeFilter) return false;
      if (!q) return true;
      return `${item.zhName} ${item.englishGloss} ${item.westernProper} ${item.etymology}`
        .toLowerCase()
        .includes(q);
    });
  }, [placeFilter, placeSearch]);

  const rollEosaraNames = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const results: Array<{ track: string; name: string; sub: string }> = [];

    // 生成 2 个体系甲（希腊/埃及风）
    const mA = pick(EOSARA_NAMING_POOLS.systemA.male);
    const fA = pick(EOSARA_NAMING_POOLS.systemA.female);
    const orig1 = pick(EOSARA_NAMING_POOLS.systemA.origins);
    const orig2 = pick(EOSARA_NAMING_POOLS.systemA.origins);
    results.push({
      track: '体系甲 · 古生朝遗民（男）',
      name: `${orig1}${mA.zh}`,
      sub: `${mA.en} · 适配：${mA.role}`
    });
    results.push({
      track: '体系甲 · 古生朝遗民（女）',
      name: `${orig2}${fA.zh}`,
      sub: `${fA.en} · 适配：${fA.role}`
    });

    // 生成 4 个体系乙（汉/和复姓 + 英伦短名）
    for (let i = 0; i < 4; i++) {
      const isHan = i % 2 === 0;
      const isMale = i < 2;
      const surname = isHan
        ? pick(EOSARA_NAMING_POOLS.systemB.surnamesHan)
        : pick(EOSARA_NAMING_POOLS.systemB.surnamesWa);
      const given = isMale
        ? pick(EOSARA_NAMING_POOLS.systemB.givenMale)
        : pick(EOSARA_NAMING_POOLS.systemB.givenFemale);
      results.push({
        track: `体系乙 · ${isHan ? '汉风复姓' : '和风复姓'}（${isMale ? '男' : '女'}）`,
        name: `${surname}·${given}`,
        sub: '流亡世家 / 西北商贸新贵 / 港城工程师适配'
      });
    }

    setGeneratedNames(results);
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCreateTimeline = (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE || !tlTitle.trim()) return;
    onAddTimelineEvent({
      id: `tl-custom-${Date.now()}`,
      era: tlEra.trim() || '自定义纪元',
      yearLabel: tlYear.trim() || '新历待定年',
      title: tlTitle.trim(),
      scope: tlScope,
      summary: tlSummary.trim() || '待补全历史细节。',
      tags: parseListTags(tlTags, ['新增事件']),
      creatorSecret: tlCreatorSecret || undefined
    });
    setTlYear('');
    setTlTitle('');
    setTlTags('');
    setTlCreatorSecret(false);
    setTlSummary('');
    setShowAddTimeline(false);
  };

  const startEditTimeline = (ev: TimelineEvent) => {
    if (IS_PUBLIC_SITE) return;
    setEditingTlId(ev.id);
    setEditTlEra(ev.era);
    setEditTlYear(ev.yearLabel);
    setEditTlTitle(ev.title);
    setEditTlScope(ev.scope);
    setEditTlTags(ev.tags.join(', '));
    setEditTlSecret(Boolean(ev.creatorSecret));
    setEditTlSummary(ev.summary);
    setConfirmDeleteTlId(null);
  };

  const submitEditTimeline = (e: React.FormEvent, ev: TimelineEvent) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE || !onUpdateTimelineEvent || !editTlTitle.trim()) return;
    onUpdateTimelineEvent({
      ...ev,
      era: editTlEra.trim() || ev.era,
      yearLabel: editTlYear.trim() || ev.yearLabel,
      title: editTlTitle.trim(),
      scope: editTlScope,
      summary: editTlSummary.trim() || ev.summary,
      tags: parseListTags(editTlTags, ev.tags),
      creatorSecret: editTlSecret || undefined
    });
    setEditingTlId(null);
  };

  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE || !modTitle.trim()) return;
    onAddCustomModule({
      id: `mod-custom-${Date.now()}`,
      title: modTitle.trim(),
      category: modCategory.trim() || '自定义设定模块',
      badge: '自定义积木',
      summary: modSummary.trim() || '模块化世界观扩展卡片。',
      bullets: modBullets
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      accentColor: modColor,
      creatorSecret: modCreatorSecret || undefined
    });
    setModTitle('');
    setModSummary('');
    setModBullets('');
    setModCreatorSecret(false);
    setShowAddModule(false);
  };

  const startEditModule = (mod: CustomWorldModule) => {
    if (IS_PUBLIC_SITE) return;
    setEditingModId(mod.id);
    setEditModTitle(mod.title);
    setEditModCategory(mod.category);
    setEditModSummary(mod.summary);
    setEditModBullets(mod.bullets.join('\n'));
    setEditModColor(mod.accentColor || '#4CC3C8');
    setEditModSecret(Boolean(mod.creatorSecret));
    setConfirmDeleteModId(null);
  };

  const submitEditModule = (e: React.FormEvent, mod: CustomWorldModule) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE || !onUpdateCustomModule || !editModTitle.trim()) return;
    onUpdateCustomModule({
      ...mod,
      title: editModTitle.trim(),
      category: editModCategory.trim() || mod.category,
      summary: editModSummary.trim() || mod.summary,
      bullets: editModBullets
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      accentColor: editModColor,
      creatorSecret: editModSecret || undefined
    });
    setEditingModId(null);
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <div className="section-eyebrow">模块化世界观工坊 // 档案拼装</div>
          <h1 className="section-title">模块化世界观工作台</h1>
          <p className="section-desc">
            已全面同步 12 份源文档：覆盖残壳世界蛋正反构造、七阶五相法与命数刻度、六大流派、十强矛盾矩阵、纪元编年史、全境译名词典与生朝漠随机起名器。
          </p>
        </div>
      </div>

      {IS_STUDIO_SITE && (
        <StudioInlineHint
          workflowId={activeTab === 'modules' ? 'wf-08-custom-module' : 'wf-07-timeline-event'}
          secondaryWorkflowIds={
            activeTab === 'modules' ? ['wf-07-timeline-event'] : ['wf-08-custom-module']
          }
          onOpenGuide={onOpenStudioGuide}
        />
      )}

      {/* 模块切换标签 */}
      <div className="tab-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'cosmology' ? 'active' : ''}`}
          onClick={() => setActiveTab('cosmology')}
        >
          <Globe2 size={15} /> 残壳世界蛋构造
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'power' ? 'active' : ''}`}
          onClick={() => setActiveTab('power')}
        >
          <Flame size={15} /> 五相法与科技碰撞
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'factions' ? 'active' : ''}`}
          onClick={() => setActiveTab('factions')}
        >
          <Shield size={15} /> 十强势力棋局 ({dataset.factions.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
          onClick={() => setActiveTab('timeline')}
        >
          <Clock size={15} /> 纪元编年史 ({dataset.timeline.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'naming' ? 'active' : ''}`}
          onClick={() => setActiveTab('naming')}
        >
          <Languages size={15} /> 译名词典与起名器
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'game' ? 'active' : ''}`}
          onClick={() => setActiveTab('game')}
        >
          <Gamepad2 size={15} /> 《生朝漠》机制与宣发
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'modules' ? 'active' : ''}`}
          onClick={() => setActiveTab('modules')}
        >
          <Layers size={15} /> 可扩展模块积木 ({dataset.customModules.length})
        </button>
      </div>

      {/* 1. 残壳世界蛋构造 */}
      {activeTab === 'cosmology' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="panel panel-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 20 }}>
                  {eggSide === 'front'
                    ? '正面世界：扁球体主大陆、穹顶天窗与三大外域'
                    : '大地背面（Terra Obscura）：暗阶、往日城五大生态与深渊'}
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                  依据新历 1068 富田三大环流假说与 1170 厄尼德展开式投影。点击卡片可直达交互地图。
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${eggSide === 'front' ? 'btn-primary' : ''}`}
                  onClick={() => setEggSide('front')}
                >
                  表世界（主大陆与外域）
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${eggSide === 'back' ? 'btn-primary' : ''}`}
                  onClick={() => setEggSide('back')}
                >
                  大地背面（暗域 / 往日城）
                </button>
              </div>
            </div>

            {eggSide === 'front' ? (
              <div className="wv-grid-2">
                {[
                  {
                    dir: '天顶 · Oculus Caeli',
                    name: '穹顶天窗与散乱星球蛋壳',
                    color: '#4CC3C8',
                    markerId: 'mk-skywindow',
                    desc: '大陆边缘液态能量海“浊海”向南升空包裹成百上千颗散乱星球（Astra Errantia）；唯独正上方破开圆形穹顶天窗，是直视深空与发射火箭的唯一缺口。'
                  },
                  {
                    dir: '正北至东北外域 · Hyperborea',
                    name: '北境（条堕、暗十字与极北时空崩坏）',
                    color: '#8CCDF0',
                    markerId: 'mk-north-ice',
                    desc: '盘踞自然梦相“暗十字”并不断滋生向南侵染的诡异“条堕”；极北深处三维时空连续性崩解，会将探险者直接抛出世界。'
                  },
                  {
                    dir: '西北外域 · Chasma Apeiron',
                    name: '远曳渊 & 棱痕爻岸（Skarstrand）',
                    color: '#52C4C8',
                    markerId: 'mk-far-abyss',
                    desc: '棱痕爻岸异族世代镇守的终极认知空白区，断裂浮岛与太古巨兽游弋其间，圣族残卷警示其牵涉宇宙底层运转与生命终极起源。'
                  },
                  {
                    dir: '东南交界 · Cinerumbra',
                    name: '暗墟与垂直暗阶（Scalae Obscurae）',
                    color: '#9B87D8',
                    markerId: 'mk-dark-ruins',
                    desc: '原旧暗族领地被暗域吞噬形成的无底黑泥死地，新暗族世代被围困于此；1153 年于深处发现垂直刺穿地壳直通背面的“暗阶”。'
                  },
                  {
                    dir: '西南至正南外域 · Mare Turbidum',
                    name: '升空浊海与命宕生链（Catena Vitae）',
                    color: '#C96172',
                    markerId: 'mk-turbid-sea',
                    desc: '狂暴液态能量与碎片星域，深处盘踞驾驭异端本源的终极生物恐怖“命宕生链”；东缘则由狂热“浊徒”控制。'
                  },
                  {
                    dir: '独立高维时空 · Speculum Dissonantia',
                    name: '失调镜界面（值守者前哨）',
                    color: '#73C7B0',
                    markerId: 'mk-mirror-rift',
                    desc: '抽干一切色彩、完全游离于扁球体之外的独立高维时空，第六位值守者紫黎等孤寂修士在此直面域外虚空。'
                  }
                ].map((item) => (
                  <div
                    key={item.name}
                    style={{
                      padding: 16,
                      borderRadius: 0,
                      background: 'var(--bg-surface-2)',
                      border: '1px solid var(--border-subtle)',
                      borderLeft: `3px solid ${item.color}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: item.color }}>{item.dir}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          onSelectEntity({ kind: 'marker', id: item.markerId, mapId: 'map-world-front' })
                        }
                      >
                        <MapPin size={12} /> 地图定位
                      </button>
                    </div>
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>{item.name}</strong>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="wv-grid-3">
                {[
                  {
                    title: '正面逃亡者 & 暗阶落足口',
                    markerId: 'mk-back-stairs',
                    text: '因政治清洗或相者大清洗坠入背面的流亡者，攥着磨损铜币与干枯麦穗在棚户区靠售卖正面手艺换取地热口粮。'
                  },
                  {
                    title: '旧暗族残党 & 域主往日城',
                    markerId: 'mk-past-city',
                    text: '近古战败原生暗族正统栖身于域主统御的往日城——老派狂热复仇，新生代却疲于征战只想保住血脉。'
                  },
                  {
                    title: '孤立“人类互助团”岩洞',
                    markerId: 'mk-back-mutualaid',
                    text: '不知因何坠落背面的脆弱普通凡人，凭一台反复修补的老式破挂钟硬划昼夜，教永夜出生的孩子写下“太阳”“麦田”“春天”。'
                  },
                  ...(!IS_PUBLIC_SITE && creatorMode ? STUDIO_BACK_CARDS : [])
                ].map((b) => (
                  <div
                    key={b.title}
                    style={{
                      padding: 18,
                      borderRadius: 0,
                      background: 'linear-gradient(160deg, rgba(46,38,80,0.42), var(--bg-surface-2))',
                      border: '1px solid rgba(155,135,216,0.34)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    }}
                  >
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16, color: 'var(--accent-abyss)' }}>
                      {b.title}
                    </strong>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                      {b.text}
                    </p>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                      onClick={() =>
                        onSelectEntity({ kind: 'marker', id: b.markerId, mapId: 'map-world-back' })
                      }
                    >
                      <MapPin size={12} /> 跳转至暗域地图
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel panel-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.16em' }}>
                  多元宇宙规范 // 外规则与世界蛋周期
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: '3px 0 0', fontSize: 20, fontWeight: 800 }}>
                  多元宇宙外规则四要素、三级泡域与世界蛋五大生命周期
                </h2>
              </div>
              <span className="chip chip-gold">公理：守外不守内</span>
            </div>

            {/* 外规则四要素转化栏 */}
            <div className="wv-grid-4-strip">
              {[
                { idx: '01', name: '命数', en: 'FATUM / VITA-SPAN', desc: '生命与自由意志的综合存在权重（寿元 × 神智 × 意志 × 底层能量）' },
                { idx: '02', name: '熵', en: 'ENTROPY', desc: '系统无序度与衰变趋势（驱动自然相解构与世界蛋走向化石期）' },
                { idx: '03', name: '维数', en: 'DIMENSION', desc: '广义时空维度（高/中/低三级泡域、北境高维抛射、远构之门与时间梦相）' },
                { idx: '04', name: '存在性', en: 'EXISTENTIA', desc: '等价转化铁律（创造本质上是转化，一切奇迹须支付等量命数或熵增）' }
              ].map((law) => (
                <div key={law.idx} className="wv-grid-4-cell">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)' }}>
                    法则 {law.idx} // {law.en}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, margin: '4px 0' }}>
                    {law.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                    {law.desc}
                  </div>
                </div>
              ))}
            </div>

            {/* 世界蛋五大生命周期横条 */}
            <div className="wv-grid-5">
              {[
                { stage: '阶段 01', name: '胚泡期', note: '混沌能量液球与雏形星尘，无常规碳基生命' },
                { stage: '阶段 02', name: '全壳期', note: '浊海 360° 封死无天窗，演化永恒无光地热生态' },
                { stage: '阶段 03', name: '残壳 / 破窗期', note: '《寻梦大地》现阶段！顶部破天窗透入蛋外巨阳光热', active: true },
                { stage: '阶段 04', name: '孵化 / 裂变期', note: '良性升华高维种子，或惨烈流产碎裂成散乱星球' },
                { stage: '阶段 05', name: '死壳 / 化石期', note: '浊海石化如中空神明头骨，沦为大文明拾荒矿场' }
              ].map((st) => (
                <div
                  key={st.stage}
                  style={{
                    padding: '12px 12px',
                    border: st.active ? '1px solid var(--accent-signal)' : '1px solid var(--border-subtle)',
                    borderTop: st.active ? '3px solid var(--accent-signal)' : '1px solid var(--border-subtle)',
                    background: st.active ? 'var(--accent-signal-soft)' : 'var(--bg-surface-2)'
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: st.active ? 'var(--accent-signal)' : 'var(--text-muted)' }}>
                    {st.stage}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 14, margin: '3px 0' }}>{st.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{st.note}</div>
                </div>
              ))}
            </div>

            {/* 三级泡域简明对照 */}
            <div className="wv-grid-3">
              {[
                { code: '高位泡域', title: '高位泡 · 理线者与世界线梭', desc: '时间非单向、因果数学具象化；理线者编织修剪世界线，升维余波即可引发跨星系海啸。' },
                { code: '中位泡域', title: '中位泡 · 大文明与“中层缸”', desc: '1% 星海密集区与跨泡隧穿管道；贯生衔尾蛇引发“中层缸穹破”，致端木玖跌入低位泡。' },
                { code: '低位泡域', title: '低位泡 · 灵梦世界与失调镜界面', desc: '偏远独立透明琥珀，包裹多蛋恒星系；失调镜界面紧贴低位泡内壁膜缘监测世界线。' }
              ].map((b) => (
                <div
                  key={b.code}
                  style={{
                    padding: 12,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-app)'
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-phase)' }}>{b.code}</div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, margin: '3px 0 4px' }}>{b.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{b.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

          {/* 2. 五相法、命数、六大流派、大脑规则与科技碰撞 */}
      {activeTab === 'power' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <PhaseFoldCanvas />

          <div className="panel panel-pad">
            <div style={{ marginBottom: 14 }}>
              <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 20 }}>
                五相法全七阶刻度（含无相基准与传说第六境“恒相之上”）
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                涵盖“蛋白质折叠 → 朊相假说 → 第二线粒体 → 稳定闭环编程 → 局部现实操作系统覆写 → 宇宙 Root 权限”完整演进及命数刻度：
              </p>
            </div>

            <div className="wv-grid-7">
              {PHASE_TIERS.map((tier) => (
                <button
                  key={tier.rank}
                  type="button"
                  className={`phase-step ${activePhaseRank === tier.rank ? 'active' : ''} ${
                    jitterPhaseRank === tier.rank ? 'phase-tick-jitter' : ''
                  }`}
                  style={{ borderTop: `3px solid ${tier.color}`, padding: '11px 10px' }}
                  onClick={() => {
                    setActivePhaseRank(tier.rank);
                    reportPhaseTickClick(tier.rank);
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: tier.color }}>
                    {tier.rank === 0 ? '基准态' : `第 0${tier.rank} 阶`}
                  </div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: 16, fontWeight: 700, margin: '3px 0' }}>
                    {tier.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {tier.lifespanScale.split('（')[0]}
                  </div>
                </button>
              ))}
            </div>

            <div
              className="wv-split-detail"
              style={{
                padding: 18,
                borderRadius: 0,
                background: 'var(--bg-surface-2)',
                border: `1px solid ${activePhase.color}`
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: activePhase.color, fontWeight: 700 }}>
                    {activePhase.name} · {activePhase.stageLabel}
                  </span>
                  <span className="chip chip-gold">命数：{activePhase.lifespanScale}</span>
                  <span className="chip">战力刻度：{activePhase.powerIndex}</span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--accent-phase)' }}>
                  外在显相：{activePhase.manifestation}
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.8 }}>
                  {activePhase.mechanism}
                </p>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  典型代表：{activePhase.representatives}
                </div>
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 0,
                  background: 'rgba(217, 123, 84, 0.1)',
                  border: '1px solid rgba(217, 123, 84, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-rust)', fontWeight: 600, fontSize: 12.5 }}>
                  <AlertTriangle size={14} /> 排异 / 报错 / 梦质化与同化代价
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                  {activePhase.risk}
                </p>
              </div>
            </div>
          </div>

          {/* 当代六大相力融合流派 & 大脑黑箱四大意识规则 */}
          <div className="wv-split-detail">
            <div className="panel panel-pad">
              <h3 style={{ fontFamily: 'var(--font-serif)', margin: '0 0 12px', fontSize: 18 }}>
                当代六大相力融合流派
              </h3>
              <div className="wv-grid-2">
                {FUSION_SCHOOLS.map((sc) => (
                  <div
                    key={sc.id}
                    style={{
                      padding: 12,
                      borderRadius: 0,
                      background: 'var(--bg-surface-2)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <strong style={{ fontSize: 13.5, color: 'var(--accent-gold)' }}>{sc.name}</strong>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 6px' }}>
                      流行域：{sc.region}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                      {sc.mechanism}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--accent-rust)', marginTop: 5 }}>
                      代价/局限：{sc.riskAndLimit}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel panel-pad">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Brain size={18} color="var(--accent-abyss)" />
                <h3 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
                  大脑黑箱 · 四大诡谲意识规则
                </h3>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                “大脑意识运转与相力流转”是新历 1400 年代仍未破解的终极黑箱；越频繁撬动下列奇迹，越快滑向不可逆梦质化深渊：
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {BRAIN_RULES.map((br) => (
                  <div
                    key={br.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 0,
                      background: 'var(--bg-surface-2)',
                      borderLeft: '3px solid var(--accent-abyss)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13.5 }}>{br.name}</strong>
                      <span className="chip chip-abyss">{br.tagline}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.65 }}>
                      {br.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel panel-pad">
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0 0 14px', fontSize: 19 }}>
              时代范式大碰撞：旧日“相”黄昏 vs 蒸汽 / 内燃 / 核子黎明
            </h2>
            <div className="md-table-wrap" style={{ margin: 0 }}>
              <table className="md-table">
                <thead>
                  <tr>
                    <th style={{ width: '16%' }}>演进维度</th>
                    <th style={{ width: '28%' }}>旧日超凡体系（相 / 梦相）</th>
                    <th style={{ width: '28%' }}>新历 1306+ 科技与工业火种</th>
                    <th style={{ width: '28%' }}>百年碰撞冲突焦点</th>
                  </tr>
                </thead>
                <tbody>
                  {TECH_COMPARISONS.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.dimension}</strong>
                      </td>
                      <td style={{ color: 'var(--accent-phase)' }}>{row.phaseSide}</td>
                      <td style={{ color: 'var(--accent-gold)' }}>{row.techSide}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{row.clashNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. 十强势力灰度棋局 */}
      {activeTab === 'factions' && (
        <div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {[
              { id: 'all', label: '全部十强势力' },
              { id: 'phase', label: '相力 / 秘史主导' },
              { id: 'tech', label: '学术 / 科技思潮' },
              { id: 'faith', label: '神权 / 教改风暴' },
              { id: 'trade', label: '资本 / 荒漠诸邦' },
              { id: 'hybrid', label: '帝国 / 虚空值守' },
              { id: 'abyss', label: '暗墟 / 浊海边缘' }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn btn-sm ${factionFilter === item.id ? 'btn-primary' : ''}`}
                onClick={() => setFactionFilter(item.id as Faction['orientation'] | 'all')}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="faction-grid">
            {filteredFactions.map((fac) => (
              <div key={fac.id} className="faction-card" style={{ borderTopColor: fac.color }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 10.5, letterSpacing: '0.14em', color: fac.color }}>
                      {fac.westernProperName ?? fac.englishName ?? '核心大势力'}
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-serif)', margin: '2px 0 0', fontSize: 19 }}>
                      {fac.name}
                    </h3>
                  </div>
                  <span className="chip">{fac.stance}</span>
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>主要辖域：{fac.region}</div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                  {fac.summary}
                </p>

                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 0,
                    background: 'var(--bg-surface-2)',
                    fontSize: 12.5,
                    color: 'var(--text-secondary)'
                  }}
                >
                  <strong style={{ color: fac.color }}>核心灰度矛盾：</strong>
                  {fac.coreTension}
                  {fac.underlyingStance && (
                    <div style={{ marginTop: 4, color: 'var(--text-muted)' }}>
                      底层立场：{fac.underlyingStance}
                    </div>
                  )}
                </div>

                {!IS_PUBLIC_SITE && creatorMode && fac.creatorSecretNote && (
                  <div
                    style={{
                      padding: '9px 11px',
                      borderRadius: 0,
                      background: 'var(--accent-abyss-soft)',
                      border: '1px dashed rgba(155, 135, 216, 0.45)',
                      fontSize: 12,
                      color: 'var(--text-primary)',
                      lineHeight: 1.65
                    }}
                  >
                    <strong style={{ color: 'var(--accent-abyss)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Lock size={11} /> 上帝视角幕后秘辛：
                    </strong>{' '}
                    {fac.creatorSecretNote}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                  {fac.tags.map((t) => (
                    <span key={t} className="chip">
                      #{t}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  {fac.relatedLoreIds?.[0] && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onSelectEntity({ kind: 'lore', id: fac.relatedLoreIds![0] })}
                    >
                      <BookOpen size={12} /> 设定卷宗
                    </button>
                  )}
                  {fac.relatedMarkerIds?.[0] && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        const targetMarkerId = fac.relatedMarkerIds![0];
                        const mapObj =
                          dataset.maps.find((m) =>
                            m.markers.some((mk) => mk.id === targetMarkerId)
                          ) ?? dataset.maps[0];
                        onSelectEntity({ kind: 'marker', id: targetMarkerId, mapId: mapObj.id });
                      }}
                    >
                      <MapPin size={12} /> 地图坐标
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. 纪元编年史 */}
      {activeTab === 'timeline' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { id: 'all', label: '全宇宙时间轴' },
                { id: 'world', label: '世界宏观史' },
                { id: 'novel', label: '小说正传线' },
                { id: 'game', label: '生朝漠游戏线' }
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`btn btn-sm ${timelineScope === s.id ? 'btn-primary' : ''}`}
                  onClick={() => setTimelineScope(s.id as 'all' | 'world' | 'novel' | 'game')}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {!IS_PUBLIC_SITE && (
              <button
                type="button"
                data-studio-target="timeline-add"
                className={`btn btn-primary btn-sm ${
                  studioSpotlight === 'timeline-add' ? 'studio-spotlight-ring' : ''
                }`}
                onClick={() => setShowAddTimeline((v) => !v)}
              >
                <Plus size={14} /> 新增纪元事件
              </button>
            )}
          </div>

          {!IS_PUBLIC_SITE && showAddTimeline && (
            <form className="panel panel-pad form-grid" style={{ marginBottom: 18 }} onSubmit={handleCreateTimeline}>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                向编年史添加新节点
              </strong>
              {CANON_ANGEL_PATTERN.test(`${tlTitle} ${tlTags} ${tlSummary}`) && (
                <div className="canon-guard-notice">
                  <strong>正典视觉提醒：</strong>
                  天使与惩戒院（Curia Disciplinae）成员特征为苍白/冷玉皙白皮肤与背部天生双翼纹样，严禁出现羽毛翅膀描写。
                </div>
              )}
              <div className="wv-grid-3">
                <label className="form-label">
                  所属纪元
                  <input className="input" value={tlEra} onChange={(e) => setTlEra(e.target.value)} />
                </label>
                <label className="form-label">
                  年份标注（建议格式：新历 1425 年 / 新历前 1300 年）
                  <input
                    className="input"
                    required
                    placeholder="例如：新历 1425 年"
                    value={tlYear}
                    onChange={(e) => setTlYear(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  所属叙事线
                  <select
                    className="select"
                    value={tlScope}
                    onChange={(e) => setTlScope(e.target.value as 'world' | 'novel' | 'game')}
                  >
                    <option value="world">世界宏观史</option>
                    <option value="novel">小说正传线</option>
                    <option value="game">生朝漠游戏线</option>
                  </select>
                </label>
              </div>
              <div className="wv-grid-2">
                <label className="form-label">
                  事件标题 *
                  <input
                    className="input"
                    required
                    placeholder="例如：学院城北门黑市清剿夜"
                    value={tlTitle}
                    onChange={(e) => setTlTitle(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  标签（逗号分隔）
                  <input
                    className="input"
                    placeholder="例如：北林区, 学院城, 转折点"
                    value={tlTags}
                    onChange={(e) => setTlTags(e.target.value)}
                  />
                </label>
              </div>
              <label className="form-label">
                事件概述
                <textarea
                  className="textarea"
                  value={tlSummary}
                  onChange={(e) => setTlSummary(e.target.value)}
                />
              </label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={tlCreatorSecret}
                  onChange={(e) => setTlCreatorSecret(e.target.checked)}
                />
                <Lock size={12} color="var(--accent-abyss)" />
                <span>标记为创作者密级锚点（Public 公开版自动隐藏）</span>
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  写入时间轴
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowAddTimeline(false)}
                >
                  取消
                </button>
              </div>
            </form>
          )}

          <div className="timeline-list">
            {filteredTimeline.map((ev) => {
              const isEditingThis = !IS_PUBLIC_SITE && editingTlId === ev.id;
              return (
                <div key={ev.id} className="timeline-card">
                  <div className="timeline-dot" />
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginBottom: 6
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="chip chip-gold">{ev.yearLabel}</span>
                      <span className="chip">{ev.era}</span>
                      <span className="chip chip-phase">
                        {ev.scope === 'world' ? '世界史' : ev.scope === 'novel' ? '小说线' : '游戏线'}
                      </span>
                      {ev.creatorSecret && (
                        <span className="chip chip-abyss">
                          <Lock size={10} /> 上帝密级锚点
                        </span>
                      )}
                    </div>

                    {!IS_PUBLIC_SITE && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {onUpdateTimelineEvent && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              isEditingThis ? setEditingTlId(null) : startEditTimeline(ev)
                            }
                          >
                            <Edit3 size={12} /> {isEditingThis ? '收起' : '编辑'}
                          </button>
                        )}
                        {ev.id.startsWith('tl-custom-') &&
                          onDeleteTimelineEvent &&
                          (confirmDeleteTlId === ev.id ? (
                            <span className="confirm-inline-group">
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() => {
                                  onDeleteTimelineEvent(ev.id);
                                  setConfirmDeleteTlId(null);
                                }}
                              >
                                确认删除
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setConfirmDeleteTlId(null)}
                              >
                                取消
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm btn-danger-outline"
                              onClick={() => setConfirmDeleteTlId(ev.id)}
                            >
                              <Trash2 size={12} /> 删除
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  {isEditingThis ? (
                    <form className="form-grid" onSubmit={(e) => submitEditTimeline(e, ev)}>
                      {CANON_ANGEL_PATTERN.test(`${editTlTitle} ${editTlTags} ${editTlSummary}`) && (
                        <div className="canon-guard-notice">
                          <strong>正典视觉提醒：</strong>
                          天使与惩戒院（Curia Disciplinae）成员仅限苍白皮肤与天生双翼纹样，严禁羽毛翅膀描写。
                        </div>
                      )}
                      <div className="wv-grid-3">
                        <label className="form-label">
                          所属纪元
                          <input
                            className="input"
                            value={editTlEra}
                            onChange={(e) => setEditTlEra(e.target.value)}
                          />
                        </label>
                        <label className="form-label">
                          年份标注（如 新历 1425 年）
                          <input
                            className="input"
                            required
                            value={editTlYear}
                            onChange={(e) => setEditTlYear(e.target.value)}
                          />
                        </label>
                        <label className="form-label">
                          所属叙事线
                          <select
                            className="select"
                            value={editTlScope}
                            onChange={(e) =>
                              setEditTlScope(e.target.value as 'world' | 'novel' | 'game')
                            }
                          >
                            <option value="world">世界宏观史</option>
                            <option value="novel">小说正传线</option>
                            <option value="game">生朝漠游戏线</option>
                          </select>
                        </label>
                      </div>
                      <div className="wv-grid-2">
                        <label className="form-label">
                          事件标题 *
                          <input
                            className="input"
                            required
                            value={editTlTitle}
                            onChange={(e) => setEditTlTitle(e.target.value)}
                          />
                        </label>
                        <label className="form-label">
                          标签（逗号分隔）
                          <input
                            className="input"
                            value={editTlTags}
                            onChange={(e) => setEditTlTags(e.target.value)}
                          />
                        </label>
                      </div>
                      <label className="form-label">
                        事件概述
                        <textarea
                          className="textarea"
                          value={editTlSummary}
                          onChange={(e) => setEditTlSummary(e.target.value)}
                        />
                      </label>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={editTlSecret}
                          onChange={(e) => setEditTlSecret(e.target.checked)}
                        />
                        <Lock size={12} color="var(--accent-abyss)" />
                        <span>标记为创作者密级锚点</span>
                      </label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="submit" className="btn btn-primary btn-sm">
                          保存修改
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setEditingTlId(null)}
                        >
                          取消
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <h3 style={{ fontFamily: 'var(--font-serif)', margin: '0 0 6px', fontSize: 18 }}>
                        {ev.title}
                      </h3>
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.75 }}>
                        {ev.summary}
                      </p>
                      {ev.tags.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                          {ev.tags.map((t) => (
                            <span key={t} className="chip">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. 新增！全境译名词典与生朝漠双轨起名器 */}
      {activeTab === 'naming' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 生朝漠双轨 NPC 随机造名工作台 */}
          <div className="panel panel-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 20 }}>
                  生朝漠双轨 NPC 随机起名器（小说配角 / 游戏程序化造名）
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                  体系甲（希腊/埃及风情·古生朝遗民系）× 体系乙（中/日架空复姓 2–3 字 + 英伦短名 2–3 音节·流亡世家与商贸新贵系）
                </div>
              </div>
              <button type="button" className="btn btn-primary" onClick={rollEosaraNames}>
                <Dices size={15} /> 随机抽取一批角色名
              </button>
            </div>

            <div className="wv-grid-3">
              {generatedNames.map((g, idx) => (
                <div
                  key={`${g.name}-${idx}`}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 0,
                    background: 'var(--bg-surface-2)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--accent-gold)' }}>{g.track}</div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: 16, fontWeight: 700, margin: '2px 0' }}>
                      {g.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{g.sub}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => copyText(`gen-${idx}`, g.name)}
                    title="复制人名"
                  >
                    {copiedId === `gen-${idx}` ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 全境西方语系双轨译名词典 */}
          <div className="panel panel-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 20 }}>
                全境地名西方语系译名词典（{filteredPlaces.length} 条）
              </h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', width: 220 }}>
                  <Search size={13} color="var(--text-muted)" style={{ position: 'absolute', left: 9, top: 9 }} />
                  <input
                    className="input"
                    style={{ padding: '6px 9px 6px 28px', fontSize: 12.5 }}
                    placeholder="搜中文名、拉丁/希腊专名..."
                    value={placeSearch}
                    onChange={(e) => setPlaceSearch(e.target.value)}
                  />
                </div>
                {[
                  { id: 'all', label: '全境' },
                  { id: 'global', label: '核心总称' },
                  { id: 'eosara', label: '生朝漠' },
                  { id: 'mainland', label: '主大陆七强' },
                  { id: 'outer', label: '背面与外域' }
                ].map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    className={`btn btn-sm ${placeFilter === pf.id ? 'btn-primary' : ''}`}
                    onClick={() => setPlaceFilter(pf.id as PlaceNameEntry['regionGroup'] | 'all')}
                  >
                    {pf.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="md-table-wrap" style={{ margin: 0 }}>
              <table className="md-table">
                <thead>
                  <tr>
                    <th style={{ width: '18%' }}>中文地名</th>
                    <th style={{ width: '24%' }}>英语直感意译（UI / 任务）</th>
                    <th style={{ width: '24%' }}>原生语系专名（烫金 / Logo）</th>
                    <th style={{ width: '34%' }}>词源与构词巧思</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlaces.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.zhName}</strong>
                      </td>
                      <td style={{ color: 'var(--accent-phase)', fontStyle: 'italic' }}>
                        {p.englishGloss}
                      </td>
                      <td style={{ fontFamily: 'var(--font-display)', color: 'var(--accent-gold)', fontWeight: 600 }}>
                        {p.westernProper}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
                        {p.etymology}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 五大势力语言体系与书写文字谱系（早期草案参考） */}
          <div className="panel panel-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.14em' }}>
                  早期草案参考 // 五大势力语言与文字谱系（谨慎参考）
                </div>
                <h2 style={{ fontFamily: 'var(--font-serif)', margin: '3px 0 0', fontSize: 19 }}>
                  口语、方言分支与特色书写媒介一览
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSelectEntity({ kind: 'lore', id: 'lore-draft-languages' })}
              >
                <BookOpen size={13} /> 查阅完整草案卷宗
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
              {LANGUAGE_SYSTEMS_DRAFT.map((lang) => (
                <div
                  key={lang.id}
                  style={{
                    padding: '14px 15px',
                    background: 'var(--bg-surface-2)',
                    border: '1px solid var(--border-subtle)',
                    borderTop: '2px solid var(--accent-gold)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 15, fontFamily: 'var(--font-display)' }}>{lang.polity}</strong>
                    <span className="chip">草案参考</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                    <strong>口语：</strong>{lang.spoken}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--accent-phase)' }}>
                    <strong>书写：</strong>{lang.script}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    <strong>方言 / 秘文：</strong>{lang.dialects}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    {lang.highlights}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. 独立游戏核心玩法 & 宣发文案 */}
      {activeTab === 'game' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="fx-lab-grid">
            <YoushaOrbitCanvas />
            <AroExchangeTicker />
          </div>

          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0 0 12px', fontSize: 20 }}>
              《寻梦大地：生朝漠》六大核心玩法机制模块
            </h2>
            <div className="feature-grid">
              {GAME_FEATURES.map((feat) => (
                <div key={feat.id} className="feature-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--accent-gold)', fontWeight: 700 }}>
                      {feat.index}
                    </span>
                    <Sparkles size={14} color="var(--accent-rust)" />
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 16 }}>
                    {feat.title}
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--accent-phase)' }}>{feat.tagline}</div>
                  <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    {feat.highlights.map((h) => (
                      <li key={h} style={{ marginBottom: 4 }}>
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="panel panel-pad">
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0 0 14px', fontSize: 19 }}>
              即拷即用 · 多平台官方宣发文案包
            </h2>
            <div className="wv-grid-3">
              {PROJECT_META.promoSnippets.map((snippet) => (
                <div
                  key={snippet.id}
                  style={{
                    padding: 15,
                    borderRadius: 0,
                    background: 'var(--bg-surface-2)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 13 }}>{snippet.channel}</strong>
                    <span className="chip">{snippet.wordCount}</span>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12.5,
                      color: 'var(--text-secondary)',
                      whiteSpace: 'pre-line',
                      lineHeight: 1.7
                    }}
                  >
                    {snippet.text}
                  </p>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                    onClick={() => copyText(snippet.id, snippet.text)}
                  >
                    {copiedId === snippet.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === snippet.id ? '已复制文案' : '复制这段文案'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. 自定义可扩展世界观积木模块 */}
      {activeTab === 'modules' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {IS_PUBLIC_SITE
                ? '以模块化专题展板形式阅览世界观风物、地理生态与区域视觉档案。'
                : '像搭积木一样管理与扩充世界观专题卡（支持每行一条要点录入，涉密专题请务必勾选创作者密级）。'}
            </div>
            {!IS_PUBLIC_SITE && (
              <button
                type="button"
                data-studio-target="module-add"
                className={`btn btn-primary btn-sm ${
                  studioSpotlight === 'module-add' ? 'studio-spotlight-ring' : ''
                }`}
                onClick={() => setShowAddModule((v) => !v)}
              >
                <Plus size={14} /> 新建世界观模块
              </button>
            )}
          </div>

          {!IS_PUBLIC_SITE && showAddModule && (
            <form className="panel panel-pad form-grid" style={{ marginBottom: 18 }} onSubmit={handleCreateModule}>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                新建模块化世界观卡片
              </strong>
              {CANON_ANGEL_PATTERN.test(`${modTitle} ${modSummary} ${modBullets}`) && (
                <div className="canon-guard-notice">
                  <strong>正典视觉提醒：</strong>
                  天使与惩戒院（Curia Disciplinae）成员仅限苍白/冷玉皙白皮肤与背部天生双翼纹样，严禁出现羽毛翅膀描写。
                </div>
              )}
              <div className="wv-module-form-row">
                <label className="form-label">
                  模块标题 *
                  <input
                    className="input"
                    required
                    placeholder="例如：阿罗城金融汇率与信用评级制度"
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  模块分类
                  <input
                    className="input"
                    value={modCategory}
                    onChange={(e) => setModCategory(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  主题强调色
                  <input
                    className="input"
                    type="color"
                    style={{ height: 36, padding: 3 }}
                    value={modColor}
                    onChange={(e) => setModColor(e.target.value)}
                  />
                </label>
              </div>
              <label className="form-label">
                核心概括
                <input
                  className="input"
                  placeholder="一句话总结该模块的设定作用"
                  value={modSummary}
                  onChange={(e) => setModSummary(e.target.value)}
                />
              </label>
              <label className="form-label">
                模块条目要点（每行一条）
                <textarea
                  className="textarea"
                  placeholder={'第一条设定规则...\n第二条设定规则...'}
                  value={modBullets}
                  onChange={(e) => setModBullets(e.target.value)}
                />
              </label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={modCreatorSecret}
                  onChange={(e) => setModCreatorSecret(e.target.checked)}
                />
                <Lock size={12} color="var(--accent-abyss)" />
                <span>标记为创作者密级专题（Public 公开版自动隐藏）</span>
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  保存模块
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowAddModule(false)}
                >
                  取消
                </button>
              </div>
            </form>
          )}

          <div className="faction-grid">
            {dataset.customModules.map((mod) => {
              const isEditingThis = !IS_PUBLIC_SITE && editingModId === mod.id;
              return (
                <div
                  key={mod.id}
                  className="faction-card"
                  style={{ borderTopColor: mod.accentColor }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="chip" style={{ color: mod.accentColor, borderColor: mod.accentColor }}>
                      {mod.category}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`chip ${mod.creatorSecret ? 'chip-abyss' : ''}`}>
                        {mod.creatorSecret && <Lock size={10} />}
                        {mod.badge}
                      </span>
                      {!IS_PUBLIC_SITE && onUpdateCustomModule && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            isEditingThis ? setEditingModId(null) : startEditModule(mod)
                          }
                        >
                          <Edit3 size={12} /> {isEditingThis ? '收起' : '编辑'}
                        </button>
                      )}
                      {!IS_PUBLIC_SITE &&
                        mod.id.startsWith('mod-custom-') &&
                        (confirmDeleteModId === mod.id ? (
                          <span className="confirm-inline-group">
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => {
                                onDeleteCustomModule(mod.id);
                                setConfirmDeleteModId(null);
                              }}
                            >
                              确认删除
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmDeleteModId(null)}
                            >
                              取消
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm btn-danger-outline"
                            onClick={() => setConfirmDeleteModId(mod.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        ))}
                    </div>
                  </div>

                  {isEditingThis ? (
                    <form className="form-grid" onSubmit={(e) => submitEditModule(e, mod)}>
                      {CANON_ANGEL_PATTERN.test(
                        `${editModTitle} ${editModSummary} ${editModBullets}`
                      ) && (
                        <div className="canon-guard-notice">
                          <strong>正典视觉提醒：</strong>
                          天使与惩戒院（Curia Disciplinae）成员仅限苍白皮肤与天生双翼纹样，严禁羽毛翅膀描写。
                        </div>
                      )}
                      <div className="wv-module-form-row">
                        <label className="form-label">
                          模块标题 *
                          <input
                            className="input"
                            required
                            value={editModTitle}
                            onChange={(e) => setEditModTitle(e.target.value)}
                          />
                        </label>
                        <label className="form-label">
                          模块分类
                          <input
                            className="input"
                            value={editModCategory}
                            onChange={(e) => setEditModCategory(e.target.value)}
                          />
                        </label>
                        <label className="form-label">
                          强调色
                          <input
                            className="input"
                            type="color"
                            style={{ height: 36, padding: 3 }}
                            value={editModColor}
                            onChange={(e) => setEditModColor(e.target.value)}
                          />
                        </label>
                      </div>
                      <label className="form-label">
                        核心概括
                        <input
                          className="input"
                          value={editModSummary}
                          onChange={(e) => setEditModSummary(e.target.value)}
                        />
                      </label>
                      <label className="form-label">
                        条目要点（每行一条）
                        <textarea
                          className="textarea"
                          value={editModBullets}
                          onChange={(e) => setEditModBullets(e.target.value)}
                        />
                      </label>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={editModSecret}
                          onChange={(e) => setEditModSecret(e.target.checked)}
                        />
                        <Lock size={12} color="var(--accent-abyss)" />
                        <span>标记为创作者密级专题</span>
                      </label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="submit" className="btn btn-primary btn-sm">
                          保存模块修改
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setEditingModId(null)}
                        >
                          取消
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <h3 style={{ fontFamily: 'var(--font-serif)', margin: '4px 0 0', fontSize: 18 }}>
                        {mod.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                        {mod.summary}
                      </p>
                      <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                        {mod.bullets.map((b, idx) => (
                          <li key={idx} style={{ marginBottom: 4 }}>
                            {b}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
