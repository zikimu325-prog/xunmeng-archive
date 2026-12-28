import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crosshair,
  Download,
  Edit3,
  Layers,
  Link2,
  Lock,
  MapPin,
  Maximize2,
  Moon,
  Orbit,
  Plus,
  Scan,
  ScrollText,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type {
  ArchiveDataset,
  Character,
  CharacterGroup,
  CharacterRelation,
  CharacterVolume,
  QuickEntityRef,
  RelationType
} from '../types/world';
import {
  CHARACTER_GROUP_META,
  CHARACTER_VOLUME_META,
  RELATION_TYPE_META
} from '../data/characters';
import { IS_PUBLIC_SITE, IS_STUDIO_SITE } from '../config/siteMode';
import { StudioInlineHint } from './studio/StudioInlineHint';
import { useDreamEggs } from './DreamEggsContext';
import {
  computeConstellationLayout,
  computeDegreeMap,
  computeEgoLayout,
  computeNeighborhood,
  computeOrbitalLayout,
  computeSpaciousForceLayout,
  GRAPH_CX,
  GRAPH_CY,
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
  type GraphLayoutMode,
  type NodePos,
  type SectorHalo
} from '../utils/constellationLayout';
import {
  renderConstellationPlate,
  type GraphPlateStyle
} from '../utils/constellationPlate';
import {
  CharacterMedallionNode,
  ConstellationEdgesLayer,
  resolvePlateAccent,
  SectorHalosLayer
} from './ConstellationNodes';

interface CharacterGraphViewProps {
  dataset: ArchiveDataset;
  creatorMode: boolean;
  selectedCharacterId: string | null;
  onSelectCharacterId: (id: string | null) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
  onAddCharacter: (char: Character) => void;
  onUpdateCharacter?: (char: Character) => void;
  onDeleteCharacter?: (charId: string) => void;
  onAddRelation: (rel: CharacterRelation) => void;
  onUpdateRelation?: (rel: CharacterRelation) => void;
  onDeleteRelation: (relId: string) => void;
  studioSpotlight?: string | null;
  onOpenStudioGuide?: (workflowId: string) => void;
}

const CANON_ANGEL_PATTERN = /天使|戒律空庭|惩戒院|Curia\s*Disciplinae/i;

function parseTagsInput(raw: string, fallback: string[] = []): string[] {
  const list = raw
    .split(/[,，、\s]+/)
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean);
  return list.length > 0 ? Array.from(new Set(list)) : fallback;
}

export const CharacterGraphView: React.FC<CharacterGraphViewProps> = ({
  dataset,
  creatorMode,
  selectedCharacterId,
  onSelectCharacterId,
  onSelectEntity,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
  onAddRelation,
  onUpdateRelation,
  onDeleteRelation,
  studioSpotlight,
  onOpenStudioGuide
}) => {
  const { reportCharacterPoke } = useDreamEggs();
  const [layoutMode, setLayoutMode] = useState<GraphLayoutMode>('constellation');
  const [plateStyle, setPlateStyle] = useState<GraphPlateStyle>('starlight');
  const [legendOpen, setLegendOpen] = useState(false);

  const [volumeFilter, setVolumeFilter] = useState<CharacterVolume | 'all'>('all');
  const [groupFilter, setGroupFilter] = useState<CharacterGroup | 'all'>('all');
  const [relTypeFilter, setRelTypeFilter] = useState<RelationType | 'all'>('all');
  const [onlyConfirmed, setOnlyConfirmed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredCharId, setHoveredCharId] = useState<string | null>(null);
  const [selectedRelId, setSelectedRelId] = useState<string | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [fitFeedback, setFitFeedback] = useState<string | null>(null);
  const fitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!studioSpotlight) return;
    if (studioSpotlight !== 'char-add' && studioSpotlight !== 'rel-add') return;
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector(
        `[data-studio-target="${studioSpotlight}"]`
      ) as HTMLElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    });
    return () => cancelAnimationFrame(raf);
  }, [studioSpotlight]);

  useEffect(() => {
    return () => {
      if (fitTimerRef.current) window.clearTimeout(fitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  // 度中心性（用于决定徽章大小与卫星星点数量）
  const degreeMap = useMemo(
    () => computeDegreeMap(dataset.characters, dataset.relations),
    [dataset.characters, dataset.relations]
  );

  // 初始化采用六大阵营星域防重叠布局
  const initialConstellation = useMemo(
    () => computeConstellationLayout(dataset.characters, dataset.relations),
    [dataset.characters, dataset.relations]
  );

  const [positions, setPositions] = useState<Record<string, NodePos>>(
    () => initialConstellation.positions
  );
  const [sectors, setSectors] = useState<SectorHalo[]>(() => initialConstellation.sectors);

  // 缩放平移状态
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<NodePos>({ x: 0, y: 0 });
  const dragStateRef = useRef<
    | {
        mode: 'node';
        id: string;
        startClientX: number;
        startClientY: number;
        origX: number;
        origY: number;
      }
    | {
        mode: 'pan';
        startClientX: number;
        startClientY: number;
        origPanX: number;
        origPanY: number;
      }
    | null
  >(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // 新增 / 编辑人物与关系面板（仅 Studio 模式启用）
  const [editorMode, setEditorMode] = useState<
    'none' | 'add-char' | 'edit-char' | 'add-rel'
  >('none');

  // 人物表单字段（新增 & 编辑共用状态）
  const [charName, setCharName] = useState('');
  const [charTitle, setCharTitle] = useState('');
  const [charSymbolName, setCharSymbolName] = useState('');
  const [charArchiveCode, setCharArchiveCode] = useState('');
  const [charVolume, setCharVolume] = useState<CharacterVolume | ''>('vol1');
  const [charGroup, setCharGroup] = useState<CharacterGroup>('seekers');
  const [charFaction, setCharFaction] = useState('学院城');
  const [charRegion, setCharRegion] = useState('主大陆');
  const [charPhaseRank, setCharPhaseRank] = useState('');
  const [charPowerTag, setCharPowerTag] = useState('');
  const [charSignatureItem, setCharSignatureItem] = useState('');
  const [charTags, setCharTags] = useState('');
  const [charSummary, setCharSummary] = useState('');
  const [charDetails, setCharDetails] = useState('');
  const [charCreatorSecret, setCharCreatorSecret] = useState(false);
  const [charSecretNote, setCharSecretNote] = useState('');
  const [charFormError, setCharFormError] = useState<string | null>(null);

  // 新增关系表单字段
  const [relSource, setRelSource] = useState(dataset.characters[0]?.id ?? '');
  const [relTarget, setRelTarget] = useState(dataset.characters[1]?.id ?? '');
  const [relType, setRelType] = useState<RelationType>('bond');
  const [relLabel, setRelLabel] = useState('');
  const [relDesc, setRelDesc] = useState('');
  const [relDirected, setRelDirected] = useState(false);
  const [relStrength, setRelStrength] = useState<1 | 2 | 3>(2);
  const [relConfirmed, setRelConfirmed] = useState(true);
  const [relCreatorSecret, setRelCreatorSecret] = useState(false);
  const [relError, setRelError] = useState<string | null>(null);

  // 选中关系内联编辑状态
  const [isEditingSelectedRel, setIsEditingSelectedRel] = useState(false);
  const [editRelSource, setEditRelSource] = useState('');
  const [editRelTarget, setEditRelTarget] = useState('');
  const [editRelType, setEditRelType] = useState<RelationType>('bond');
  const [editRelLabel, setEditRelLabel] = useState('');
  const [editRelDesc, setEditRelDesc] = useState('');
  const [editRelDirected, setEditRelDirected] = useState(false);
  const [editRelStrength, setEditRelStrength] = useState<1 | 2 | 3>(2);
  const [editRelConfirmed, setEditRelConfirmed] = useState(true);
  const [editRelSecret, setEditRelSecret] = useState(false);
  const [editRelError, setEditRelError] = useState<string | null>(null);

  // 删除二次确认状态
  const [confirmDeleteCharId, setConfirmDeleteCharId] = useState<string | null>(null);
  const [confirmDeleteRelId, setConfirmDeleteRelId] = useState<string | null>(null);

  // 当数据集增减人物或切换模式时自动维护坐标
  useEffect(() => {
    setPositions((prev) => {
      let missing = false;
      for (const c of dataset.characters) {
        if (!prev[c.id]) {
          missing = true;
          break;
        }
      }
      if (!missing) return prev;
      const fresh = computeConstellationLayout(dataset.characters, dataset.relations);
      setSectors(fresh.sectors);
      return { ...fresh.positions, ...prev };
    });
  }, [dataset.characters, dataset.relations]);

  // 切换布局模式（含 Ego 单人聚焦星阵）
  const applyLayout = (mode: GraphLayoutMode, egoTargetId?: string) => {
    setLayoutMode(mode);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    if (mode === 'constellation') {
      const res = computeConstellationLayout(dataset.characters, dataset.relations);
      setPositions(res.positions);
      setSectors(res.sectors);
    } else if (mode === 'orbital') {
      setPositions(computeOrbitalLayout(dataset.characters, dataset.relations));
    } else if (mode === 'ego') {
      const centerId = egoTargetId ?? selectedCharacterId ?? dataset.characters[0]?.id;
      if (centerId) {
        onSelectCharacterId(centerId);
        setPositions(computeEgoLayout(centerId, dataset.characters, dataset.relations));
      }
    } else {
      setPositions(computeSpaciousForceLayout(dataset.characters, dataset.relations));
    }
  };

  // 若在 Ego 模式下切换选中人物，星阵自动围绕新主角重构
  useEffect(() => {
    if (layoutMode === 'ego' && selectedCharacterId) {
      setPositions(computeEgoLayout(selectedCharacterId, dataset.characters, dataset.relations));
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }, [layoutMode, selectedCharacterId, dataset.characters, dataset.relations]);

  const visibleCharacters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataset.characters.filter((c) => {
      if (volumeFilter !== 'all' && c.volume !== volumeFilter) return false;
      if (groupFilter !== 'all' && c.group !== groupFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.alias ?? ''} ${c.symbolName ?? ''} ${c.archiveCode ?? ''} ${c.title} ${c.factionName} ${c.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dataset.characters, volumeFilter, groupFilter, searchQuery]);

  const visibleIdSet = useMemo(
    () => new Set(visibleCharacters.map((c) => c.id)),
    [visibleCharacters]
  );

  const visibleRelations = useMemo(() => {
    return dataset.relations.filter((r) => {
      if (!visibleIdSet.has(r.source) || !visibleIdSet.has(r.target)) return false;
      if (relTypeFilter !== 'all' && r.type !== relTypeFilter) return false;
      if (onlyConfirmed && !r.confirmed) return false;
      return true;
    });
  }, [dataset.relations, visibleIdSet, relTypeFilter, onlyConfirmed]);

  // Ego 模式下保持锁定当前主角为焦点，悬停其他节点仅预览卡片
  const focusId =
    layoutMode === 'ego'
      ? selectedCharacterId
      : hoveredCharId ?? selectedCharacterId;

  const neighborhood = useMemo(
    () => computeNeighborhood(focusId, visibleRelations),
    [focusId, visibleRelations]
  );

  const selectedChar =
    dataset.characters.find((c) => c.id === selectedCharacterId) ?? null;
  const hoveredChar =
    dataset.characters.find((c) => c.id === hoveredCharId) ?? null;
  const selectedRel =
    dataset.relations.find((r) => r.id === selectedRelId) ?? null;

  useEffect(() => {
    setConfirmDeleteCharId(null);
    if (editorMode === 'edit-char') {
      setEditorMode('none');
    }
  }, [selectedCharacterId]);

  useEffect(() => {
    setIsEditingSelectedRel(false);
    setConfirmDeleteRelId(null);
    setEditRelError(null);
  }, [selectedRelId]);

  const selectedCharRelations = useMemo(() => {
    if (!selectedChar) return [];
    return dataset.relations.filter(
      (r) => r.source === selectedChar.id || r.target === selectedChar.id
    );
  }, [dataset.relations, selectedChar]);

  // 程序化 2× 高分屏天球星盘 / 羊皮谱系底版
  const plateUrl = useMemo(
    () =>
      renderConstellationPlate(
        plateStyle,
        layoutMode,
        visibleCharacters.length,
        visibleRelations.length,
        fontsReady
      ),
    [plateStyle, layoutMode, visibleCharacters.length, visibleRelations.length, fontsReady]
  );

  /** 一键适应全部可见星辰 */
  const fitAllVisibleCharacters = () => {
    const pts = visibleCharacters
      .map((c) => positions[c.id])
      .filter((p): p is NodePos => Boolean(p));
    if (pts.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setFitFeedback('当前筛选无可见星辰，已复位默认视角');
    } else if (pts.length === 1) {
      const targetZoom = 1.25;
      setZoom(targetZoom);
      setPan({
        x: (GRAPH_CX - pts[0].x) * targetZoom,
        y: (GRAPH_CY - pts[0].y) * targetZoom
      });
      setFitFeedback(`已聚焦唯一可见星辰「${visibleCharacters[0]?.name}」`);
    } else {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const spanX = Math.max(180, maxX - minX + 160);
      const spanY = Math.max(140, maxY - minY + 140);
      const fitZoom = Math.max(
        0.55,
        Math.min(1.8, Number(Math.min(GRAPH_WIDTH / spanX, GRAPH_HEIGHT / spanY).toFixed(2)))
      );
      const boxCx = (minX + maxX) / 2;
      const boxCy = (minY + maxY) / 2;
      setZoom(fitZoom);
      setPan({
        x: (GRAPH_CX - boxCx) * fitZoom,
        y: (GRAPH_CY - boxCy) * fitZoom
      });
      setFitFeedback(`已适应全部 ${pts.length} 颗可见星辰（${Math.round(fitZoom * 100)}%）`);
    }
    if (fitTimerRef.current) window.clearTimeout(fitTimerRef.current);
    fitTimerRef.current = window.setTimeout(() => setFitFeedback(null), 2600);
  };

  /** 将视角居中并适度放大到某位人物 */
  const focusCharacterInViewport = (charId: string) => {
    onSelectCharacterId(charId);
    setSelectedRelId(null);
    if (layoutMode === 'ego') return;
    const p = positions[charId];
    if (!p) return;
    const targetZoom = Math.max(zoom, 1.26);
    setZoom(targetZoom);
    setPan({
      x: (GRAPH_CX - p.x) * targetZoom,
      y: (GRAPH_CY - p.y) * targetZoom
    });
  };

  /** 导出整张完整人物关系星图（含底版 + 所有星盘徽章 + 因果丝线）为高清 PNG */
  const handleExportGraphPng = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(GRAPH_WIDTH));
    clone.setAttribute('height', String(GRAPH_HEIGHT));
    const xml = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const out = document.createElement('canvas');
      out.width = GRAPH_WIDTH * 1.5;
      out.height = GRAPH_HEIGHT * 1.5;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.scale(1.5, 1.5);
        ctx.drawImage(img, 0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);
        const link = document.createElement('a');
        link.href = out.toDataURL('image/png');
        link.download = `somniterra-constellation-${layoutMode}-${plateStyle}.png`;
        link.click();
      }
      URL.revokeObjectURL(blobUrl);
    };
    img.onerror = () => URL.revokeObjectURL(blobUrl);
    img.src = blobUrl;
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = GRAPH_WIDTH / rect.width;
    const scaleY = GRAPH_HEIGHT / rect.height;

    if (drag.mode === 'node' && !IS_PUBLIC_SITE) {
      const dx = ((e.clientX - drag.startClientX) * scaleX) / zoom;
      const dy = ((e.clientY - drag.startClientY) * scaleY) / zoom;
      setPositions((prev) => ({
        ...prev,
        [drag.id]: {
          x: Math.max(58, Math.min(GRAPH_WIDTH - 58, drag.origX + dx)),
          y: Math.max(58, Math.min(GRAPH_HEIGHT - 58, drag.origY + dy))
        }
      }));
    } else if (drag.mode === 'pan') {
      const dx = (e.clientX - drag.startClientX) * scaleX;
      const dy = (e.clientY - drag.startClientY) * scaleY;
      setPan({ x: drag.origPanX + dx, y: drag.origPanY + dy });
    }
  };

  const handleSvgPointerUp = () => {
    dragStateRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.12 : 0.12;
    setZoom((z) => Math.max(0.52, Math.min(2.6, Number((z + delta).toFixed(2)))));
  };

  const openAddCharacterForm = () => {
    if (IS_PUBLIC_SITE) return;
    setCharFormError(null);
    setCharName('');
    setCharTitle('');
    setCharSymbolName('');
    setCharArchiveCode('');
    setCharVolume('vol1');
    setCharGroup('seekers');
    setCharFaction('学院城');
    setCharRegion('主大陆');
    setCharPhaseRank('');
    setCharPowerTag('');
    setCharSignatureItem('');
    setCharTags('');
    setCharSummary('');
    setCharDetails('');
    setCharCreatorSecret(false);
    setCharSecretNote('');
    setEditorMode(editorMode === 'add-char' ? 'none' : 'add-char');
  };

  const openEditCharacterForm = (char: Character) => {
    if (IS_PUBLIC_SITE) return;
    setCharFormError(null);
    setCharName(char.name);
    setCharTitle(char.title);
    setCharSymbolName(char.symbolName ?? '');
    setCharArchiveCode(char.archiveCode ?? '');
    setCharVolume(char.volume ?? '');
    setCharGroup(char.group);
    setCharFaction(char.factionName);
    setCharRegion(char.region);
    setCharPhaseRank(char.phaseRank ?? '');
    setCharPowerTag(char.powerTag ?? '');
    setCharSignatureItem(char.signatureItem ?? '');
    setCharTags(char.tags.join(', '));
    setCharSummary(char.summary);
    setCharDetails(char.details);
    setCharCreatorSecret(Boolean(char.creatorSecret));
    setCharSecretNote(char.secretNote ?? '');
    setEditorMode('edit-char');
  };

  const submitCharacterForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE) return;
    if (!charName.trim()) {
      setCharFormError('人物姓名不能为空。');
      return;
    }
    setCharFormError(null);

    if (editorMode === 'edit-char' && selectedChar && onUpdateCharacter) {
      const updated: Character = {
        ...selectedChar,
        name: charName.trim(),
        title: charTitle.trim() || selectedChar.title,
        symbolName: charSymbolName.trim() || undefined,
        archiveCode: charArchiveCode.trim() || undefined,
        volume: charVolume || undefined,
        group: charGroup,
        factionName: charFaction.trim() || '待定阵营',
        region: charRegion.trim() || '待定地域',
        phaseRank: charPhaseRank.trim() || undefined,
        powerTag: charPowerTag.trim() || undefined,
        signatureItem: charSignatureItem.trim() || undefined,
        tags: parseTagsInput(charTags, selectedChar.tags),
        summary: charSummary.trim() || selectedChar.summary,
        details: charDetails.trim() || charSummary.trim() || selectedChar.details,
        creatorSecret: charCreatorSecret || undefined,
        secretNote: charSecretNote.trim() || undefined
      };
      onUpdateCharacter(updated);
      setEditorMode('none');
      return;
    }

    const id = `char-custom-${Date.now()}`;
    const created: Character = {
      id,
      name: charName.trim(),
      title: charTitle.trim() || '新增登场人物',
      symbolName: charSymbolName.trim() || undefined,
      archiveCode: charArchiveCode.trim() || undefined,
      volume: charVolume || undefined,
      group: charGroup,
      factionId: 'fac-central',
      factionName: charFaction.trim() || '待定阵营',
      region: charRegion.trim() || '待定地域',
      archetype: '新增角色',
      phaseRank: charPhaseRank.trim() || undefined,
      powerTag: charPowerTag.trim() || undefined,
      signatureItem: charSignatureItem.trim() || undefined,
      summary: charSummary.trim() || '待补充人物简介。',
      details: charDetails.trim() || charSummary.trim() || '待补充人物详细设定与背景故事。',
      creatorSecret: charCreatorSecret || undefined,
      secretNote: charSecretNote.trim() || undefined,
      tags: parseTagsInput(charTags, ['新增人物']),
      workScope: 'novel',
      initialX: GRAPH_CX + (Math.random() - 0.5) * 240,
      initialY: GRAPH_CY + (Math.random() - 0.5) * 180
    };
    onAddCharacter(created);
    onSelectCharacterId(id);
    setEditorMode('none');
  };

  const openAddRelationForm = () => {
    if (IS_PUBLIC_SITE) return;
    setRelError(null);
    const defaultSrc = selectedChar?.id ?? dataset.characters[0]?.id ?? '';
    const defaultTgt =
      dataset.characters.find((c) => c.id !== defaultSrc)?.id ??
      dataset.characters[0]?.id ??
      '';
    setRelSource(defaultSrc);
    setRelTarget(defaultTgt);
    setRelType('bond');
    setRelLabel('');
    setRelDesc('');
    setRelDirected(false);
    setRelStrength(2);
    setRelConfirmed(true);
    setRelCreatorSecret(false);
    setEditorMode(editorMode === 'add-rel' ? 'none' : 'add-rel');
  };

  const submitNewRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE) return;
    if (!relSource || !relTarget) {
      setRelError('请选择完整的起点人物与终点人物。');
      return;
    }
    if (relSource === relTarget) {
      setRelError('起点人物与终点人物不能为同一人，无法建立自环连线。');
      return;
    }
    setRelError(null);
    const created: CharacterRelation = {
      id: `rel-custom-${Date.now()}`,
      source: relSource,
      target: relTarget,
      type: relType,
      label: relLabel.trim() || RELATION_TYPE_META[relType].label,
      description: relDesc.trim() || '作者新增的人物关系连线。',
      directed: relDirected,
      strength: relStrength,
      confirmed: relConfirmed,
      creatorSecret: relCreatorSecret || undefined
    };
    onAddRelation(created);
    setSelectedRelId(created.id);
    setRelLabel('');
    setRelDesc('');
    setEditorMode('none');
  };

  const startInlineEditRelation = (rel: CharacterRelation) => {
    if (IS_PUBLIC_SITE) return;
    setEditRelSource(rel.source);
    setEditRelTarget(rel.target);
    setEditRelType(rel.type);
    setEditRelLabel(rel.label);
    setEditRelDesc(rel.description);
    setEditRelDirected(Boolean(rel.directed));
    setEditRelStrength(rel.strength);
    setEditRelConfirmed(rel.confirmed);
    setEditRelSecret(Boolean(rel.creatorSecret));
    setEditRelError(null);
    setIsEditingSelectedRel(true);
  };

  const submitInlineEditRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_PUBLIC_SITE || !selectedRel || !onUpdateRelation) return;
    if (!editRelSource || !editRelTarget) {
      setEditRelError('请选择完整的起点人物与终点人物。');
      return;
    }
    if (editRelSource === editRelTarget) {
      setEditRelError('起点人物与终点人物不能为同一人，无法保存自环连线。');
      return;
    }
    onUpdateRelation({
      ...selectedRel,
      source: editRelSource,
      target: editRelTarget,
      type: editRelType,
      label: editRelLabel.trim() || RELATION_TYPE_META[editRelType].label,
      description: editRelDesc.trim() || selectedRel.description,
      directed: editRelDirected,
      strength: editRelStrength,
      confirmed: editRelConfirmed,
      creatorSecret: editRelSecret || undefined
    });
    setEditRelError(null);
    setIsEditingSelectedRel(false);
  };

  const showCharCanonNotice = CANON_ANGEL_PATTERN.test(
    `${charName} ${charTitle} ${charFaction} ${charTags} ${charSummary} ${charDetails}`
  );

  const isParchment = plateStyle === 'parchment';

  return (
    <div className="full-bleed-page">
      {/* 顶部控制栏 */}
      <div className="workspace-toolbar">
        <div className="toolbar-group">
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16, marginRight: 4 }}>
            群像星盘谱系仪
          </strong>

          <div style={{ position: 'relative', width: 175 }}>
            <Search
              size={13}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 9, top: 9 }}
            />
            <input
              className="input"
              style={{ padding: '6px 9px 6px 28px', fontSize: 12 }}
              placeholder="搜人物 / 代号 / 梦相..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', padding: '6px 9px', fontSize: 12 }}
            value={volumeFilter}
            onChange={(e) => setVolumeFilter(e.target.value as CharacterVolume | 'all')}
          >
            <option value="all">全部卷宗 ({dataset.characters.length})</option>
            {(Object.keys(CHARACTER_VOLUME_META) as CharacterVolume[]).map((v) => (
              <option key={v} value={v}>
                {CHARACTER_VOLUME_META[v].label}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', padding: '6px 9px', fontSize: 12 }}
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as CharacterGroup | 'all')}
          >
            <option value="all">全部星域阵营</option>
            {(Object.keys(CHARACTER_GROUP_META) as CharacterGroup[]).map((g) => (
              <option key={g} value={g}>
                {CHARACTER_GROUP_META[g].label}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', padding: '6px 9px', fontSize: 12 }}
            value={relTypeFilter}
            onChange={(e) => setRelTypeFilter(e.target.value as RelationType | 'all')}
          >
            <option value="all">全部关系 ({dataset.relations.length})</option>
            {(Object.keys(RELATION_TYPE_META) as RelationType[]).map((rt) => (
              <option key={rt} value={rt}>
                {RELATION_TYPE_META[rt].label}
              </option>
            ))}
          </select>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11.5,
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={onlyConfirmed}
              onChange={(e) => setOnlyConfirmed(e.target.checked)}
            />
            仅原文实锤
          </label>
        </div>

        <div className="toolbar-group">
          <div style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'constellation' ? 'btn-primary' : ''}`}
              onClick={() => applyLayout('constellation')}
              title="按六大阵营划分星域，黄金角防重叠排布"
            >
              阵营星域
            </button>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'orbital' ? 'btn-primary' : ''}`}
              onClick={() => applyLayout('orbital')}
              title="按人物因果连接度排布三层同心星轨"
            >
              <Orbit size={12} /> 同心星轨
            </button>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'ego' ? 'btn-primary' : ''}`}
              onClick={() => applyLayout('ego')}
              title="以选中人物为核心，清晰展开 1 阶直连与 2 阶间接关系网"
            >
              <Crosshair size={12} /> 单人聚焦
            </button>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'force' ? 'btn-primary' : ''}`}
              onClick={() => applyLayout('force')}
              title="大画布防碰撞力导向展开"
            >
              <Sparkles size={12} /> 力导向
            </button>
          </div>

          {!IS_PUBLIC_SITE && (
            <>
              <button
                type="button"
                data-studio-target="char-add"
                className={`btn btn-phase btn-sm ${
                  studioSpotlight === 'char-add' ? 'studio-spotlight-ring' : ''
                }`}
                onClick={openAddCharacterForm}
              >
                <UserPlus size={12} /> 加人物
              </button>
              <button
                type="button"
                data-studio-target="rel-add"
                className={`btn btn-sm ${
                  studioSpotlight === 'rel-add' ? 'studio-spotlight-ring' : ''
                }`}
                onClick={openAddRelationForm}
              >
                <Link2 size={12} /> 加连线
              </button>
            </>
          )}
        </div>
      </div>

      {IS_STUDIO_SITE && (
        <StudioInlineHint
          workflowId="wf-03-character-create"
          secondaryWorkflowIds={['wf-04-relation-create']}
          onOpenGuide={onOpenStudioGuide}
          compact
        />
      )}

      {/* 主体：星盘 SVG 画布 + 右侧人物考据面板 */}
      <div className="workspace-split">
        <div
          className={`canvas-stage constellation-stage ${
            isParchment ? 'constellation-stage--parchment' : 'constellation-stage--starlight'
          }`}
        >
          {/* 单人聚焦 Ego 模式顶中提示条 */}
          {layoutMode === 'ego' && selectedChar && (
            <div className="ego-banner-pill">
              <Crosshair size={13} color="#d6b25e" />
              <span>
                单人聚焦星阵：<strong>{selectedChar.name}</strong>（直连{' '}
                {Math.max(0, (neighborhood?.hop1.size ?? 1) - 1)} 人 · 二阶{' '}
                {neighborhood?.hop2.size ?? 0} 人 · 点击任意节点可接力跳转）
              </span>
              <button type="button" onClick={() => applyLayout('constellation')}>
                退出聚焦
              </button>
            </div>
          )}

          {/* 右上角紧凑双印版 + 可收起图例与导出面板（不遮挡左上铭牌） */}
          <div className="atlas-desk-panel">
            <div className="atlas-desk-bar">
              <div className="atlas-plate-pill" role="group" aria-label="星盘印版切换">
                <button
                  type="button"
                  className={`atlas-plate-btn ${!isParchment ? 'is-active' : ''}`}
                  onClick={() => setPlateStyle('starlight')}
                  title="暗夜星穹天球黄铜星盘"
                >
                  <Moon size={12} /> 星穹星盘
                </button>
                <button
                  type="button"
                  className={`atlas-plate-btn ${isParchment ? 'is-active' : ''}`}
                  onClick={() => setPlateStyle('parchment')}
                  title="古典羊皮纸铁胆墨谱系卷"
                >
                  <ScrollText size={12} /> 羊皮谱系
                </button>
              </div>

              <button
                type="button"
                className={`atlas-desk-icon-btn ${legendOpen ? 'is-active' : ''}`}
                onClick={() => setLegendOpen((v) => !v)}
                title="展开/收起群像阵营与关系图例筛选"
              >
                <Layers size={12} /> 图例
              </button>

              <button
                type="button"
                className="atlas-desk-icon-btn"
                onClick={handleExportGraphPng}
                title="导出整张高清群像关系星图 PNG"
              >
                <Download size={12} /> 导出星图
              </button>
            </div>

            {legendOpen && (
              <div className="atlas-layer-popover" style={{ width: 248 }}>
                <div className="atlas-layer-title">星域阵营 // 点击快速筛阵营</div>
                {(Object.keys(CHARACTER_GROUP_META) as CharacterGroup[])
                  .filter((g) => g !== 'other')
                  .map((g) => {
                    const active = groupFilter === g;
                    const count = dataset.characters.filter((c) => c.group === g).length;
                    return (
                      <button
                        key={g}
                        type="button"
                        className={`constellation-legend-chip ${active ? 'is-active' : ''}`}
                        onClick={() => setGroupFilter(active ? 'all' : g)}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <span
                            className="legend-dot"
                            style={{ background: CHARACTER_GROUP_META[g].color }}
                          />
                          {CHARACTER_GROUP_META[g].label}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, opacity: 0.7 }}>
                          {count}
                        </span>
                      </button>
                    );
                  })}

                <div className="atlas-layer-title" style={{ marginTop: 6 }}>
                  因果连线 // 关系丝线语义
                </div>
                {(Object.keys(RELATION_TYPE_META) as RelationType[]).map((rt) => {
                  const active = relTypeFilter === rt;
                  return (
                    <button
                      key={rt}
                      type="button"
                      className={`constellation-legend-chip ${active ? 'is-active' : ''}`}
                      onClick={() => setRelTypeFilter(active ? 'all' : rt)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <span
                          style={{
                            width: 16,
                            height: 2,
                            background: RELATION_TYPE_META[rt].color,
                            borderTop: RELATION_TYPE_META[rt].dashed
                              ? `2px dashed ${RELATION_TYPE_META[rt].color}`
                              : undefined
                          }}
                        />
                        {RELATION_TYPE_META[rt].label}
                      </span>
                    </button>
                  );
                })}
                <div style={{ fontSize: 10.5, opacity: 0.65, marginTop: 4, lineHeight: 1.55 }}>
                  ✦ 双环四星标 = 恒相 / 绝顶 / 王权 / 异神
                  <br />
                  ✦ 徽章下缘星点 = 因果连接度（双击即入单人聚焦）
                </div>
              </div>
            )}
          </div>

          {/* 左下角悬停人物速览卡 */}
          {hoveredChar && (
            <div
              className={`constellation-hover-card ${
                isParchment
                  ? 'constellation-hover-card--parchment'
                  : 'constellation-hover-card--starlight'
              }`}
              style={{
                borderLeftColor: resolvePlateAccent(
                  CHARACTER_GROUP_META[hoveredChar.group].color,
                  plateStyle
                )
              }}
            >
              <div className="constellation-hover-meta">
                <span>{hoveredChar.archiveCode ?? hoveredChar.factionName}</span>
                <span>{degreeMap[hoveredChar.id] ?? 0} 条关联 · 双击单人聚焦</span>
              </div>
              <div className="constellation-hover-name">{hoveredChar.name}</div>
              <div className="constellation-hover-title">{hoveredChar.title}</div>
              <div className="constellation-hover-summary">{hoveredChar.summary}</div>
            </div>
          )}

          {/* 底部缩放与操作 HUD */}
          <div className="canvas-hud">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.18).toFixed(2))))}
              title="放大"
            >
              <ZoomIn size={15} />
            </button>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
                minWidth: 44,
                textAlign: 'center'
              }}
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setZoom((z) => Math.max(0.52, Number((z - 0.18).toFixed(2))))}
              title="缩小"
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setFitFeedback('已复位标准全景视角');
                if (fitTimerRef.current) window.clearTimeout(fitTimerRef.current);
                fitTimerRef.current = window.setTimeout(() => setFitFeedback(null), 2200);
              }}
              title="复位全景视角"
            >
              <Maximize2 size={14} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={fitAllVisibleCharacters}
              title="一键缩放并居中适应当前全部可见人物节点"
            >
              <Scan size={13} /> 适应全部可见星辰
            </button>
            <span className="atlas-lod-badge">
              {fitFeedback ??
                `${visibleCharacters.length} 星 · ${visibleRelations.length} 线 · 双击星辰展开单人星阵`}
            </span>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
            className="atlas-svg-viewport"
            style={{ cursor: 'grab' }}
            onWheel={handleWheel}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).dataset.role === 'backdrop') {
                if (layoutMode !== 'ego') onSelectCharacterId(null);
                setSelectedRelId(null);
                dragStateRef.current = {
                  mode: 'pan',
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origPanX: pan.x,
                  origPanY: pan.y
                };
              }
            }}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
          >
            <defs>
              <marker
                id="astroArrowHead"
                viewBox="0 0 10 10"
                refX="26"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 0 1.5 L 10 5 L 0 8.5 z"
                  fill={isParchment ? 'rgba(42,30,21,0.72)' : 'rgba(214,178,94,0.8)'}
                />
              </marker>
            </defs>

            <rect
              data-role="backdrop"
              x="0"
              y="0"
              width={GRAPH_WIDTH}
              height={GRAPH_HEIGHT}
              fill="transparent"
            />

            <g
              transform={`translate(${GRAPH_CX + pan.x}, ${GRAPH_CY + pan.y}) scale(${zoom}) translate(${-GRAPH_CX}, ${-GRAPH_CY})`}
            >
              {/* 2× 高分屏星盘 / 羊皮谱系底版 */}
              {plateUrl && (
                <image
                  href={plateUrl}
                  x="0"
                  y="0"
                  width={GRAPH_WIDTH}
                  height={GRAPH_HEIGHT}
                  style={{ pointerEvents: 'none' }}
                />
              )}

              {/* 阵营星域光环与古风题签（constellation 模式下显示） */}
              {layoutMode === 'constellation' && groupFilter === 'all' && !searchQuery.trim() && (
                <SectorHalosLayer
                  sectors={sectors}
                  plateStyle={plateStyle}
                  dimmed={Boolean(focusId)}
                />
              )}

              {/* 弯曲关系丝线层（平行边分离 + 2 阶邻域渐隐 + 胶囊关系签） */}
              <ConstellationEdgesLayer
                relations={visibleRelations}
                positions={positions}
                plateStyle={plateStyle}
                layoutMode={layoutMode}
                focusId={focusId}
                selectedRelId={selectedRelId}
                neighborhood={neighborhood}
                onSelectRelation={(rid) => setSelectedRelId(rid)}
              />

              {/* 雕纹星盘人物徽章节点 */}
              {visibleCharacters.map((char) => {
                const p = positions[char.id];
                if (!p) return null;
                const isSelected = selectedCharacterId === char.id;
                const isHovered = hoveredCharId === char.id;
                const isEgoCenter = layoutMode === 'ego' && selectedCharacterId === char.id;

                let hopLevel: 0 | 1 | 2 | 3 = 3;
                if (focusId) {
                  if (char.id === focusId) hopLevel = 0;
                  else if (neighborhood?.hop1.has(char.id)) hopLevel = 1;
                  else if (neighborhood?.hop2.has(char.id)) hopLevel = 2;
                  else hopLevel = 3;
                }

                return (
                  <CharacterMedallionNode
                    key={char.id}
                    char={char}
                    pos={p}
                    degree={degreeMap[char.id] ?? 0}
                    plateStyle={plateStyle}
                    zoom={zoom}
                    isSelected={isSelected}
                    isHovered={isHovered}
                    isEgoCenter={isEgoCenter}
                    hopLevel={hopLevel}
                    hasFocus={Boolean(focusId)}
                    onMouseEnter={() => setHoveredCharId(char.id)}
                    onMouseLeave={() =>
                      setHoveredCharId((prev) => (prev === char.id ? null : prev))
                    }
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      applyLayout('ego', char.id);
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectCharacterId(char.id);
                      setSelectedRelId(null);
                      reportCharacterPoke(char.id, char.name);
                      if (!IS_PUBLIC_SITE) {
                        dragStateRef.current = {
                          mode: 'node',
                          id: char.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origX: p.x,
                          origY: p.y
                        };
                      }
                    }}
                  />
                );
              })}
            </g>
          </svg>
        </div>

        {/* 右侧人物考据档案与编辑抽屉 */}
        <aside className="inspector-pane">
          {!IS_PUBLIC_SITE && (editorMode === 'add-char' || editorMode === 'edit-char') && (
            <form className="form-grid" onSubmit={submitCharacterForm}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                  {editorMode === 'edit-char' ? '编辑人物档案' : '新增人物节点'}
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEditorMode('none');
                    setCharFormError(null);
                  }}
                >
                  <X size={13} /> 取消
                </button>
              </div>

              {charFormError && <div className="studio-form-error">{charFormError}</div>}

              {showCharCanonNotice && (
                <div className="canon-guard-notice">
                  <strong>正典视觉提醒：</strong>
                  天使与惩戒院（Curia Disciplinae）成员仅限苍白/冷玉皙白皮肤与背部天生双翼纹样，严禁出现羽毛翅膀或鸟翼描写。
                </div>
              )}

              <label className="form-label">
                人物姓名 *
                <input
                  className="input"
                  required
                  placeholder="例如：陆沉 / 某位学者"
                  value={charName}
                  onChange={(e) => setCharName(e.target.value)}
                />
              </label>
              <label className="form-label">
                称号 / 身份定位
                <input
                  className="input"
                  placeholder="例如：阿罗城清算人"
                  value={charTitle}
                  onChange={(e) => setCharTitle(e.target.value)}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-label">
                  象征名 / 西文正名
                  <input
                    className="input"
                    placeholder="例如：Linxi"
                    value={charSymbolName}
                    onChange={(e) => setCharSymbolName(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  观测档案代号
                  <input
                    className="input"
                    placeholder="例如：VAR-012"
                    value={charArchiveCode}
                    onChange={(e) => setCharArchiveCode(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-label">
                  所属群像分卷
                  <select
                    className="select"
                    value={charVolume}
                    onChange={(e) => setCharVolume(e.target.value as CharacterVolume | '')}
                  >
                    <option value="">未指定分卷</option>
                    {(Object.keys(CHARACTER_VOLUME_META) as CharacterVolume[]).map((v) => (
                      <option key={v} value={v}>
                        {CHARACTER_VOLUME_META[v].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    星域阵营 / 节点颜色
                    <span
                      className="legend-dot"
                      style={{ background: CHARACTER_GROUP_META[charGroup].color }}
                    />
                  </span>
                  <select
                    className="select"
                    value={charGroup}
                    onChange={(e) => setCharGroup(e.target.value as CharacterGroup)}
                  >
                    {(Object.keys(CHARACTER_GROUP_META) as CharacterGroup[]).map((g) => (
                      <option key={g} value={g}>
                        {CHARACTER_GROUP_META[g].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-label">
                  所属势力
                  <input
                    className="input"
                    value={charFaction}
                    onChange={(e) => setCharFaction(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  活跃地域
                  <input
                    className="input"
                    value={charRegion}
                    onChange={(e) => setCharRegion(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-label">
                  五相法境界（phaseRank）
                  <input
                    className="input"
                    placeholder="例如：四境 · 满相"
                    value={charPhaseRank}
                    onChange={(e) => setCharPhaseRank(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  梦相 / 核心能力（powerTag）
                  <input
                    className="input"
                    placeholder="例如：梦相「灰烬钟表」"
                    value={charPowerTag}
                    onChange={(e) => setCharPowerTag(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-label">
                  代表器物 / 意象
                  <input
                    className="input"
                    placeholder="例如：玄钢长剑"
                    value={charSignatureItem}
                    onChange={(e) => setCharSignatureItem(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  标签（逗号分隔）
                  <input
                    className="input"
                    placeholder="例如：卷一, 学院城, 相者"
                    value={charTags}
                    onChange={(e) => setCharTags(e.target.value)}
                  />
                </label>
              </div>

              <label className="form-label">
                人物简述
                <textarea
                  className="textarea"
                  style={{ minHeight: 68 }}
                  placeholder="一句话概括其性格、定位或核心悬念..."
                  value={charSummary}
                  onChange={(e) => setCharSummary(e.target.value)}
                />
              </label>

              <label className="form-label">
                详细设定与背景
                <textarea
                  className="textarea"
                  style={{ minHeight: 82 }}
                  placeholder="补充其生平经历、能力机制与剧情节点..."
                  value={charDetails}
                  onChange={(e) => setCharDetails(e.target.value)}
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
                  checked={charCreatorSecret}
                  onChange={(e) => setCharCreatorSecret(e.target.checked)}
                />
                <Lock size={12} color="var(--accent-abyss)" />
                <span>标记为创作者上帝密级（Public 公开版物理隔离）</span>
              </label>

              {(charCreatorSecret || charSecretNote.trim()) && (
                <label className="form-label">
                  上帝视角幕后批注（secretNote）
                  <textarea
                    className="textarea"
                    style={{ minHeight: 60 }}
                    placeholder="记录真假身份、结局伏笔等仅创作者可见信息..."
                    value={charSecretNote}
                    onChange={(e) => setCharSecretNote(e.target.value)}
                  />
                </label>
              )}

              <button type="submit" className="btn btn-primary">
                <Plus size={14} />{' '}
                {editorMode === 'edit-char' ? '保存人物档案修改' : '加入人物关系星图'}
              </button>
              <div className="divider" />
            </form>
          )}

          {!IS_PUBLIC_SITE && editorMode === 'add-rel' && (
            <form className="form-grid" onSubmit={submitNewRelation}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                  新增人物关系连线
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEditorMode('none');
                    setRelError(null);
                  }}
                >
                  <X size={13} /> 取消
                </button>
              </div>

              {relError && <div className="studio-form-error">{relError}</div>}

              <label className="form-label">
                起点人物
                <select
                  className="select"
                  value={relSource}
                  onChange={(e) => {
                    setRelSource(e.target.value);
                    setRelError(null);
                  }}
                >
                  {dataset.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-label">
                终点人物
                <select
                  className="select"
                  value={relTarget}
                  onChange={(e) => {
                    setRelTarget(e.target.value);
                    setRelError(null);
                  }}
                >
                  {dataset.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
                <label className="form-label">
                  关系类别
                  <select
                    className="select"
                    value={relType}
                    onChange={(e) => setRelType(e.target.value as RelationType)}
                  >
                    {(Object.keys(RELATION_TYPE_META) as RelationType[]).map((rt) => (
                      <option key={rt} value={rt}>
                        {RELATION_TYPE_META[rt].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-label">
                  关联强度
                  <select
                    className="select"
                    value={relStrength}
                    onChange={(e) => setRelStrength(Number(e.target.value) as 1 | 2 | 3)}
                  >
                    <option value={1}>1 级 · 浅层</option>
                    <option value={2}>2 级 · 常规</option>
                    <option value={3}>3 级 · 核心</option>
                  </select>
                </label>
              </div>

              <label className="form-label">
                关系简标（显示在连线上）
                <input
                  className="input"
                  placeholder="例如：亦师亦友 / 生死宿敌"
                  value={relLabel}
                  onChange={(e) => setRelLabel(e.target.value)}
                />
              </label>
              <label className="form-label">
                关系详述
                <textarea
                  className="textarea"
                  placeholder="记录二人之间的关键交集与剧情节点..."
                  value={relDesc}
                  onChange={(e) => setRelDesc(e.target.value)}
                />
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={relDirected}
                    onChange={(e) => setRelDirected(e.target.checked)}
                  />
                  启用有向箭头（起点 → 终点）
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={relConfirmed}
                    onChange={(e) => setRelConfirmed(e.target.checked)}
                  />
                  原文已实锤（取消勾选则显示虚线伏笔态）
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={relCreatorSecret}
                    onChange={(e) => setRelCreatorSecret(e.target.checked)}
                  />
                  <Lock size={12} color="var(--accent-abyss)" />
                  标记为创作者密级暗线
                </label>
              </div>

              <button type="submit" className="btn btn-primary">
                <Link2 size={14} /> 创建连线
              </button>
              <div className="divider" />
            </form>
          )}

          {selectedRel && (
            <div
              style={{
                padding: 13,
                borderRadius: 0,
                background: 'var(--bg-surface-2)',
                border: `1px solid ${RELATION_TYPE_META[selectedRel.type].color}`
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <span className="chip">{RELATION_TYPE_META[selectedRel.type].label}</span>
                  <span className="chip">强度 {selectedRel.strength}</span>
                  <span className="chip">{selectedRel.confirmed ? '已实锤' : '伏笔推演'}</span>
                </div>
                {!IS_PUBLIC_SITE && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {onUpdateRelation && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          isEditingSelectedRel
                            ? setIsEditingSelectedRel(false)
                            : startInlineEditRelation(selectedRel)
                        }
                      >
                        <Edit3 size={12} /> {isEditingSelectedRel ? '收起' : '编辑连线'}
                      </button>
                    )}
                    {confirmDeleteRelId === selectedRel.id ? (
                      <span className="confirm-inline-group">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            onDeleteRelation(selectedRel.id);
                            setConfirmDeleteRelId(null);
                            setSelectedRelId(null);
                          }}
                        >
                          确认删除
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setConfirmDeleteRelId(null)}
                        >
                          取消
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-danger-outline"
                        onClick={() => setConfirmDeleteRelId(selectedRel.id)}
                      >
                        <Trash2 size={13} /> 删除连线
                      </button>
                    )}
                  </div>
                )}
              </div>

              {!IS_PUBLIC_SITE && isEditingSelectedRel ? (
                <form className="form-grid" style={{ marginTop: 10 }} onSubmit={submitInlineEditRelation}>
                  {editRelError && <div className="studio-form-error">{editRelError}</div>}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <label className="form-label">
                      起点
                      <select
                        className="select"
                        value={editRelSource}
                        onChange={(e) => {
                          setEditRelSource(e.target.value);
                          setEditRelError(null);
                        }}
                      >
                        {dataset.characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="form-label">
                      终点
                      <select
                        className="select"
                        value={editRelTarget}
                        onChange={(e) => {
                          setEditRelTarget(e.target.value);
                          setEditRelError(null);
                        }}
                      >
                        {dataset.characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 104px', gap: 6 }}>
                    <label className="form-label">
                      类别
                      <select
                        className="select"
                        value={editRelType}
                        onChange={(e) => setEditRelType(e.target.value as RelationType)}
                      >
                        {(Object.keys(RELATION_TYPE_META) as RelationType[]).map((rt) => (
                          <option key={rt} value={rt}>
                            {RELATION_TYPE_META[rt].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="form-label">
                      强度
                      <select
                        className="select"
                        value={editRelStrength}
                        onChange={(e) =>
                          setEditRelStrength(Number(e.target.value) as 1 | 2 | 3)
                        }
                      >
                        <option value={1}>1 级</option>
                        <option value={2}>2 级</option>
                        <option value={3}>3 级</option>
                      </select>
                    </label>
                  </div>

                  <label className="form-label">
                    关系简标
                    <input
                      className="input"
                      value={editRelLabel}
                      onChange={(e) => setEditRelLabel(e.target.value)}
                    />
                  </label>
                  <label className="form-label">
                    关系详述
                    <textarea
                      className="textarea"
                      style={{ minHeight: 62 }}
                      value={editRelDesc}
                      onChange={(e) => setEditRelDesc(e.target.value)}
                    />
                  </label>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 11.5 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={editRelDirected}
                        onChange={(e) => setEditRelDirected(e.target.checked)}
                      />
                      有向箭头
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={editRelConfirmed}
                        onChange={(e) => setEditRelConfirmed(e.target.checked)}
                      />
                      原文实锤
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={editRelSecret}
                        onChange={(e) => setEditRelSecret(e.target.checked)}
                      />
                      创作者密级
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="submit" className="btn btn-primary btn-sm">
                      保存关系修改
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setIsEditingSelectedRel(false)}
                    >
                      取消
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div style={{ fontWeight: 700, margin: '8px 0 4px' }}>
                    {dataset.characters.find((c) => c.id === selectedRel.source)?.name}{' '}
                    {selectedRel.directed ? '→' : '↔'}{' '}
                    {dataset.characters.find((c) => c.id === selectedRel.target)?.name}
                  </div>
                  <div style={{ color: 'var(--accent-gold)', fontSize: 12.5 }}>{selectedRel.label}</div>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {selectedRel.description}
                  </p>
                </>
              )}
            </div>
          )}

          {selectedChar ? (
            <>
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                  <span
                    className="chip"
                    style={{
                      borderColor: CHARACTER_GROUP_META[selectedChar.group].color,
                      color: CHARACTER_GROUP_META[selectedChar.group].color
                    }}
                  >
                    {CHARACTER_GROUP_META[selectedChar.group].label}
                  </span>
                  {selectedChar.volume && (
                    <span className="chip">{CHARACTER_VOLUME_META[selectedChar.volume].code}</span>
                  )}
                </div>
                {selectedChar.archiveCode && (
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 10.5,
                      letterSpacing: '0.08em',
                      color: 'var(--accent-signal)',
                      marginBottom: 2
                    }}
                  >
                    {selectedChar.archiveCode}
                  </div>
                )}
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    margin: '2px 0 2px',
                    fontSize: 24,
                    letterSpacing: '-0.02em'
                  }}
                >
                  {selectedChar.name}
                </h2>
                {selectedChar.symbolName && (
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11.5,
                      color: 'var(--text-muted)'
                    }}
                  >
                    {selectedChar.symbolName}
                  </div>
                )}
                <div
                  style={{
                    color: 'var(--accent-phase)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    marginTop: 4
                  }}
                >
                  {selectedChar.title}
                </div>
              </div>

              {/* 一键展开 TA 的单人聚焦星阵 / 在全景星图定位 / Studio 编辑删除 */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {layoutMode === 'ego' ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => applyLayout('constellation')}
                  >
                    返回六大阵营星域全景
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => applyLayout('ego', selectedChar.id)}
                  >
                    <Crosshair size={13} /> 展开 TA 的单人关系星阵
                  </button>
                )}
                {layoutMode !== 'ego' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => focusCharacterInViewport(selectedChar.id)}
                  >
                    星图居中定位
                  </button>
                )}
                {!IS_PUBLIC_SITE && onUpdateCharacter && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => openEditCharacterForm(selectedChar)}
                  >
                    <Edit3 size={12} /> 编辑档案
                  </button>
                )}
                {!IS_PUBLIC_SITE &&
                  onDeleteCharacter &&
                  selectedChar.id.startsWith('char-custom-') &&
                  (confirmDeleteCharId === selectedChar.id ? (
                    <span className="confirm-inline-group">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          onDeleteCharacter(selectedChar.id);
                          setConfirmDeleteCharId(null);
                        }}
                      >
                        确认删除（含 {selectedCharRelations.length} 条连线）
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setConfirmDeleteCharId(null)}
                      >
                        取消
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-outline"
                      onClick={() => setConfirmDeleteCharId(selectedChar.id)}
                    >
                      <Trash2 size={12} /> 删除人物
                    </button>
                  ))}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  padding: 12,
                  borderRadius: 0,
                  background: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 12
                }}
              >
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>阵营 / 所属</span>
                  <div style={{ fontWeight: 600 }}>{selectedChar.factionName}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>活跃地域</span>
                  <div style={{ fontWeight: 600 }}>{selectedChar.region}</div>
                </div>
                {selectedChar.phaseRank && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span style={{ color: 'var(--text-muted)' }}>五相法境界</span>
                    <div style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                      {selectedChar.phaseRank}
                    </div>
                  </div>
                )}
                {selectedChar.powerTag && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span style={{ color: 'var(--text-muted)' }}>梦相 / 核心能力</span>
                    <div style={{ color: 'var(--accent-phase)', fontWeight: 600 }}>
                      {selectedChar.powerTag}
                    </div>
                  </div>
                )}
                {selectedChar.signatureItem && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span style={{ color: 'var(--text-muted)' }}>代表器物 / 意象</span>
                    <div style={{ fontWeight: 600 }}>{selectedChar.signatureItem}</div>
                  </div>
                )}
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.8
                }}
              >
                {selectedChar.details}
              </p>

              {!IS_PUBLIC_SITE && creatorMode && selectedChar.secretNote && (
                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 0,
                    background: 'var(--accent-abyss-soft)',
                    border: '1px dashed rgba(155, 135, 216, 0.45)',
                    fontSize: 12,
                    lineHeight: 1.65
                  }}
                >
                  <strong style={{ color: 'var(--accent-abyss)' }}>【上帝密级批注】</strong>
                  {selectedChar.secretNote}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedChar.tags.map((t) => (
                  <span key={t} className="chip">
                    #{t}
                  </span>
                ))}
              </div>

              <div>
                <div className="aside-block-title">
                  关系脉络（{selectedCharRelations.length} · 点击飞跃定位）
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {selectedCharRelations.map((r) => {
                    const otherId = r.source === selectedChar.id ? r.target : r.source;
                    const other = dataset.characters.find((c) => c.id === otherId);
                    if (!other) return null;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => focusCharacterInViewport(other.id)}
                        style={{
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 0,
                          background: 'var(--bg-surface-2)',
                          border: '1px solid var(--border-subtle)',
                          borderLeft: `3px solid ${RELATION_TYPE_META[r.type].color}`,
                          cursor: 'pointer'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                        >
                          <strong style={{ fontSize: 13 }}>{other.name}</strong>
                          <span
                            style={{
                              fontSize: 11,
                              color: RELATION_TYPE_META[r.type].color,
                              fontWeight: 600
                            }}
                          >
                            {r.label}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                          {r.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedChar.relatedLoreIds?.length || selectedChar.relatedMarkerIds?.length ? (
                <div>
                  <div className="aside-block-title">跨档案跳转</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedChar.relatedLoreIds?.map((lid) => {
                      const lore = dataset.loreEntries.find((l) => l.id === lid);
                      if (!lore) return null;
                      return (
                        <button
                          key={lid}
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onSelectEntity({ kind: 'lore', id: lid })}
                        >
                          <BookOpen size={12} color="var(--accent-phase)" />{' '}
                          {lore.title.slice(0, 10)}
                        </button>
                      );
                    })}
                    {selectedChar.relatedMarkerIds?.map((mid) => {
                      const foundMap = dataset.maps.find((m) =>
                        m.markers.some((mk) => mk.id === mid)
                      );
                      const mk = foundMap?.markers.find((m) => m.id === mid);
                      if (!foundMap || !mk) return null;
                      return (
                        <button
                          key={mid}
                          type="button"
                          className="btn btn-sm"
                          onClick={() =>
                            onSelectEntity({ kind: 'marker', id: mid, mapId: foundMap.id })
                          }
                        >
                          <MapPin size={12} color="var(--accent-abyss)" /> {mk.name.slice(0, 10)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div style={{ padding: '24px 8px', color: 'var(--text-muted)', lineHeight: 1.8 }}>
              <Compass size={26} color="var(--accent-gold)" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                点选或双击星盘中的任意人物
              </div>
              <p style={{ margin: 0, fontSize: 12.5 }}>
                • <strong>单击节点</strong>：点亮 1 阶直连与 2 阶间接关系网，右侧检视完整档案；
                <br />• <strong>双击任意人物</strong>：瞬间进入「单人聚焦星阵（Ego）」，展开其全部因果丝线与关系签；
                <br />• <strong>右上角双印版</strong>：在「星穹星盘」与「羊皮谱系」之间一键切换，支持整图高清导出
                {!IS_PUBLIC_SITE ? (
                  <>
                    ；
                    <br />• 直接拖曳任意星印徽章可自由微调位置。
                  </>
                ) : (
                  '。'
                )}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
