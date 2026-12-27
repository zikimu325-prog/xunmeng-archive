import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  CloudFog,
  Compass,
  Download,
  Eye,
  Globe2,
  Grid,
  ImagePlus,
  Layers,
  MapPin,
  Maximize2,
  Moon,
  Mountain,
  Plus,
  Route,
  ScrollText,
  Trash2,
  Users,
  Waves,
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
import {
  renderAntiqueAtlasPlate,
  type AtlasPlateStyle
} from '../utils/antiqueCartography';
import {
  AntiqueRouteLayer,
  HandDrawnMarkerStamp
} from './CartographyMarkers';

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

  // 默认进入手绘古卷 2D 平面沙盘，一键随时切换至 3D 扁球体世界蛋
  const [atlasMode, setAtlasMode] = useState<'globe' | 'flat'>('flat');
  // 印版风格：羊皮古卷（手绘暖纸铁胆墨） ⇄ 星穹铜版（暗夜描金古图）
  const [plateStyle, setPlateStyle] = useState<AtlasPlateStyle>(() =>
    currentMap.theme === 'world-back' ? 'copperplate' : 'parchment'
  );

  useEffect(() => {
    if (selectedMarkerId) {
      setAtlasMode('flat');
    }
  }, [selectedMarkerId]);

  // 制图师图层控制开关
  const [layersOpen, setLayersOpen] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [showTerrain, setShowTerrain] = useState(true);
  const [showWaterAndRhumb, setShowWaterAndRhumb] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showFog, setShowFog] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  // 悬停卷轴气泡状态 & 古典字体就绪标记（确保 Noto Serif SC / Cinzel 加载后重绘高清铭牌与曲线题字）
  const [hoveredMarkerId, setHoveredMarkerId] = useState<string | null>(null);
  const [fontsReady, setFontsReady] = useState<boolean>(false);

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

  // 缩放平移（支持 0.65× 到 3.2× 高倍古图细读）
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // 标绘自定义地标状态
  const [placeMode, setPlaceMode] = useState(false);
  const [pendingCoord, setPendingCoord] = useState<{ x: number; y: number } | null>(null);
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newKind, setNewKind] = useState<MapMarker['kind']>('city');
  const [newColor, setNewColor] = useState('#A63A28');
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
  const hoveredMarker =
    currentMap.markers.find((mk) => mk.id === hoveredMarkerId) ?? null;

  // 2× 高分屏程序化手绘古地图底版纹理（带 LRU 缓存，缩放拖拽 60fps 零卡顿）
  const antiquePlateUrl = useMemo(() => {
    if (atlasMode !== 'flat') return '';
    return renderAntiqueAtlasPlate(currentMap, {
      plateStyle,
      showZones,
      showTerrain,
      showWaterAndRhumb,
      showGrid,
      fontReady: fontsReady
    });
  }, [
    atlasMode,
    currentMap,
    fontsReady,
    plateStyle,
    showGrid,
    showTerrain,
    showWaterAndRhumb,
    showZones
  ]);

  const switchFlatMap = (mapId: string, markerId: string | null = null) => {
    setAtlasMode('flat');
    onSelectMapId(mapId);
    onSelectMarkerId(markerId);
    setHoveredMarkerId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    // 翻转至大地背面时自动推荐星穹铜版暗夜印版，回到表世界切回羊皮古卷
    if (mapId === 'map-world-back') {
      setPlateStyle('copperplate');
    } else if (currentMap.id === 'map-world-back') {
      setPlateStyle('parchment');
    }
  };

  /** 点击右侧列表定位并聚焦某地标 */
  const focusMarkerOnAtlas = (mk: MapMarker) => {
    onSelectMarkerId(mk.id);
    const targetZoom = Math.max(zoom, 1.38);
    setZoom(targetZoom);
    setPan({
      x: (currentMap.width / 2 - mk.x) * targetZoom,
      y: (currentMap.height / 2 - mk.y) * targetZoom
    });
  };

  /** 导出 2400×1560 高清手绘古图 PNG 底版 */
  const handleExportPlatePng = () => {
    if (!antiquePlateUrl) return;
    const link = document.createElement('a');
    link.href = antiquePlateUrl;
    link.download = `somniterra-${currentMap.id}-${plateStyle}.png`;
    link.click();
  };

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
      x: Math.round(Math.max(36, Math.min(currentMap.width - 36, x))),
      y: Math.round(Math.max(36, Math.min(currentMap.height - 36, y)))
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
    } else if (drag.mode === 'marker' && !IS_PUBLIC_SITE) {
      const dx = ((e.clientX - drag.startX) * scaleX) / zoom;
      const dy = ((e.clientY - drag.startY) * scaleY) / zoom;
      onUpsertMarker(currentMap.id, {
        ...drag.marker,
        x: Math.round(Math.max(36, Math.min(currentMap.width - 36, drag.origX + dx))),
        y: Math.round(Math.max(36, Math.min(currentMap.height - 36, drag.origY + dy)))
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
    switchFlatMap(id);
    setNewMapName('');
    setNewMapDesc('');
    setShowNewMapModal(false);
  };

  const isParchment = plateStyle === 'parchment';
  const labelTextFill = isParchment ? '#22170F' : '#F4ECE0';
  const labelHaloStroke = isParchment ? 'rgba(239, 228, 204, 0.92)' : 'rgba(11, 15, 23, 0.9)';
  const labelLatinFill = isParchment ? '#7A542C' : '#D6B25E';

  return (
    <div className="full-bleed-page">
      {/* 地图顶部工具栏 */}
      <div className="workspace-toolbar">
        <div className="toolbar-group">
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
            手绘古卷舆图馆
          </strong>

          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
            {dataset.maps.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`btn btn-sm ${
                  atlasMode === 'flat' && currentMap.id === m.id ? 'btn-primary' : ''
                }`}
                onClick={() => switchFlatMap(m.id)}
              >
                {m.name.split('·')[0].trim()}
              </button>
            ))}

            <button
              type="button"
              className={`btn btn-sm ${atlasMode === 'globe' ? 'btn-primary' : ''}`}
              onClick={() => setAtlasMode('globe')}
            >
              <Globe2 size={13} /> 3D 扁球体世界蛋
            </button>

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
              onClick={() => switchFlatMap('map-world-back')}
            >
              <ArrowRightLeft size={13} /> 翻转大地背面
            </button>
          )}
          {atlasMode === 'flat' && currentMap.id === 'map-world-back' && (
            <button
              type="button"
              className="btn btn-sm btn-phase"
              onClick={() => switchFlatMap('map-world-front')}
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
            placeholder="新地图名称（如 北林区2D城图 / 墨城深井）"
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

      {/* 3D 扁球体世界蛋模式 ⇄ 手绘古卷 2D 舆图 */}
      {atlasMode === 'globe' ? (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <OblateGlobeView
            onOpenFlatMap={(mapId) => switchFlatMap(mapId)}
            onSelectEntity={onSelectEntity}
          />
        </div>
      ) : (
        <div className="workspace-split">
          <div
            className={`canvas-stage atlas-stage ${
              isParchment ? 'atlas-stage--parchment' : 'atlas-stage--copperplate'
            }`}
          >
            {/* 右上角紧凑制图师印版与图层控制台（绝不遮挡左上雕花图题铭牌） */}
            <div className="atlas-desk-panel">
              <div className="atlas-desk-bar">
                <div className="atlas-plate-pill" role="group" aria-label="古图印版切换">
                  <button
                    type="button"
                    className={`atlas-plate-btn ${isParchment ? 'is-active' : ''}`}
                    onClick={() => setPlateStyle('parchment')}
                    title="16 世纪羊皮纸铁胆墨水彩古卷"
                  >
                    <ScrollText size={12} /> 羊皮古卷
                  </button>
                  <button
                    type="button"
                    className={`atlas-plate-btn ${!isParchment ? 'is-active' : ''}`}
                    onClick={() => setPlateStyle('copperplate')}
                    title="暗夜星穹描金铜版古图"
                  >
                    <Moon size={12} /> 星穹铜版
                  </button>
                </div>

                <button
                  type="button"
                  className={`atlas-desk-icon-btn ${layersOpen ? 'is-active' : ''}`}
                  onClick={() => setLayersOpen((v) => !v)}
                  title="展开/收起制图师图层开关"
                >
                  <Layers size={12} /> 图层
                </button>

                <button
                  type="button"
                  className="atlas-desk-icon-btn"
                  onClick={handleExportPlatePng}
                  title="导出 2400×1560 高清古地图手绘底版 PNG"
                >
                  <Download size={12} /> 导出图版
                </button>
              </div>

              {layersOpen && (
                <div className="atlas-layer-popover">
                  <div className="atlas-layer-title">CARTOGRAPHER&apos;S DESK // 图层</div>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showZones}
                      onChange={(e) => setShowZones(e.target.checked)}
                    />
                    陆地海岸与水彩疆域
                  </label>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showTerrain}
                      onChange={(e) => setShowTerrain(e.target.checked)}
                    />
                    <Mountain size={12} /> 手绘山川、森林、沙丘与秘境
                  </label>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showWaterAndRhumb}
                      onChange={(e) => setShowWaterAndRhumb(e.target.checked)}
                    />
                    <Waves size={12} /> 铜版水纹、卷浪与斜航网
                  </label>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showRoutes}
                      onChange={(e) => setShowRoutes(e.target.checked)}
                    />
                    <Route size={12} /> 商道、秘径与冷暖洋流
                  </label>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showGrid}
                      onChange={(e) => setShowGrid(e.target.checked)}
                    />
                    <Grid size={12} /> 经纬投影弧网
                  </label>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showLabels}
                      onChange={(e) => setShowLabels(e.target.checked)}
                    />
                    <Eye size={12} /> 城邦图章题名
                  </label>
                  <label className="atlas-layer-check">
                    <input
                      type="checkbox"
                      checked={showFog}
                      onChange={(e) => setShowFog(e.target.checked)}
                    />
                    <CloudFog size={12} /> 边缘迷雾探索滤镜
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
              )}
            </div>

            {/* 左下角悬停古卷考据气泡 */}
            {hoveredMarker && (
              <div
                className={`atlas-hover-scroll ${
                  isParchment ? 'atlas-hover-scroll--parchment' : 'atlas-hover-scroll--copperplate'
                }`}
              >
                {hoveredMarker.westernName && (
                  <div className="atlas-hover-scroll-latin">{hoveredMarker.westernName}</div>
                )}
                <div className="atlas-hover-scroll-title">{hoveredMarker.name}</div>
                <div className="atlas-hover-scroll-desc">{hoveredMarker.summary}</div>
              </div>
            )}

            {/* 底部缩放与 LOD 细节层级指示器 */}
            <div className="canvas-hud">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setZoom((z) => Math.min(3.2, Number((z + 0.22).toFixed(2))))}
                title="放大古图细读"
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
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.22).toFixed(2))))}
                title="缩小俯瞰全局"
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
                title="复位全图视角"
              >
                <Maximize2 size={14} />
              </button>
              <span className="atlas-lod-badge">
                {zoom >= 1.3 ? 'DETAIL · 拉丁题签已展开' : 'MACRO · 滚轮放大看细部'}
              </span>
            </div>

            <svg
              ref={svgRef}
              viewBox={`0 0 ${currentMap.width} ${currentMap.height}`}
              className="atlas-svg-viewport"
              style={{ cursor: placeMode ? 'crosshair' : 'grab' }}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.14 : 0.14;
                setZoom((z) => Math.max(0.65, Math.min(3.2, Number((z + delta).toFixed(2)))));
              }}
              onPointerDown={handleSvgPointerDown}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerLeave={handleSvgPointerUp}
            >
              <defs>
                <radialGradient id="atlasFogVeil" cx="50%" cy="50%" r="58%">
                  <stop offset="28%" stopColor="rgba(16,12,8,0)" />
                  <stop
                    offset="100%"
                    stopColor={
                      isParchment ? 'rgba(54,38,20,0.72)' : 'rgba(6,8,14,0.84)'
                    }
                  />
                </radialGradient>
              </defs>

              <rect
                data-role="map-backdrop"
                x="0"
                y="0"
                width={currentMap.width}
                height={currentMap.height}
                fill="transparent"
              />

              <g
                transform={`translate(${currentMap.width / 2 + pan.x}, ${
                  currentMap.height / 2 + pan.y
                }) scale(${zoom}) translate(${-currentMap.width / 2}, ${-currentMap.height / 2})`}
              >
                {/* 2× 高分屏程序化羊皮纸 / 铜版手绘古地图底版 */}
                {antiquePlateUrl && (
                  <image
                    href={antiquePlateUrl}
                    x="0"
                    y="0"
                    width={currentMap.width}
                    height={currentMap.height}
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* 若用户上传自定义手绘原图，嵌入经纬饰框内展示 */}
                {currentMap.customImageDataUrl && (
                  <image
                    href={currentMap.customImageDataUrl}
                    x="28"
                    y="28"
                    width={currentMap.width - 56}
                    height={currentMap.height - 56}
                    preserveAspectRatio="xMidYMid meet"
                    opacity="0.92"
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* 自定义空白图回退：若该图无地理蓝图但有 zones，保留柔和显示 */}
                {showZones &&
                  currentMap.theme === 'custom' &&
                  currentMap.zones.map((zone) => (
                    <path
                      key={zone.id}
                      d={zone.path}
                      fill={zone.fill}
                      stroke={zone.stroke}
                      strokeWidth="1.5"
                      style={{ pointerEvents: 'none' }}
                    />
                  ))}

                {/* 有机手绘古风航线、双轨商道、高夫地图朱红点线与洋流 */}
                {showRoutes && (
                  <AntiqueRouteLayer
                    routes={currentMap.routes}
                    plateStyle={plateStyle}
                    zoom={zoom}
                  />
                )}

                {/* 战争迷雾遮蔽滤镜 */}
                {showFog && (
                  <rect
                    x="26"
                    y="26"
                    width={currentMap.width - 52}
                    height={currentMap.height - 52}
                    fill="url(#atlasFogVeil)"
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* 标绘中预览十字准星 */}
                {pendingCoord && (
                  <g transform={`translate(${pendingCoord.x}, ${pendingCoord.y})`}>
                    <circle
                      r="16"
                      fill="rgba(166,58,40,0.18)"
                      stroke="#a63a28"
                      strokeWidth="1.8"
                    />
                    <line x1="-22" y1="0" x2="22" y2="0" stroke="#a63a28" strokeWidth="1.2" />
                    <line x1="0" y1="-22" x2="0" y2="22" stroke="#a63a28" strokeWidth="1.2" />
                  </g>
                )}

                {/* 手绘微缩建筑图章与渐进缩放 LOD 题签 */}
                {currentMap.markers.map((mk) => {
                  const isSelected = selectedMarkerId === mk.id;
                  const isHovered = hoveredMarkerId === mk.id;
                  const shortTitle = mk.name.split('（')[0];

                  return (
                    <g
                      key={mk.id}
                      transform={`translate(${mk.x}, ${mk.y})`}
                      style={{ cursor: 'pointer' }}
                      data-cursor-label="INSPECT"
                      onPointerEnter={() => setHoveredMarkerId(mk.id)}
                      onPointerLeave={() =>
                        setHoveredMarkerId((prev) => (prev === mk.id ? null : prev))
                      }
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (mk.id === 'mk-eosara-gate') switchFlatMap('map-eosara');
                        else if (mk.id === 'mk-academy') switchFlatMap('map-academy');
                        else if (mk.id === 'mk-dark-stairs')
                          switchFlatMap('map-world-back', 'mk-back-stairs');
                        else if (mk.id === 'mk-back-stairs')
                          switchFlatMap('map-world-front', 'mk-dark-stairs');
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectMarkerId(mk.id);
                        if (!IS_PUBLIC_SITE) {
                          dragRef.current = {
                            mode: 'marker',
                            marker: mk,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: mk.x,
                            origY: mk.y
                          };
                        }
                      }}
                    >
                      <HandDrawnMarkerStamp
                        marker={mk}
                        plateStyle={plateStyle}
                        isSelected={isSelected}
                        isHovered={isHovered}
                      />

                      {showLabels && (
                        <g transform="translate(0, 26)" style={{ pointerEvents: 'none' }}>
                          <text
                            textAnchor="middle"
                            fill={labelHaloStroke}
                            stroke={labelHaloStroke}
                            strokeWidth="4.2"
                            strokeLinejoin="round"
                            fontSize={mk.kind === 'capital' ? 12.6 : 11.4}
                            fontWeight="700"
                            style={{ fontFamily: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif' }}
                          >
                            {shortTitle}
                          </text>
                          <text
                            textAnchor="middle"
                            fill={labelTextFill}
                            fontSize={mk.kind === 'capital' ? 12.6 : 11.4}
                            fontWeight="700"
                            style={{ fontFamily: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif' }}
                          >
                            {shortTitle}
                          </text>

                          {/* 缩放 ≥ 1.25× 时渐进展示拉丁/西文地名副标（LOD） */}
                          {zoom >= 1.25 && mk.westernName && (
                            <>
                              <text
                                y="12.5"
                                textAnchor="middle"
                                fill={labelHaloStroke}
                                stroke={labelHaloStroke}
                                strokeWidth="3.2"
                                fontSize="8.6"
                                fontStyle="italic"
                                style={{ fontFamily: '"Cinzel", "IBM Plex Mono", Georgia, serif' }}
                              >
                                {mk.westernName.split('·')[0].trim()}
                              </text>
                              <text
                                y="12.5"
                                textAnchor="middle"
                                fill={labelLatinFill}
                                fontSize="8.6"
                                fontStyle="italic"
                                style={{ fontFamily: '"Cinzel", "IBM Plex Mono", Georgia, serif' }}
                              >
                                {mk.westernName.split('·')[0].trim()}
                              </text>
                            </>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* 右侧地图考据档案与标绘面板 */}
          <aside className="inspector-pane">
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 10.5,
                  letterSpacing: '0.16em',
                  color: 'var(--accent-gold)'
                }}
              >
                {currentMap.subtitle}
              </div>
              <h2 style={{ fontFamily: 'var(--font-serif)', margin: '3px 0 6px', fontSize: 19 }}>
                {currentMap.name}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.7
                }}
              >
                {currentMap.description}
              </p>
            </div>

            <div className="divider" />

            {/* 新地标标绘表单 */}
            {pendingCoord && (
              <form className="form-grid" onSubmit={submitNewMarker}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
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
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span
                    className="chip"
                    style={{ color: selectedMarker.color, borderColor: selectedMarker.color }}
                  >
                    {MARKER_KIND_LABELS[selectedMarker.kind]}
                  </span>
                  {selectedMarker.id.startsWith('mk-custom-') && !IS_PUBLIC_SITE && (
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
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      marginTop: 4
                    }}
                  >
                    经纬坐标：({selectedMarker.x}, {selectedMarker.y})
                    {!IS_PUBLIC_SITE && ' · 可直接拖曳微调'}
                  </div>
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.8
                  }}
                >
                  {selectedMarker.details}
                </p>

                {/* 跨地图传送快捷按钮 */}
                {selectedMarker.id === 'mk-eosara-gate' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => switchFlatMap('map-eosara')}
                  >
                    展开《生朝漠》九大板块手绘战略全图 →
                  </button>
                )}
                {selectedMarker.id === 'mk-academy' && (
                  <button
                    type="button"
                    className="btn btn-phase"
                    onClick={() => switchFlatMap('map-academy')}
                  >
                    展开《学院城 Scholaria》校区与实验林手绘图 →
                  </button>
                )}
                {selectedMarker.id === 'mk-dark-stairs' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => switchFlatMap('map-world-back', 'mk-back-stairs')}
                  >
                    沿暗阶穿刺地壳 → 翻转至大地背面暗域
                  </button>
                )}
                {selectedMarker.id === 'mk-back-stairs' && (
                  <button
                    type="button"
                    className="btn btn-phase"
                    onClick={() => switchFlatMap('map-world-front', 'mk-dark-stairs')}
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

                {selectedMarker.relatedLoreIds?.length ||
                selectedMarker.relatedCharacterIds?.length ? (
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
                            <BookOpen size={12} color="var(--accent-phase)" />{' '}
                            {lore.title.slice(0, 10)}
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
                  本图手绘地标索引（{currentMap.markers.length} · 点击放大定位）
                </div>
                {currentMap.markers.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    <Compass size={22} color="var(--accent-gold)" style={{ marginBottom: 6 }} />
                    <div>
                      这是一张全新的空白古卷沙盘，点击上方「导入底图」上传手绘地图或点击「标绘新地标」放置城邦与事件点。
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {currentMap.markers.map((mk) => (
                      <button
                        key={mk.id}
                        type="button"
                        onClick={() => focusMarkerOnAtlas(mk)}
                        onMouseEnter={() => setHoveredMarkerId(mk.id)}
                        onMouseLeave={() => setHoveredMarkerId(null)}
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
                    <div className="aside-block-title">古图航线与洋流图例</div>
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
                          <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                            {rt.description}
                          </div>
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
