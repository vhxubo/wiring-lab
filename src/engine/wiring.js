/**
 * 接线难度配置与导线颜色规范（纯模块，可运行于 Node 与浏览器）
 * - DIFFICULTIES：入门 / 标准 / 真实施工 三档难度开关
 * - wireColorAdvice：根据两端端子的电气角色，给出符合 GB 50303 习惯的推荐线色
 * - checkWireColors：真实施工模式的“线色验收”，找出颜色不符合规范的导线
 */
import { COLORS, COMPONENT_DEFS } from './circuit.js';

export const COLOR_FAMILIES = {
  red: { label: '红色', role: '火线 L', colors: ['#e53935'] },
  blue: { label: '蓝色', role: '零线 N', colors: ['#1e88e5'] },
  pe: { label: '黄绿双色', role: '保护地线 PE', colors: ['#8bc34a'] },
  yellow: { label: '黄色', role: '控制线 / 第一联络线', colors: ['#fbc02d', '#fdd835'] },
  green: { label: '绿色', role: '第二联络线', colors: ['#43a047'] },
  white: { label: '白色', role: '备用线', colors: ['#eceff1'] },
};

/** 把任意色值归入规范色系（red/blue/pe/yellow/green/white），未知返回 unknown */
export function colorFamily(color) {
  if (!color) return 'unknown';
  const hex = String(color).toLowerCase();
  for (const [family, def] of Object.entries(COLOR_FAMILIES)) {
    if (def.colors.includes(hex)) return family;
  }
  return 'unknown';
}

/** 线色的中文名称（含用途），用于“已选线色”提示与验收信息 */
export function colorName(color) {
  const def = COLOR_FAMILIES[colorFamily(color)];
  return def ? `${def.label}（${def.role}）` : '未知颜色';
}

/** 端子中文描述：器件名·端子标识，例如 “220V 电源·L” */
export function describeTerminal(components, termId) {
  const [cid, key] = String(termId).split(':');
  const comp = components.find((c) => c.id === cid);
  if (!comp) return String(termId);
  const t = COMPONENT_DEFS[comp.type]?.terminals.find((x) => x.key === key);
  return `${comp.label || comp.id}·${t ? t.label : key}`;
}

const POLE_A_KEYS = new Set(['L1', 'L11']);
const POLE_B_KEYS = new Set(['L2', 'L21', 'L12']);

/**
 * 端子的电气角色：
 *   PE / N / lamp（灯泡 L 端）/ live（电源、插座、漏保的 L 端）
 *   com（开关公共进线端）/ throwA（第一路触点/联络线）/ throwB（第二路触点/联络线）
 */
export function terminalRole(comp, key) {
  if (!comp) return 'other';
  if (comp.type === 'lamp') return key === 'L' ? 'lamp' : 'N';
  if (comp.type === 'power') return key === 'L' ? 'live' : key === 'N' ? 'N' : 'PE';
  if (comp.type === 'rcd') return key.startsWith('L') ? 'live' : 'N';
  if (comp.type === 'socket') return key === 'L' ? 'live' : key === 'N' ? 'N' : 'PE';
  if (comp.type === 'switch1') return key === 'L' ? 'com' : 'throwA';
  if (comp.type === 'switch2') return key === 'L' ? 'com' : key === 'L1' ? 'throwA' : 'throwB';
  if (comp.type === 'switchMulti') return POLE_B_KEYS.has(key) ? 'throwB' : 'throwA';
  if (comp.type === 'switchDual') {
    if (key === 'L1' || key === 'L2') return 'com';
    return POLE_B_KEYS.has(key) ? 'throwB' : 'throwA';
  }
  const t = COMPONENT_DEFS[comp.type]?.terminals.find((x) => x.key === key);
  if (t?.kind === 'PE') return 'PE';
  if (t?.kind === 'N') return 'N';
  return 'other';
}

const ADVICE = {
  red: { family: 'red', color: COLORS.L, label: '红色火线', acceptable: ['red'] },
  blue: { family: 'blue', color: COLORS.N, label: '蓝色零线', acceptable: ['blue'] },
  pe: { family: 'pe', color: COLORS.PE, label: '黄绿双色地线', acceptable: ['pe'] },
  ctrl: { family: 'yellow', color: COLORS.CTRL, label: '黄色控制线', acceptable: ['yellow'] },
  travelA: { family: 'yellow', color: COLORS.TRAVEL1, label: '黄色联络线', acceptable: ['yellow'] },
  travelB: { family: 'green', color: COLORS.TRAVEL2, label: '绿色联络线', acceptable: ['green'] },
  travelCross: { family: 'yellow', color: COLORS.TRAVEL1, label: '黄色或绿色联络线', acceptable: ['yellow', 'green'] },
};

/**
 * 推荐线色：返回 { family, color, label, acceptable }
 * 规则：
 *   1. 任一端为 PE → 黄绿双色地线
 *   2. 任一端为 N → 蓝色零线
 *   3. 灯泡 L 端 ↔ 开关公共端/触点端 → 黄色控制线
 *   4. 触点 ↔ 触点（联络线）：同属第一路 → 黄；同属第二路 → 绿；交叉接法黄/绿均可
 *   5. 其余（火线干线、公共端进线、双联短并线等）→ 红色火线
 */
export function wireColorAdvice(fromId, toId, components) {
  const [ca, ka] = String(fromId).split(':');
  const [cb, kb] = String(toId).split(':');
  const c1 = components.find((c) => c.id === ca);
  const c2 = components.find((c) => c.id === cb);
  if (!c1 || !c2) return ADVICE.red;
  const a = terminalRole(c1, ka);
  const b = terminalRole(c2, kb);
  if (a === 'PE' || b === 'PE') return ADVICE.pe;
  if (a === 'N' || b === 'N') return ADVICE.blue;
  const isThrow = (r) => r === 'throwA' || r === 'throwB';
  const isLampControl = (x, y) => x === 'lamp' && (y === 'com' || isThrow(y));
  if (isLampControl(a, b) || isLampControl(b, a)) return ADVICE.ctrl;
  if (isThrow(a) && isThrow(b)) {
    if (a === 'throwB' && b === 'throwB') return ADVICE.travelB;
    if (a === 'throwA' && b === 'throwA') return ADVICE.travelA;
    return ADVICE.travelCross;
  }
  return ADVICE.red;
}

/**
 * 线色验收：返回不符合规范的导线列表
 * [{ wireId, from, to, expected, actual, message }]
 */
export function checkWireColors(components, wires) {
  const issues = [];
  for (const w of wires) {
    const advice = wireColorAdvice(w.from, w.to, components);
    const family = colorFamily(w.color);
    if (advice.acceptable.includes(family)) continue;
    const actualDef = COLOR_FAMILIES[family];
    issues.push({
      wireId: w.id,
      from: w.from,
      to: w.to,
      expected: advice.label,
      actual: actualDef ? actualDef.label : '未知颜色',
      message: `导线颜色不符合规范：${describeTerminal(components, w.from)} → ${describeTerminal(components, w.to)} 应使用${advice.label}，当前为${actualDef ? `${actualDef.label}（${actualDef.role}）` : '未知颜色'}`,
    });
  }
  return issues;
}

/**
 * 接线难度配置
 * - trunking：是否显示墙面线槽并沿线槽敷设导线
 * - roughIn：是否启用真实施工流程（先走线、后安装开关插座面板）
 * - manualColor：是否必须手动选择导线颜色（关闭智能配色）
 * - colorCodedTerminals：端子标识是否按线色着色（false 时需自行辨认 L/N/PE 标识）
 * - strictColors：是否启用线色规范验收告警
 */
export const DIFFICULTIES = [
  {
    id: 'easy',
    name: '入门',
    tag: '简单',
    icon: '🌱',
    summary: '无遮挡直连 · 智能配色 · 端子彩色提示',
    desc: '不显示线槽，导线以弧形直连，端子按线色高亮并带实时电位提示；按电气规范智能配色，适合第一次接触接线。',
    trunking: false,
    roughIn: false,
    manualColor: false,
    colorCodedTerminals: true,
    strictColors: false,
  },
  {
    id: 'normal',
    name: '标准',
    tag: '标准',
    icon: '🧰',
    summary: '线槽走线 · 原有线色 · 面板已装',
    desc: '显示墙面主线槽与分支槽，导线沿槽敷设并保留原有线色（红/蓝/黄绿/黄/绿）；智能配色，开关插座面板已安装，可直接通电测试。',
    trunking: true,
    roughIn: false,
    manualColor: false,
    colorCodedTerminals: true,
    strictColors: false,
  },
  {
    id: 'real',
    name: '真实施工',
    tag: '困难',
    icon: '🏗️',
    summary: '先走线后装面板 · 手动选色 · 线色验收',
    desc: '真实施工顺序：墙面只有线槽和底盒（预留线头），必须手动选择导线颜色并沿线槽走线，走完线再点击“安装开关插座面板”，最后通电测试；线色不符合规范会被验收告警。',
    trunking: true,
    roughIn: true,
    manualColor: true,
    colorCodedTerminals: false,
    strictColors: true,
  },
];

export const DEFAULT_DIFFICULTY = 'normal';

export function getDifficulty(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);
}
