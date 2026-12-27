/**
 * 人物关系星盘空间布局引擎（1600 × 1060 宽幅星图坐标系）
 * - constellation（六大阵营星域星图）：各阵营分布于天球扇区，内部黄金角螺旋排布 + 精确防碰撞解算，确保 61 位人物零重叠
 * - orbital（度中心性同心星轨）：按连接数分三层轨道（核心枢纽 / 关键节点 / 边缘群星）并按阵营扇角排列
 * - ego（单人聚焦星阵）：Netflix DARK 启发，选中人物居中，1 阶直连环绕内轨并全显关系签，2 阶关联环绕外轨
 * - force（防重叠物理力导向）：大画布强碰撞斥力 + 阵营软引力井
 */

import type {
  Character,
  CharacterGroup,
  CharacterRelation
} from '../types/world';

export const GRAPH_WIDTH = 1600;
export const GRAPH_HEIGHT = 1060;
export const GRAPH_CX = GRAPH_WIDTH / 2;
export const GRAPH_CY = GRAPH_HEIGHT / 2;

export type GraphLayoutMode = 'constellation' | 'orbital' | 'ego' | 'force';

export interface NodePos {
  x: number;
  y: number;
}

export interface SectorHalo {
  group: CharacterGroup;
  cx: number;
  cy: number;
  radius: number;
  count: number;
}

const SECTOR_CENTERS: Record<CharacterGroup, { cx: number; cy: number; rx: number; ry: number }> = {
  // 中央偏左上：北陆核心与学院求真（主角群视觉重心）
  seekers: { cx: 615, cy: 380, rx: 225, ry: 175 },
  // 右上星域：各国巨擘与商会执棋
  pillars: { cx: 1125, cy: 315, rx: 235, ry: 170 },
  // 左侧星域：乱世微光与暗墟双血
  wanderers: { cx: 300, cy: 675, rx: 215, ry: 185 },
  // 中下方星域：先贤与地理奠基者
  scholars: { cx: 745, cy: 790, rx: 195, ry: 145 },
  // 左上边缘星域：核子飞升与逐星先驱
  visionaries: { cx: 265, cy: 255, rx: 185, ry: 145 },
  // 右下星域：永夜暗域、浊海异神与高维
  shadows: { cx: 1205, cy: 715, rx: 245, ry: 195 },
  // 未归类扩展位
  other: { cx: 800, cy: 170, rx: 150, ry: 95 }
};

/** 统计每个人物的连接度（Degree Centrality） */
export function computeDegreeMap(
  chars: Character[],
  rels: CharacterRelation[]
): Record<string, number> {
  const deg: Record<string, number> = {};
  for (const c of chars) deg[c.id] = 0;
  for (const r of rels) {
    if (deg[r.source] !== undefined) deg[r.source] += 1;
    if (deg[r.target] !== undefined) deg[r.target] += 1;
  }
  return deg;
}

/** 计算焦点人物的 1 阶直接关联与 2 阶间接关联集合 */
export function computeNeighborhood(
  focusId: string | null,
  rels: CharacterRelation[]
): { hop1: Set<string>; hop2: Set<string> } | null {
  if (!focusId) return null;
  const hop1 = new Set<string>([focusId]);
  const adj = new Map<string, string[]>();
  for (const r of rels) {
    if (!adj.has(r.source)) adj.set(r.source, []);
    if (!adj.has(r.target)) adj.set(r.target, []);
    adj.get(r.source)!.push(r.target);
    adj.get(r.target)!.push(r.source);
  }
  for (const n of adj.get(focusId) ?? []) {
    hop1.add(n);
  }
  const hop2 = new Set<string>();
  for (const n1 of hop1) {
    if (n1 === focusId) continue;
    for (const n2 of adj.get(n1) ?? []) {
      if (!hop1.has(n2)) hop2.add(n2);
    }
  }
  return { hop1, hop2 };
}

/** 通用防重叠松弛迭代：确保节点徽章与下方中文名永不互相压盖 */
function resolveCollisions(
  pos: Record<string, NodePos>,
  ids: string[],
  minDist = 84,
  iterations = 38
) {
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = pos[ids[i]];
        const b = pos[ids[j]];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.52;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
    // 温和限制在星盘饰框内
    for (const id of ids) {
      pos[id].x = Math.max(96, Math.min(GRAPH_WIDTH - 96, pos[id].x));
      pos[id].y = Math.max(92, Math.min(GRAPH_HEIGHT - 96, pos[id].y));
    }
  }
}

/** 1. 六大阵营星域星图布局（默认） */
export function computeConstellationLayout(
  chars: Character[],
  rels: CharacterRelation[]
): { positions: Record<string, NodePos>; sectors: SectorHalo[] } {
  const deg = computeDegreeMap(chars, rels);
  const pos: Record<string, NodePos> = {};
  const sectors: SectorHalo[] = [];

  const groups: CharacterGroup[] = [
    'seekers',
    'pillars',
    'wanderers',
    'visionaries',
    'scholars',
    'shadows',
    'other'
  ];

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (const g of groups) {
    const members = chars
      .filter((c) => c.group === g)
      .sort((a, b) => (deg[b.id] ?? 0) - (deg[a.id] ?? 0));
    if (members.length === 0) continue;

    const sec = SECTOR_CENTERS[g];
    let maxDist = 72;

    members.forEach((c, idx) => {
      if (idx === 0) {
        pos[c.id] = { x: sec.cx, y: sec.cy };
      } else {
        const norm = Math.sqrt(idx / Math.max(1, members.length));
        const angle = idx * goldenAngle + (g.charCodeAt(0) % 7) * 0.45;
        const px = sec.cx + Math.cos(angle) * sec.rx * norm * 0.96;
        const py = sec.cy + Math.sin(angle) * sec.ry * norm * 0.96;
        pos[c.id] = { x: px, y: py };
      }
    });

    // 先做星域局部防重叠
    resolveCollisions(
      pos,
      members.map((m) => m.id),
      88,
      24
    );

    // 重新计算星域实际圆心与外包络光环半径
    let sumX = 0;
    let sumY = 0;
    for (const m of members) {
      sumX += pos[m.id].x;
      sumY += pos[m.id].y;
    }
    const rcx = sumX / members.length;
    const rcy = sumY / members.length;
    for (const m of members) {
      maxDist = Math.max(maxDist, Math.hypot(pos[m.id].x - rcx, pos[m.id].y - rcy) + 54);
    }

    sectors.push({
      group: g,
      cx: rcx,
      cy: rcy,
      radius: Math.min(275, maxDist),
      count: members.length
    });
  }

  // 全局二次防重叠
  resolveCollisions(
    pos,
    chars.map((c) => c.id),
    82,
    22
  );

  return { positions: pos, sectors };
}

/** 2. 度中心性同心星盘星轨布局 */
export function computeOrbitalLayout(
  chars: Character[],
  rels: CharacterRelation[]
): Record<string, NodePos> {
  const deg = computeDegreeMap(chars, rels);
  const groupOrder: CharacterGroup[] = [
    'seekers',
    'pillars',
    'shadows',
    'scholars',
    'wanderers',
    'visionaries',
    'other'
  ];

  const sorted = [...chars].sort((a, b) => {
    const ga = groupOrder.indexOf(a.group);
    const gb = groupOrder.indexOf(b.group);
    if (ga !== gb) return ga - gb;
    return (deg[b.id] ?? 0) - (deg[a.id] ?? 0);
  });

  // 按连接度划分三层天球轨道
  const inner: Character[] = [];
  const middle: Character[] = [];
  const outer: Character[] = [];

  for (const c of sorted) {
    const d = deg[c.id] ?? 0;
    if (d >= 4 || (c.group === 'seekers' && d >= 3)) inner.push(c);
    else if (d >= 2) middle.push(c);
    else outer.push(c);
  }

  // 如果内轨过少或过多，自动平衡
  if (inner.length > 12) {
    middle.unshift(...inner.splice(12));
  }
  if (middle.length > 24) {
    outer.unshift(...middle.splice(24));
  }

  const pos: Record<string, NodePos> = {};
  const placeRing = (list: Character[], rx: number, ry: number, phaseOffset: number) => {
    list.forEach((c, i) => {
      const a = (i / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2 + phaseOffset;
      pos[c.id] = {
        x: GRAPH_CX + Math.cos(a) * rx,
        y: GRAPH_CY + Math.sin(a) * ry
      };
    });
  };

  placeRing(inner, 200, 155, 0);
  placeRing(middle, 405, 300, 0.14);
  placeRing(outer, 630, 435, 0.08);

  resolveCollisions(
    pos,
    chars.map((c) => c.id),
    74,
    20
  );
  return pos;
}

/** 3. 单人聚焦星阵布局（Ego Focus Theater） */
export function computeEgoLayout(
  focusId: string,
  chars: Character[],
  rels: CharacterRelation[]
): Record<string, NodePos> {
  const nb = computeNeighborhood(focusId, rels);
  const pos: Record<string, NodePos> = {};
  const hop1List: Character[] = [];
  const hop2List: Character[] = [];
  const restList: Character[] = [];

  for (const c of chars) {
    if (c.id === focusId) {
      pos[c.id] = { x: GRAPH_CX, y: GRAPH_CY };
    } else if (nb?.hop1.has(c.id)) {
      hop1List.push(c);
    } else if (nb?.hop2.has(c.id)) {
      hop2List.push(c);
    } else {
      restList.push(c);
    }
  }

  // 1 阶直连人物宽敞环绕中心，确保所有关系胶囊签完全清晰可读
  hop1List.forEach((c, idx) => {
    const a = (idx / Math.max(1, hop1List.length)) * Math.PI * 2 - Math.PI / 2;
    const rFactor = hop1List.length > 8 ? 275 : 235;
    pos[c.id] = {
      x: GRAPH_CX + Math.cos(a) * (rFactor * 1.18),
      y: GRAPH_CY + Math.sin(a) * rFactor
    };
  });

  // 2 阶间接关联环绕中远星轨
  hop2List.forEach((c, idx) => {
    const a = (idx / Math.max(1, hop2List.length)) * Math.PI * 2 - Math.PI / 3;
    pos[c.id] = {
      x: GRAPH_CX + Math.cos(a) * 485,
      y: GRAPH_CY + Math.sin(a) * 375
    };
  });

  // 其余人物隐退至极外星环
  restList.forEach((c, idx) => {
    const a = (idx / Math.max(1, restList.length)) * Math.PI * 2;
    pos[c.id] = {
      x: GRAPH_CX + Math.cos(a) * 690,
      y: GRAPH_CY + Math.sin(a) * 465
    };
  });

  resolveCollisions(
    pos,
    chars.filter((c) => c.id !== focusId).map((c) => c.id),
    72,
    18
  );
  // 锚定中心人物纹丝不动
  if (pos[focusId]) {
    pos[focusId] = { x: GRAPH_CX, y: GRAPH_CY };
  }
  return pos;
}

/** 4. 碰撞感知物理力导向布局（1600 × 1060 宽幅防毛球版） */
export function computeSpaciousForceLayout(
  chars: Character[],
  rels: CharacterRelation[]
): Record<string, NodePos> {
  const { positions: pos } = computeConstellationLayout(chars, rels);
  const vel: Record<string, NodePos> = {};
  for (const c of chars) vel[c.id] = { x: 0, y: 0 };

  for (let step = 0; step < 120; step++) {
    // 强库仑斥力
    for (let i = 0; i < chars.length; i++) {
      for (let j = i + 1; j < chars.length; j++) {
        const a = chars[i].id;
        const b = chars[j].id;
        const dx = pos[b].x - pos[a].x;
        const dy = pos[b].y - pos[a].y;
        const distSq = Math.max(600, dx * dx + dy * dy);
        const dist = Math.sqrt(distSq);
        const force = 19500 / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        vel[a].x -= fx;
        vel[a].y -= fy;
        vel[b].x += fx;
        vel[b].y += fy;
      }
    }

    // 弹簧引力（关联越深拉得越近）
    for (const r of rels) {
      if (!pos[r.source] || !pos[r.target]) continue;
      const dx = pos[r.target].x - pos[r.source].x;
      const dy = pos[r.target].y - pos[r.source].y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ideal = r.strength === 3 ? 165 : r.strength === 2 ? 220 : 275;
      const k = 0.028 * (dist - ideal);
      const fx = (dx / dist) * k;
      const fy = (dy / dist) * k;
      vel[r.source].x += fx;
      vel[r.source].y += fy;
      vel[r.target].x -= fx;
      vel[r.target].y -= fy;
    }

    // 阵营软引力 + 中央平衡 + 阻尼
    for (const c of chars) {
      const sec = SECTOR_CENTERS[c.group];
      vel[c.id].x =
        (vel[c.id].x +
          (sec.cx - pos[c.id].x) * 0.0045 +
          (GRAPH_CX - pos[c.id].x) * 0.003) *
        0.82;
      vel[c.id].y =
        (vel[c.id].y +
          (sec.cy - pos[c.id].y) * 0.0045 +
          (GRAPH_CY - pos[c.id].y) * 0.003) *
        0.82;
      pos[c.id].x = Math.max(100, Math.min(GRAPH_WIDTH - 100, pos[c.id].x + vel[c.id].x));
      pos[c.id].y = Math.max(96, Math.min(GRAPH_HEIGHT - 96, pos[c.id].y + vel[c.id].y));
    }
  }

  resolveCollisions(
    pos,
    chars.map((c) => c.id),
    86,
    26
  );
  return pos;
}
