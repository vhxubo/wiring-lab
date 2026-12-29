/**
 * 墙面线槽（PVC 行线槽）与导线沿线槽敷设的几何计算（纯模块，可运行于 Node 与浏览器）
 *
 * 布局：画布底部一条水平主线槽（踢脚线上方）；所有器件的接线端子统一布置在器件底部一排，
 * 每个端子正下方有一根独立的竖直短分支槽直落主线槽，导线从端子中心垂直落下 → 沿主线槽水平走线 → 垂直升到目标端子。
 * 因此每一根导线“从哪个端子出、进哪个端子”一眼可见，三四个端子的器件也能逐根对应。
 * 每根导线在主线槽与落线槽内拥有独立“线道（lane）”，形成多根彩色导线并排敷设在白色线槽内的真实施工效果。
 */
import { COMPONENT_DEFS } from './circuit.js';

export const TRUNK = {
  x1: 32,
  x2: 1088,
  y: 484, // 主线槽上沿
  h: 16, // 主线槽高度
  centerY: 492, // 主线槽中心线（导线在此并排走线）
  branchW: 16, // 分支（落线）线槽宽度
  laneOffsets: [-4.6, -2.3, 0, 2.3, 4.6], // 主线槽内导线横向偏移
  dropLaneOffsets: [0, -4.5, 4.5], // 同一端子上多根导线时的落线偏移（第一根居中）
};

/** 分支线槽顶端位于端子中心下方多少像素（端子铜块半高 10.5，留出线头可见） */
export const BRANCH_TOP_GAP = 13;

/** 主线槽上的固定卡扣位置（视觉细节） */
export const TRUNK_CLIPS = [64, 232, 400, 568, 736, 904, 1056];

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function findTerminal(comp, key) {
  return COMPONENT_DEFS[comp.type]?.terminals.find((t) => t.key === key) || null;
}

/** 端子所属落线槽的横坐标：即端子自身的横坐标（所有端子都在器件底部一排） */
export function railX(comp, key) {
  const t = findTerminal(comp, key);
  return comp.x + (t ? t.dx : 0);
}

/**
 * 需要绘制的竖直落线槽（按横坐标合并）：[{ x, y1, y2 }]
 * y1 为该端子正下方（端子中心 + BRANCH_TOP_GAP），y2 为主线槽中心线。
 */
export function trunkingBranches(components) {
  const byX = new Map();
  for (const comp of components) {
    const def = COMPONENT_DEFS[comp.type];
    if (!def) continue;
    for (const t of def.terminals) {
      const rx = comp.x + t.dx;
      const y1 = comp.y + t.dy + BRANCH_TOP_GAP;
      byX.set(rx, byX.has(rx) ? Math.min(byX.get(rx), y1) : y1);
    }
  }
  return [...byX.entries()]
    .map(([x, y1]) => ({ x, y1, y2: TRUNK.centerY }))
    .sort((a, b) => a.x - b.x);
}

/** 去重并合并共线的正交折线顶点 */
export function simplifyOrthogonal(points) {
  const dedup = [];
  for (const p of points) {
    const last = dedup[dedup.length - 1];
    if (!last || Math.abs(p.x - last.x) > 0.05 || Math.abs(p.y - last.y) > 0.05) dedup.push(p);
  }
  const out = [];
  for (let i = 0; i < dedup.length; i++) {
    const a = out[out.length - 1];
    const b = dedup[i];
    const c = dedup[i + 1];
    if (a && c) {
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) < 1e-6) continue;
    }
    out.push(b);
  }
  return out;
}

/** 把折线顶点转成带圆角的 SVG path d（拐角用二次贝塞尔倒角） */
export function roundedPolylineD(points, radius = 6) {
  if (!points || points.length < 2) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const v1x = p1.x - p0.x;
    const v1y = p1.y - p0.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (!l1 || !l2) continue;
    const r = Math.min(radius, l1 / 2, l2 / 2);
    const sx = p1.x - (v1x / l1) * r;
    const sy = p1.y - (v1y / l1) * r;
    const ex = p1.x + (v2x / l2) * r;
    const ey = p1.y + (v2y / l2) * r;
    d += ` L ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/**
 * 计算每根导线沿线槽敷设的路径：端子 → 垂直落下 → 主线槽水平走线 → 垂直升到目标端子。
 * 返回 Map<wireId, { points, d, mid }>；mid 为主线槽水平段中点（用于放置线色告警角标）。
 */
export function computeWireRoutes(components, wires) {
  const compMap = new Map(components.map((c) => [c.id, c]));
  const dropCount = new Map();
  const routes = new Map();
  for (const w of wires) {
    const [ca, ka] = String(w.from).split(':');
    const [cb, kb] = String(w.to).split(':');
    const c1 = compMap.get(ca);
    const c2 = compMap.get(cb);
    if (!c1 || !c2) continue;
    const t1 = findTerminal(c1, ka);
    const t2 = findTerminal(c2, kb);
    if (!t1 || !t2) continue;
    const k1 = `${ca}:${ka}`;
    const k2 = `${cb}:${kb}`;
    const n1 = dropCount.get(k1) || 0;
    dropCount.set(k1, n1 + 1);
    const n2 = dropCount.get(k2) || 0;
    dropCount.set(k2, n2 + 1);
    const laneA = TRUNK.dropLaneOffsets[n1 % TRUNK.dropLaneOffsets.length];
    const laneB = TRUNK.dropLaneOffsets[n2 % TRUNK.dropLaneOffsets.length];
    const laneT = TRUNK.laneOffsets[hashStr(`${w.from}~${w.to}`) % TRUNK.laneOffsets.length];

    const x1 = c1.x + t1.dx;
    const y1 = c1.y + t1.dy;
    const x2 = c2.x + t2.dx;
    const y2 = c2.y + t2.dy;
    // 主线槽内的走线高度；若端子异常靠下则兜底推到端子下方，保证路径仍可读
    const yT = Math.max(TRUNK.centerY + laneT, Math.max(y1, y2) + 26);
    const raw = [
      { x: x1 + laneA, y: y1 },
      { x: x1 + laneA, y: yT },
      { x: x2 + laneB, y: yT },
      { x: x2 + laneB, y: y2 },
    ];
    const points = simplifyOrthogonal(raw);
    const d = roundedPolylineD(points, 6);
    const mid = { x: (raw[1].x + raw[2].x) / 2, y: yT };
    routes.set(w.id, { points, d, mid });
  }
  return routes;
}
