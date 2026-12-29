/**
 * 电路仿真核心引擎
 * 算法：并查集(Union-Find) 构建纯导体等电位网络 + 节点电压法(Nodal Analysis) 求解含阻性负载网络
 * 纯 ES Module，无外部依赖，可同时运行于 Node.js 测试与浏览器。
 */

export const COLORS = {
  L: '#e53935',      // 火线红
  N: '#1e88e5',      // 零线蓝
  PE: '#8bc34a',     // 地线黄绿（外层黄，纹理绿）
  CTRL: '#fdd835',   // 控制线黄
  TRAVEL1: '#fbc02d',// 联络线1
  TRAVEL2: '#43a047',// 联络线2
  WHITE: '#eceff1',
};

export const WIRE_PALETTE = [
  { name: '红色(火线)', value: '#e53935' },
  { name: '蓝色(零线)', value: '#1e88e5' },
  { name: '黄绿(地线)', value: '#8bc34a' },
  { name: '黄色(控制线)', value: '#fbc02d' },
  { name: '绿色(联络线)', value: '#43a047' },
  { name: '白色', value: '#eceff1' },
];

export const COMPONENT_DEFS = {
  power: {
    name: '电源与断路器 (DZ47 2P)',
    shortName: '电源',
    width: 130,
    height: 168,
    terminals: [
      { key: 'L', dx: 84, dy: -50, label: 'L', color: COLORS.L, kind: 'L' },
      { key: 'N', dx: 84, dy: 0, label: 'N', color: COLORS.N, kind: 'N' },
      { key: 'PE', dx: 84, dy: 50, label: 'PE', color: COLORS.PE, kind: 'PE' },
    ],
  },
  switch1: {
    name: '86型一开单控 (SPST)',
    shortName: '单控开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L', dx: -58, dy: 0, label: 'L', color: '#fb8c00', kind: 'switch' },
      { key: 'L1', dx: 58, dy: 0, label: 'L1', color: '#fb8c00', kind: 'switch' },
    ],
  },
  switch2: {
    name: '86型一开双控 (SPDT)',
    shortName: '双控开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L', dx: -68, dy: 0, label: 'L', color: '#fb8c00', kind: 'switch' },
      { key: 'L1', dx: 68, dy: -34, label: 'L1', color: '#fb8c00', kind: 'switch' },
      { key: 'L2', dx: 68, dy: 34, label: 'L2', color: '#fb8c00', kind: 'switch' },
    ],
  },
  switchMulti: {
    name: '86型中途多控开关 (DPDT)',
    shortName: '中途开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L1', dx: -74, dy: -34, label: 'L1', color: '#fb8c00', kind: 'switch' },
      { key: 'L2', dx: -74, dy: 34, label: 'L2', color: '#fb8c00', kind: 'switch' },
      { key: 'L11', dx: 74, dy: -34, label: 'L11', color: '#fb8c00', kind: 'switch' },
      { key: 'L21', dx: 74, dy: 34, label: 'L21', color: '#fb8c00', kind: 'switch' },
    ],
  },
  lamp: {
    name: '灯泡',
    shortName: '灯泡',
    width: 96,
    height: 108,
    terminals: [
      { key: 'L', dx: -64, dy: 0, label: 'L', color: '#fb8c00', kind: 'lamp' },
      { key: 'N', dx: 64, dy: 0, label: 'N', color: '#1e88e5', kind: 'lamp' },
    ],
  },
  socket: {
    name: '86型五孔插座（GB/T 2099.1）',
    shortName: '插座',
    width: 96,
    height: 96,
    terminals: [
      { key: 'N', dx: -64, dy: -80, label: 'N', color: COLORS.N, kind: 'N' },
      { key: 'L', dx: 64, dy: -80, label: 'L', color: COLORS.L, kind: 'L' },
      { key: 'PE', dx: 0, dy: 80, label: 'PE⏚', color: COLORS.PE, kind: 'PE' },
    ],
  },
};

export function termId(compId, key) {
  return `${compId}:${key}`;
}

export function getTerminalPos(comp, key) {
  const def = COMPONENT_DEFS[comp.type];
  const t = def.terminals.find((x) => x.key === key);
  if (!t) throw new Error(`Unknown terminal ${comp.type}:${key}`);
  return { x: comp.x + t.dx, y: comp.y + t.dy };
}

class DSU {
  constructor() {
    this.parent = new Map();
  }
  find(x) {
    if (!this.parent.has(x)) this.parent.set(x, x);
    const p = this.parent.get(x);
    if (p !== x) this.parent.set(x, this.find(p));
    return this.parent.get(x);
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(rb, ra);
    return this.find(a);
  }
}

/** 内部触点闭合关系（开关内部导电通路） */
export function internalContacts(comp) {
  switch (comp.type) {
    case 'switch1':
      return comp.state === 1 ? [['L', 'L1']] : [];
    case 'switch2':
      return comp.state === 1 ? [['L', 'L2']] : [['L', 'L1']];
    case 'switchMulti':
      // 状态 0 直通: L1-L11, L2-L21；状态 1 交叉: L1-L21, L2-L11
      return comp.state === 1
        ? [['L1', 'L21'], ['L2', 'L11']]
        : [['L1', 'L11'], ['L2', 'L21']];
    default:
      return [];
  }
}

function gaussianSolve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) continue;
    if (pivot !== col) [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}

/**
 * 求解一次电路（纯函数，不修改传入的 components / wires）
 */
export function solveCircuit(components, wires) {
  const compMap = new Map(components.map((c) => [c.id, c]));
  const dsu = new DSU();
  const allNodes = new Set();

  for (const comp of components) {
    for (const t of COMPONENT_DEFS[comp.type].terminals) {
      const id = termId(comp.id, t.key);
      allNodes.add(id);
      dsu.find(id);
    }
    if (comp.type === 'power') {
      allNodes.add(`${comp.id}:__busL`);
      dsu.find(`${comp.id}:__busL`);
    }
  }

  // 导线连接
  const validWires = [];
  for (const w of wires) {
    const [ca, ta] = w.from.split(':');
    const [cb, tb] = w.to.split(':');
    const c1 = compMap.get(ca);
    const c2 = compMap.get(cb);
    if (!c1 || !c2 || ca === cb && ta === tb) continue;
    if (!COMPONENT_DEFS[c1.type].terminals.some((t) => t.key === ta)) continue;
    if (!COMPONENT_DEFS[c2.type].terminals.some((t) => t.key === tb)) continue;
    dsu.union(w.from, w.to);
    validWires.push(w);
  }

  // 开关内部触点
  for (const comp of components) {
    for (const [k1, k2] of internalContacts(comp)) {
      dsu.union(termId(comp.id, k1), termId(comp.id, k2));
    }
  }

  // 电源：零线与保护地等电位（变压器中性点接地），火线经断路器接母线
  const power = components.find((c) => c.type === 'power');
  const breakerClosed = power ? Boolean(power.breaker && !power.tripped) : false;
  let busGroup = null;
  let groundGroup = null;
  if (power) {
    dsu.union(`${power.id}:N`, `${power.id}:PE`);
    groundGroup = dsu.find(`${power.id}:N`);
    if (breakerClosed) {
      dsu.union(`${power.id}:__busL`, `${power.id}:L`);
      busGroup = dsu.find(`${power.id}:__busL`);
    }
  }

  // 汇总等电位组
  const groupMap = new Map(); // root -> groupIndex
  const groups = []; // { members: Set<nodeKey>, fixed: number|null }
  const nodeToGroup = new Map();

  for (const node of allNodes) {
    const root = dsu.find(node);
    if (!groupMap.has(root)) {
      groupMap.set(root, groups.length);
      groups.push({ members: new Set(), fixed: null });
    }
    const gi = groupMap.get(root);
    groups[gi].members.add(node);
    nodeToGroup.set(node, gi);
  }

  for (let gi = 0; gi < groups.length; gi++) {
    const m = groups[gi].members;
    if (power && (m.has(`${power.id}:N`) || m.has(`${power.id}:PE`))) {
      groups[gi].fixed = 0;
    }
    if (busGroup !== null) {
      const busGi = nodeToGroup.get(`${power.id}:__busL`);
      if (gi === busGi) {
        if (groups[gi].fixed === 0) {
          // 火线与零线/地线直接短路
          const shortTerminals = [...m].filter((x) => !x.endsWith(':__busL'));
          return {
            shortCircuit: true,
            breakerClosed: true,
            tripped: false,
            shortTerminals,
            voltages: {},
            lamps: {},
            sockets: {},
            warnings: ['火线与零线（或地线）未经负载直接连通，发生短路！断路器跳闸保护。'],
            logic: null,
          };
        }
        groups[gi].fixed = 220;
      }
    }
  }

  // 阻性负载
  const loads = [];
  for (const comp of components) {
    if (comp.type === 'lamp') {
      loads.push({ kind: 'lamp', id: comp.id, a: termId(comp.id, 'L'), b: termId(comp.id, 'N'), R: 484 });
    } else if (comp.type === 'socket' && comp.loadOn) {
      loads.push({ kind: 'load', id: comp.id, a: termId(comp.id, 'L'), b: termId(comp.id, 'N'), R: 242 });
    }
  }

  // 节点电压方程
  const unknownGroups = [];
  const groupToVar = new Map();
  for (let gi = 0; gi < groups.length; gi++) {
    if (groups[gi].fixed === null) {
      groupToVar.set(gi, unknownGroups.length);
      unknownGroups.push(gi);
    }
  }
  const n = unknownGroups.length;
  const A = Array.from({ length: n }, () => new Array(n).fill(0));
  const bVec = new Array(n).fill(0);

  const addConductance = (nodeA, nodeB, R) => {
    const ga = nodeToGroup.get(nodeA);
    const gb = nodeToGroup.get(nodeB);
    if (ga === gb) return; // 电阻被短接
    const G = 1 / R;
    const va = groupToVar.has(ga) ? groupToVar.get(ga) : -1;
    const vb = groupToVar.has(gb) ? groupToVar.get(gb) : -1;
    if (va >= 0) {
      A[va][va] += G;
      if (vb >= 0) A[va][vb] -= G;
      else bVec[va] += G * groups[gb].fixed;
    }
    if (vb >= 0) {
      A[vb][vb] += G;
      if (va >= 0) A[vb][va] -= G;
      else bVec[vb] += G * groups[ga].fixed;
    }
  };

  for (const l of loads) addConductance(l.a, l.b, l.R);

  // 微漏电阻保证浮空网络数值稳定
  for (let i = 0; i < n; i++) A[i][i] += 1e-9;

  const sol = gaussianSolve(A, bVec);
  const groupVolt = groups.map((g) => (g.fixed !== null ? g.fixed : 0));
  for (let gi of unknownGroups) groupVolt[gi] = sol[groupToVar.get(gi)];

  const voltages = {};
  const groupOfTerm = {};
  for (const [node, gi] of nodeToGroup) {
    if (!node.endsWith(':__busL')) {
      voltages[node] = Math.abs(groupVolt[gi]) < 1e-6 ? 0 : Math.round(groupVolt[gi] * 10) / 10;
      groupOfTerm[node] = gi;
    }
  }

  const lamps = {};
  const warnings = [];
  for (const comp of components) {
    if (comp.type === 'lamp') {
      const vl = voltages[termId(comp.id, 'L')] || 0;
      const vn = voltages[termId(comp.id, 'N')] || 0;
      const v = Math.round(Math.abs(vl - vn) * 10) / 10;
      lamps[comp.id] = {
        voltage: v,
        lVoltage: vl,
        nVoltage: vn,
        brightness: Math.min(1, Math.max(0, v / 220)),
        lit: v >= 180,
        dim: v >= 20 && v < 180,
        powerW: Math.round(((vl - vn) * (vl - vn)) / 484),
      };
    }
  }

  // 检测“开关控零线”隐患：开关断开导致灯灭时，灯头 L、N 两端对地均带 ~220V（零线回路被切断）
  for (const lamp of components.filter((c) => c.type === 'lamp')) {
    const st = lamps[lamp.id];
    if (!st.lit && st.lVoltage > 180 && st.nVoltage > 180) {
      warnings.push('安全警示：开关接在零线侧（控零不控火）！灯灭时灯头两端对地仍带 ~220V 电压，维修极易触电，请改为控制火线。');
    }
  }

  // 开关在零线侧更精确检测：灯不亮时，灯头 N 端悬空但 L 端带 220V，且所有单控断开或灯处于断开回路
  const sockets = {};
  let sIdx = 0;
  for (const comp of components) {
    if (comp.type === 'socket') {
      sIdx++;
      const vl = voltages[termId(comp.id, 'L')] || 0;
      const vn = voltages[termId(comp.id, 'N')] || 0;
      const vpe = voltages[termId(comp.id, 'PE')] || 0;
      const v = Math.round(Math.abs(vl - vn) * 10) / 10;
      const peGroup = groupOfTerm[termId(comp.id, 'PE')];
      const gndGroup = power ? nodeToGroup.get(`${power.id}:PE`) : null;
      const grounded = peGroup !== undefined && peGroup === gndGroup;
      const powered = v >= 180;
      const polarityOk = !(vn > 180 && vl < 60);
      sockets[comp.id] = {
        label: `插座${sIdx}`,
        voltage: v,
        lVoltage: vl,
        nVoltage: vn,
        peVoltage: vpe,
        powered,
        grounded,
        polarityOk,
        loadOn: Boolean(comp.loadOn),
        powerW: comp.loadOn ? Math.round(((vl - vn) * (vl - vn)) / 242) : 0,
      };
      if (!polarityOk) {
        warnings.push(`${sockets[comp.id].label} 火零线接反（N 孔带 220V 火线电压）：请遵循“左零右火上接地”。`);
      }
      if (!grounded) {
        warnings.push(`${sockets[comp.id].label} 保护地线 PE 未可靠连通电源地：设备漏电时外壳可能带电！`);
      }
    }
  }

  return {
    shortCircuit: false,
    breakerClosed,
    tripped: power ? Boolean(power.tripped) : false,
    shortTerminals: [],
    voltages,
    groupOfTerm,
    lamps,
    sockets,
    warnings,
    logic: null,
  };
}

/**
 * 带断路器短路保护的一次完整求值：
 * 若检测到短路且断路器处于合闸状态，自动将电源断路器置为跳闸(tripped)并断开，重新求解。
 */
export function evaluateWithProtection(components, wires) {
  let comps = components.map((c) => ({ ...c }));
  let first = solveCircuit(comps, wires);
  if (first.shortCircuit) {
    const shorted = first.shortTerminals;
    comps = comps.map((c) =>
      c.type === 'power' ? { ...c, breaker: false, tripped: true } : { ...c }
    );
    const after = solveCircuit(comps, wires);
    after.warnings = [
      `⚡ 短路跳闸保护！以下端子所在线路发生火线-零线/地线短路：${shorted.join('、')}。断路器已自动跳闸，排除故障后请点击“合闸复位”。`,
      ...after.warnings,
    ];
    after.trippedNow = true;
    after.shortedTerminals = shorted;
    return { components: comps, result: after };
  }
  first.trippedNow = false;
  return { components: comps, result: first };
}

/**
 * 开关控制逻辑真值表与验证：
 * 对电路中所有开关枚举所有状态组合，返回灯亮真值表，并检查是否满足控制逻辑。
 */
export function analyzeSwitchLogic(components, wires) {
  const switches = components.filter((c) => c.type.startsWith('switch'));
  const lamps = components.filter((c) => c.type === 'lamp');
  if (switches.length === 0 || lamps.length === 0) return null;
  const power = components.find((c) => c.type === 'power');
  const breakerOk = power ? power.breaker && !power.tripped : true;

  const rows = [];
  const total = 1 << switches.length;
  for (let mask = 0; mask < total; mask++) {
    const testComps = components.map((c) => {
      if (c.type.startsWith('switch')) {
        const idx = switches.indexOf(c);
        return { ...c, state: (mask >> idx) & 1 };
      }
      if (c.type === 'power') {
        return { ...c, breaker: breakerOk, tripped: false };
      }
      return { ...c };
    });
    const res = solveCircuit(testComps, wires);
    const lampStates = lamps.map((l) => Boolean(res.lamps[l.id]?.lit));
    rows.push({
      mask,
      states: switches.map((_, i) => (mask >> i) & 1),
      lampLit: lampStates.every(Boolean) && lampStates.length > 0,
      anyShort: res.shortCircuit,
    });
  }

  // 判断“每拨动任意一个开关，灯状态都翻转”
  let perfectControl = rows.every((r) => !r.anyShort);
  for (let idx = 0; idx < switches.length && perfectControl; idx++) {
    for (const row of rows) {
      if ((row.states[idx] & 1) === 1) continue; // 只测 0 -> 1 翻转
      const flipped = rows[row.mask | (1 << idx)];
      if (flipped.lampLit === row.lampLit || flipped.anyShort) {
        perfectControl = false;
        break;
      }
    }
  }

  // 是否存在至少一种组合灯亮
  const anyLit = rows.some((r) => r.lampLit);

  return {
    switches: switches.map((s) => ({ id: s.id, label: s.label || s.id, type: s.type })),
    lamps: lamps.map((l) => l.id),
    rows,
    perfectControl: perfectControl && anyLit,
    anyLit,
  };
}
