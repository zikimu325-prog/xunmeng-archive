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
      const customLore = (parsed?.loreEntries ?? []).filter((l) =>
        l.id.startsWith('lore-custom-')
      );
      const customChars = (parsed?.characters ?? []).filter((c) =>
        c.id.startsWith('char-custom-')
      );
      const customRels = (parsed?.relations ?? []).filter((r) =>
        r.id.startsWith('rel-custom-')
      );
      const customMods = (parsed?.customModules ?? []).filter((m) =>
        m.id.startsWith('mod-custom-')
      );
      const customTimeline = (parsed?.timeline ?? []).filter((t) =>
        t.id.startsWith('tl-custom-')
      );

      return {
        ...RESOLVED_DEFAULT_DATASET,
        loreEntries: [...customLore, ...RESOLVED_DEFAULT_DATASET.loreEntries],
        characters: [...RESOLVED_DEFAULT_DATASET.characters, ...customChars],
        relations: [...RESOLVED_DEFAULT_DATASET.relations, ...customRels],
        customModules: [...RESOLVED_DEFAULT_DATASET.customModules, ...customMods],
        timeline: [...RESOLVED_DEFAULT_DATASET.timeline, ...customTimeline]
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

export function saveDataset(dataset: ArchiveDataset): void {
  if (IS_PUBLIC_SITE) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // ignore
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
