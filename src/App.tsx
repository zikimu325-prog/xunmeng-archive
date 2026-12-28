import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  IS_STUDIO_SITE,
  isTeamGateUnlocked
} from './config/siteMode';
import {
  getWorkflowById,
  getWorkflowByView,
  type WorldviewGuideTab
} from './config/studioGuideData';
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
import { StudioGuideDrawer } from './components/studio/StudioGuideDrawer';
import { DreamEggsProvider, useDreamEggs } from './components/DreamEggsContext';
import { AtmosphereOverlays, TopAtmosphereBar } from './components/AtmosphereChrome';
import { AstrolabeCursor } from './components/AstrolabeCursor';
import { PromoFlagshipView } from './components/PromoFlagshipView';
import { NovelReaderTheater } from './components/NovelReaderTheater';
import { soundscape } from './utils/soundscape';

type ExperienceMode = 'flagship' | 'archive' | 'reader';

function parseHashMode(): ExperienceMode | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace('#', '').trim();
  if (hash === 'archive' || hash === 'flagship' || hash === 'reader') {
    return hash;
  }
  return null;
}

const AppContent: React.FC = () => {
  const { showToast } = useDreamEggs();
  const [dataset, setDataset] = useState<ArchiveDataset>(() => loadSavedDataset());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [creatorMode, setCreatorMode] = useState<boolean>(() => loadCreatorMode());
  const [customCursor, setCustomCursor] = useState<boolean>(() => loadCustomCursorEnabled());
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>(() => {
    return parseHashMode() ?? (IS_PUBLIC_SITE ? 'flagship' : 'archive');
  });
  const [readerChapterIdx, setReaderChapterIdx] = useState<number | undefined>(undefined);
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

  // 全局搜索、快速抽屉与移动端菜单抽屉
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickEntity, setQuickEntity] = useState<QuickEntityRef | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Studio 编辑引导与定位高亮状态（仅 IS_STUDIO_SITE 有效）
  const [studioGuideOpen, setStudioGuideOpen] = useState(false);
  const [studioGuideWorkflowId, setStudioGuideWorkflowId] = useState<string | null>(null);
  const [studioSpotlight, setStudioSpotlight] = useState<string | null>(null);
  const [requestedWorldviewTab, setRequestedWorldviewTab] = useState<{
    tab: WorldviewGuideTab;
    nonce: number;
  } | null>(null);
  const tabNonceRef = useRef(0);
  const spotlightTimerRef = useRef<number | null>(null);
  const quotaWarnedRef = useRef(false);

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
    const res = saveDataset(dataset);
    if (!res.ok && res.error) {
      if (!quotaWarnedRef.current) {
        quotaWarnedRef.current = true;
        showToast(res.error);
      }
    } else if (res.ok) {
      quotaWarnedRef.current = false;
    }
  }, [dataset, showToast]);

  // Public 构建下强制禁止切入 studio 视图
  useEffect(() => {
    if (IS_PUBLIC_SITE && activeView === 'studio') {
      setActiveView('overview');
    }
  }, [activeView]);

  // URL Hash 双向同步（#flagship / #reader / #archive）
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const expectedHash = `#${experienceMode}`;
    if (window.location.hash !== expectedHash) {
      window.history.replaceState(null, '', expectedHash);
    }
  }, [experienceMode]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashMode();
      if (next) {
        setExperienceMode(next);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // 全局快捷键 Ctrl/Cmd + K 打开搜索 & Esc 关闭移动端菜单
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape' && mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    return () => {
      if (spotlightTimerRef.current) {
        window.clearTimeout(spotlightTimerRef.current);
      }
    };
  }, []);

  const handleSelectView = useCallback((view: ViewId) => {
    if (IS_PUBLIC_SITE && view === 'studio') {
      setActiveView('overview');
      return;
    }
    setActiveView(view);
  }, []);

  const triggerSpotlight = useCallback((targetId: string) => {
    setStudioSpotlight(targetId);
    if (spotlightTimerRef.current) {
      window.clearTimeout(spotlightTimerRef.current);
    }
    spotlightTimerRef.current = window.setTimeout(() => {
      setStudioSpotlight(null);
      spotlightTimerRef.current = null;
    }, 2800);
  }, []);

  const navigateToStudioWorkflow = useCallback(
    (workflowId: string) => {
      if (IS_PUBLIC_SITE) return;
      const wf = getWorkflowById(workflowId);
      if (!wf) return;
      setExperienceMode('archive');
      setActiveView(wf.view);
      if (wf.view === 'worldview' && wf.worldviewTab) {
        tabNonceRef.current += 1;
        setRequestedWorldviewTab({
          tab: wf.worldviewTab,
          nonce: tabNonceRef.current
        });
      }
      triggerSpotlight(wf.targetId);
    },
    [triggerSpotlight]
  );

  const handleOpenStudioGuide = useCallback(
    (workflowId?: string) => {
      if (IS_PUBLIC_SITE) return;
      const fallbackWf = getWorkflowByView(activeView);
      setStudioGuideWorkflowId(workflowId || fallbackWf?.id || null);
      setStudioGuideOpen(true);
    },
    [activeView]
  );

  /**
   * 依据“上帝密级开关”生成当前可见数据集：
   * - 开启上帝密级：完整展示所有创作者底稿、剧透角色、绝密关系与隐藏实验室坐标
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
      handleSelectView(view);
    }
  };

  const handleOpenReader = (chapterIndex?: number) => {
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

  const handleUpdateCharacter = (char: Character) => {
    setDataset((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === char.id ? char : c))
    }));
  };

  const handleDeleteCharacter = (charId: string) => {
    setDataset((prev) => ({
      ...prev,
      characters: prev.characters.filter((c) => c.id !== charId),
      relations: prev.relations.filter(
        (r) => r.source !== charId && r.target !== charId
      )
    }));
    setSelectedCharacterId((prev) => (prev === charId ? null : prev));
  };

  const handleAddRelation = (rel: CharacterRelation) => {
    setDataset((prev) => ({
      ...prev,
      relations: [...prev.relations, rel]
    }));
  };

  const handleUpdateRelation = (rel: CharacterRelation) => {
    setDataset((prev) => ({
      ...prev,
      relations: prev.relations.map((r) => (r.id === rel.id ? rel : r))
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

  const handleUpdateTimelineEvent = (ev: TimelineEvent) => {
    setDataset((prev) => ({
      ...prev,
      timeline: prev.timeline.map((t) => (t.id === ev.id ? ev : t))
    }));
  };

  const handleDeleteTimelineEvent = (evId: string) => {
    setDataset((prev) => ({
      ...prev,
      timeline: prev.timeline.filter((t) => t.id !== evId)
    }));
  };

  const handleAddCustomModule = (mod: CustomWorldModule) => {
    setDataset((prev) => ({
      ...prev,
      customModules: [...prev.customModules, mod]
    }));
  };

  const handleUpdateCustomModule = (mod: CustomWorldModule) => {
    setDataset((prev) => ({
      ...prev,
      customModules: prev.customModules.map((m) => (m.id === mod.id ? mod : m))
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

  const handleUpdateMapLayer = (layer: WorldMapLayer) => {
    setDataset((prev) => ({
      ...prev,
      maps: prev.maps.map((m) => (m.id === layer.id ? layer : m))
    }));
  };

  const handleDeleteMapLayer = (mapId: string) => {
    if (activeMapId === mapId) {
      const nextMaps = dataset.maps.filter((m) => m.id !== mapId);
      setActiveMapId(nextMaps[0]?.id ?? '');
      setSelectedMarkerId(null);
    }
    setDataset((prev) => ({
      ...prev,
      maps: prev.maps.filter((m) => m.id !== mapId)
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

  const studioGuideCallback = IS_STUDIO_SITE ? handleOpenStudioGuide : undefined;

  return (
    <>
      {experienceMode === 'flagship' ? (
        <PromoFlagshipView
          dataset={visibleDataset}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onOpenReader={handleOpenReader}
          onEnterArchive={handleEnterArchive}
          onOpenSearch={() => setSearchOpen(true)}
        />
      ) : experienceMode === 'reader' ? (
        <NovelReaderTheater
          key={`reader-${readerChapterIdx ?? 'saved'}`}
          initialChapterIndex={readerChapterIdx}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onBackToFlagship={() => setExperienceMode('flagship')}
          onEnterArchive={(entity) => handleEnterArchive(undefined, entity)}
          onOpenSearch={() => setSearchOpen(true)}
        />
      ) : (
        <div className="app-shell">
          <Sidebar
            activeView={activeView}
            onSelectView={handleSelectView}
            dataset={visibleDataset}
            theme={theme}
            onToggleTheme={() =>
              setTheme((t) => (t === 'observatory' ? 'eosara-paper' : 'observatory'))
            }
            creatorMode={creatorMode}
            onToggleCreatorMode={() => setCreatorMode((v) => !v)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenFlagship={() => setExperienceMode('flagship')}
            onOpenReader={() => handleOpenReader()}
            onOpenStudioGuide={
              IS_STUDIO_SITE ? () => handleOpenStudioGuide() : undefined
            }
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
          />

          <div className="main-column">
            <TopAtmosphereBar
              theme={theme}
              onSelectTheme={setTheme}
              customCursor={customCursor}
              onToggleCustomCursor={() => setCustomCursor((v) => !v)}
              onOpenMobileNav={() => setMobileNavOpen(true)}
              onOpenStudioGuide={
                IS_STUDIO_SITE ? () => handleOpenStudioGuide() : undefined
              }
            />

            <main className="main-stage">
              {activeView === 'overview' && (
                <OverviewDashboard
                  dataset={visibleDataset}
                  theme={theme}
                  onSelectTheme={setTheme}
                  onNavigateView={handleSelectView}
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
                  studioSpotlight={studioSpotlight}
                  onOpenStudioGuide={studioGuideCallback}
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
                  onUpdateCharacter={handleUpdateCharacter}
                  onDeleteCharacter={handleDeleteCharacter}
                  onAddRelation={handleAddRelation}
                  onUpdateRelation={handleUpdateRelation}
                  onDeleteRelation={handleDeleteRelation}
                  studioSpotlight={studioSpotlight}
                  onOpenStudioGuide={studioGuideCallback}
                />
              )}

              {activeView === 'worldview' && (
                <WorldviewStudioView
                  dataset={visibleDataset}
                  creatorMode={creatorMode}
                  onSelectEntity={navigateToEntity}
                  requestedTab={requestedWorldviewTab}
                  onAddTimelineEvent={handleAddTimelineEvent}
                  onUpdateTimelineEvent={handleUpdateTimelineEvent}
                  onDeleteTimelineEvent={handleDeleteTimelineEvent}
                  onAddCustomModule={handleAddCustomModule}
                  onUpdateCustomModule={handleUpdateCustomModule}
                  onDeleteCustomModule={handleDeleteCustomModule}
                  studioSpotlight={studioSpotlight}
                  onOpenStudioGuide={studioGuideCallback}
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
                  onUpdateMapLayer={handleUpdateMapLayer}
                  onDeleteMapLayer={handleDeleteMapLayer}
                  studioSpotlight={studioSpotlight}
                  onOpenStudioGuide={studioGuideCallback}
                />
              )}

              {!IS_PUBLIC_SITE && activeView === 'studio' && (
                <ArchiveManagerView
                  dataset={dataset}
                  onImportMarkdownAsLore={handleImportMarkdownAsLore}
                  onImportFullJson={(data) => setDataset(data)}
                  onResetToSource={handleResetToSource}
                  onJumpToLore={(loreId: string) => {
                    setSelectedLoreId(loreId);
                    handleSelectView('lore');
                  }}
                  studioSpotlight={studioSpotlight}
                  onOpenStudioGuide={studioGuideCallback}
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

      {IS_STUDIO_SITE && (
        <StudioGuideDrawer
          open={studioGuideOpen}
          activeWorkflowId={studioGuideWorkflowId}
          activeView={activeView}
          onClose={() => setStudioGuideOpen(false)}
          onNavigateWorkflow={navigateToStudioWorkflow}
        />
      )}

      <AtmosphereOverlays />
      <AstrolabeCursor enabled={customCursor} />
    </>
  );
};

export const App: React.FC = () => {
  const [gateUnlocked, setGateUnlocked] = useState<boolean>(() => isTeamGateUnlocked());

  if (!gateUnlocked) {
    return <TeamAccessGate onUnlocked={() => setGateUnlocked(true)} />;
  }

  return (
    <DreamEggsProvider>
      <AppContent />
    </DreamEggsProvider>
  );
};

export default App;
