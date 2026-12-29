/**
 * 墙面线槽（PVC 行线槽）与导线沿线槽敷设的几何计算（纯模块，可运行于 Node 与浏览器）
 *
 * 布局：画布底部一条水平主线槽（踢脚线上方），每个器件 / 端子通过竖直分支线槽汇入主线槽。
 * 导线路径为严格正交折线：端子 → 横向进入分支槽 → 竖直下到主线槽 → 沿主线槽水平走线 → 竖直上到目标分支槽 → 横向到目标端子。
 * 每根导线在主线槽与分支槽内拥有独立“线道（lane）”，形成多根彩色导线并排敷设在白色线槽内的真实施工效果。
 */
import { COMPONENT_DEFS } from './circuit.js';

export const TRUNK = {
  x1: 32,
  x2: 1088,
  y: 484, // 主线槽上沿
  h: 16, // 主线槽高度
  centerY: 492, // 主线槽中心线（导线在此并排走线）
  branchW: 14, // 分支槽宽度
  laneOffsets: [-4.4, -2.2, 0, 2.2, 4.4], // 主线槽内导线横向偏移
  branchLaneOffsets: [-4, 0, 4], // 分支槽内导线横向偏移
};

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

/**
 * 端子所属分支线槽的横坐标：
 * 一般器件走器件中轴；五孔插座的 N 走左侧分支、L 与 PE 走右侧分支（避开面板与下方控制区）。
 */
export function railX(comp, key) {
  if (comp.type === 'socket') return comp.x + (key === 'N' ? -64 : 64);
  return comp.x;
}

/**
 * 需要绘制的竖直分支线槽（按横坐标合并）：[{ x, y1, y2 }]
 * y1 为该分支上最高（y 最小）的端子位置，y2 为主线槽中心线。
 */
export function trunkingBranches(components) {
  const byX = new Map();
  for (const comp of components) {
    const def = COMPONENT_DEFS[comp.type];
    if (!def) continue;
    for (const t of def.terminals) {
      const rx = railX(comp, t.key);
      const y = comp.y + t.dy;
      byX.set(rx, byX.has(rx) ? Math.min(byX.get(rx), y) : y);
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
 * 计算每根导线沿线槽敷设的路径。
 * 返回 Map<wireId, { points, d, mid }>；mid 为主线槽水平段中点（用于放置告警标记）。
 */
export function computeWireRoutes(components, wires) {
  const compMap = new Map(components.map((c) => [c.id, c]));
  const railCount = new Map();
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
    const rx1 = railX(c1, ka);
    const rx2 = railX(c2, kb);
    const key1 = `${ca}|${rx1}`;
    const key2 = `${cb}|${rx2}`;
    const n1 = railCount.get(key1) || 0;
    railCount.set(key1, n1 + 1);
    const n2 = railCount.get(key2) || 0;
    railCount.set(key2, n2 + 1);
    const laneA = TRUNK.branchLaneOffsets[n1 % TRUNK.branchLaneOffsets.length];
    const laneB = TRUNK.branchLaneOffsets[n2 % TRUNK.branchLaneOffsets.length];
    const laneT = TRUNK.laneOffsets[hashStr(`${w.from}~${w.to}`) % TRUNK.laneOffsets.length];

    const p1 = { x: c1.x + t1.dx, y: c1.y + t1.dy };
    const p2 = { x: c2.x + t2.dx, y: c2.y + t2.dy };
    // 主线槽内的走线高度；若端子异常靠下则兜底推到端子下方，保证路径仍可读
    const yT = Math.max(TRUNK.centerY + laneT, Math.max(p1.y, p2.y) + 14);
    const raw = [
      p1,
      { x: rx1 + laneA, y: p1.y },
      { x: rx1 + laneA, y: yT },
      { x: rx2 + laneB, y: yT },
      { x: rx2 + laneB, y: p2.y },
      p2,
    ];
    const points = simplifyOrthogonal(raw);
    const d = roundedPolylineD(points, 6);
    const mid = { x: (raw[2].x + raw[3].x) / 2, y: yT };
    routes.set(w.id, { points, d, mid });
  }
  return routes;
}
