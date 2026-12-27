export type ViewId =
  | 'overview'
  | 'lore'
  | 'characters'
  | 'worldview'
  | 'maps'
  | 'studio';

export type LoreCategory =
  | 'overview'
  | 'multiverse'
  | 'cosmology'
  | 'power-tech'
  | 'factions'
  | 'geography'
  | 'characters'
  | 'naming'
  | 'novel'
  | 'game'
  | 'creator'
  | 'promo';

export interface LoreEntry {
  id: string;
  code: string;
  title: string;
  subtitle?: string;
  category: LoreCategory;
  tags: string[];
  summary: string;
  sourceFile: string;
  updatedAt: string;
  status: 'canonical' | 'draft' | 'expanding';
  /** 是否属于创作者上帝视角密级档案（可在侧边栏一键隐藏剧透） */
  creatorSecret?: boolean;
  content: string;
  relatedCharacterIds?: string[];
  relatedMarkerIds?: string[];
  relatedFactionIds?: string[];
}

export type CharacterGroup =
  | 'seekers'
  | 'wanderers'
  | 'visionaries'
  | 'shadows'
  | 'pillars'
  | 'scholars'
  | 'other';

export type CharacterVolume = 'vol1' | 'vol2' | 'vol3' | 'vol4' | 'history';

export interface Character {
  id: string;
  name: string;
  alias?: string;
  /** 官方符号语言名称（西文正名） */
  symbolName?: string;
  /** 学院/失调境界面观测档案代号 */
  archiveCode?: string;
  /** 所属群像人物全档案分卷 */
  volume?: CharacterVolume;
  title: string;
  group: CharacterGroup;
  factionId: string;
  factionName: string;
  region: string;
  archetype: string;
  phaseRank?: string;
  powerTag?: string;
  signatureItem?: string;
  summary: string;
  details: string;
  /** 创作者幕后绝密补充（仅上帝视角可见） */
  secretNote?: string;
  creatorSecret?: boolean;
  tags: string[];
  workScope: 'novel' | 'game' | 'both';
  initialX?: number;
  initialY?: number;
  relatedLoreIds?: string[];
  relatedMarkerIds?: string[];
}

export type RelationType =
  | 'bond'
  | 'mentorship'
  | 'faction'
  | 'conflict'
  | 'journey'
  | 'echo'
  | 'secret';

export interface CharacterRelation {
  id: string;
  source: string;
  target: string;
  type: RelationType;
  label: string;
  description: string;
  directed?: boolean;
  strength: 1 | 2 | 3;
  confirmed: boolean;
  creatorSecret?: boolean;
}

export interface Faction {
  id: string;
  name: string;
  englishName?: string;
  westernProperName?: string;
  region: string;
  stance: string;
  orientation: 'phase' | 'tech' | 'hybrid' | 'faith' | 'trade' | 'abyss';
  summary: string;
  coreTension: string;
  underlyingStance?: string;
  /** 创作者上帝视角底层秘辛 */
  creatorSecretNote?: string;
  tags: string[];
  color: string;
  relatedLoreIds?: string[];
  relatedMarkerIds?: string[];
}

export interface PhaseTier {
  rank: number;
  name: string;
  enName: string;
  stageLabel: string;
  metaphor: string;
  manifestation: string;
  lifespanScale: string;
  powerIndex: string;
  representatives: string;
  mechanism: string;
  risk: string;
  color: string;
}

export interface FusionSchool {
  id: string;
  name: string;
  region: string;
  mechanism: string;
  riskAndLimit: string;
}

export interface BrainRuleItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
}

export interface TechComparisonItem {
  id: string;
  dimension: string;
  phaseSide: string;
  techSide: string;
  clashNote: string;
}

export interface TimelineEvent {
  id: string;
  era: string;
  yearLabel: string;
  title: string;
  scope: 'world' | 'novel' | 'game';
  summary: string;
  tags: string[];
  creatorSecret?: boolean;
  relatedLoreIds?: string[];
}

export interface CustomWorldModule {
  id: string;
  title: string;
  category: string;
  badge: string;
  summary: string;
  bullets: string[];
  accentColor: string;
  sourceFile?: string;
  creatorSecret?: boolean;
}

export interface GameFeatureCard {
  id: string;
  index: string;
  title: string;
  tagline: string;
  highlights: string[];
}

export interface PlaceNameEntry {
  id: string;
  regionGroup: 'global' | 'eosara' | 'mainland' | 'outer';
  zhName: string;
  englishGloss: string;
  westernProper: string;
  etymology: string;
}

export type MapThemeType = 'world-front' | 'world-back' | 'eosara' | 'academy' | 'custom';

export interface MapZone {
  id: string;
  name: string;
  type: 'continent' | 'hazard' | 'sea' | 'desert' | 'mist' | 'territory' | 'forest';
  path: string;
  fill: string;
  stroke: string;
  labelX: number;
  labelY: number;
  description: string;
}

export interface MapMarker {
  id: string;
  mapId: string;
  name: string;
  westernName?: string;
  subtitle?: string;
  x: number;
  y: number;
  kind:
    | 'capital'
    | 'city'
    | 'hazard'
    | 'landmark'
    | 'mobile'
    | 'portal'
    | 'port'
    | 'mystery'
    | 'hq';
  factionId?: string;
  color: string;
  summary: string;
  details: string;
  creatorSecret?: boolean;
  tags: string[];
  relatedLoreIds?: string[];
  relatedCharacterIds?: string[];
}

export interface MapRoute {
  id: string;
  mapId: string;
  name: string;
  kind: 'trade' | 'secret' | 'nomad' | 'story' | 'abyss' | 'current';
  points: Array<[number, number]>;
  color: string;
  dashed?: boolean;
  creatorSecret?: boolean;
  description: string;
}

export interface WorldMapLayer {
  id: string;
  name: string;
  subtitle: string;
  scaleLabel: string;
  theme: MapThemeType;
  width: number;
  height: number;
  description: string;
  customImageDataUrl?: string;
  zones: MapZone[];
  markers: MapMarker[];
  routes: MapRoute[];
}

export interface ArchiveDataset {
  version: string;
  loreEntries: LoreEntry[];
  characters: Character[];
  relations: CharacterRelation[];
  factions: Faction[];
  timeline: TimelineEvent[];
  customModules: CustomWorldModule[];
  maps: WorldMapLayer[];
  sourceFiles: Array<{
    filename: string;
    importedAt: string;
    note: string;
  }>;
}

export type QuickEntityRef =
  | { kind: 'lore'; id: string }
  | { kind: 'character'; id: string }
  | { kind: 'faction'; id: string }
  | { kind: 'marker'; id: string; mapId: string };
