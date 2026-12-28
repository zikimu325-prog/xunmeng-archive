import type { ArchiveDataset } from '../types/world';
import {
  RESOLVED_ARCHIVE_VERSION,
  RESOLVED_DEFAULT_DATASET
} from '../data/datasetProvider';
import { IS_PUBLIC_SITE } from '../config/siteMode';

const STORAGE_KEY = 'xunmeng-archive-dataset-v2';
const THEME_KEY = 'xunmeng-archive-theme-v1';
const CREATOR_MODE_KEY = 'xunmeng-archive-creator-mode-v1';
const CUSTOM_CURSOR_KEY = 'xunmeng-archive-cursor-v1';
const STUDIO_GUIDE_KEY = 'xunmeng-studio-guide-v1';
const READER_STATE_KEY = 'xunmeng-reader-state-v1';

export interface SaveDatasetResult {
  ok: boolean;
  error?: string;
}

export interface StudioGuideState {
  completedWorkflows: string[];
  collapsedHints: string[];
  lastWorkflowId?: string;
}

export interface ReaderPersistedState {
  chapterIdx: number;
  fontScale?: 'standard' | 'relaxed';
}

export type ThemeMode =
  | 'observatory'
  | 'eosara-paper'
  | 'eosara-ink'
  | 'eosara-sand'
  | 'parchment';

export interface ThemeOptionMeta {
  id: ThemeMode;
  shortLabel: string;
  label: string;
  swatchBg: string;
  swatchAccent: string;
  isDark: boolean;
}

export const THEME_OPTIONS: ThemeOptionMeta[] = [
  {
    id: 'observatory',
    shortLabel: '黑曜石结构红',
    label: 'MONOLITH · 黑曜石结构红',
    swatchBg: '#08090c',
    swatchAccent: '#e63928',
    isDark: true
  },
  {
    id: 'eosara-paper',
    shortLabel: '生朝漠暖纸',
    label: 'EOSARA · 生朝漠暖纸厚涂',
    swatchBg: '#efeae0',
    swatchAccent: '#b4472b',
    isDark: false
  },
  {
    id: 'eosara-ink',
    shortLabel: '生朝漠焦墨',
    label: 'EOSARA · 焦土深墨',
    swatchBg: '#15120f',
    swatchAccent: '#d9793f',
    isDark: true
  },
  {
    id: 'eosara-sand',
    shortLabel: '暖沙手卷',
    label: 'EOSARA · 暖沙手卷',
    swatchBg: '#e9dfcc',
    swatchAccent: '#a23d22',
    isDark: false
  },
  {
    id: 'parchment',
    shortLabel: '瑞士策展白',
    label: 'SWISS · 瑞士策展白',
    swatchBg: '#f4f3ee',
    swatchAccent: '#d92b1c',
    isDark: false
  }
];

export function loadSavedDataset(): ArchiveDataset {
  if (IS_PUBLIC_SITE) {
    return RESOLVED_DEFAULT_DATASET;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return RESOLVED_DEFAULT_DATASET;
    const parsed = JSON.parse(raw) as Partial<ArchiveDataset>;
    if (
      !parsed ||
      parsed.version !== RESOLVED_ARCHIVE_VERSION ||
      !Array.isArray(parsed.loreEntries) ||
      !Array.isArray(parsed.characters)
    ) {
      const isValidItem = <T extends { id?: unknown }>(item: T | null | undefined): item is T & { id: string } =>
        Boolean(item) && typeof item?.id === 'string';

      const customLore = (Array.isArray(parsed?.loreEntries) ? parsed.loreEntries : []).filter(
        (l) => isValidItem(l) && l.id.startsWith('lore-custom-')
      );
      const customChars = (Array.isArray(parsed?.characters) ? parsed.characters : []).filter(
        (c) => isValidItem(c) && c.id.startsWith('char-custom-')
      );
      const customRels = (Array.isArray(parsed?.relations) ? parsed.relations : []).filter(
        (r) => isValidItem(r) && r.id.startsWith('rel-custom-')
      );
      const customMods = (Array.isArray(parsed?.customModules) ? parsed.customModules : []).filter(
        (m) => isValidItem(m) && m.id.startsWith('mod-custom-')
      );
      const customTimeline = (Array.isArray(parsed?.timeline) ? parsed.timeline : []).filter(
        (t) => isValidItem(t) && t.id.startsWith('tl-custom-')
      );
      const parsedMaps = Array.isArray(parsed?.maps) ? parsed.maps.filter(isValidItem) : [];
      const customMaps = parsedMaps.filter((m) => m.id.startsWith('map-custom-'));
      const mergedDefaultMaps = RESOLVED_DEFAULT_DATASET.maps.map((baseMap) => {
        const prevMap = parsedMaps.find((pm) => pm.id === baseMap.id);
        if (!prevMap) return baseMap;
        const customMarkers = (Array.isArray(prevMap.markers) ? prevMap.markers : []).filter(
          (mk) => isValidItem(mk) && mk.id.startsWith('mk-custom-')
        );
        return {
          ...baseMap,
          customImageDataUrl: prevMap.customImageDataUrl ?? baseMap.customImageDataUrl,
          markers: [...baseMap.markers, ...customMarkers]
        };
      });

      return {
        ...RESOLVED_DEFAULT_DATASET,
        loreEntries: [...customLore, ...RESOLVED_DEFAULT_DATASET.loreEntries],
        characters: [...RESOLVED_DEFAULT_DATASET.characters, ...customChars],
        relations: [...RESOLVED_DEFAULT_DATASET.relations, ...customRels],
        customModules: [...RESOLVED_DEFAULT_DATASET.customModules, ...customMods],
        timeline: [...RESOLVED_DEFAULT_DATASET.timeline, ...customTimeline],
        maps: [...mergedDefaultMaps, ...customMaps]
      };
    }

    return {
      ...RESOLVED_DEFAULT_DATASET,
      ...parsed,
      loreEntries: parsed.loreEntries ?? RESOLVED_DEFAULT_DATASET.loreEntries,
      characters: parsed.characters ?? RESOLVED_DEFAULT_DATASET.characters,
      relations: parsed.relations ?? RESOLVED_DEFAULT_DATASET.relations,
      factions: parsed.factions ?? RESOLVED_DEFAULT_DATASET.factions,
      timeline: parsed.timeline ?? RESOLVED_DEFAULT_DATASET.timeline,
      customModules: parsed.customModules ?? RESOLVED_DEFAULT_DATASET.customModules,
      maps: parsed.maps ?? RESOLVED_DEFAULT_DATASET.maps,
      sourceFiles: parsed.sourceFiles ?? RESOLVED_DEFAULT_DATASET.sourceFiles
    };
  } catch {
    return RESOLVED_DEFAULT_DATASET;
  }
}

export function saveDataset(dataset: ArchiveDataset): SaveDatasetResult {
  if (IS_PUBLIC_SITE) return { ok: true };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014);
    if (isQuota) {
      return {
        ok: false,
        error: '浏览器本地存储空间已满，建议压缩自定义底图或及时导出 JSON 备份。'
      };
    }
    return {
      ok: false,
      error: '本地存档写入失败，请及时在档案工坊导出 JSON 备份。'
    };
  }
}

export function clearSavedDataset(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (
      val === 'observatory' ||
      val === 'eosara-paper' ||
      val === 'eosara-ink' ||
      val === 'eosara-sand' ||
      val === 'parchment'
    ) {
      return val;
    }
  } catch {
    // ignore
  }
  return 'observatory';
}

export function saveThemeMode(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadCreatorMode(): boolean {
  if (IS_PUBLIC_SITE) return false;
  try {
    const val = localStorage.getItem(CREATOR_MODE_KEY);
    if (val === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}

export function saveCreatorMode(enabled: boolean): void {
  if (IS_PUBLIC_SITE) return;
  try {
    localStorage.setItem(CREATOR_MODE_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function loadCustomCursorEnabled(): boolean {
  try {
    const val = localStorage.getItem(CUSTOM_CURSOR_KEY);
    if (val === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}

export function saveCustomCursorEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(CUSTOM_CURSOR_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function loadStudioGuideState(): StudioGuideState {
  if (IS_PUBLIC_SITE) {
    return { completedWorkflows: [], collapsedHints: [] };
  }
  try {
    const raw = localStorage.getItem(STUDIO_GUIDE_KEY);
    if (!raw) return { completedWorkflows: [], collapsedHints: [] };
    const parsed = JSON.parse(raw) as Partial<StudioGuideState>;
    return {
      completedWorkflows: Array.isArray(parsed.completedWorkflows)
        ? parsed.completedWorkflows
        : [],
      collapsedHints: Array.isArray(parsed.collapsedHints) ? parsed.collapsedHints : [],
      lastWorkflowId: typeof parsed.lastWorkflowId === 'string' ? parsed.lastWorkflowId : undefined
    };
  } catch {
    return { completedWorkflows: [], collapsedHints: [] };
  }
}

export function saveStudioGuideState(state: StudioGuideState): void {
  if (IS_PUBLIC_SITE) return;
  try {
    localStorage.setItem(STUDIO_GUIDE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function clearStudioGuideState(): void {
  if (IS_PUBLIC_SITE) return;
  try {
    localStorage.removeItem(STUDIO_GUIDE_KEY);
  } catch {
    // ignore
  }
}

export function loadReaderState(): ReaderPersistedState | null {
  try {
    const raw = localStorage.getItem(READER_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReaderPersistedState>;
    if (typeof parsed.chapterIdx !== 'number' || Number.isNaN(parsed.chapterIdx)) {
      return null;
    }
    return {
      chapterIdx: Math.max(0, Math.floor(parsed.chapterIdx)),
      fontScale: parsed.fontScale === 'relaxed' ? 'relaxed' : 'standard'
    };
  } catch {
    return null;
  }
}

export function saveReaderState(state: ReaderPersistedState): void {
  try {
    localStorage.setItem(READER_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
