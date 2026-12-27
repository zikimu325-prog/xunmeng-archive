import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  CloudFog,
  Compass,
  Eye,
  Globe2,
  Grid,
  ImagePlus,
  Layers,
  MapPin,
  Maximize2,
  Plus,
  Route,
  Trash2,
  Users,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type {
  ArchiveDataset,
  MapMarker,
  QuickEntityRef,
  WorldMapLayer
} from '../types/world';
import { IS_PUBLIC_SITE } from '../config/siteMode';
import { OblateGlobeView } from './OblateGlobeView';

interface InteractiveMapViewProps {
  dataset: ArchiveDataset;
  activeMapId: string;
  selectedMarkerId: string | null;
  onSelectMapId: (mapId: string) => void;
  onSelectMarkerId: (markerId: string | null) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
  onUpsertMarker: (mapId: string, marker: MapMarker) => void;
  onDeleteMarker: (mapId: string, markerId: string) => void;
  onUpdateMapBaseImage: (mapId: string, dataUrl?: string) => void;
  onAddMapLayer: (layer: WorldMapLayer) => void;
}

const MARKER_KIND_LABELS: Record<MapMarker['kind'], string> = {
  capital: '核心都城 / 势力枢纽',
  city: '城邦 / 聚落',
  hazard: '天堑 / 危险地貌',
  landmark: '地标奇观',
  mobile: '移动巨兽城邦',
  portal: '跨面通道（暗阶）',
  port: '海港重镇',
  mystery: '高维 / 宇宙奇点',
  hq: '跨城组织总部 / 要塞'
};

export const InteractiveMapView: React.FC<InteractiveMapViewProps> = ({
  dataset,
  activeMapId,
  selectedMarkerId,
  onSelectMapId,
  onSelectMarkerId,
  onSelectEntity,
  onUpsertMarker,
  onDeleteMarker,
  onUpdateMapBaseImage,
  onAddMapLayer
}) => {
  const currentMap =
    dataset.maps.find((m) => m.id === activeMapId) ?? dataset.maps[0];

  // 舆图视图模式：3D 可旋转扁球体世界蛋 ⇄ 4 层可编辑 2D 平面图
  const [atlasMode, setAtlasMode] = useState<'globe' | 'flat'>(() =>
    selectedMarkerId ? 'flat' : 'globe'
  );

  useEffect(() => {
    if (selectedMarkerId) {
      setAtlasMode('flat');
    }
  }, [selectedMarkerId]);

  // 图层开关
  const [showZones, setShowZones] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showFog, setShowFog] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  // 缩放平移
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // 地图交互模式：browse / place-marker
  const [placeMode, setPlaceMode] = useState(false);
  const [pendingCoord, setPendingCoord] = useState<{ x: number; y: number } | null>(null);
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newKind, setNewKind] = useState<MapMarker['kind']>('city');
  const [newColor, setNewColor] = useState('#D4A853');
  const [newSummary, setNewSummary] = useState('');

  // 新增自定义地图层
  const [showNewMapModal, setShowNewMapModal] = useState(false);
  const [newMapName, setNewMapName] = useState('');
  const [newMapDesc, setNewMapDesc] = useState('');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<
    | { mode: 'pan'; startX: number; startY: number; origX: number; origY: number }
    | { mode: 'marker'; marker: MapMarker; startX: number; startY: number; origX: number; origY: number }
    | null
  >(null);

  const selectedMarker =
    currentMap.markers.find((mk) => mk.id === selectedMarkerId) ?? null;

  const clientToMapCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: currentMap.width / 2, y: currentMap.height / 2 };
    const rect = svg.getBoundingClientRect();
    const vbX = ((clientX - rect.left) / rect.width) * currentMap.width;
    const vbY = ((clientY - rect.top) / rect.height) * currentMap.height;
    const cx = currentMap.width / 2;
    const cy = currentMap.height / 2;
    const x = (vbX - (cx + pan.x)) / zoom + cx;
    const y = (vbY - (cy + pan.y)) / zoom + cy;
    return {
      x: Math.round(Math.max(20, Math.min(currentMap.width - 20, x))),
      y: Math.round(Math.max(20, Math.min(currentMap.height - 20, y)))
    };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).dataset.role !== 'map-backdrop') return;
    if (placeMode) {
      const pt = clientToMapCoords(e.clientX, e.clientY);
      setPendingCoord(pt);
      return;
    }
    onSelectMarkerId(null);
    dragRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = currentMap.width / rect.width;
    const scaleY = currentMap.height / rect.height;

    if (drag.mode === 'pan') {
      setPan({
        x: drag.origX + (e.clientX - drag.startX) * scaleX,
        y: drag.origY + (e.clientY - drag.startY) * scaleY
      });
    } else if (drag.mode === 'marker') {
      const dx = ((e.clientX - drag.startX) * scaleX) / zoom;
      const dy = ((e.clientY - drag.startY) * scaleY) / zoom;
      onUpsertMarker(currentMap.id, {
        ...drag.marker,
        x: Math.round(Math.max(25, Math.min(currentMap.width - 25, drag.origX + dx))),
        y: Math.round(Math.max(25, Math.min(currentMap.height - 25, drag.origY + dy)))
      });
    }
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateMapBaseImage(currentMap.id, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const submitNewMarker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCoord || !newName.trim()) return;
    const created: MapMarker = {
      id: `mk-custom-${Date.now()}`,
      mapId: currentMap.id,
      name: newName.trim(),
      subtitle: newSubtitle.trim() || undefined,
      x: pendingCoord.x,
      y: pendingCoord.y,
      kind: newKind,
      color: newColor,
      summary: newSummary.trim() || '自定义标绘地标。',
      details: newSummary.trim() || '可在右侧或设定集中进一步补充该地点的风土、剧情与势力档案。',
      tags: ['自定义地标']
    };
    onUpsertMarker(currentMap.id, created);
    onSelectMarkerId(created.id);
    setPendingCoord(null);
    setNewName('');
    setNewSubtitle('');
    setNewSummary('');
    setPlaceMode(false);
  };

  const submitNewMapLayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMapName.trim()) return;
    const id = `map-custom-${Date.now()}`;
    onAddMapLayer({
      id,
      name: newMapName.trim(),
      subtitle: 'CUSTOM REGION ATLAS',
      scaleLabel: '自定义区域沙盘',
      theme: 'custom',
      width: 1200,
      height: 780,
      description: newMapDesc.trim() || '可上传手绘地图底图并自由标绘城邦、路线与人物足迹。',
      zones: [],
      markers: [],
      routes: []
    });
    onSelectMapId(id);
    setNewMapName('');
    setNewMapDesc('');
    setShowNewMapModal(false);
  };

  const bgGradientStyle = useMemo(() => {
    if (currentMap.theme === 'world-back') {
      return 'radial-gradient(circle at 50% 50%, #19142c 0%, #090812 80%)';
    }
    if (currentMap.theme === 'eosara') {
      return 'radial-gradient(circle at 52% 44%, #261c14 0%, #120e0b 82%)';
    }
    if (currentMap.theme === 'academy') {
      return 'radial-gradient(circle at 55% 42%, #13272b 0%, #0a1218 82%)';
    }
    return 'radial-gradient(circle at 50% 35%, #162235 0%, #0a0f19 82%)';
  }, [currentMap.theme]);

  return (
    <div className="full-bleed-page">
      {/* 地图顶部工具栏 */}
      <div className="workspace-toolbar">
        <div className="toolbar-group">
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>多层交互地图</strong>

          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${atlasMode === 'globe' ? 'btn-primary' : ''}`}
              onClick={() => setAtlasMode('globe')}
            >
              <Globe2 size={13} /> 3D 扁球体世界蛋
            </button>
            {dataset.maps.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`btn btn-sm ${
                  atlasMode === 'flat' && currentMap.id === m.id ? 'btn-primary' : ''
                }`}
                onClick={() => {
                  setAtlasMode('flat');
                  onSelectMapId(m.id);
                  onSelectMarkerId(null);
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
              >
                {m.name.split('·')[0].trim()}
              </button>
            ))}
            {!IS_PUBLIC_SITE && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setAtlasMode('flat');
                  setShowNewMapModal((v) => !v);
                }}
                title="新建子地图/城邦2D沙盘"
              >
                <Plus size={13} /> 新建地图层
              </button>
            )}
          </div>
        </div>

        <div className="toolbar-group">
          {atlasMode === 'flat' && currentMap.id === 'map-world-front' && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ borderColor: 'rgba(155,135,216,0.5)', color: '#c8b8f5' }}
              onClick={() => onSelectMapId('map-world-back')}
            >
              <ArrowRightLeft size={13} /> 翻转大地背面
            </button>
          )}
          {atlasMode === 'flat' && currentMap.id === 'map-world-back' && (
            <button
              type="button"
              className="btn btn-sm btn-phase"
              onClick={() => onSelectMapId('map-world-front')}
            >
              <ArrowRightLeft size={13} /> 返回表世界
            </button>
          )}

          {atlasMode === 'flat' && !IS_PUBLIC_SITE && (
            <>
              <button
                type="button"
                className={`btn btn-sm ${placeMode ? 'btn-primary' : ''}`}
                onClick={() => {
                  setPlaceMode((v) => !v);
                  setPendingCoord(null);
                }}
              >
                <MapPin size={13} /> {placeMode ? '点击地图落点...' : '标绘新地标'}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleUploadImage}
              />
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => fileInputRef.current?.click()}
                title="上传手绘地图原图作为底图"
              >
                <ImagePlus size={13} /> 导入底图
              </button>
            </>
          )}
        </div>
      </div>

      {/* 新建自定义地图内嵌表单 */}
      {showNewMapModal && (
        <form
          onSubmit={submitNewMapLayer}
          style={{
            padding: '12px 18px',
            background: 'var(--bg-surface-2)',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            flexWrap: 'wrap'
          }}
        >
          <input
            className="input"
            style={{ maxWidth: 240 }}
            required
            placeholder="新地图名称（如 北林区2D城图 / 学院城）"
            value={newMapName}
            onChange={(e) => setNewMapName(e.target.value)}
          />
          <input
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="地图简述（用途、尺度或地理特征）"
            value={newMapDesc}
            onChange={(e) => setNewMapDesc(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            创建地图层
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowNewMapModal(false)}
          >
            取消
          </button>
        </form>
      )}

      {/* 3D 扁球体世界蛋模式 ⇄ 2D 可编辑平面沙盘 */}
      {atlasMode === 'globe' ? (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <OblateGlobeView
            onOpenFlatMap={(mapId) => {
              onSelectMapId(mapId);
              onSelectMarkerId(null);
              setAtlasMode('flat');
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            onSelectEntity={onSelectEntity}
          />
        </div>
      ) : (
      <div className="workspace-split">
        <div className="canvas-stage" style={{ background: bgGradientStyle }}>
          {/* 左上角图层开关控制面板 */}
          <div className="canvas-legend" style={{ maxWidth: 260 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-gold)', letterSpacing: '0.1em' }}>
              <Layers size={12} style={{ verticalAlign: -2, marginRight: 5 }} />
              沙盘图层开关
            </div>
            <label className="legend-item" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showZones}
                onChange={(e) => setShowZones(e.target.checked)}
              />
              地形轮廓与疆域
            </label>
            <label className="legend-item" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showRoutes}
                onChange={(e) => setShowRoutes(e.target.checked)}
              />
              <Route size={12} /> 商道 / 秘径 / 迁徙轨迹
            </label>
            <label className="legend-item" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showFog}
                onChange={(e) => setShowFog(e.target.checked)}
              />
              <CloudFog size={12} /> 战争迷雾遮蔽滤镜
            </label>
            <label className="legend-item" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
              />
              <Grid size={12} /> 经纬观测网格
            </label>
            <label className="legend-item" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
              />
              <Eye size={12} /> 显示地标名称
            </label>
            {currentMap.customImageDataUrl && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 4 }}
                onClick={() => onUpdateMapBaseImage(currentMap.id, undefined)}
              >
                清除自定义底图
              </button>
            )}
          </div>

          {/* 底部缩放与比例尺 */}
          <div className="canvas-hud">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.18).toFixed(2))))}
            >
              <ZoomIn size={15} />
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, minWidth: 42, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.18).toFixed(2))))}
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
            >
              <Maximize2 size={14} />
            </button>
            <span
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                borderLeft: '1px solid var(--border-subtle)',
                paddingLeft: 8
              }}
            >
              {currentMap.scaleLabel}
            </span>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${currentMap.width} ${currentMap.height}`}
            width="100%"
            height="100%"
            style={{ display: 'block', cursor: placeMode ? 'crosshair' : 'grab' }}
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY > 0 ? -0.12 : 0.12;
              setZoom((z) => Math.max(0.6, Math.min(2.6, Number((z + delta).toFixed(2)))));
            }}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
          >
            <defs>
              <pattern id="mapCoordGrid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path
                  d="M 60 0 L 0 0 0 60"
                  fill="none"
                  stroke="rgba(212,168,83,0.08)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="skyWindowHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#88e3e8" stopOpacity="0.28" />
                <stop offset="65%" stopColor="#4cc3c8" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#4cc3c8" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="fogVeil" cx="50%" cy="50%" r="60%">
                <stop offset="25%" stopColor="rgba(10,14,22,0)" />
                <stop offset="100%" stopColor="rgba(8,11,18,0.78)" />
              </radialGradient>
            </defs>

            <rect
              data-role="map-backdrop"
              x="0"
              y="0"
              width={currentMap.width}
              height={currentMap.height}
              fill={showGrid ? 'url(#mapCoordGrid)' : 'transparent'}
            />

            <g
              transform={`translate(${currentMap.width / 2 + pan.x}, ${
                currentMap.height / 2 + pan.y
              }) scale(${zoom}) translate(${-currentMap.width / 2}, ${-currentMap.height / 2})`}
            >
              {/* 用户自定义底图支持 */}
              {currentMap.customImageDataUrl && (
                <image
                  href={currentMap.customImageDataUrl}
                  x="0"
                  y="0"
                  width={currentMap.width}
                  height={currentMap.height}
                  preserveAspectRatio="xMidYMid meet"
                  opacity="0.88"
                  style={{ pointerEvents: 'none' }}
                />
              )}

              {/* 世界蛋表世界专属装饰：穹顶天窗光晕与外围散乱星球 */}
              {currentMap.theme === 'world-front' && !currentMap.customImageDataUrl && (
                <g style={{ pointerEvents: 'none' }}>
                  <circle cx="600" cy="232" r="142" fill="url(#skyWindowHalo)" />
                  <circle
                    cx="600"
                    cy="232"
                    r="112"
                    fill="none"
                    stroke="rgba(136,227,232,0.34)"
                    strokeWidth="1.5"
                    strokeDasharray="6 6"
                  />
                  {/* 浊海散乱星球点缀 */}
                  {[
                    [165, 675, 5],
                    [280, 712, 3.5],
                    [420, 740, 4.5],
                    [780, 738, 4],
                    [930, 706, 5.2],
                    [1040, 668, 3.6],
                    [110, 560, 3.2],
                    [1092, 575, 4]
                  ].map(([sx, sy, sr], idx) => (
                    <circle
                      key={idx}
                      cx={sx}
                      cy={sy}
                      r={sr}
                      fill="#f0d399"
                      opacity="0.72"
                    />
                  ))}
                </g>
              )}

              {/* 区域 / 地貌多边形 */}
              {showZones &&
                currentMap.zones.map((zone) => (
                  <g key={zone.id} style={{ pointerEvents: 'none' }}>
                    <path
                      d={zone.path}
                      fill={zone.fill}
                      stroke={zone.stroke}
                      strokeWidth="1.8"
                    />
                    <text
                      x={zone.labelX}
                      y={zone.labelY}
                      textAnchor="middle"
                      fill="rgba(238,231,215,0.42)"
                      fontSize="16"
                      fontWeight="700"
                      letterSpacing="0.22em"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {zone.name}
                    </text>
                  </g>
                ))}

              {/* 路线 / 商道 / 虚线秘径 / 移动轨迹 */}
              {showRoutes &&
                currentMap.routes.map((rt) => {
                  const d = rt.points
                    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`)
                    .join(' ');
                  return (
                    <g key={rt.id} style={{ pointerEvents: 'none' }}>
                      <path
                        d={d}
                        fill="none"
                        stroke={rt.color}
                        strokeWidth={rt.kind === 'trade' ? 2.4 : 2}
                        strokeDasharray={rt.dashed ? '7 6' : undefined}
                        opacity="0.78"
                      />
                    </g>
                  );
                })}

              {/* 战争迷雾可选覆盖层 */}
              {showFog && (
                <rect
                  x="0"
                  y="0"
                  width={currentMap.width}
                  height={currentMap.height}
                  fill="url(#fogVeil)"
                  style={{ pointerEvents: 'none' }}
                />
              )}

              {/* 标绘中预览十字准星 */}
              {pendingCoord && (
                <g transform={`translate(${pendingCoord.x}, ${pendingCoord.y})`}>
                  <circle r="14" fill="rgba(212,168,83,0.22)" stroke="#d4a853" strokeWidth="2" />
                  <line x1="-18" y1="0" x2="18" y2="0" stroke="#d4a853" strokeWidth="1.2" />
                  <line x1="0" y1="-18" x2="0" y2="18" stroke="#d4a853" strokeWidth="1.2" />
                </g>
              )}

              {/* 地标图钉（支持拖拽微调） */}
              {currentMap.markers.map((mk) => {
                const isSelected = selectedMarkerId === mk.id;
                const r =
                  mk.kind === 'capital' || mk.kind === 'mobile'
                    ? 11
                    : mk.kind === 'portal' || mk.kind === 'mystery'
                    ? 10
                    : 8.5;

                return (
                  <g
                    key={mk.id}
                    transform={`translate(${mk.x}, ${mk.y})`}
                    style={{ cursor: 'pointer' }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectMarkerId(mk.id);
                      dragRef.current = {
                        mode: 'marker',
                        marker: mk,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: mk.x,
                        origY: mk.y
                      };
                    }}
                  >
                    {isSelected && (
                      <circle
                        r={r + 10}
                        fill="none"
                        stroke={mk.color}
                        strokeWidth="1.8"
                        strokeDasharray="4 3"
                      />
                    )}
                    <circle
                      r={r + 3}
                      fill={mk.color}
                      opacity={isSelected ? 0.34 : 0.18}
                    />
                    {mk.kind === 'portal' || mk.kind === 'mystery' ? (
                      <rect
                        x={-r * 0.72}
                        y={-r * 0.72}
                        width={r * 1.44}
                        height={r * 1.44}
                        transform="rotate(45)"
                        fill="var(--bg-surface)"
                        stroke={mk.color}
                        strokeWidth="2.4"
                      />
                    ) : (
                      <circle
                        r={r}
                        fill="var(--bg-surface)"
                        stroke={mk.color}
                        strokeWidth={isSelected ? 3 : 2.2}
                      />
                    )}
                    <circle r={3.2} fill={mk.color} />

                    {showLabels && (
                      <g transform={`translate(0, ${r + 17})`} style={{ pointerEvents: 'none' }}>
                        <text
                          textAnchor="middle"
                          fill="#0b0f17"
                          stroke="#0b0f17"
                          strokeWidth="4"
                          fontSize="12"
                          fontWeight="600"
                          opacity="0.82"
                        >
                          {mk.name.split('（')[0]}
                        </text>
                        <text
                          textAnchor="middle"
                          fill="#f4ede0"
                          fontSize="12"
                          fontWeight="600"
                        >
                          {mk.name.split('（')[0]}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* 指南针玫瑰 */}
              <g transform="translate(1135, 70)" opacity="0.65" style={{ pointerEvents: 'none' }}>
                <circle r="24" fill="none" stroke="rgba(212,168,83,0.45)" strokeWidth="1" />
                <path d="M 0 -20 L 5 0 L 0 20 L -5 0 Z" fill="rgba(212,168,83,0.42)" />
                <text y="-28" textAnchor="middle" fill="#d4a853" fontSize="10" fontWeight="700">
                  N
                </text>
              </g>
            </g>
          </svg>
        </div>

        {/* 右侧地图情报与标绘面板 */}
        <aside className="inspector-pane">
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 10.5, letterSpacing: '0.16em', color: 'var(--accent-gold)' }}>
              {currentMap.subtitle}
            </div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '3px 0 6px', fontSize: 19 }}>
              {currentMap.name}
            </h2>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {currentMap.description}
            </p>
          </div>

          <div className="divider" />

          {/* 新地标标绘表单 */}
          {pendingCoord && (
            <form className="form-grid" onSubmit={submitNewMarker}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: 'var(--accent-gold)' }}>
                  新建地标（坐标 {pendingCoord.x}, {pendingCoord.y}）
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPendingCoord(null)}
                >
                  取消
                </button>
              </div>
              <label className="form-label">
                地标名称 *
                <input
                  className="input"
                  required
                  placeholder="例如：黑水绿洲 / 某处传送阵遗迹"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </label>
              <label className="form-label">
                副标题
                <input
                  className="input"
                  placeholder="例如：中立商队补给点"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px', gap: 8 }}>
                <label className="form-label">
                  地标类别
                  <select
                    className="select"
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as MapMarker['kind'])}
                  >
                    {(Object.keys(MARKER_KIND_LABELS) as MapMarker['kind'][]).map((k) => (
                      <option key={k} value={k}>
                        {MARKER_KIND_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-label">
                  色标
                  <input
                    className="input"
                    type="color"
                    style={{ height: 35, padding: 3 }}
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                  />
                </label>
              </div>
              <label className="form-label">
                情报与风土说明
                <textarea
                  className="textarea"
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary">
                <MapPin size={14} /> 确认放置地标
              </button>
              <div className="divider" />
            </form>
          )}

          {selectedMarker ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="chip" style={{ color: selectedMarker.color, borderColor: selectedMarker.color }}>
                  {MARKER_KIND_LABELS[selectedMarker.kind]}
                </span>
                {selectedMarker.id.startsWith('mk-custom-') && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: '#E06C75' }}
                    onClick={() => {
                      onDeleteMarker(currentMap.id, selectedMarker.id);
                      onSelectMarkerId(null);
                    }}
                  >
                    <Trash2 size={13} /> 删除
                  </button>
                )}
              </div>

              <div>
                {selectedMarker.westernName && (
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 11,
                      letterSpacing: '0.14em',
                      color: selectedMarker.color
                    }}
                  >
                    {selectedMarker.westernName}
                  </div>
                )}
                <h3 style={{ fontFamily: 'var(--font-serif)', margin: '4px 0 2px', fontSize: 20 }}>
                  {selectedMarker.name}
                </h3>
                {selectedMarker.subtitle && (
                  <div style={{ fontSize: 12.5, color: 'var(--accent-gold)' }}>
                    {selectedMarker.subtitle}
                  </div>
                )}
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  坐标：({selectedMarker.x}, {selectedMarker.y}) · 可直接拖曳微调
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                {selectedMarker.details}
              </p>

              {/* 跨地图传送快捷按钮 */}
              {selectedMarker.id === 'mk-eosara-gate' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onSelectMapId('map-eosara');
                    onSelectMarkerId(null);
                  }}
                >
                  深入《生朝漠》九大板块战略沙盘 →
                </button>
              )}
              {selectedMarker.id === 'mk-academy' && (
                <button
                  type="button"
                  className="btn btn-phase"
                  onClick={() => {
                    onSelectMapId('map-academy');
                    onSelectMarkerId(null);
                  }}
                >
                  进入《学院城 Scholaria》校区与实验疆域图 →
                </button>
              )}
              {selectedMarker.id === 'mk-dark-stairs' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onSelectMapId('map-world-back');
                    onSelectMarkerId('mk-back-stairs');
                  }}
                >
                  沿暗阶穿刺地壳 → 翻转至大地背面
                </button>
              )}
              {selectedMarker.id === 'mk-back-stairs' && (
                <button
                  type="button"
                  className="btn btn-phase"
                  onClick={() => {
                    onSelectMapId('map-world-front');
                    onSelectMarkerId('mk-dark-stairs');
                  }}
                >
                  沿暗阶重返表世界（暗墟）
                </button>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedMarker.tags.map((t) => (
                  <span key={t} className="chip">
                    #{t}
                  </span>
                ))}
              </div>

              {(selectedMarker.relatedLoreIds?.length ||
                selectedMarker.relatedCharacterIds?.length) ? (
                <div>
                  <div className="aside-block-title">关联档案直达</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedMarker.relatedLoreIds?.map((lid) => {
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
                    {selectedMarker.relatedCharacterIds?.map((cid) => {
                      const ch = dataset.characters.find((c) => c.id === cid);
                      if (!ch) return null;
                      return (
                        <button
                          key={cid}
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onSelectEntity({ kind: 'character', id: cid })}
                        >
                          <Users size={12} color="var(--accent-gold)" /> {ch.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div>
              <div className="aside-block-title">
                本图全部地标（{currentMap.markers.length}）
              </div>
              {currentMap.markers.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                  <Compass size={22} color="var(--accent-gold)" style={{ marginBottom: 6 }} />
                  <div>这是一张全新的空白沙盘，点击上方「导入底图」上传手绘地图或点击「标绘新地标」放置城邦与事件点。</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {currentMap.markers.map((mk) => (
                    <button
                      key={mk.id}
                      type="button"
                      onClick={() => onSelectMarkerId(mk.id)}
                      style={{
                        textAlign: 'left',
                        padding: '9px 11px',
                        borderRadius: 0,
                        background: 'var(--bg-surface-2)',
                        border: '1px solid var(--border-subtle)',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span className="legend-dot" style={{ background: mk.color }} />
                        <strong style={{ fontSize: 13 }}>{mk.name}</strong>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        {mk.summary}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {currentMap.routes.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div className="aside-block-title">路线与轨迹图例</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {currentMap.routes.map((rt) => (
                      <div
                        key={rt.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 0,
                          background: 'var(--bg-surface-2)',
                          borderLeft: `3px solid ${rt.color}`,
                          fontSize: 12
                        }}
                      >
                        <strong>{rt.name}</strong>
                        <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{rt.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
      )}
    </div>
  );
};
