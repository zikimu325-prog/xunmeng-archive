import React from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  Feather,
  FolderArchive,
  Layers,
  Map as MapIcon,
  Moon,
  Network,
  Search,
  Sparkles,
  Sun,
  X
} from 'lucide-react';
import type { ArchiveDataset, ViewId } from '../types/world';
import { THEME_OPTIONS, type ThemeMode } from '../utils/storage';
import { IS_PUBLIC_SITE, IS_STUDIO_SITE } from '../config/siteMode';
import { useDreamEggs } from './DreamEggsContext';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  dataset: ArchiveDataset;
  theme: ThemeMode;
  onToggleTheme: () => void;
  creatorMode: boolean;
  onToggleCreatorMode: () => void;
  onOpenSearch: () => void;
  onOpenFlagship?: () => void;
  onOpenReader?: () => void;
  onOpenStudioGuide?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  dataset,
  theme,
  onToggleTheme,
  creatorMode,
  onToggleCreatorMode,
  onOpenSearch,
  onOpenFlagship,
  onOpenReader,
  onOpenStudioGuide,
  mobileOpen = false,
  onCloseMobile
}) => {
  const { dreamLevel } = useDreamEggs();
  const currentThemeMeta = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const totalMarkers = dataset.maps.reduce((sum, m) => sum + m.markers.length, 0);

  const navItems: Array<{
    id: ViewId;
    index: string;
    label: string;
    icon: React.ReactNode;
    count?: number | string;
  }> = [
    {
      id: 'overview',
      index: '01',
      label: '宇宙总览',
      icon: <Compass size={15} />
    },
    {
      id: 'lore',
      index: '02',
      label: '文本设定集',
      icon: <BookOpen size={15} />,
      count: dataset.loreEntries.length
    },
    {
      id: 'characters',
      index: '03',
      label: '人物关系图',
      icon: <Network size={15} />,
      count: dataset.characters.length
    },
    {
      id: 'worldview',
      index: '04',
      label: '模块化世界观',
      icon: <Layers size={15} />,
      count: dataset.factions.length
    },
    {
      id: 'maps',
      index: '05',
      label: '多层交互地图',
      icon: <MapIcon size={15} />,
      count: `${dataset.maps.length}/${totalMarkers}`
    },
    ...(IS_PUBLIC_SITE
      ? []
      : [
          {
            id: 'studio' as ViewId,
            index: '06',
            label: '档案工坊',
            icon: <FolderArchive size={15} />,
            count: dataset.sourceFiles.length
          }
        ])
  ];

  const handleNavSelect = (view: ViewId) => {
    onSelectView(view);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'is-mobile-open' : ''}`}>
        <div className="brand-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div className="brand-eyebrow" style={{ marginBottom: 0 }}>
              SOMNITERRA · 档案索引
            </div>
            {onCloseMobile && (
              <button
                type="button"
                className="btn btn-ghost btn-sm sidebar-mobile-close"
                onClick={onCloseMobile}
                aria-label="关闭导航菜单"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <h1 className="brand-title" style={{ marginTop: 6 }}>
            <span>寻梦大地</span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                padding: '2px 5px',
                background: 'var(--accent-signal)',
                color: '#fff',
                letterSpacing: '0.08em'
              }}
            >
              V{dataset.version}
            </span>
          </h1>
          <div className="brand-sub">
            {dreamLevel >= 1
              ? '梦质回响 · 不可靠档案馆'
              : '世界观结构档案与制图总库'}
          </div>
        </div>

        {(onOpenFlagship || onOpenReader) && (
          <div className="sidebar-portal-bar">
            {onOpenFlagship && (
              <button
                type="button"
                className="sidebar-portal-btn sidebar-portal-btn--primary"
                data-cursor-label="官网"
                onClick={() => {
                  onOpenFlagship();
                  onCloseMobile?.();
                }}
                title="切换至七幕电影级对外宣传官网正厅"
              >
                {IS_PUBLIC_SITE ? <ArrowLeft size={12} /> : <Sparkles size={12} />}
                <span>{IS_PUBLIC_SITE ? '返回宣传官网正厅' : '预览对外宣传官网'}</span>
              </button>
            )}
            {onOpenReader && (
              <button
                type="button"
                className="sidebar-portal-btn"
                data-cursor-label="试读"
                onClick={() => {
                  onOpenReader();
                  onCloseMobile?.();
                }}
                title="打开《寻梦大地》001–005 边注沉浸试读剧场"
              >
                <Feather size={12} />
                <span>001–005 边注试读剧场</span>
              </button>
            )}
          </div>
        )}

        <div className="nav-search-wrap">
          <button
            type="button"
            className="nav-search-trigger"
            onClick={() => {
              onOpenSearch();
              onCloseMobile?.();
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
              <Search size={13} />
              {dreamLevel >= 2 ? '搜索并不存在的东西' : '检索设定 / 人物 / 代号'}
            </span>
            <span className="kbd-badge">Ctrl+K</span>
          </button>
        </div>

        <div className="nav-section-label">核心档案模块</div>
        <nav className="nav-list">
          {navItems.map((item, idx) => {
            const isLast = idx === navItems.length - 1;
            const displayLabel = dreamLevel >= 2 && isLast ? '遗忘室' : item.label;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => handleNavSelect(item.id)}
              >
                <span className="nav-item-left">
                  <span className="nav-index">{item.index}</span>
                  {item.icon}
                  <span>{displayLabel}</span>
                </span>
                {item.count !== undefined && <span className="nav-count">{item.count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {IS_STUDIO_SITE && onOpenStudioGuide && (
            <button
              type="button"
              className="theme-toggle-btn"
              style={{
                borderColor: 'var(--accent-signal)',
                color: 'var(--text-primary)'
              }}
              onClick={() => {
                onOpenStudioGuide();
                onCloseMobile?.();
              }}
              title="打开创作者编辑引导向导（覆盖 Markdown 导入与 7 大编辑流程）"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <BookMarked size={13} color="var(--accent-signal)" />
                <span>创作向导</span>
              </span>
              <span>08</span>
            </button>
          )}

          {!IS_PUBLIC_SITE && (
            <button
              type="button"
              className="theme-toggle-btn"
              style={{
                borderColor: creatorMode ? 'var(--accent-abyss)' : undefined,
                color: creatorMode ? 'var(--accent-abyss)' : undefined
              }}
              onClick={onToggleCreatorMode}
              title="切换是否显示创作者绝密剧透设定"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {creatorMode ? <Eye size={13} /> : <EyeOff size={13} />}
                {creatorMode ? '上帝密级 · 全量可见' : '公开视角 · 隐藏密级'}
              </span>
              <span>{creatorMode ? '已开' : '已关'}</span>
            </button>
          )}

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
            title="在黑曜石结构红与生朝漠暖纸厚涂之间一键切换（顶栏可选全部 5 套皮肤）"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {currentThemeMeta.isDark ? <Sun size={13} /> : <Moon size={13} />}
              {theme === 'observatory' ? '切换：生朝漠暖纸' : '切回：黑曜石结构红'}
            </span>
            <span>⇄</span>
          </button>

          <div className="sidebar-meta-note">
            {IS_PUBLIC_SITE ? (
              <>
                公开版官方档案站 · 只读浏览
                <br />
                SOMNITERRA UNIVERSE
              </>
            ) : (
              <>
                团队创作工作台 · 已接入 {dataset.sourceFiles.length} 份源文档
                <br />
                本地草稿同步 · JSON / MD 导入导出
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
