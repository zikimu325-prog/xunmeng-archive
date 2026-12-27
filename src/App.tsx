import React, { useEffect, useMemo, useState } from 'react';
import type {
  ArchiveDataset,
  Character,
  CharacterRelation,
  CustomWorldModule,
  LoreEntry,
  MapMarker,
  QuickEntityRef,
  TimelineEvent,
  ViewId,
  WorldMapLayer
} from './types/world';
import { RESOLVED_DEFAULT_DATASET } from './data/datasetProvider';
import {
  IS_PUBLIC_SITE,
  isTeamGateUnlocked
} from './config/siteMode';
import { TeamAccessGate } from './components/TeamAccessGate';
import {
  clearSavedDataset,
  loadCreatorMode,
  loadCustomCursorEnabled,
  loadSavedDataset,
  loadThemeMode,
  saveCreatorMode,
  saveCustomCursorEnabled,
  saveDataset,
  saveThemeMode,
  type ThemeMode
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { EntityQuickDrawer } from './components/EntityQuickDrawer';
import { OverviewDashboard } from './components/OverviewDashboard';
import { LoreCodexView } from './components/LoreCodexView';
import { CharacterGraphView } from './components/CharacterGraphView';
import { WorldviewStudioView } from './components/WorldviewStudioView';
import { InteractiveMapView } from './components/InteractiveMapView';
import { ArchiveManagerView } from './components/ArchiveManagerView';
import { DreamEggsProvider } from './components/DreamEggsContext';
import { AtmosphereOverlays, TopAtmosphereBar } from './components/AtmosphereChrome';
import { AstrolabeCursor } from './components/AstrolabeCursor';
import { PromoFlagshipView } from './components/PromoFlagshipView';
import { NovelReaderTheater } from './components/NovelReaderTheater';
import { soundscape } from './utils/soundscape';

type ExperienceMode = 'flagship' | 'archive' | 'reader';

export const App: React.FC = () => {
  const [dataset, setDataset] = useState<ArchiveDataset>(() => loadSavedDataset());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [creatorMode, setCreatorMode] = useState<boolean>(() => loadCreatorMode());
  const [customCursor, setCustomCursor] = useState<boolean>(() => loadCustomCursorEnabled());
  const [gateUnlocked, setGateUnlocked] = useState<boolean>(() => isTeamGateUnlocked());
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'archive' || hash === 'flagship' || hash === 'reader') {
        return hash;
      }
    }
    return IS_PUBLIC_SITE ? 'flagship' : 'archive';
  });
  const [readerChapterIdx, setReaderChapterIdx] = useState<number>(0);
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ViewId>('overview');

  // 跨模块聚焦状态
  const [selectedLoreId, setSelectedLoreId] = useState<string>(
    () => dataset.loreEntries[0]?.id ?? ''
  );
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>('char-linxi');
  const [activeMapId, setActiveMapId] = useState<string>(
    () => dataset.maps[0]?.id ?? 'map-world-front'
  );
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  // 全局搜索 & 侧边快速查阅抽屉
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickEntity, setQuickEntity] = useState<QuickEntityRef | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    saveCreatorMode(creatorMode);
  }, [creatorMode]);

  useEffect(() => {
    saveCustomCursorEnabled(customCursor);
  }, [customCursor]);

  useEffect(() => {
    saveDataset(dataset);
  }, [dataset]);

  // 全局快捷键 Ctrl/Cmd + K 打开搜索
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /**
   * 依据“上帝密级开关”生成当前可见数据集：
   * - 开启上帝密级：完整展示所有创作者底稿、剧透角色、绝密关系与 001 号实验室坐标
   * - 关闭上帝密级（公开百科视角）：自动过滤掉所有 creatorSecret === true 的内容，便于对外展示
   */
  const visibleDataset = useMemo<ArchiveDataset>(() => {
    if (creatorMode) return dataset;
    const allowedCharIds = new Set(
      dataset.characters.filter((c) => !c.creatorSecret).map((c) => c.id)
    );
    return {
      ...dataset,
      loreEntries: dataset.loreEntries.filter((l) => !l.creatorSecret),
      characters: dataset.characters.filter((c) => !c.creatorSecret),
      relations: dataset.relations.filter(
        (r) =>
          !r.creatorSecret &&
          allowedCharIds.has(r.source) &&
          allowedCharIds.has(r.target)
      ),
      timeline: dataset.timeline.filter((t) => !t.creatorSecret),
      customModules: dataset.customModules.filter((m) => !m.creatorSecret),
      maps: dataset.maps.map((m) => ({
        ...m,
        markers: m.markers.filter((mk) => !mk.creatorSecret),
        routes: m.routes.filter((rt) => !rt.creatorSecret)
      }))
    };
  }, [dataset, creatorMode]);

  const navigateToEntity = (ref: QuickEntityRef) => {
    setExperienceMode('archive');
    if (ref.kind === 'lore') {
      setSelectedLoreId(ref.id);
      setActiveView('lore');
    } else if (ref.kind === 'character') {
      setSelectedCharacterId(ref.id);
      setActiveView('characters');
    } else if (ref.kind === 'faction') {
      setActiveView('worldview');
    } else if (ref.kind === 'marker') {
      setActiveMapId(ref.mapId);
      setSelectedMarkerId(ref.id);
      setActiveView('maps');
    }
  };

  const handleToggleSound = async () => {
    const on = await soundscape.toggle();
    setSoundOn(on);
  };

  const handleEnterArchive = (view?: ViewId, entity?: QuickEntityRef) => {
    setExperienceMode('archive');
    if (entity) {
      navigateToEntity(entity);
    } else if (view) {
      setActiveView(view);
    }
  };

  const handleOpenReader = (chapterIndex = 0) => {
    setReaderChapterIdx(chapterIndex);
    setExperienceMode('reader');
  };

  // 数据修改 handlers
  const handleUpsertLore = (entry: LoreEntry) => {
    setDataset((prev) => {
      const exists = prev.loreEntries.some((l) => l.id === entry.id);
      const nextList = exists
        ? prev.loreEntries.map((l) => (l.id === entry.id ? entry : l))
        : [entry, ...prev.loreEntries];
      return { ...prev, loreEntries: nextList };
    });
  };

  const handleDeleteLore = (id: string) => {
    setDataset((prev) => ({
      ...prev,
      loreEntries: prev.loreEntries.filter((l) => l.id !== id)
    }));
  };

  const handleAddCharacter = (char: Character) => {
    setDataset((prev) => ({
      ...prev,
      characters: [...prev.characters, char]
    }));
  };

  const handleAddRelation = (rel: CharacterRelation) => {
    setDataset((prev) => ({
      ...prev,
      relations: [...prev.relations, rel]
    }));
  };

  const handleDeleteRelation = (relId: string) => {
    setDataset((prev) => ({
      ...prev,
      relations: prev.relations.filter((r) => r.id !== relId)
    }));
  };

  const handleAddTimelineEvent = (ev: TimelineEvent) => {
    setDataset((prev) => ({
      ...prev,
      timeline: [...prev.timeline, ev]
    }));
  };

  const handleAddCustomModule = (mod: CustomWorldModule) => {
    setDataset((prev) => ({
      ...prev,
      customModules: [...prev.customModules, mod]
    }));
  };

  const handleDeleteCustomModule = (id: string) => {
    setDataset((prev) => ({
      ...prev,
      customModules: prev.customModules.filter((m) => m.id !== id)
    }));
  };

  const handleUpsertMarker = (mapId: string, marker: MapMarker) => {
    setDataset((prev) => ({
      ...prev,
      maps: prev.maps.map((m) => {
        if (m.id !== mapId) return m;
        const exists = m.markers.some((mk) => mk.id === marker.id);
        return {
          ...m,
          markers: exists
            ? m.markers.map((mk) => (mk.id === marker.id ? marker : mk))
            : [...m.markers, marker]
        };
      })
    }));
  };

  const handleDeleteMarker = (mapId: string, markerId: string) => {
    setDataset((prev) => ({
      ...prev,
      maps: prev.maps.map((m) =>
        m.id !== mapId
          ? m
          : { ...m, markers: m.markers.filter((mk) => mk.id !== markerId) }
      )
    }));
  };

  const handleUpdateMapBaseImage = (mapId: string, dataUrl?: string) => {
    setDataset((prev) => ({
      ...prev,
      maps: prev.maps.map((m) =>
        m.id === mapId ? { ...m, customImageDataUrl: dataUrl } : m
      )
    }));
  };

  const handleAddMapLayer = (layer: WorldMapLayer) => {
    setDataset((prev) => ({
      ...prev,
      maps: [...prev.maps, layer]
    }));
  };

  const handleImportMarkdownAsLore = (entry: LoreEntry, filename: string) => {
    setDataset((prev) => ({
      ...prev,
      loreEntries: [entry, ...prev.loreEntries],
      sourceFiles: [
        ...prev.sourceFiles,
        {
          filename,
          importedAt: new Date().toLocaleDateString('zh-CN'),
          note: `通过档案工坊导入为设定卷宗《${entry.title}》。`
        }
      ]
    }));
    setSelectedLoreId(entry.id);
  };

  const handleResetToSource = () => {
    clearSavedDataset();
    setDataset(RESOLVED_DEFAULT_DATASET);
    setSelectedLoreId(RESOLVED_DEFAULT_DATASET.loreEntries[0]?.id ?? '');
    setActiveMapId(RESOLVED_DEFAULT_DATASET.maps[0]?.id ?? 'map-world-front');
    setSelectedMarkerId(null);
  };

  if (!gateUnlocked) {
    return <TeamAccessGate onUnlocked={() => setGateUnlocked(true)} />;
  }

  return (
    <DreamEggsProvider>
      {experienceMode === 'flagship' ? (
        <PromoFlagshipView
          dataset={visibleDataset}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onOpenReader={handleOpenReader}
          onEnterArchive={handleEnterArchive}
        />
      ) : experienceMode === 'reader' ? (
        <NovelReaderTheater
          key={`reader-${readerChapterIdx}`}
          initialChapterIndex={readerChapterIdx}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onBackToFlagship={() => setExperienceMode('flagship')}
          onEnterArchive={(entity) => handleEnterArchive(undefined, entity)}
        />
      ) : (
        <div className="app-shell">
          <Sidebar
            activeView={activeView}
            onSelectView={setActiveView}
            dataset={visibleDataset}
            theme={theme}
            onToggleTheme={() =>
              setTheme((t) => (t === 'observatory' ? 'eosara-paper' : 'observatory'))
            }
            creatorMode={creatorMode}
            onToggleCreatorMode={() => setCreatorMode((v) => !v)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenFlagship={() => setExperienceMode('flagship')}
            onOpenReader={() => handleOpenReader(0)}
          />

          <div className="main-column">
            <TopAtmosphereBar
              theme={theme}
              onSelectTheme={setTheme}
              customCursor={customCursor}
              onToggleCustomCursor={() => setCustomCursor((v) => !v)}
            />

            <main className="main-stage">
              {activeView === 'overview' && (
                <OverviewDashboard
                  dataset={visibleDataset}
                  theme={theme}
                  onSelectTheme={setTheme}
                  onNavigateView={setActiveView}
                  onSelectEntity={navigateToEntity}
                />
              )}

              {activeView === 'lore' && (
                <LoreCodexView
                  dataset={visibleDataset}
                  selectedLoreId={selectedLoreId}
                  onSelectLoreId={setSelectedLoreId}
                  onSelectEntity={(ref) => setQuickEntity(ref)}
                  onUpsertLore={handleUpsertLore}
                  onDeleteLore={handleDeleteLore}
                />
              )}

              {activeView === 'characters' && (
                <CharacterGraphView
                  dataset={visibleDataset}
                  creatorMode={creatorMode}
                  selectedCharacterId={selectedCharacterId}
                  onSelectCharacterId={setSelectedCharacterId}
                  onSelectEntity={navigateToEntity}
                  onAddCharacter={handleAddCharacter}
                  onAddRelation={handleAddRelation}
                  onDeleteRelation={handleDeleteRelation}
                />
              )}

              {activeView === 'worldview' && (
                <WorldviewStudioView
                  dataset={visibleDataset}
                  creatorMode={creatorMode}
                  onSelectEntity={navigateToEntity}
                  onAddTimelineEvent={handleAddTimelineEvent}
                  onAddCustomModule={handleAddCustomModule}
                  onDeleteCustomModule={handleDeleteCustomModule}
                />
              )}

              {activeView === 'maps' && (
                <InteractiveMapView
                  dataset={visibleDataset}
                  activeMapId={activeMapId}
                  selectedMarkerId={selectedMarkerId}
                  onSelectMapId={setActiveMapId}
                  onSelectMarkerId={setSelectedMarkerId}
                  onSelectEntity={navigateToEntity}
                  onUpsertMarker={handleUpsertMarker}
                  onDeleteMarker={handleDeleteMarker}
                  onUpdateMapBaseImage={handleUpdateMapBaseImage}
                  onAddMapLayer={handleAddMapLayer}
                />
              )}

              {!IS_PUBLIC_SITE && activeView === 'studio' && (
                <ArchiveManagerView
                  dataset={dataset}
                  onImportMarkdownAsLore={handleImportMarkdownAsLore}
                  onImportFullJson={(data) => setDataset(data)}
                  onResetToSource={handleResetToSource}
                />
              )}
            </main>
          </div>
        </div>
      )}

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        dataset={visibleDataset}
        onNavigateEntity={navigateToEntity}
      />

      <EntityQuickDrawer
        entity={quickEntity}
        dataset={visibleDataset}
        onClose={() => setQuickEntity(null)}
        onJumpToView={navigateToEntity}
      />

      <AtmosphereOverlays />
      <AstrolabeCursor enabled={customCursor} />
    </DreamEggsProvider>
  );
};

export default App;
