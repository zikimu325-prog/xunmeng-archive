import React from 'react';
import {
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  FolderArchive,
  Layers,
  Map as MapIcon,
  Moon,
  Network,
  Search,
  Sun
} from 'lucide-react';
import type { ArchiveDataset, ViewId } from '../types/world';
import type { ThemeMode } from '../utils/storage';
import { IS_PUBLIC_SITE } from '../config/siteMode';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  dataset: ArchiveDataset;
  theme: ThemeMode;
  onToggleTheme: () => void;
  creatorMode: boolean;
  onToggleCreatorMode: () => void;
  onOpenSearch: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  dataset,
  theme,
  onToggleTheme,
  creatorMode,
  onToggleCreatorMode,
  onOpenSearch
}) => {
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

  return (
    <aside className="sidebar">
      <div className="brand-card">
        <div className="brand-eyebrow">SOMNITERRA // INDEX</div>
        <h1 className="brand-title">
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
        <div className="brand-sub">STRUCTURAL WORLD ARCHIVE · ATLAS</div>
      </div>

      <div className="nav-search-wrap">
        <button type="button" className="nav-search-trigger" onClick={onOpenSearch}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
            <Search size={13} />
            检索设定 / 人物 / 代号
          </span>
          <span className="kbd-badge">CTRL+K</span>
        </button>
      </div>

      <div className="nav-section-label">MODULES // 核心档案</div>
      <nav className="nav-list">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onSelectView(item.id)}
          >
            <span className="nav-item-left">
              <span className="nav-index">{item.index}</span>
              {item.icon}
              <span>{item.label}</span>
            </span>
            {item.count !== undefined && <span className="nav-count">{item.count}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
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
              {creatorMode ? 'GOD MODE // 含密级' : 'PUBLIC // 隐密级'}
            </span>
            <span>{creatorMode ? 'ON' : 'OFF'}</span>
          </button>
        )}

        <button type="button" className="theme-toggle-btn" onClick={onToggleTheme}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {theme === 'observatory' ? <Sun size={13} /> : <Moon size={13} />}
            {theme === 'observatory' ? 'SWISS PAPER 亮色' : 'MONOLITH 暗黑'}
          </span>
          <span>⇄</span>
        </button>

        <div className="sidebar-meta-note">
          {IS_PUBLIC_SITE ? (
            <>
              PUBLIC EDITION // OFFICIAL ARCHIVE
              <br />
              SOMNITERRA UNIVERSE · READ-ONLY
            </>
          ) : (
            <>
              TEAM STUDIO · {dataset.sourceFiles.length} SOURCES
              <br />
              LOCAL DRAFT · JSON / MD SYNC
            </>
          )}
        </div>
      </div>
    </aside>
  );
};
