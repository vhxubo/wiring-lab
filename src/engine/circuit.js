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

// 导线色板：严格对应真实施工线色（红=火线、蓝=零线、黄绿双色=保护地线、黄=控制/第一联络线、绿=第二联络线）
export const WIRE_PALETTE = [
  { name: '红色 · 火线 L', short: '红', family: 'red', value: '#e53935' },
  { name: '蓝色 · 零线 N', short: '蓝', family: 'blue', value: '#1e88e5' },
  { name: '黄绿双色 · 保护地线 PE', short: '黄绿', family: 'pe', value: '#8bc34a' },
  { name: '黄色 · 控制线 / 第一联络线', short: '黄', family: 'yellow', value: '#fbc02d' },
  { name: '绿色 · 第二联络线', short: '绿', family: 'green', value: '#43a047' },
  { name: '白色 · 备用线', short: '白', family: 'white', value: '#eceff1' },
];

export const COMPONENT_DEFS = {
  power: {
    name: '电源与断路器 (DZ47 2P)',
    shortName: '电源',
    width: 130,
    height: 168,
    terminals: [
      { key: 'L', dx: -30, dy: 128, label: 'L', color: COLORS.L, kind: 'L' },
      { key: 'N', dx: 0, dy: 128, label: 'N', color: COLORS.N, kind: 'N' },
      { key: 'PE', dx: 30, dy: 128, label: 'PE', color: COLORS.PE, kind: 'PE' },
    ],
  },
  switch1: {
    name: '86型一开单控 (SPST)',
    shortName: '单控开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L', dx: -28, dy: 77, label: 'L', color: '#fb8c00', kind: 'switch' },
      { key: 'L1', dx: 28, dy: 77, label: 'L1', color: '#fb8c00', kind: 'switch' },
    ],
  },
  switch2: {
    name: '86型一开双控 (SPDT)',
    shortName: '双控开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L', dx: -40, dy: 77, label: 'L', color: '#fb8c00', kind: 'switch' },
      { key: 'L1', dx: 0, dy: 77, label: 'L1', color: '#fb8c00', kind: 'switch' },
      { key: 'L2', dx: 40, dy: 77, label: 'L2', color: '#fb8c00', kind: 'switch' },
    ],
  },
  switchMulti: {
    name: '86型中途多控开关 (DPDT)',
    shortName: '中途开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L1', dx: -45, dy: 77, label: 'L1', color: '#fb8c00', kind: 'switch' },
      { key: 'L2', dx: -15, dy: 77, label: 'L2', color: '#fb8c00', kind: 'switch' },
      { key: 'L11', dx: 15, dy: 77, label: 'L11', color: '#fb8c00', kind: 'switch' },
      { key: 'L21', dx: 45, dy: 77, label: 'L21', color: '#fb8c00', kind: 'switch' },
    ],
  },
  switchDual: {
    name: '86型二开单控（双联 SPST×2）',
    shortName: '双联开关',
    width: 96,
    height: 96,
    terminals: [
      { key: 'L1', dx: -45, dy: 77, label: 'L1', color: '#fb8c00', kind: 'switch' },
      { key: 'L11', dx: -15, dy: 77, label: 'L11', color: '#fb8c00', kind: 'switch' },
      { key: 'L2', dx: 15, dy: 77, label: 'L2', color: '#fb8c00', kind: 'switch' },
      { key: 'L12', dx: 45, dy: 77, label: 'L12', color: '#fb8c00', kind: 'switch' },
    ],
  },
  rcd: {
    name: '漏电保护器 (RCBO 2P 30mA)',
    shortName: '漏保',
    width: 130,
    height: 168,
    terminals: [
      { key: 'Lin', dx: -45, dy: 113, label: 'L进', color: COLORS.L, kind: 'L' },
      { key: 'Nin', dx: -15, dy: 113, label: 'N进', color: COLORS.N, kind: 'N' },
      { key: 'Lout', dx: 15, dy: 113, label: 'L出', color: COLORS.L, kind: 'L' },
      { key: 'Nout', dx: 45, dy: 113, label: 'N出', color: COLORS.N, kind: 'N' },
    ],
  },
  lamp: {
    name: '灯泡',
    shortName: '灯泡',
    width: 96,
    height: 108,
    terminals: [
      { key: 'L', dx: -28, dy: 77, label: 'L', color: '#fb8c00', kind: 'lamp' },
      { key: 'N', dx: 28, dy: 77, label: 'N', color: '#1e88e5', kind: 'lamp' },
    ],
  },
  socket: {
    name: '86型五孔插座（GB/T 2099.1）',
    shortName: '插座',
    width: 96,
    height: 96,
    terminals: [
      { key: 'N', dx: -40, dy: 132, label: 'N', color: COLORS.N, kind: 'N' },
      { key: 'PE', dx: 0, dy: 132, label: 'PE⏚', color: COLORS.PE, kind: 'PE' },
      { key: 'L', dx: 40, dy: 132, label: 'L', color: COLORS.L, kind: 'L' },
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

/** 模拟电器漏电的等效对地电阻：220V / 2200Ω ≈ 100mA（远大于 30mA 漏保动作阈值） */
export const LEAK_RESISTANCE = 2200;
export const DEFAULT_RCD_RATING_MA = 30;

/** 内部触点闭合关系（开关/漏保内部导电通路） */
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
    case 'switchDual':
      // 状态为两位位图：bit0 控制第一组 L1-L11，bit1 控制第二组 L2-L12
      {
        const contacts = [];
        if ((comp.state & 1) === 1) contacts.push(['L1', 'L11']);
        if (((comp.state >> 1) & 1) === 1) contacts.push(['L2', 'L12']);
        return contacts;
      }
    case 'rcd':
      // 合闸且未跳闸时，L/N 两路同时闭合；跳闸或手动分闸时两路同时断开
      return comp.state === 1 && !comp.tripped ? [['Lin', 'Lout'], ['Nin', 'Nout']] : [];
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
            rcds: {},
            warnings: ['火线与零线（或地线）未经负载直接连通，发生短路！断路器跳闸保护。'],
            logic: null,
          };
        }
        groups[gi].fixed = 220;
      }
    }
  }

  // 阻性负载：灯泡、插座负载，以及“漏电故障”时插座 L 对 PE 的漏电等效电阻
  const loads = [];
  for (const comp of components) {
    if (comp.type === 'lamp') {
      loads.push({ kind: 'lamp', id: comp.id, a: termId(comp.id, 'L'), b: termId(comp.id, 'N'), R: 484 });
    } else if (comp.type === 'socket') {
      if (comp.loadOn) {
        loads.push({ kind: 'load', id: comp.id, a: termId(comp.id, 'L'), b: termId(comp.id, 'N'), R: 242 });
      }
      if (comp.leakOn) {
        loads.push({ kind: 'leak', id: comp.id, a: termId(comp.id, 'L'), b: termId(comp.id, 'PE'), R: LEAK_RESISTANCE });
      }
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

  // 漏电保护器：先用“去掉漏保内部触点”的静态网络判断进出线方向与下游保护范围
  const rcdComps = components.filter((c) => c.type === 'rcd');
  const rcds = {};
  const rcdMeta = new Map();
  let dsuOpen = null;
  if (rcdComps.length && power) {
    dsuOpen = new DSU();
    for (const node of allNodes) dsuOpen.find(node);
    for (const w of validWires) dsuOpen.union(w.from, w.to);
    for (const comp of components) {
      if (comp.type === 'rcd') continue;
      for (const [k1, k2] of internalContacts(comp)) {
        dsuOpen.union(termId(comp.id, k1), termId(comp.id, k2));
      }
    }
    const phaseRoot = dsuOpen.find(termId(power.id, 'L'));
    for (const rc of rcdComps) {
      const inRoot = dsuOpen.find(termId(rc.id, 'Lin'));
      const outRoot = dsuOpen.find(termId(rc.id, 'Lout'));
      // 若电源火线实际接在 L出 一侧，则视为进出线接反；此时下游在 L进 一侧
      const reversed = outRoot === phaseRoot && inRoot !== phaseRoot;
      const downTerm = reversed ? 'Lin' : 'Lout';
      const downRoot = dsuOpen.find(termId(rc.id, downTerm));
      rcdMeta.set(rc.id, { reversed, downRoot, hasDownstream: downRoot !== phaseRoot });
    }
  }
  const closedRcds = rcdComps.filter((c) => c.state === 1 && !c.tripped);

  // 每个插座的漏电电流与受哪一级漏保保护
  const socketLeakInfo = new Map();
  for (const comp of components) {
    if (comp.type !== 'socket') continue;
    const vl = voltages[termId(comp.id, 'L')] || 0;
    const vpe = voltages[termId(comp.id, 'PE')] || 0;
    const leakCurrentMA = comp.leakOn
      ? Math.round((Math.abs(vl - vpe) / LEAK_RESISTANCE) * 1000 * 10) / 10
      : 0;
    let protectedBy = null;
    if (comp.leakOn && dsuOpen) {
      const lRoot = dsuOpen.find(termId(comp.id, 'L'));
      for (const rc of closedRcds) {
        const meta = rcdMeta.get(rc.id);
        if (meta && meta.hasDownstream && lRoot === meta.downRoot) {
          protectedBy = rc.id;
          break;
        }
      }
    }
    socketLeakInfo.set(comp.id, { leakCurrentMA, protectedBy });
  }

  // 漏电保护器状态与剩余电流（只统计位于其下游保护范围内的漏电）
  for (const rc of rcdComps) {
    const closed = rc.state === 1 && !rc.tripped;
    const meta = rcdMeta.get(rc.id) || { reversed: false, hasDownstream: false };
    let residualMA = 0;
    if (closed) {
      for (const comp of components) {
        if (comp.type !== 'socket') continue;
        const info = socketLeakInfo.get(comp.id);
        if (info && info.protectedBy === rc.id) residualMA += info.leakCurrentMA;
      }
    }
    residualMA = Math.round(residualMA * 10) / 10;
    const ratingMA = rc.ratingMA || DEFAULT_RCD_RATING_MA;
    rcds[rc.id] = {
      label: rc.label || rc.id,
      closed,
      tripped: Boolean(rc.tripped),
      state: rc.state,
      residualMA,
      ratingMA,
      wouldTrip: closed && residualMA > ratingMA,
      reversed: Boolean(meta.reversed),
      hasDownstream: Boolean(meta.hasDownstream),
      tripCurrentMA: rc.tripCurrentMA ?? null,
      testTripped: Boolean(rc.testTripped),
    };
    if (meta.reversed) {
      warnings.push(`${rc.label || '漏电保护器'} 进出线接反：电源应接 L进/N进，负载应接 L出/N出，请断电后改正。`);
    }
  }

  // 插座状态与漏电/接地/极性诊断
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
      const leakInfo = socketLeakInfo.get(comp.id) || { leakCurrentMA: 0, protectedBy: null };
      const label = `插座${sIdx}`;
      sockets[comp.id] = {
        label,
        voltage: v,
        lVoltage: vl,
        nVoltage: vn,
        peVoltage: vpe,
        powered,
        grounded,
        polarityOk,
        loadOn: Boolean(comp.loadOn),
        powerW: comp.loadOn ? Math.round(((vl - vn) * (vl - vn)) / 242) : 0,
        leakOn: Boolean(comp.leakOn),
        leakCurrentMA: leakInfo.leakCurrentMA,
        rcdProtected: Boolean(leakInfo.protectedBy),
        rcdProtectedBy: leakInfo.protectedBy,
      };
      if (!polarityOk) {
        warnings.push(`${label} 火零线接反（N 孔带 220V 火线电压）：请遵循“左零右火上接地”。`);
      }
      if (!grounded) {
        warnings.push(`${label} 保护地线 PE 未可靠连通电源地：设备漏电时外壳可能带电！`);
      }
      if (comp.leakOn) {
        if (!grounded) {
          warnings.push(`${label} 存在漏电故障且 PE 未接地：电器外壳带 220V 危险电压，漏电保护器不会动作！`);
        } else if (leakInfo.leakCurrentMA > 1) {
          if (leakInfo.protectedBy) {
            const rating = rcds[leakInfo.protectedBy]?.ratingMA || DEFAULT_RCD_RATING_MA;
            warnings.push(`${label} 漏电故障：约 ${leakInfo.leakCurrentMA}mA 电流经 PE 入地（漏保动作阈值 ${rating}mA）。`);
          } else {
            warnings.push(`${label} 漏电故障：约 ${leakInfo.leakCurrentMA}mA 电流经 PE 入地，但该插座不在漏电保护器保护范围内，漏保不会跳闸！`);
          }
        } else {
          warnings.push(`${label} 存在漏电故障，但当前回路未供电（断路器或漏保已断开）。`);
        }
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
    rcds,
    warnings,
    logic: null,
  };
}

/**
 * 带保护的一次完整求值：
 * 1) 火零/火地短路且断路器合闸时，断路器自动跳闸；
 * 2) 漏电保护器检测到剩余电流超过额定动作值（默认 30mA）时，漏保自动跳闸并切断下游 L/N。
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
    after.rcdTrippedNow = false;
    after.shortedTerminals = shorted;
    return { components: comps, result: after };
  }

  // 漏电保护跳闸级联：可能有多级/多个漏保，逐个切除直到没有新的漏保满足动作条件
  let res = first;
  let trippedIds = [];
  for (let guard = 0; guard < 8; guard++) {
    const toTrip = Object.entries(res.rcds || {})
      .filter(([, r]) => r.wouldTrip)
      .map(([id]) => id);
    if (!toTrip.length) break;
    const before = res;
    comps = comps.map((c) =>
      toTrip.includes(c.id)
        ? { ...c, state: 0, tripped: true, tripCurrentMA: before.rcds[c.id].residualMA, testTripped: false }
        : c
    );
    trippedIds = [...trippedIds, ...toTrip];
    res = solveCircuit(comps, wires);
    for (const id of toTrip) {
      if (res.rcds[id]) res.rcds[id].tripCurrentMA = before.rcds[id].residualMA;
    }
  }
  if (trippedIds.length) {
    const labels = trippedIds.map((id) => {
      const c = comps.find((x) => x.id === id);
      const cur = res.rcds[id]?.tripCurrentMA;
      return `${c?.label || id}${cur ? `（剩余电流约 ${cur}mA）` : ''}`;
    });
    res.warnings = [
      `⚡ 漏电保护器跳闸保护！${labels.join('、')} 检测到剩余电流超过动作阈值，已切断下游火线与零线。请排除漏电故障后合闸复位。`,
      ...res.warnings,
    ];
    res.rcdTrippedNow = true;
    res.trippedRcds = trippedIds;
  } else {
    res.rcdTrippedNow = false;
  }
  res.trippedNow = false;
  return { components: comps, result: res };
}

/** 开关占用的独立二进制控制位数：双联单控有左右两路（2 位），其余开关 1 位 */
export function getSwitchBitCount(comp) {
  if (comp.type === 'switchDual') return 2;
  if (comp.type && comp.type.startsWith('switch')) return 1;
  return 0;
}

/** 读取开关某一位的当前状态 */
export function getSwitchBit(comp, bit) {
  if (comp.type === 'switchDual') return (comp.state >> bit) & 1;
  return comp.state & 1;
}

/** 由若干位组合还原开关的 state 值 */
export function switchStateFromBits(comp, bits) {
  if (comp.type === 'switchDual') return (bits[0] & 1) | ((bits[1] & 1) << 1);
  return bits[0] & 1;
}

/**
 * 开关控制逻辑真值表与验证：
 * 对电路中所有开关/翘板位枚举全部状态组合，返回每盏灯与插座的状态真值表。
 * options:
 *   mode: 'multiway'（默认，每个开关位都应翻转所有灯）| 'independent'（按 lampControls 独立控制）
 *   lampControls: { lampId: ['switchId:bit', ...] }，未列出的灯默认受全部开关位控制
 *   socketsAlwaysOn: [socketId, ...]，要求在所有开关组合下都保持 220V 供电
 */
export function analyzeSwitchLogic(components, wires, options = {}) {
  const switches = components.filter((c) => c.type.startsWith('switch'));
  const lamps = components.filter((c) => c.type === 'lamp');
  const sockets = components.filter((c) => c.type === 'socket');
  if (switches.length === 0 || lamps.length === 0) return null;
  const power = components.find((c) => c.type === 'power');
  const breakerOk = power ? power.breaker && !power.tripped : true;

  // 将双联开关展开为左右两个独立控制位，便于枚举与渲染真值表列
  const columns = [];
  const switchLayout = [];
  let bitCount = 0;
  for (const sw of switches) {
    const n = getSwitchBitCount(sw);
    const start = bitCount;
    for (let b = 0; b < n; b++) {
      columns.push({
        switchId: sw.id,
        bit: b,
        type: sw.type,
        label: sw.type === 'switchDual' ? `${sw.label || sw.id}·${b === 0 ? '左' : '右'}` : sw.label || sw.id,
      });
      bitCount++;
    }
    switchLayout.push({ comp: sw, start, bits: n });
  }
  const allBitKeys = columns.map((col) => `${col.switchId}:${col.bit}`);
  const total = 1 << bitCount;
  const rows = [];

  for (let mask = 0; mask < total; mask++) {
    const bitStates = columns.map((_, i) => (mask >> i) & 1);
    const testComps = components.map((c) => {
      if (c.type.startsWith('switch')) {
        const layout = switchLayout.find((l) => l.comp.id === c.id);
        const bits = bitStates.slice(layout.start, layout.start + layout.bits);
        return { ...c, state: switchStateFromBits(c, bits) };
      }
      if (c.type === 'power') {
        return { ...c, breaker: breakerOk, tripped: false };
      }
      return { ...c };
    });
    const res = solveCircuit(testComps, wires);
    const lampState = {};
    for (const l of lamps) lampState[l.id] = Boolean(res.lamps[l.id]?.lit);
    const socketState = {};
    for (const s of sockets) {
      const st = res.sockets[s.id];
      socketState[s.id] = {
        powered: Boolean(st?.powered),
        voltage: st?.voltage || 0,
        grounded: Boolean(st?.grounded),
        polarityOk: st ? st.polarityOk : true,
      };
    }
    rows.push({
      mask,
      bits: bitStates,
      bitStates,
      states: switchLayout.map((l) => switchStateFromBits(l.comp, bitStates.slice(l.start, l.start + l.bits))),
      lamps: lampState,
      lampLit: lamps.every((l) => lampState[l.id]),
      sockets: socketState,
      anyShort: res.shortCircuit,
    });
  }

  let perfectControl = rows.every((r) => !r.anyShort);
  const lampControls = options.lampControls || {};
  for (const lamp of lamps) {
    const ctrl = new Set(lampControls[lamp.id] || allBitKeys);
    for (let i = 0; i < bitCount && perfectControl; i++) {
      const key = allBitKeys[i];
      for (const row of rows) {
        if (row.bitStates[i] === 1) continue; // 只比较 0 -> 1 的翻转
        const flipped = rows[row.mask | (1 << i)];
        const changed = flipped.lamps[lamp.id] !== row.lamps[lamp.id];
        // 受控位必须翻转该灯；非受控位不得影响该灯
        if (flipped.anyShort || (ctrl.has(key) ? !changed : changed)) {
          perfectControl = false;
          break;
        }
      }
    }
  }

  // 要求“常通”的插座：任意开关组合下都必须保持有电
  for (const sid of options.socketsAlwaysOn || []) {
    for (const row of rows) {
      if (!row.sockets[sid]?.powered) {
        perfectControl = false;
        break;
      }
    }
  }

  const anyLit = rows.some((r) => lamps.some((l) => r.lamps[l.id]));

  return {
    columns,
    switches: switches.map((s) => ({ id: s.id, label: s.label || s.id, type: s.type, bits: getSwitchBitCount(s) })),
    lamps: lamps.map((l) => ({ id: l.id, label: l.label || l.id })),
    lampIds: lamps.map((l) => l.id),
    sockets: sockets.map((s, i) => ({ id: s.id, label: s.label || `插座${i + 1}` })),
    rows,
    perfectControl: perfectControl && anyLit,
    anyLit,
    mode: options.mode || 'multiway',
  };
}
