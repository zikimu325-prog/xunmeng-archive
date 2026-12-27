import React from 'react';
import type {
  Character,
  CharacterRelation,
  RelationType
} from '../types/world';
import {
  CHARACTER_GROUP_META,
  RELATION_TYPE_META
} from '../data/characters';
import type {
  GraphLayoutMode,
  NodePos,
  SectorHalo
} from '../utils/constellationLayout';
import type { GraphPlateStyle } from '../utils/constellationPlate';

/** 羊皮古卷模式下将高饱和荧光色转译为典雅矿物颜料色 */
export function resolvePlateAccent(
  hex: string,
  plateStyle: GraphPlateStyle,
  kind?: RelationType
): string {
  if (plateStyle === 'starlight') return hex;
  if (kind) {
    const map: Record<RelationType, string> = {
      bond: '#A63A28',
      mentorship: '#1E6B74',
      journey: '#2E6E52',
      faction: '#8F631F',
      echo: '#A85224',
      conflict: '#9C2534',
      secret: '#5E3D8C'
    };
    return map[kind];
  }
  const lowered = hex.toLowerCase();
  if (lowered.includes('2cc4cb')) return '#1E6B74';
  if (lowered.includes('d6b25e')) return '#8F631F';
  if (lowered.includes('e63928')) return '#A63A28';
  if (lowered.includes('eb7846')) return '#A84E24';
  if (lowered.includes('5ec492')) return '#2B6E4F';
  if (lowered.includes('9c82f0')) return '#5B3D88';
  return '#4A4138';
}

/** 提取人物徽章中央的单字星印（避免把全名内外重复写两遍） */
function getMonogramChar(char: Character): string {
  const clean = char.name.replace(/[·\s“”"（）()【】]/g, '');
  if (!clean) return '★';
  // 若以数字开头（如 001号），取简短代号
  if (/^\d/.test(clean)) return clean.slice(0, 2);
  // 英文/西文名取首字母大写
  if (/^[A-Za-z]/.test(clean)) return clean.slice(0, 2).toUpperCase();
  return clean.charAt(0);
}

/** 判断是否具备“高维 / 恒相 / 绝顶 / 异神”尊贵双环徽章特征 */
function isApexFigure(char: Character): boolean {
  const txt = `${char.phaseRank ?? ''} ${char.title} ${char.powerTag ?? ''}`;
  return /恒相|易相|绝顶|异神|人皇|教皇|神使|值守者|域主|多元梦相|炽天使|月天使/.test(txt);
}

/** 1. 六大阵营星域光环与古风题签（仅在 constellation 模式下柔和显现） */
export const SectorHalosLayer: React.FC<{
  sectors: SectorHalo[];
  plateStyle: GraphPlateStyle;
  dimmed: boolean;
}> = ({ sectors, plateStyle, dimmed }) => {
  const isParchment = plateStyle === 'parchment';
  return (
    <g
      style={{
        pointerEvents: 'none',
        opacity: dimmed ? 0.28 : 1,
        transition: 'opacity 0.3s ease'
      }}
    >
      {sectors.map((sec) => {
        const meta = CHARACTER_GROUP_META[sec.group];
        const color = resolvePlateAccent(meta.color, plateStyle);
        return (
          <g key={sec.group}>
            <circle
              cx={sec.cx}
              cy={sec.cy}
              r={sec.radius}
              fill={color}
              opacity={isParchment ? 0.045 : 0.048}
            />
            <circle
              cx={sec.cx}
              cy={sec.cy}
              r={sec.radius}
              fill="none"
              stroke={color}
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity={isParchment ? 0.32 : 0.24}
            />
            {/* 星域顶部弧签 */}
            <g transform={`translate(${sec.cx}, ${sec.cy - sec.radius - 10})`}>
              <text
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                letterSpacing="0.16em"
                fill={color}
                opacity={isParchment ? 0.85 : 0.78}
                style={{ fontFamily: '"Noto Serif SC", "Songti SC", Georgia, serif' }}
              >
                {meta.label} · {sec.count}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
};

/** 2. 有机弧线关系丝线层（支持平行边防重叠、2阶邻域渐隐与 Ego 全签展示） */
export const ConstellationEdgesLayer: React.FC<{
  relations: CharacterRelation[];
  positions: Record<string, NodePos>;
  plateStyle: GraphPlateStyle;
  layoutMode: GraphLayoutMode;
  focusId: string | null;
  selectedRelId: string | null;
  neighborhood: { hop1: Set<string>; hop2: Set<string> } | null;
  onSelectRelation: (relId: string) => void;
}> = ({
  relations,
  positions,
  plateStyle,
  layoutMode,
  focusId,
  selectedRelId,
  neighborhood,
  onSelectRelation
}) => {
  const isParchment = plateStyle === 'parchment';
  const casingColor = isParchment ? 'rgba(241, 231, 209, 0.84)' : 'rgba(11, 14, 23, 0.86)';
  const pillBg = isParchment ? 'rgba(247, 240, 224, 0.96)' : 'rgba(14, 19, 30, 0.94)';
  const pillText = isParchment ? '#241810' : '#F3ECE0';

  // 计算同对节点之间的多边偏移量，彻底避免平行边重合成一条线
  const pairTotals = new Map<string, number>();
  const pairCursor = new Map<string, number>();
  for (const r of relations) {
    const key = r.source < r.target ? `${r.source}|${r.target}` : `${r.target}|${r.source}`;
    pairTotals.set(key, (pairTotals.get(key) ?? 0) + 1);
  }

  return (
    <g>
      {relations.map((rel) => {
        const p1 = positions[rel.source];
        const p2 = positions[rel.target];
        if (!p1 || !p2) return null;

        const key =
          rel.source < rel.target
            ? `${rel.source}|${rel.target}`
            : `${rel.target}|${rel.source}`;
        const total = pairTotals.get(key) ?? 1;
        const idx = pairCursor.get(key) ?? 0;
        pairCursor.set(key, idx + 1);

        const relMeta = RELATION_TYPE_META[rel.type];
        const color = resolvePlateAccent(relMeta.color, plateStyle, rel.type);

        const isDirect = Boolean(focusId && (rel.source === focusId || rel.target === focusId));
        const isSelected = selectedRelId === rel.id;
        const isHop2Edge = Boolean(
          neighborhood &&
            !isDirect &&
            ((neighborhood.hop1.has(rel.source) && neighborhood.hop2.has(rel.target)) ||
              (neighborhood.hop2.has(rel.source) && neighborhood.hop1.has(rel.target)) ||
              (neighborhood.hop1.has(rel.source) && neighborhood.hop1.has(rel.target)))
        );

        let opacity = 0.42;
        if (isSelected || isDirect) opacity = 1;
        else if (focusId) opacity = isHop2Edge ? 0.34 : 0.08;
        else opacity = rel.strength === 3 ? 0.56 : 0.34;

        // 计算弯曲控制点（随距离自然弯曲 + 平行边左右错开）
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const baseCurve = Math.min(54, Math.max(18, dist * 0.11));
        const multiShift = total > 1 ? (idx - (total - 1) / 2) * 34 : 0;
        const dirSign = rel.source < rel.target ? 1 : -1;
        const offset = (baseCurve + multiShift) * dirSign;

        const cx = mx - (dy / dist) * offset;
        const cy = my + (dx / dist) * offset;
        // 二次贝塞尔曲线 t=0.5 处的真实中点
        const labelX = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x;
        const labelY = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;

        const showPill =
          isSelected ||
          isDirect ||
          (layoutMode === 'ego' && isDirect);

        const strokeW = isSelected
          ? 3.2
          : isDirect
          ? rel.strength === 3
            ? 2.6
            : 2.0
          : rel.strength === 3
          ? 1.75
          : 1.25;

        const isFlowing =
          (isDirect || isSelected) &&
          (rel.type === 'secret' || rel.type === 'conflict' || rel.type === 'echo');

        return (
          <g
            key={rel.id}
            style={{
              opacity,
              transition: 'opacity 0.25s ease',
              cursor: 'pointer'
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectRelation(rel.id);
            }}
          >
            {/* 透明宽点击热区，让细线也极易点选 */}
            <path
              d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
              fill="none"
              stroke="transparent"
              strokeWidth="12"
            />

            {/* 聚焦时绘制底色护边/星丝微光 */}
            {(isDirect || isSelected) && (
              <path
                d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                fill="none"
                stroke={casingColor}
                strokeWidth={strokeW + 3.4}
                strokeLinecap="round"
              />
            )}

            <path
              d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
              fill="none"
              stroke={color}
              strokeWidth={strokeW}
              strokeLinecap="round"
              strokeDasharray={relMeta.dashed || !rel.confirmed ? '6 5' : undefined}
              className={isFlowing ? 'constellation-edge-flow' : undefined}
              markerEnd={rel.directed ? 'url(#astroArrowHead)' : undefined}
            />

            {showPill && (
              <g transform={`translate(${labelX}, ${labelY})`}>
                <rect
                  x={-Math.min(78, rel.label.length * 5.8 + 12)}
                  y={-10}
                  width={Math.min(156, rel.label.length * 11.6 + 24)}
                  height={20}
                  rx={2}
                  fill={pillBg}
                  stroke={color}
                  strokeWidth="1.05"
                />
                <text
                  textAnchor="middle"
                  y="3.8"
                  fill={pillText}
                  fontSize="10.2"
                  fontWeight="600"
                  style={{ fontFamily: '"Noto Sans SC", sans-serif' }}
                >
                  {rel.label.slice(0, 13)}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

/** 3. 雕纹星盘人物徽章节点（单字星印 + 境界双环 + 连接度卫星星点 + 缩放 LOD 副标） */
export const CharacterMedallionNode: React.FC<{
  char: Character;
  pos: NodePos;
  degree: number;
  plateStyle: GraphPlateStyle;
  zoom: number;
  isSelected: boolean;
  isHovered: boolean;
  isEgoCenter: boolean;
  hopLevel: 0 | 1 | 2 | 3; // 0=焦点本人, 1=直连, 2=二阶关联, 3=其余
  hasFocus: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onPointerDown: (e: React.PointerEvent<SVGGElement>) => void;
  onDoubleClick: (e: React.MouseEvent<SVGGElement>) => void;
}> = ({
  char,
  pos,
  degree,
  plateStyle,
  zoom,
  isSelected,
  isHovered,
  isEgoCenter,
  hopLevel,
  hasFocus,
  onMouseEnter,
  onMouseLeave,
  onPointerDown,
  onDoubleClick
}) => {
  const isParchment = plateStyle === 'parchment';
  const gMeta = CHARACTER_GROUP_META[char.group];
  const accent = resolvePlateAccent(gMeta.color, plateStyle);

  const apex = isApexFigure(char);
  const monogram = getMonogramChar(char);

  // 半径按连接度与主角权重分层
  const baseRadius = isEgoCenter
    ? 30
    : isSelected
    ? 25
    : Math.min(24, 16.5 + Math.min(degree, 6) * 1.15 + (char.group === 'seekers' ? 1.5 : 0));

  let opacity = 1;
  if (hasFocus) {
    if (hopLevel === 0 || hopLevel === 1) opacity = 1;
    else if (hopLevel === 2) opacity = 0.44;
    else opacity = 0.14;
  }

  const coreFill = isParchment ? '#F5ECD8' : '#101522';
  const labelFill = isParchment ? '#22170F' : '#F3ECE0';
  const subFill = isParchment ? '#7A542C' : '#D6B25E';
  const haloStroke = isParchment ? 'rgba(241, 231, 209, 0.94)' : 'rgba(9, 12, 20, 0.92)';

  // 卫星小点数量（最多展示 6 颗，直观表达该人物因果连接度）
  const pips = Math.min(6, degree);
  const showSubtitle =
    isSelected || isHovered || isEgoCenter || zoom >= 1.28 || (hasFocus && hopLevel === 1);

  return (
    <g
      transform={`translate(${pos.x}, ${pos.y})`}
      style={{
        opacity,
        cursor: 'pointer',
        transition: 'opacity 0.25s ease'
      }}
      data-cursor-label="NODE"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
    >
      {/* 选中 / Ego 中心：缓慢旋转星盘黄铜日冕环 */}
      {(isSelected || isEgoCenter) && (
        <g className="constellation-corona">
          <circle
            r={baseRadius + 10}
            fill="none"
            stroke={accent}
            strokeWidth="1.4"
            strokeDasharray="6 4"
            opacity="0.88"
          />
          <circle r={baseRadius + 6} fill={accent} opacity="0.14" />
        </g>
      )}

      {/* 悬停微晕 */}
      {isHovered && !isSelected && (
        <circle r={baseRadius + 7} fill={accent} opacity="0.16" />
      )}

      {/* 恒相/绝顶/异神/王权：尊贵外双星环 + 四向菱形刻度 */}
      {apex && (
        <g opacity="0.82">
          <circle
            r={baseRadius + 3.8}
            fill="none"
            stroke={accent}
            strokeWidth="0.9"
          />
          {[0, 90, 180, 270].map((degAngle) => (
            <rect
              key={degAngle}
              x={-1.8}
              y={-(baseRadius + 5.6)}
              width={3.6}
              height={3.6}
              transform={`rotate(${degAngle})`}
              fill={accent}
            />
          ))}
        </g>
      )}

      {/* 主徽章底盘 */}
      <circle
        r={baseRadius}
        fill={coreFill}
        stroke={accent}
        strokeWidth={isSelected || isEgoCenter ? 2.6 : 1.75}
      />

      {/* 内部水彩/珐琅内晕圈 */}
      <circle
        r={baseRadius - 4.2}
        fill={accent}
        opacity={isSelected || isEgoCenter ? 0.24 : isParchment ? 0.13 : 0.16}
      />
      <circle
        r={baseRadius - 4.2}
        fill="none"
        stroke={accent}
        strokeWidth="0.65"
        opacity="0.55"
      />

      {/* 连接度星轨卫星点（围绕下半圆轻盈排布） */}
      {pips >= 2 &&
        Array.from({ length: pips }).map((_, i) => {
          const span = Math.PI * 0.64;
          const a = Math.PI * 0.5 - span / 2 + (i / Math.max(1, pips - 1)) * span;
          const pr = baseRadius + (apex ? 6.5 : 3.2);
          return (
            <circle
              key={i}
              cx={Math.cos(a) * pr}
              cy={Math.sin(a) * pr}
              r="1.7"
              fill={accent}
              opacity="0.85"
            />
          );
        })}

      {/* 徽章中央单字书法星印 */}
      <text
        textAnchor="middle"
        y={baseRadius * 0.23}
        fill={labelFill}
        fontSize={monogram.length > 1 ? baseRadius * 0.62 : baseRadius * 0.78}
        fontWeight="800"
        style={{
          fontFamily: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
          pointerEvents: 'none'
        }}
      >
        {monogram}
      </text>

      {/* 下方清晰姓名 + 缩放/聚焦 LOD 副标 */}
      <g transform={`translate(0, ${baseRadius + 18})`} style={{ pointerEvents: 'none' }}>
        <text
          textAnchor="middle"
          fill={haloStroke}
          stroke={haloStroke}
          strokeWidth="4.6"
          strokeLinejoin="round"
          fontSize={isSelected || isEgoCenter ? 13.5 : 11.8}
          fontWeight="700"
          style={{ fontFamily: '"Noto Serif SC", "Songti SC", Georgia, serif' }}
        >
          {char.name}
        </text>
        <text
          textAnchor="middle"
          fill={labelFill}
          fontSize={isSelected || isEgoCenter ? 13.5 : 11.8}
          fontWeight="700"
          style={{ fontFamily: '"Noto Serif SC", "Songti SC", Georgia, serif' }}
        >
          {char.name}
        </text>

        {showSubtitle && (char.archiveCode || char.title) && (
          <>
            <text
              y="13"
              textAnchor="middle"
              fill={haloStroke}
              stroke={haloStroke}
              strokeWidth="3.2"
              fontSize="8.8"
              style={{ fontFamily: '"IBM Plex Mono", "Noto Sans SC", sans-serif' }}
            >
              {(char.archiveCode ? char.archiveCode.split('//')[0].trim() : char.title).slice(0, 14)}
            </text>
            <text
              y="13"
              textAnchor="middle"
              fill={subFill}
              fontSize="8.8"
              style={{ fontFamily: '"IBM Plex Mono", "Noto Sans SC", sans-serif' }}
            >
              {(char.archiveCode ? char.archiveCode.split('//')[0].trim() : char.title).slice(0, 14)}
            </text>
          </>
        )}
      </g>
    </g>
  );
};
