import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Link2,
  MapPin,
  Maximize2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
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
import { IS_PUBLIC_SITE } from '../config/siteMode';
import { useDreamEggs } from './DreamEggsContext';

interface CharacterGraphViewProps {
  dataset: ArchiveDataset;
  creatorMode: boolean;
  selectedCharacterId: string | null;
  onSelectCharacterId: (id: string | null) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
  onAddCharacter: (char: Character) => void;
  onAddRelation: (rel: CharacterRelation) => void;
  onDeleteRelation: (relId: string) => void;
}

type LayoutMode = 'curated' | 'radial' | 'force';

interface Pos {
  x: number;
  y: number;
}

function computeRadialPositions(chars: Character[]): Record<string, Pos> {
  const cx = 500;
  const cy = 370;
  const groups: CharacterGroup[] = [
    'seekers',
    'pillars',
    'wanderers',
    'visionaries',
    'scholars',
    'shadows',
    'other'
  ];
  const result: Record<string, Pos> = {};
  const ordered: Character[] = [];
  for (const g of groups) {
    ordered.push(...chars.filter((c) => c.group === g));
  }
  const inner = ordered.slice(0, Math.min(8, ordered.length));
  const outer = ordered.slice(inner.length);

  inner.forEach((c, idx) => {
    const angle = (idx / Math.max(1, inner.length)) * Math.PI * 2 - Math.PI / 2;
    result[c.id] = {
      x: cx + Math.cos(angle) * 155,
      y: cy + Math.sin(angle) * 130
    };
  });
  outer.forEach((c, idx) => {
    const angle = (idx / Math.max(1, outer.length)) * Math.PI * 2 - Math.PI / 2;
    result[c.id] = {
      x: cx + Math.cos(angle) * 340,
      y: cy + Math.sin(angle) * 270
    };
  });
  return result;
}

function computeForcePositions(
  chars: Character[],
  rels: CharacterRelation[]
): Record<string, Pos> {
  const pos: Record<string, Pos> = {};
  chars.forEach((c, i) => {
    const angle = (i / Math.max(1, chars.length)) * Math.PI * 2;
    pos[c.id] = {
      x: c.initialX ?? 500 + Math.cos(angle) * 240,
      y: c.initialY ?? 370 + Math.sin(angle) * 200
    };
  });

  const vel: Record<string, Pos> = {};
  chars.forEach((c) => {
    vel[c.id] = { x: 0, y: 0 };
  });

  for (let step = 0; step < 110; step++) {
    // 斥力
    for (let i = 0; i < chars.length; i++) {
      for (let j = i + 1; j < chars.length; j++) {
        const a = chars[i].id;
        const b = chars[j].id;
        let dx = pos[b].x - pos[a].x;
        let dy = pos[b].y - pos[a].y;
        const distSq = Math.max(180, dx * dx + dy * dy);
        const dist = Math.sqrt(distSq);
        const force = 6200 / distSq;
        dx = (dx / dist) * force;
        dy = (dy / dist) * force;
        vel[a].x -= dx;
        vel[a].y -= dy;
        vel[b].x += dx;
        vel[b].y += dy;
      }
    }

    // 弹簧引力
    for (const r of rels) {
      if (!pos[r.source] || !pos[r.target]) continue;
      const dx = pos[r.target].x - pos[r.source].x;
      const dy = pos[r.target].y - pos[r.source].y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ideal = r.strength === 3 ? 135 : 185;
      const k = 0.032 * (dist - ideal);
      const fx = (dx / dist) * k;
      const fy = (dy / dist) * k;
      vel[r.source].x += fx;
      vel[r.source].y += fy;
      vel[r.target].x -= fx;
      vel[r.target].y -= fy;
    }

    // 温和向心力 + 阻尼
    for (const c of chars) {
      vel[c.id].x = (vel[c.id].x + (500 - pos[c.id].x) * 0.008) * 0.82;
      vel[c.id].y = (vel[c.id].y + (370 - pos[c.id].y) * 0.008) * 0.82;
      pos[c.id].x = Math.max(85, Math.min(915, pos[c.id].x + vel[c.id].x));
      pos[c.id].y = Math.max(70, Math.min(680, pos[c.id].y + vel[c.id].y));
    }
  }
  return pos;
}

export const CharacterGraphView: React.FC<CharacterGraphViewProps> = ({
  dataset,
  creatorMode,
  selectedCharacterId,
  onSelectCharacterId,
  onSelectEntity,
  onAddCharacter,
  onAddRelation,
  onDeleteRelation
}) => {
  const { reportCharacterPoke } = useDreamEggs();
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('curated');
  const [volumeFilter, setVolumeFilter] = useState<CharacterVolume | 'all'>('all');
  const [groupFilter, setGroupFilter] = useState<CharacterGroup | 'all'>('all');
  const [relTypeFilter, setRelTypeFilter] = useState<RelationType | 'all'>('all');
  const [onlyConfirmed, setOnlyConfirmed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredCharId, setHoveredCharId] = useState<string | null>(null);
  const [selectedRelId, setSelectedRelId] = useState<string | null>(null);

  // 节点位置与视图变换
  const [positions, setPositions] = useState<Record<string, Pos>>(() => {
    const map: Record<string, Pos> = {};
    dataset.characters.forEach((c, idx) => {
      map[c.id] = {
        x: c.initialX ?? 220 + (idx % 5) * 140,
        y: c.initialY ?? 180 + Math.floor(idx / 5) * 140
      };
    });
    return map;
  });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  const dragStateRef = useRef<
    | { mode: 'node'; id: string; startClientX: number; startClientY: number; origX: number; origY: number }
    | { mode: 'pan'; startClientX: number; startClientY: number; origPanX: number; origPanY: number }
    | null
  >(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // 新增人物 / 关系面板
  const [editorMode, setEditorMode] = useState<'none' | 'add-char' | 'add-rel'>('none');
  const [newCharName, setNewCharName] = useState('');
  const [newCharTitle, setNewCharTitle] = useState('');
  const [newCharGroup, setNewCharGroup] = useState<CharacterGroup>('seekers');
  const [newCharFaction, setNewCharFaction] = useState('学院城');
  const [newCharRegion, setNewCharRegion] = useState('主大陆');
  const [newCharSummary, setNewCharSummary] = useState('');

  const [relSource, setRelSource] = useState(dataset.characters[0]?.id ?? '');
  const [relTarget, setRelTarget] = useState(dataset.characters[1]?.id ?? '');
  const [relType, setRelType] = useState<RelationType>('bond');
  const [relLabel, setRelLabel] = useState('');
  const [relDesc, setRelDesc] = useState('');

  // 当有新人物加入时补充默认坐标
  useEffect(() => {
    setPositions((prev) => {
      let changed = false;
      const next = { ...prev };
      dataset.characters.forEach((c, idx) => {
        if (!next[c.id]) {
          changed = true;
          next[c.id] = {
            x: c.initialX ?? 480 + Math.cos(idx) * 180,
            y: c.initialY ?? 360 + Math.sin(idx) * 140
          };
        }
      });
      return changed ? next : prev;
    });
  }, [dataset.characters]);

  const applyLayout = (mode: LayoutMode) => {
    setLayoutMode(mode);
    if (mode === 'curated') {
      const next: Record<string, Pos> = {};
      dataset.characters.forEach((c, idx) => {
        next[c.id] = {
          x: c.initialX ?? 260 + (idx % 5) * 130,
          y: c.initialY ?? 180 + Math.floor(idx / 5) * 130
        };
      });
      setPositions(next);
    } else if (mode === 'radial') {
      setPositions(computeRadialPositions(dataset.characters));
    } else {
      setPositions(computeForcePositions(dataset.characters, dataset.relations));
    }
  };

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

  const focusId = hoveredCharId ?? selectedCharacterId;

  const connectedIdSet = useMemo(() => {
    if (!focusId) return null;
    const set = new Set<string>([focusId]);
    for (const r of visibleRelations) {
      if (r.source === focusId) set.add(r.target);
      if (r.target === focusId) set.add(r.source);
    }
    return set;
  }, [focusId, visibleRelations]);

  const selectedChar =
    dataset.characters.find((c) => c.id === selectedCharacterId) ?? null;

  const selectedRel =
    dataset.relations.find((r) => r.id === selectedRelId) ?? null;

  const selectedCharRelations = useMemo(() => {
    if (!selectedChar) return [];
    return dataset.relations.filter(
      (r) => r.source === selectedChar.id || r.target === selectedChar.id
    );
  }, [dataset.relations, selectedChar]);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = 1000 / rect.width;
    const scaleY = 740 / rect.height;

    if (drag.mode === 'node') {
      const dx = ((e.clientX - drag.startClientX) * scaleX) / zoom;
      const dy = ((e.clientY - drag.startClientY) * scaleY) / zoom;
      setPositions((prev) => ({
        ...prev,
        [drag.id]: {
          x: Math.max(40, Math.min(960, drag.origX + dx)),
          y: Math.max(40, Math.min(700, drag.origY + dy))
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
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((z) => Math.max(0.55, Math.min(2.2, Number((z + delta).toFixed(2)))));
  };

  const submitNewCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCharName.trim()) return;
    const id = `char-custom-${Date.now()}`;
    const created: Character = {
      id,
      name: newCharName.trim(),
      title: newCharTitle.trim() || '新增登场人物',
      group: newCharGroup,
      factionId: 'fac-central',
      factionName: newCharFaction.trim() || '待定阵营',
      region: newCharRegion.trim() || '待定地域',
      archetype: '新增角色',
      summary: newCharSummary.trim() || '待补充人物简介。',
      details: newCharSummary.trim() || '待补充人物详细设定与背景故事。',
      tags: ['新增人物'],
      workScope: 'novel',
      initialX: 500 + (Math.random() - 0.5) * 180,
      initialY: 360 + (Math.random() - 0.5) * 140
    };
    onAddCharacter(created);
    onSelectCharacterId(id);
    setNewCharName('');
    setNewCharTitle('');
    setNewCharSummary('');
    setEditorMode('none');
  };

  const submitNewRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!relSource || !relTarget || relSource === relTarget) return;
    const created: CharacterRelation = {
      id: `rel-custom-${Date.now()}`,
      source: relSource,
      target: relTarget,
      type: relType,
      label: relLabel.trim() || RELATION_TYPE_META[relType].label,
      description: relDesc.trim() || '作者新增的人物关系连线。',
      strength: 2,
      confirmed: true
    };
    onAddRelation(created);
    setSelectedRelId(created.id);
    setRelLabel('');
    setRelDesc('');
    setEditorMode('none');
  };

  return (
    <div className="full-bleed-page">
      {/* 顶部控制栏 */}
      <div className="workspace-toolbar">
        <div className="toolbar-group">
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16, marginRight: 4 }}>
            人物关系图谱
          </strong>
          <div style={{ position: 'relative', width: 185 }}>
            <Search
              size={13}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 9, top: 9 }}
            />
            <input
              className="input"
              style={{ padding: '6px 9px 6px 28px', fontSize: 12.5 }}
              placeholder="定位人物或标签..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}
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
            style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as CharacterGroup | 'all')}
          >
            <option value="all">全部阵营群像</option>
            {(Object.keys(CHARACTER_GROUP_META) as CharacterGroup[]).map((g) => (
              <option key={g} value={g}>
                {CHARACTER_GROUP_META[g].label}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', padding: '6px 10px', fontSize: 12.5 }}
            value={relTypeFilter}
            onChange={(e) => setRelTypeFilter(e.target.value as RelationType | 'all')}
          >
            <option value="all">全部关系类型 ({dataset.relations.length})</option>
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
              fontSize: 12,
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={onlyConfirmed}
              onChange={(e) => setOnlyConfirmed(e.target.checked)}
            />
            仅原文实锤关系
          </label>
        </div>

        <div className="toolbar-group">
          <div style={{ display: 'inline-flex', gap: 4 }}>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'curated' ? 'btn-phase' : ''}`}
              onClick={() => applyLayout('curated')}
            >
              阵营星阵
            </button>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'radial' ? 'btn-phase' : ''}`}
              onClick={() => applyLayout('radial')}
            >
              同心星盘
            </button>
            <button
              type="button"
              className={`btn btn-sm ${layoutMode === 'force' ? 'btn-phase' : ''}`}
              onClick={() => applyLayout('force')}
            >
              <Sparkles size={13} /> 力导向展开
            </button>
          </div>

          {!IS_PUBLIC_SITE && (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setEditorMode(editorMode === 'add-char' ? 'none' : 'add-char')}
              >
                <UserPlus size={13} /> 加人物
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setEditorMode(editorMode === 'add-rel' ? 'none' : 'add-rel')}
              >
                <Link2 size={13} /> 加连线
              </button>
            </>
          )}
        </div>
      </div>

      {/* 主体：SVG 图谱画布 + 右侧详情/编辑抽屉 */}
      <div className="workspace-split">
        <div className="canvas-stage">
          {/* 左上角图例 */}
          <div className="canvas-legend">
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-gold)', letterSpacing: '0.1em' }}>
              群像阵营图例（可拖拽节点）
            </div>
            {(Object.keys(CHARACTER_GROUP_META) as CharacterGroup[])
              .filter((g) => g !== 'other')
              .map((g) => (
                <div key={g} className="legend-item">
                  <span
                    className="legend-dot"
                    style={{ background: CHARACTER_GROUP_META[g].color }}
                  />
                  <span>{CHARACTER_GROUP_META[g].label}</span>
                </div>
              ))}
          </div>

          {/* 缩放控制 HUD */}
          <div className="canvas-hud">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              title="放大"
            >
              <ZoomIn size={15} />
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, minWidth: 42, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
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
              }}
              title="重置视角"
            >
              <Maximize2 size={14} />
            </button>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 1000 740"
            width="100%"
            height="100%"
            style={{ cursor: 'grab', display: 'block' }}
            onWheel={handleWheel}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).dataset.role === 'backdrop') {
                onSelectCharacterId(null);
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
              <pattern id="astroGrid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path
                  d="M 50 0 L 0 0 0 50"
                  fill="none"
                  stroke="rgba(212,168,83,0.06)"
                  strokeWidth="1"
                />
              </pattern>
              <marker
                id="arrowHead"
                viewBox="0 0 10 10"
                refX="22"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="rgba(212,168,83,0.7)" />
              </marker>
            </defs>

            <rect
              data-role="backdrop"
              x="0"
              y="0"
              width="1000"
              height="740"
              fill="url(#astroGrid)"
            />

            <g transform={`translate(${500 + pan.x}, ${370 + pan.y}) scale(${zoom}) translate(-500, -370)`}>
              {/* 装饰性星盘圆环 */}
              <circle
                cx="500"
                cy="370"
                r="145"
                fill="none"
                stroke="rgba(212,168,83,0.1)"
                strokeDasharray="4 6"
              />
              <circle
                cx="500"
                cy="370"
                r="315"
                fill="none"
                stroke="rgba(76,195,200,0.09)"
                strokeDasharray="6 8"
              />

              {/* 人物关系连线 */}
              {visibleRelations.map((rel) => {
                const p1 = positions[rel.source];
                const p2 = positions[rel.target];
                if (!p1 || !p2) return null;
                const relMeta = RELATION_TYPE_META[rel.type];
                const isRelatedToFocus =
                  !focusId || rel.source === focusId || rel.target === focusId;
                const isSelected = selectedRelId === rel.id;

                // 微弧贝塞尔曲线避免连线重叠生硬
                const mx = (p1.x + p2.x) / 2;
                const my = (p1.y + p2.y) / 2;
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const curveOffset = 18;
                const len = Math.max(1, Math.hypot(dx, dy));
                const cx = mx - (dy / len) * curveOffset;
                const cy = my + (dx / len) * curveOffset;
                const labelX = (mx + cx) / 2;
                const labelY = (my + cy) / 2;

                return (
                  <g
                    key={rel.id}
                    style={{
                      opacity: isRelatedToFocus || isSelected ? 1 : 0.16,
                      transition: 'opacity 0.2s',
                      cursor: 'pointer'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRelId(rel.id);
                    }}
                  >
                    <path
                      d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                      fill="none"
                      stroke={relMeta.color}
                      strokeWidth={isSelected ? 3.2 : rel.strength === 3 ? 2.2 : 1.5}
                      strokeDasharray={relMeta.dashed || !rel.confirmed ? '5 4' : undefined}
                      markerEnd={rel.directed ? 'url(#arrowHead)' : undefined}
                    />
                    {(focusId && isRelatedToFocus) || isSelected ? (
                      <g transform={`translate(${labelX}, ${labelY})`}>
                        <rect
                          x={-Math.min(72, rel.label.length * 6 + 10)}
                          y={-10}
                          width={Math.min(144, rel.label.length * 12 + 20)}
                          height={20}
                          rx={10}
                          fill="var(--bg-surface)"
                          stroke={relMeta.color}
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          y="4"
                          fill="var(--text-primary)"
                          fontSize="10"
                          fontWeight="500"
                        >
                          {rel.label.slice(0, 12)}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}

              {/* 人物节点 */}
              {visibleCharacters.map((char) => {
                const p = positions[char.id];
                if (!p) return null;
                const gMeta = CHARACTER_GROUP_META[char.group];
                const isSelected = selectedCharacterId === char.id;
                const isDimmed = connectedIdSet ? !connectedIdSet.has(char.id) : false;
                const radius = isSelected ? 24 : char.group === 'seekers' ? 20 : 17;

                return (
                  <g
                    key={char.id}
                    transform={`translate(${p.x}, ${p.y})`}
                    style={{
                      opacity: isDimmed ? 0.24 : 1,
                      cursor: 'pointer',
                      transition: 'opacity 0.2s'
                    }}
                    onMouseEnter={() => setHoveredCharId(char.id)}
                    onMouseLeave={() => setHoveredCharId(null)}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectCharacterId(char.id);
                      setSelectedRelId(null);
                      reportCharacterPoke(char.id, char.name);
                      dragStateRef.current = {
                        mode: 'node',
                        id: char.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origX: p.x,
                        origY: p.y
                      };
                    }}
                  >
                    {isSelected && (
                      <circle
                        r={radius + 8}
                        fill="none"
                        stroke={gMeta.color}
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                        opacity="0.85"
                      />
                    )}
                    <circle
                      r={radius}
                      fill="var(--bg-surface)"
                      stroke={gMeta.color}
                      strokeWidth={isSelected ? 3 : 2}
                    />
                    <circle
                      r={radius - 5}
                      fill={gMeta.color}
                      opacity={isSelected ? 0.26 : 0.14}
                    />
                    <text
                      textAnchor="middle"
                      y="4"
                      fill="var(--text-primary)"
                      fontSize={char.name.length > 3 ? '9.5' : '11.5'}
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-serif)', pointerEvents: 'none' }}
                    >
                      {char.name.slice(0, 4)}
                    </text>
                    <text
                      textAnchor="middle"
                      y={radius + 14}
                      fill="var(--text-secondary)"
                      fontSize="10"
                      style={{ pointerEvents: 'none' }}
                    >
                      {char.name}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* 右侧检视 / 新增面板 */}
        <aside className="inspector-pane">
          {editorMode === 'add-char' && (
            <form className="form-grid" onSubmit={submitNewCharacter}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                  新增人物节点
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditorMode('none')}
                >
                  取消
                </button>
              </div>
              <label className="form-label">
                人物姓名 *
                <input
                  className="input"
                  required
                  placeholder="例如：陆沉 / 某位学者"
                  value={newCharName}
                  onChange={(e) => setNewCharName(e.target.value)}
                />
              </label>
              <label className="form-label">
                称号 / 身份定位
                <input
                  className="input"
                  placeholder="例如：阿罗城清算人"
                  value={newCharTitle}
                  onChange={(e) => setNewCharTitle(e.target.value)}
                />
              </label>
              <label className="form-label">
                群像阵营分组
                <select
                  className="select"
                  value={newCharGroup}
                  onChange={(e) => setNewCharGroup(e.target.value as CharacterGroup)}
                >
                  {(Object.keys(CHARACTER_GROUP_META) as CharacterGroup[]).map((g) => (
                    <option key={g} value={g}>
                      {CHARACTER_GROUP_META[g].label}
                    </option>
                  ))}
                </select>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-label">
                  所属势力
                  <input
                    className="input"
                    value={newCharFaction}
                    onChange={(e) => setNewCharFaction(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  活跃地域
                  <input
                    className="input"
                    value={newCharRegion}
                    onChange={(e) => setNewCharRegion(e.target.value)}
                  />
                </label>
              </div>
              <label className="form-label">
                人物简介
                <textarea
                  className="textarea"
                  placeholder="简述其性格、目标或关键事件..."
                  value={newCharSummary}
                  onChange={(e) => setNewCharSummary(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> 加入人物关系图
              </button>
              <div className="divider" />
            </form>
          )}

          {editorMode === 'add-rel' && (
            <form className="form-grid" onSubmit={submitNewRelation}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                  新增人物关系连线
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditorMode('none')}
                >
                  取消
                </button>
              </div>
              <label className="form-label">
                起点人物
                <select
                  className="select"
                  value={relSource}
                  onChange={(e) => setRelSource(e.target.value)}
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
                  onChange={(e) => setRelTarget(e.target.value)}
                >
                  {dataset.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="chip">{RELATION_TYPE_META[selectedRel.type].label}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: '#E06C75' }}
                  onClick={() => {
                    onDeleteRelation(selectedRel.id);
                    setSelectedRelId(null);
                  }}
                >
                  <Trash2 size={13} /> 删除连线
                </button>
              </div>
              <div style={{ fontWeight: 700, margin: '8px 0 4px' }}>
                {dataset.characters.find((c) => c.id === selectedRel.source)?.name} ↔{' '}
                {dataset.characters.find((c) => c.id === selectedRel.target)?.name}
              </div>
              <div style={{ color: 'var(--accent-gold)', fontSize: 12.5 }}>{selectedRel.label}</div>
              <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {selectedRel.description}
              </p>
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
                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, margin: '2px 0 2px', fontSize: 24, letterSpacing: '-0.02em' }}>
                  {selectedChar.name}
                </h2>
                {selectedChar.symbolName && (
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {selectedChar.symbolName}
                  </div>
                )}
                <div style={{ color: 'var(--accent-phase)', fontSize: 12.5, fontWeight: 600, marginTop: 4 }}>
                  {selectedChar.title}
                </div>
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

              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                {selectedChar.details}
              </p>

              {creatorMode && selectedChar.secretNote && (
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
                  关系脉络（{selectedCharRelations.length}）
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
                        onClick={() => onSelectCharacterId(other.id)}
                        style={{
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 0,
                          background: 'var(--bg-surface-2)',
                          border: '1px solid var(--border-subtle)',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 13 }}>{other.name}</strong>
                          <span
                            style={{
                              fontSize: 11,
                              color: RELATION_TYPE_META[r.type].color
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

              {(selectedChar.relatedLoreIds?.length || selectedChar.relatedMarkerIds?.length) ? (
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
                          <BookOpen size={12} color="var(--accent-phase)" /> {lore.title.slice(0, 10)}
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
                点击画布中的任意人物节点
              </div>
              <p style={{ margin: 0, fontSize: 12.5 }}>
                • 悬停或选中节点，自动聚焦其直接关联的关系网；<br />
                • 直接按住任意人物头像即可自由拖动位置；<br />
                • 支持切换「阵营星阵 / 同心星盘 / 力导向」三种排布；<br />
                • 点击右上角「加人物 / 加连线」可实时扩充你的群像关系图。
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
