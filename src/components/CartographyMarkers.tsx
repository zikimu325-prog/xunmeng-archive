import React from 'react';
import type { MapMarker, MapRoute } from '../types/world';
import type { AtlasPlateStyle } from '../utils/antiqueCartography';

/**
 * 将折线坐标转为丝滑的 Catmull-Rom 手绘有机贝塞尔路径
 */
export function buildOrganicRoutePath(
  points: Array<[number, number]>,
  closed = false
): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return `M ${points[0][0]} ${points[0][1]} L ${points[1][0]} ${points[1][1]}`;
  }

  const pts = closed ? points.slice(0, -1) : points;
  const n = pts.length;
  const get = (i: number) => {
    if (closed) return pts[((i % n) + n) % n];
    return pts[Math.max(0, Math.min(n - 1, i))];
  };

  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * 古风航线与商道图层（高夫地图朱红点线、双轨商道、洋流波箭、游沙城巡游星环）
 */
export const AntiqueRouteLayer: React.FC<{
  routes: MapRoute[];
  plateStyle: AtlasPlateStyle;
  zoom: number;
}> = ({ routes, plateStyle, zoom }) => {
  const isParchment = plateStyle === 'parchment';
  const paperCasing = isParchment ? 'rgba(239, 228, 204, 0.84)' : 'rgba(14, 19, 28, 0.8)';

  return (
    <g style={{ pointerEvents: 'none' }}>
      {routes.map((rt) => {
        const isLoop =
          rt.points.length > 3 &&
          rt.points[0][0] === rt.points[rt.points.length - 1][0] &&
          rt.points[0][1] === rt.points[rt.points.length - 1][1];
        const d = buildOrganicRoutePath(rt.points, isLoop);

        // 羊皮古卷下自动将过亮霓虹色压深为古籍铁胆/朱砂/靛青色
        const strokeColor = isParchment
          ? rt.kind === 'trade'
            ? '#6C421C'
            : rt.kind === 'story'
            ? '#A63A28'
            : rt.kind === 'nomad'
            ? '#9A6B1C'
            : rt.kind === 'current'
            ? rt.color.toLowerCase().includes('e06')
              ? '#A83C34'
              : '#2F6580'
            : rt.kind === 'abyss'
            ? '#5C3D86'
            : '#2A6A6C'
          : rt.color;

        const mid = rt.points[Math.floor(rt.points.length / 2)];

        return (
          <g key={rt.id}>
            {/* 纸底护边（让航线在密集山川笔触上清晰浮出） */}
            <path
              d={d}
              fill="none"
              stroke={paperCasing}
              strokeWidth={rt.kind === 'trade' ? 5.6 : 4.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {rt.kind === 'trade' ? (
              <>
                {/* 古代双轨官道/商道：双墨边 + 浅色路芯 */}
                <path
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={isParchment ? '#F4ECDA' : '#151B26'}
                  strokeWidth="1.25"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />
              </>
            ) : rt.kind === 'nomad' ? (
              <>
                {/* 游沙城环漠巡游轨迹：星盘虚环 + 节点刻度 */}
                <path
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.1"
                  strokeDasharray="7 5"
                  opacity="0.88"
                />
                {rt.points.slice(0, -1).map(([px, py], i) => (
                  <circle
                    key={i}
                    cx={px}
                    cy={py}
                    r="2.8"
                    fill={isParchment ? '#F4ECDA' : '#151B26'}
                    stroke={strokeColor}
                    strokeWidth="1.4"
                  />
                ))}
              </>
            ) : rt.kind === 'current' ? (
              <>
                {/* 海洋暖流/寒流：波浪双虚线 */}
                <path
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.6"
                  strokeDasharray="10 5 2 5"
                  strokeLinecap="round"
                  opacity="0.84"
                />
              </>
            ) : (
              /* 高夫地图式朱红点线朝圣/秘径/暗域通道 */
              <path
                d={d}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.1"
                strokeDasharray={rt.dashed ? '4 5' : undefined}
                strokeLinecap="round"
                opacity="0.86"
              />
            )}

            {/* 缩放放大至 >= 1.3× 时披露航路小楷题签（Progressive LOD） */}
            {zoom >= 1.3 && mid && (
              <g transform={`translate(${mid[0]}, ${mid[1] - 8})`}>
                <text
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={paperCasing}
                  stroke={paperCasing}
                  strokeWidth="3.5"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {rt.name.split('（')[0]}
                </text>
                <text
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={strokeColor}
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {rt.name.split('（')[0]}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

/**
 * 九类手绘微缩建筑与古地图图章（带纸底护圈，不惧密集地形笔触干扰）
 */
export const HandDrawnMarkerStamp: React.FC<{
  marker: MapMarker;
  plateStyle: AtlasPlateStyle;
  isSelected: boolean;
  isHovered: boolean;
}> = ({ marker, plateStyle, isSelected, isHovered }) => {
  const isParchment = plateStyle === 'parchment';
  const ink = isParchment ? '#241810' : '#EFE6D2';
  const fill = isParchment ? '#F6EFDF' : '#171E2B';
  const shade = isParchment ? 'rgba(62, 42, 24, 0.22)' : 'rgba(214, 178, 94, 0.22)';
  const accent = isParchment
    ? marker.kind === 'capital' || marker.kind === 'hq'
      ? '#A63A28'
      : marker.kind === 'portal' || marker.kind === 'mystery'
      ? '#5B3C82'
      : marker.kind === 'port'
      ? '#255D74'
      : marker.kind === 'hazard'
      ? '#8F3124'
      : '#8F631F'
    : marker.color;

  const scale = isSelected ? 1.2 : isHovered ? 1.1 : 1;

  return (
    <g transform={`scale(${scale})`} style={{ transition: 'transform 0.18s ease' }}>
      {/* 选中双星盘刻度环 */}
      {isSelected && (
        <>
          <circle
            r="23"
            fill="none"
            stroke={accent}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle r="19" fill={accent} opacity="0.14" />
        </>
      )}

      {/* 悬停水彩微晕 */}
      {!isSelected && isHovered && <circle r="18" fill={accent} opacity="0.14" />}

      {/* 纸底遮罩圆托，隔离底层密集山川林漠线条 */}
      <circle
        r="14.5"
        fill={fill}
        stroke={isSelected ? accent : ink}
        strokeWidth={isSelected ? 1.9 : 1.1}
        opacity="0.96"
      />
      <circle
        r="12.2"
        fill="none"
        stroke={accent}
        strokeWidth="0.65"
        opacity="0.55"
      />

      {/* 按地标类型手绘微缩建筑剪影 */}
      {marker.kind === 'capital' && (
        /* 中世纪双塔城垣 + 城门 + 飘扬朱砂旗帜 */
        <g stroke={ink} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          {/* 底部城堡与阴影 */}
          <path d="M -9 7 L -9 -2 L -7 -2 L -7 -5 L -5 -5 L -5 -2 L -3 -2 L -3 -7 L 3 -7 L 3 -2 L 5 -2 L 5 -5 L 7 -5 L 7 -2 L 9 -2 L 9 7 Z" fill={fill} />
          <path d="M 0 -7 L 3 -7 L 3 7 L 0 7 Z" fill={shade} stroke="none" />
          {/* 中央主塔尖顶与纹章旗 */}
          <path d="M -3.5 -7 L 0 -11.5 L 3.5 -7 Z" fill={accent} />
          <line x1="0" y1="-11.5" x2="0" y2="-15.5" strokeWidth="1" />
          <path d="M 0 -15.2 L 5.8 -13.6 L 0 -12 Z" fill={accent} stroke={accent} strokeWidth="0.7" />
          {/* 城门拱 */}
          <path d="M -2.2 7 L -2.2 2.5 A 2.2 2.2 0 0 1 2.2 2.5 L 2.2 7 Z" fill={ink} stroke="none" />
        </g>
      )}

      {marker.kind === 'city' && (
        /* 中世纪尖顶屋群聚落 */
        <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -8.5 6.5 L -8.5 0 L -5 -3.5 L -1.5 0 L -1.5 6.5 Z" fill={fill} />
          <path d="M 1.5 6.5 L 1.5 -0.5 L 5 -4 L 8.5 -0.5 L 8.5 6.5 Z" fill={fill} />
          <path d="M -3.8 6.5 L -3.8 -2.5 L 0 -7.5 L 3.8 -2.5 L 3.8 6.5 Z" fill={fill} />
          <path d="M 0 -7.5 L 3.8 -2.5 L 3.8 6.5 L 0 6.5 Z" fill={shade} stroke="none" />
          <circle cx="0" cy="-7.5" r="1.2" fill={accent} stroke="none" />
          <line x1="-10" y1="6.5" x2="10" y2="6.5" strokeWidth="1" />
        </g>
      )}

      {marker.kind === 'landmark' && (
        /* 远古高塔 / 纪念碑 / 石门奇观 */
        <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -4.2 7.5 L -2.4 -8 L 0 -11 L 2.4 -8 L 4.2 7.5 Z" fill={fill} />
          <path d="M 0 -11 L 2.4 -8 L 4.2 7.5 L 0 7.5 Z" fill={shade} stroke="none" />
          <line x1="-6.5" y1="7.5" x2="6.5" y2="7.5" />
          <line x1="-6" y1="-5" x2="-3.8" y2="-5" stroke={accent} strokeWidth="0.9" />
          <line x1="3.8" y1="-5" x2="6" y2="-5" stroke={accent} strokeWidth="0.9" />
          <circle cx="0" cy="-4.5" r="1.3" fill={accent} stroke="none" />
        </g>
      )}

      {marker.kind === 'mobile' && (
        /* 游沙城（刑弼）：巨兽甲背托举素白移动穹顶之城 */
        <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          {/* 巨兽背甲与四足 */}
          <path d="M -9 3.5 Q 0 -3 9 3.5 L 7 6.5 L -7 6.5 Z" fill={shade} />
          <line x1="-6" y1="6.5" x2="-7.5" y2="9.2" />
          <line x1="-2" y1="6.5" x2="-2.5" y2="9.2" />
          <line x1="2.5" y1="6.5" x2="3" y2="9.2" />
          <line x1="6.5" y1="6.5" x2="8" y2="9.2" />
          {/* 背上素白圣城与圆顶 */}
          <path d="M -6.2 1.2 L -6.2 -3.2 L -3 -3.2 L -3 -6.5 L 3 -6.5 L 3 -3.2 L 6.2 -3.2 L 6.2 1.2 Z" fill={fill} />
          <path d="M -2.5 -6.5 A 2.5 2.5 0 0 1 2.5 -6.5" fill={accent} />
          <line x1="0" y1="-9" x2="0" y2="-11.5" stroke={accent} />
        </g>
      )}

      {marker.kind === 'port' && (
        /* 海港灯塔与船锚海浪 */
        <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -3.2 5.5 L -2 -6.5 L 2 -6.5 L 3.2 5.5 Z" fill={fill} />
          <path d="M -3.2 -6.5 L 0 -9.8 L 3.2 -6.5 Z" fill={accent} />
          {/* 灯塔光束 */}
          <line x1="-7.5" y1="-7.5" x2="-4" y2="-6.2" stroke={accent} strokeWidth="0.95" />
          <line x1="7.5" y1="-7.5" x2="4" y2="-6.2" stroke={accent} strokeWidth="0.95" />
          {/* 港湾水波 */}
          <path d="M -9 7.2 Q -4.5 5 0 7.2 T 9 7.2" fill="none" stroke={accent} strokeWidth="1.1" />
        </g>
      )}

      {marker.kind === 'portal' && (
        /* 暗阶：古拱门与垂降螺旋石阶 */
        <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -6.5 7.5 L -6.5 -2.5 A 6.5 6.5 0 0 1 6.5 -2.5 L 6.5 7.5 Z" fill={shade} />
          <path d="M -4 7.5 L -4 -2 A 4 4 0 0 1 4 -2 L 4 7.5" fill={fill} stroke={accent} />
          <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke={accent} strokeWidth="0.95" />
          <line x1="-2.8" y1="2.8" x2="2.8" y2="2.8" stroke={accent} strokeWidth="0.95" />
          <line x1="-2" y1="5.4" x2="2" y2="5.4" stroke={accent} strokeWidth="0.95" />
        </g>
      )}

      {marker.kind === 'hazard' && (
        /* 禁区天堑：古图危险锯齿裂隙与双峰警示印 */
        <g stroke={ink} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -8 6.5 L -2.5 -6.5 L 1.2 1 L 4.2 -4.5 L 8 6.5 Z" fill={shade} />
          <path d="M -1.8 -1.5 L 0 -8.5 L 1.8 -1.5" fill="none" stroke={accent} strokeWidth="1.35" />
          <circle cx="0" cy="3.4" r="1.4" fill={accent} stroke="none" />
        </g>
      )}

      {marker.kind === 'mystery' && (
        /* 天窗 / 宇宙奇点：古典黄铜浑天仪星瞳 */
        <g stroke={ink} strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
          <circle r="7.5" fill="none" stroke={accent} strokeWidth="1.1" />
          <ellipse rx="8.8" ry="3.2" transform="rotate(-28)" fill="none" stroke={ink} />
          <ellipse rx="8.8" ry="3.2" transform="rotate(28)" fill="none" stroke={ink} />
          <circle r="2.2" fill={accent} stroke="none" />
        </g>
      )}

      {marker.kind === 'hq' && (
        /* 商联 / 工坊 / 自卫军防卫堡：纹章盾徽与垛口塔 */
        <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -6.8 -6.5 L 6.8 -6.5 L 6.8 0.5 C 6.8 4.8 3.2 7.5 0 9 C -3.2 7.5 -6.8 4.8 -6.8 0.5 Z" fill={fill} />
          <path d="M 0 -6.5 L 6.8 -6.5 L 6.8 0.5 C 6.8 4.8 3.2 7.5 0 9 Z" fill={shade} stroke="none" />
          <path d="M -3.5 -2 L 3.5 -2 M 0 -5 L 0 4.5" stroke={accent} strokeWidth="1.35" />
        </g>
      )}
    </g>
  );
};
