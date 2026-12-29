import { COLORS, termId } from './circuit.js';

let wireSeq = 1;
export function makeWire(fromComp, fromKey, toComp, toKey, color, note = '') {
  return {
    id: `w${wireSeq++}`,
    from: termId(fromComp, fromKey),
    to: termId(toComp, toKey),
    color,
    note,
  };
}

const svgDefs = `
  <defs>
    <style>
      .wireL { stroke: #e53935; stroke-width: 3; fill: none; }
      .wireN { stroke: #1e88e5; stroke-width: 3; fill: none; }
      .wirePE { stroke: #7cb342; stroke-width: 3; fill: none; }
      .wireC { stroke: #f9a825; stroke-width: 3; fill: none; }
      .sym { stroke: #263238; stroke-width: 2.5; fill: none; stroke-linecap: round; }
      .lbl { font: 600 13px system-ui, sans-serif; fill: #263238; }
      .small { font: 12px system-ui, sans-serif; fill: #546e7a; }
      .dot { fill: #263238; }
    </style>
  </defs>`;

function lampSymbol(cx, cy, label = 'EL 灯') {
  return `<circle cx="${cx}" cy="${cy}" r="20" fill="#fffde7" class="sym"/>
    <line x1="${cx - 14}" y1="${cy - 14}" x2="${cx + 14}" y2="${cy + 14}" class="sym"/>
    <line x1="${cx - 14}" y1="${cy + 14}" x2="${cx + 14}" y2="${cy - 14}" class="sym"/>
    <text x="${cx}" y="${cy + 42}" text-anchor="middle" class="lbl">${label}</text>`;
}

function spstSymbol(x1, x2, y, closed = true, label = 'SA') {
  const xm = (x1 + x2) / 2;
  const endY = closed ? y : y - 30;
  return `<line x1="${x1}" y1="${y}" x2="${xm - 10}" y2="${y}" class="sym"/>
    <circle cx="${xm - 10}" cy="${y}" r="3.5" class="dot"/>
    <line x1="${xm - 10}" y1="${y}" x2="${xm + 14}" y2="${endY}" class="sym"/>
    <circle cx="${xm + 20}" cy="${y}" r="3.5" class="dot"/>
    <line x1="${xm + 20}" y1="${y}" x2="${x2}" y2="${y}" class="sym"/>
    <text x="${xm}" y="${y - 36}" text-anchor="middle" class="lbl">${label}</text>`;
}

function spdtSymbol(xc, xt, y, toUpper = true, label = 'SA1') {
  const yu = y - 28;
  const yd = y + 28;
  const ty = toUpper ? yu : yd;
  return `<line x1="${xc - 40}" y1="${y}" x2="${xc}" y2="${y}" class="wireC"/>
    <circle cx="${xc}" cy="${y}" r="4" class="dot"/>
    <line x1="${xc}" y1="${y}" x2="${xt - 8}" y2="${ty}" class="sym"/>
    <circle cx="${xt}" cy="${yu}" r="4" class="dot"/>
    <circle cx="${xt}" cy="${yd}" r="4" class="dot"/>
    <text x="${xt + 12}" y="${yu + 4}" class="small">1</text>
    <text x="${xt + 12}" y="${yd + 4}" class="small">2</text>
    <text x="${xc - 8}" y="${y + 22}" class="small">L</text>
    <text x="${xc + 12}" y="${y - 42}" text-anchor="middle" class="lbl">${label}</text>`;
}

function sourceLabels(xL, xN, yL, yN) {
  return `<circle cx="${xL}" cy="${yL}" r="5" fill="#e53935"/><text x="${xL + 12}" y="${yL - 10}" text-anchor="start" class="lbl" fill="#e53935">L 火线</text>
  <circle cx="${xN}" cy="${yN}" r="5" fill="#1e88e5"/><text x="${xN + 12}" y="${yN + 18}" text-anchor="start" class="lbl" fill="#1e88e5">N 零线</text>`;
}

export const SCENARIOS = [
  {
    id: 'single',
    title: '一灯单控',
    subtitle: '一个开关控制一盏灯',
    badge: '入门',
    principle: '火线（L）先进入单控开关的 L 端，经开关触点从 L1 端输出控制线到灯泡火线端；零线（N）直接接入灯泡零线端。开关断开火线回路，灯灭；闭合火线回路，灯亮。',
    keyPoints: [
      '核心铁律：开关必须接在火线（L）上，绝不能只断零线。',
      '导线颜色规范：火线用红色，零线用蓝色，灯控回路线常用黄色。',
      '本仿真中灯泡 L 端为中心触点端，N 端为螺纹壳端。',
    ],
    wiringTable: [
      ['电源 L（火线）', '开关 L（公共进线端）', '红色', '火线送入开关'],
      ['开关 L1（出线端）', '灯泡 L（灯头中心端）', '黄色', '控制线到灯'],
      ['电源 N（零线）', '灯泡 N（螺纹端）', '蓝色', '零线回电源'],
    ],
    components: [
      { id: 'power', type: 'power', x: 140, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 's1', type: 'switch1', x: 540, y: 280, label: 'S1 单控开关', state: 1 },
      { id: 'lamp', type: 'lamp', x: 950, y: 280, label: 'EL 灯泡' },
    ],
    preset: [
      { from: 'power:L', to: 's1:L', color: COLORS.L, colorName: '红色火线', desc: '电源 L → 开关 L', why: '火线先接入开关的公共进线端 L，开关负责切断火线。' },
      { from: 's1:L1', to: 'lamp:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: '开关 L1 → 灯泡 L', why: '开关出线端 L1 输出受控火线（控制线），接到灯泡中心触点 L。' },
      { from: 'power:N', to: 'lamp:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 灯泡 N', why: '零线不经过开关，直接连到灯泡螺纹端 N，形成完整回路。' },
    ],
    tutorialTips: [
      '提示：点击导线末端端子或直接在两个端子之间拖拽都可以连线。连错可点击导线后按 Delete 删除。',
    ],
    schematicSvg: `<svg viewBox="0 0 720 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一灯单控原理图">
      ${svgDefs}
      ${sourceLabels(60, 60, 60, 240)}
      <path d="M60 60 H250" class="wireL"/>
      ${spstSymbol(250, 390, 60, false, 'SA (单控)')}
      <path d="M390 60 H600 V150" class="wireC"/>
      ${lampSymbol(600, 170, 'EL 灯泡')}
      <path d="M600 190 V240 H60" class="wireN"/>
      <text x="500" y="48" text-anchor="middle" class="small">控制线（黄）</text>
    </svg>`,
  },

  {
    id: 'double',
    title: '一灯双控',
    subtitle: '两个开关异地控制同一盏灯（楼梯/卧室常用）',
    badge: '进阶',
    principle: '使用两个单刀双掷开关（SPDT，双控开关）。电源火线接 K1 的公共端 L；K1 的两个触点 L1、L2 分别用两根“联络线（双联线）”连到 K2 的 L1、L2；K2 的公共端 L 接灯泡 L 端；零线直接接灯泡 N。任意拨动 K1 或 K2 都会改变电流通路通断状态，从而翻转灯的亮灭。',
    keyPoints: [
      '认准公共端 L（部分品牌标 COM）：火线进 K1 的 L，灯线出 K2 的 L。',
      '两根联络线连接两个开关的 L1↔L1、L2↔L2（交叉接 L1↔L2 也能实现双控，只是初始亮灭逻辑相反）。',
      '典型场景：楼梯上下双控、卧室门口与床头双控。',
    ],
    wiringTable: [
      ['电源 L（火线）', 'K1 公共端 L', '红色', '火线进第一个双控'],
      ['K1 的 L1', 'K2 的 L1', '黄色', '联络线 1'],
      ['K1 的 L2', 'K2 的 L2', '绿色', '联络线 2'],
      ['K2 公共端 L', '灯泡 L', '黄色', '受控火线到灯'],
      ['电源 N（零线）', '灯泡 N', '蓝色', '零线直接回电源'],
    ],
    components: [
      { id: 'power', type: 'power', x: 120, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 'k1', type: 'switch2', x: 390, y: 280, label: 'K1 双控开关', state: 0 },
      { id: 'k2', type: 'switch2', x: 730, y: 280, label: 'K2 双控开关', state: 0 },
      { id: 'lamp', type: 'lamp', x: 1010, y: 280, label: 'EL 灯泡' },
    ],
    preset: [
      { from: 'power:L', to: 'k1:L', color: COLORS.L, colorName: '红色火线', desc: '电源 L → K1 的 L', why: '火线进入第一个双控开关的公共端 L（切勿接到 L1/L2 触点上）。' },
      { from: 'k1:L1', to: 'k2:L1', color: COLORS.TRAVEL1, colorName: '黄色联络线', desc: 'K1 的 L1 → K2 的 L1', why: '联络线 1：把 K1 的第一路触点连到 K2 的第一路触点。' },
      { from: 'k1:L2', to: 'k2:L2', color: COLORS.TRAVEL2, colorName: '绿色联络线', desc: 'K1 的 L2 → K2 的 L2', why: '联络线 2：两根联络线不可短接，分别走两条独立通路。' },
      { from: 'k2:L', to: 'lamp:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: 'K2 的 L → 灯泡 L', why: '从 K2 公共端 L 引出受控火线到灯泡 L 端。' },
      { from: 'power:N', to: 'lamp:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 灯泡 N', why: '零线直接接灯泡 N 端。' },
    ],
    tutorialTips: [
      '完成后可在“真值表验证”中查看 K1/K2 四种组合，并随意点击 K1 或 K2 验证异地开关效果。',
    ],
    schematicSvg: `<svg viewBox="0 0 780 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一灯双控原理图">
      ${svgDefs}
      ${sourceLabels(60, 60, 60, 255)}
      <path d="M60 60 H150" class="wireL"/>
      <!-- K1 SPDT -->
      <circle cx="150" cy="60" r="4" class="dot"/>
      <circle cx="250" cy="32" r="4" class="dot"/>
      <circle cx="250" cy="88" r="4" class="dot"/>
      <line x1="150" y1="60" x2="240" y2="32" class="sym"/>
      <text x="200" y="10" text-anchor="middle" class="lbl">K1 双控 (L/L1/L2)</text>
      <!-- 联络线 -->
      <path d="M250 32 H470" class="wireC"/>
      <path d="M250 88 H470" stroke="#43a047" stroke-width="3" fill="none"/>
      <text x="360" y="24" text-anchor="middle" class="small">联络线 1</text>
      <text x="360" y="110" text-anchor="middle" class="small">联络线 2</text>
      <!-- K2 SPDT (公共端在右) -->
      <circle cx="470" cy="32" r="4" class="dot"/>
      <circle cx="470" cy="88" r="4" class="dot"/>
      <circle cx="570" cy="60" r="4" class="dot"/>
      <line x1="570" y1="60" x2="480" y2="32" class="sym"/>
      <text x="522" y="10" text-anchor="middle" class="lbl">K2 双控 (公共端 L 在右)</text>
      <path d="M570 60 H680 V145" class="wireC"/>
      ${lampSymbol(680, 165, 'EL 灯泡')}
      <path d="M680 185 V255 H60" class="wireN"/>
    </svg>`,
  },

  {
    id: 'triple',
    title: '一灯三控',
    subtitle: '三个开关控制一盏灯（双控 + 中途多控开关）',
    badge: '高级',
    principle: '在两个双控开关（K1、K2）之间串联一个“多控开关 / 中途开关”（DPDT 双刀双掷）。中途开关有两种内部状态：直通（L1→L11、L2→L21）与交叉（L1→L21、L2→L11）。按动中途开关会交换两根联络线的走向，等价于再次改变电路通断状态，因此三个开关中任意一个动作都能翻转灯的状态。',
    keyPoints: [
      '中途开关接线口诀：K1 的 L1/L2 接中途开关一侧的 L1/L2；另一侧 L11/L21 接 K2 的 L1/L2（同侧对应，不必交叉外部线，交叉功能由中途开关内部完成）。',
      '中途开关常用于三地控制：如长走廊三处、客厅与两个卧室门口。',
      '若需四控、五控，只需在链路中继续增加中途开关。',
    ],
    wiringTable: [
      ['电源 L（火线）', 'K1 公共端 L', '红色', '火线进首端双控'],
      ['K1 的 L1 / L2', '中途开关 L1 / L2', '黄 / 绿', '第一组双联络线'],
      ['中途开关 L11 / L21', 'K2 的 L1 / L2', '黄 / 绿', '第二组双联络线'],
      ['K2 公共端 L', '灯泡 L', '黄色', '受控火线到灯'],
      ['电源 N（零线）', '灯泡 N', '蓝色', '零线直接回电源'],
    ],
    components: [
      { id: 'power', type: 'power', x: 95, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 'k1', type: 'switch2', x: 320, y: 280, label: 'K1 双控', state: 0 },
      { id: 'k3', type: 'switchMulti', x: 575, y: 280, label: 'K3 中途开关', state: 0 },
      { id: 'k2', type: 'switch2', x: 825, y: 280, label: 'K2 双控', state: 0 },
      { id: 'lamp', type: 'lamp', x: 1040, y: 280, label: 'EL 灯泡' },
    ],
    preset: [
      { from: 'power:L', to: 'k1:L', color: COLORS.L, colorName: '红色火线', desc: '电源 L → K1 的 L', why: '火线接首端双控开关公共端 L。' },
      { from: 'k1:L1', to: 'k3:L1', color: COLORS.TRAVEL1, colorName: '黄色联络线', desc: 'K1 的 L1 → 中途开关 L1', why: '第一路联络线接中途开关左侧 L1。' },
      { from: 'k1:L2', to: 'k3:L2', color: COLORS.TRAVEL2, colorName: '绿色联络线', desc: 'K1 的 L2 → 中途开关 L2', why: '第二路联络线接中途开关左侧 L2。' },
      { from: 'k3:L11', to: 'k2:L1', color: COLORS.TRAVEL1, colorName: '黄色联络线', desc: '中途开关 L11 → K2 的 L1', why: '中途开关右侧 L11 接末端双控开关 K2 的 L1。' },
      { from: 'k3:L21', to: 'k2:L2', color: COLORS.TRAVEL2, colorName: '绿色联络线', desc: '中途开关 L21 → K2 的 L2', why: '中途开关右侧 L21 接 K2 的 L2，外部线保持平行不交叉。' },
      { from: 'k2:L', to: 'lamp:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: 'K2 的 L → 灯泡 L', why: '末端公共端 L 输出控制线到灯泡 L。' },
      { from: 'power:N', to: 'lamp:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 灯泡 N', why: '零线直接接灯泡 N 端。' },
    ],
    tutorialTips: [
      '连线完成后建议点击 K1、K3（中途开关）、K2 各几次，观察“8 组真值表”中当前行自动高亮。',
    ],
    schematicSvg: `<svg viewBox="0 0 880 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一灯三控原理图">
      ${svgDefs}
      ${sourceLabels(45, 45, 60, 270)}
      <path d="M45 60 H110" class="wireL"/>
      <circle cx="110" cy="60" r="4" class="dot"/>
      <circle cx="210" cy="32" r="4" class="dot"/>
      <circle cx="210" cy="88" r="4" class="dot"/>
      <line x1="110" y1="60" x2="200" y2="32" class="sym"/>
      <text x="160" y="10" text-anchor="middle" class="lbl">K1 双控</text>
      <path d="M210 32 H290 M210 88 H290" class="wireC"/>
      <circle cx="290" cy="32" r="4" class="dot"/><circle cx="290" cy="88" r="4" class="dot"/>
      <circle cx="410" cy="32" r="4" class="dot"/><circle cx="410" cy="88" r="4" class="dot"/>
      <line x1="290" y1="32" x2="404" y2="32" class="sym"/>
      <line x1="290" y1="88" x2="404" y2="88" class="sym"/>
      <line x1="290" y1="32" x2="404" y2="88" stroke="#90a4ae" stroke-width="2" stroke-dasharray="5 4"/>
      <line x1="290" y1="88" x2="404" y2="32" stroke="#90a4ae" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="350" y="10" text-anchor="middle" class="lbl">K3 中途开关（多控 DPDT）</text>
      <text x="350" y="126" text-anchor="middle" class="small">实线=直通位 / 虚线=交叉位</text>
      <path d="M410 32 H490 M410 88 H490" class="wireC"/>
      <circle cx="490" cy="32" r="4" class="dot"/>
      <circle cx="490" cy="88" r="4" class="dot"/>
      <circle cx="590" cy="60" r="4" class="dot"/>
      <line x1="590" y1="60" x2="500" y2="32" class="sym"/>
      <text x="540" y="10" text-anchor="middle" class="lbl">K2 双控</text>
      <path d="M590 60 H750 V155" class="wireC"/>
      ${lampSymbol(750, 175, 'EL 灯泡')}
      <path d="M750 195 V270 H45" class="wireN"/>
    </svg>`,
  },

  {
    id: 'fourWay',
    title: '一灯四控',
    subtitle: '四个开关控制一盏灯（双控 + 两个中途开关，16 态逻辑）',
    badge: '拓展',
    principle: '首端 K1 与末端 K2 各使用一个双控开关，中间串联两个中途（多控）开关 K3、K4。每个中途开关都有“直通”和“交叉”两种内部通路；任意拨动四个开关中的任何一个，都会改变两根联络线的通断组合，从而翻转灯的状态。4 个开关共有 2⁴ = 16 种状态，其中 8 种灯亮、8 种灯灭。',
    keyPoints: [
      '中途开关之间口诀：前一个的 L11/L21 接后一个的 L1/L2，两组联络线始终一一对应。',
      '两个中途开关外部都不需要交叉，交叉功能由开关内部完成；外部交叉只会让逻辑相位反转。',
      'n 控 = 2 个双控开关 + (n − 2) 个中途开关。四控常用于复式楼层、长走廊或大客厅四地控制。',
    ],
    wiringTable: [
      ['电源 L（火线）', 'K1 公共端 L', '红色', '火线进首端双控'],
      ['K1 的 L1 / L2', 'K3 的 L1 / L2', '黄 / 绿', '第一组双联络线'],
      ['K3 的 L11 / L21', 'K4 的 L1 / L2', '黄 / 绿', '中途开关之间一一对应'],
      ['K4 的 L11 / L21', 'K2 的 L1 / L2', '黄 / 绿', '末端双联络线'],
      ['K2 公共端 L', '灯泡 L', '黄色', '受控火线到灯'],
      ['电源 N（零线）', '灯泡 N', '蓝色', '零线直接回电源'],
    ],
    components: [
      { id: 'power', type: 'power', x: 62, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 'k1', type: 'switch2', x: 245, y: 280, label: 'K1 双控', state: 0 },
      { id: 'k3', type: 'switchMulti', x: 440, y: 280, label: 'K3 中途', state: 0 },
      { id: 'k4', type: 'switchMulti', x: 630, y: 280, label: 'K4 中途', state: 0 },
      { id: 'k2', type: 'switch2', x: 820, y: 280, label: 'K2 双控', state: 0 },
      { id: 'lamp', type: 'lamp', x: 1005, y: 280, label: 'EL 灯泡' },
    ],
    preset: [
      { from: 'power:L', to: 'k1:L', color: COLORS.L, colorName: '红色火线', desc: '电源 L → K1 的 L', why: '火线接首端双控开关的公共端 L。' },
      { from: 'k1:L1', to: 'k3:L1', color: COLORS.TRAVEL1, colorName: '黄色联络线', desc: 'K1 的 L1 → K3 的 L1', why: '第一路联络线接第一个中途开关左侧 L1。' },
      { from: 'k1:L2', to: 'k3:L2', color: COLORS.TRAVEL2, colorName: '绿色联络线', desc: 'K1 的 L2 → K3 的 L2', why: '第二路联络线接第一个中途开关左侧 L2，与上路保持独立。' },
      { from: 'k3:L11', to: 'k4:L1', color: COLORS.TRAVEL1, colorName: '黄色联络线', desc: 'K3 的 L11 → K4 的 L1', why: '第一个中途开关右侧 L11 接第二个中途开关左侧 L1，一一对应。' },
      { from: 'k3:L21', to: 'k4:L2', color: COLORS.TRAVEL2, colorName: '绿色联络线', desc: 'K3 的 L21 → K4 的 L2', why: 'K3 的 L21 接 K4 的 L2，外部不交叉，交叉由开关内部完成。' },
      { from: 'k4:L11', to: 'k2:L1', color: COLORS.TRAVEL1, colorName: '黄色联络线', desc: 'K4 的 L11 → K2 的 L1', why: '第二个中途开关右侧 L11 接末端双控 K2 的 L1。' },
      { from: 'k4:L21', to: 'k2:L2', color: COLORS.TRAVEL2, colorName: '绿色联络线', desc: 'K4 的 L21 → K2 的 L2', why: 'K4 的 L21 接 K2 的 L2，完成四控链路。' },
      { from: 'k2:L', to: 'lamp:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: 'K2 的 L → 灯泡 L', why: '末端公共端 L 输出受控火线到灯泡 L 端。' },
      { from: 'power:N', to: 'lamp:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 灯泡 N', why: '零线直接接灯泡 N 端，不经过任何开关。' },
    ],
    tutorialTips: [
      '完成后在 16 组真值表中逐行验证：拨动 K1、K3、K4、K2 中任意一个，灯的状态都应翻转。',
    ],
    logic: {
      mode: 'multiway',
      passText: '✓ 四控逻辑正确（16 种组合中任意开关都能翻转灯态）',
      failText: '✗ 四控逻辑异常（存在无法翻转灯态的组合，请检查中途开关间联络线）',
    },
    schematicSvg: `<svg viewBox="0 0 960 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一灯四控原理图">
      ${svgDefs}
      ${sourceLabels(58, 58, 60, 275)}
      <path d="M58 60 H100" class="wireL"/>
      <circle cx="100" cy="60" r="4" class="dot"/>
      <circle cx="190" cy="32" r="4" class="dot"/><circle cx="190" cy="88" r="4" class="dot"/>
      <line x1="100" y1="60" x2="182" y2="34" class="sym"/>
      <text x="145" y="10" text-anchor="middle" class="lbl">K1 双控</text>
      <path d="M190 32 H270 M190 88 H270" class="wireC"/>
      <path d="M190 88 H270" stroke="#43a047" stroke-width="3" fill="none"/>
      <circle cx="270" cy="32" r="4" class="dot"/><circle cx="270" cy="88" r="4" class="dot"/>
      <circle cx="370" cy="32" r="4" class="dot"/><circle cx="370" cy="88" r="4" class="dot"/>
      <line x1="270" y1="32" x2="364" y2="32" class="sym"/>
      <line x1="270" y1="88" x2="364" y2="88" class="sym"/>
      <line x1="270" y1="32" x2="364" y2="88" stroke="#90a4ae" stroke-width="2" stroke-dasharray="5 4"/>
      <line x1="270" y1="88" x2="364" y2="32" stroke="#90a4ae" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="320" y="10" text-anchor="middle" class="lbl">K3 中途开关</text>
      <text x="320" y="122" text-anchor="middle" class="small">实线直通 / 虚线交叉</text>
      <path d="M370 32 H450 M370 88 H450" class="wireC"/>
      <path d="M370 88 H450" stroke="#43a047" stroke-width="3" fill="none"/>
      <circle cx="450" cy="32" r="4" class="dot"/><circle cx="450" cy="88" r="4" class="dot"/>
      <circle cx="550" cy="32" r="4" class="dot"/><circle cx="550" cy="88" r="4" class="dot"/>
      <line x1="450" y1="32" x2="544" y2="32" class="sym"/>
      <line x1="450" y1="88" x2="544" y2="88" class="sym"/>
      <line x1="450" y1="32" x2="544" y2="88" stroke="#90a4ae" stroke-width="2" stroke-dasharray="5 4"/>
      <line x1="450" y1="88" x2="544" y2="32" stroke="#90a4ae" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="500" y="10" text-anchor="middle" class="lbl">K4 中途开关</text>
      <text x="500" y="122" text-anchor="middle" class="small">实线直通 / 虚线交叉</text>
      <path d="M550 32 H630 M550 88 H630" class="wireC"/>
      <path d="M550 88 H630" stroke="#43a047" stroke-width="3" fill="none"/>
      <circle cx="630" cy="32" r="4" class="dot"/><circle cx="630" cy="88" r="4" class="dot"/>
      <circle cx="730" cy="60" r="4" class="dot"/>
      <line x1="730" y1="60" x2="638" y2="34" class="sym"/>
      <text x="680" y="10" text-anchor="middle" class="lbl">K2 双控</text>
      <path d="M730 60 H850 V155" class="wireC"/>
      ${lampSymbol(850, 175, 'EL 灯泡')}
      <path d="M850 195 V275 H58" class="wireN"/>
      <text x="850" y="315" text-anchor="middle" class="small">四个开关任意拨动一个，灯态即翻转</text>
    </svg>`,
  },

  {
    id: 'dualGang',
    title: '两开单控（双联）',
    subtitle: '同一个 86 面板上的两个开关，分别控制两盏灯',
    badge: '常用',
    principle: '双联单控开关（二开单控）把两个独立的单刀单掷开关装在同一个 86 面板里，背面有 L1/L11（第一组）与 L2/L12（第二组）四个端子。火线同时送入两个公共端 L1、L2（可用短并线跨接），两路出线 L11、L12 分别接到两盏灯的 L 端，两盏灯的 N 端各自回到零线。两路彼此独立，可分别开关、互不影响。',
    keyPoints: [
      '公共端识别：二开单控通常标 L1/L11、L2/L12（部分品牌标 L、L1、L2、L3）；公共端进火线，出线端接灯。',
      '两盏灯的零线都直接回电源 N，不经过开关；火线可在面板内用短并线从 L1 跨接到 L2。',
      '若两路灯误接到同一个出线端，会出现“开一盏带亮另一盏”或某一路永远不亮。',
      '典型场景：客厅主灯 + 灯带、卫生间照明 + 排气扇、卧室主灯 + 床头灯。',
    ],
    wiringTable: [
      ['电源 L（火线）', 'S1 的 L1（第一组公共端）', '红色', '火线进第一组公共端'],
      ['S1 的 L1', 'S1 的 L2（第二组公共端）', '红色', '面板内短并线，给第二组供火'],
      ['S1 的 L11（第一组出线）', 'EL1 灯1 的 L', '黄色', '第一路控制线到灯1'],
      ['电源 N（零线）', 'EL1 灯1 的 N', '蓝色', '灯1 零线回电源'],
      ['S1 的 L12（第二组出线）', 'EL2 灯2 的 L', '黄色', '第二路控制线到灯2'],
      ['电源 N（零线）', 'EL2 灯2 的 N', '蓝色', '灯2 零线回电源'],
    ],
    components: [
      { id: 'power', type: 'power', x: 105, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 's1', type: 'switchDual', x: 420, y: 280, label: 'S1 双联', state: 3 },
      { id: 'lamp1', type: 'lamp', x: 720, y: 280, label: 'EL1 灯1' },
      { id: 'lamp2', type: 'lamp', x: 960, y: 280, label: 'EL2 灯2' },
    ],
    preset: [
      { from: 'power:L', to: 's1:L1', color: COLORS.L, colorName: '红色火线', desc: '电源 L → S1 的 L1', why: '火线先进入双联开关第一组的公共端 L1。' },
      { from: 's1:L1', to: 's1:L2', color: COLORS.L, colorName: '红色短并线', desc: 'S1 的 L1 → S1 的 L2', why: '用一根短并线把火线从 L1 跨接到第二组公共端 L2，两组开关就都有火线了。' },
      { from: 's1:L11', to: 'lamp1:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: 'S1 的 L11 → EL1 灯1 的 L', why: '第一组出线端 L11 输出受控火线到灯1 的 L 端。' },
      { from: 'power:N', to: 'lamp1:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → EL1 灯1 的 N', why: '灯1 的零线直接回电源 N，不经过开关。' },
      { from: 's1:L12', to: 'lamp2:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: 'S1 的 L12 → EL2 灯2 的 L', why: '第二组出线端 L12 输出受控火线到灯2 的 L 端。' },
      { from: 'power:N', to: 'lamp2:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → EL2 灯2 的 N', why: '灯2 的零线同样直接回电源 N，两路灯在零线侧共地。' },
    ],
    tutorialTips: [
      '完成后分别点击面板左、右两个翘板：左键只应控制灯1，右键只应控制灯2；真值表 4 行中每盏灯各有 2 行点亮。',
    ],
    logic: {
      mode: 'independent',
      lampControls: { lamp1: ['s1:0'], lamp2: ['s1:1'] },
      passText: '✓ 双联逻辑正确：两盏灯独立受控、互不影响',
      failText: '✗ 双联逻辑异常：两路灯未实现独立控制（检查公共端并线与出线端）',
      note: '说明：蓝色高亮行为当前翘板组合。左键控制 EL1 灯1，右键控制 EL2 灯2，互不干扰。',
    },
    schematicSvg: `<svg viewBox="0 0 780 370" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="两开单控原理图">
      ${svgDefs}
      ${sourceLabels(48, 48, 55, 340)}
      <rect x="120" y="4" width="330" height="186" rx="12" fill="#f8fafc" stroke="#90a4ae" stroke-width="1.6" stroke-dasharray="6 5"/>
      <text x="285" y="23" text-anchor="middle" class="lbl">S1 双联单控（二开单控）</text>
      <path d="M48 55 H165" class="wireL"/>
      <circle cx="105" cy="55" r="4" class="dot"/>
      <path d="M105 55 V140 H165" class="wireL"/>
      ${spstSymbol(165, 330, 68, false, '')}
      <text x="247" y="94" text-anchor="middle" class="small">第一组：L1（公共）→ L11</text>
      ${spstSymbol(165, 330, 140, false, '')}
      <text x="247" y="178" text-anchor="middle" class="small">第二组：L2（公共）→ L12</text>
      <path d="M330 68 H620 V130" class="wireC"/>
      ${lampSymbol(620, 150, 'EL1 灯1')}
      <path d="M330 140 H720 V250" class="wireC"/>
      ${lampSymbol(720, 270, 'EL2 灯2')}
      <path d="M620 170 V340 H48" class="wireN"/>
      <path d="M720 290 V340" class="wireN"/>
      <circle cx="720" cy="340" r="4" class="dot"/>
    </svg>`,
  },

  {
    id: 'switchSocket',
    title: '一开五孔插座',
    subtitle: '开关只控制照明灯，五孔插座从开关前取常火线、始终有电',
    badge: '实用',
    principle: '一开五孔（或一开单控 + 五孔插座组合）常见于床头、厨房台面与卫生间。本场景中开关只控制照明灯：火线进开关 L，L1 出线到灯 L；五孔插座的 L 端必须从开关之前的火线干线并接取电，N 接零线干线，PE 接保护地线。这样无论灯开还是灯关，插座始终有 220V 电，充电器、小家电不受灯开关影响。',
    keyPoints: [
      '插座火线必须取自开关进线侧（常火线），不能接在开关出线 L1 上，否则灯灭时插座也断电。',
      '插座遵循“左零右火上接地”，PE 保护地线不可省略；本仿真会检测极性、接地与常通逻辑。',
      '若需要“开关控制插座”，则应把火线进开关 L，L1 接插座 L，灯另接常火线——两种模式不要混接。',
      '典型位置：床头柜（灯 + 手机充电）、厨房台面（灯 + 小家电）、卫生间镜前灯 + 电动牙刷。',
    ],
    wiringTable: [
      ['电源 L（火线）', 'S1 的 L（灯开关进线）', '红色', '火线进灯开关'],
      ['S1 的 L1（出线）', 'EL 照明灯 的 L', '黄色', '受控火线到灯'],
      ['电源 N（零线）', 'EL 照明灯 的 N', '蓝色', '灯零线回电源'],
      ['电源 L（开关之前）', '五孔插座 L', '红色', '常火线并接到插座 L'],
      ['电源 N（零线）', '五孔插座 N', '蓝色', '零线并接到插座 N'],
      ['电源 PE（地线）', '五孔插座 PE ⏚', '黄绿', '保护地线接插座 PE'],
    ],
    components: [
      { id: 'power', type: 'power', x: 100, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 's1', type: 'switch1', x: 385, y: 280, label: 'S1 灯开关', state: 1 },
      { id: 'c1', type: 'socket', x: 650, y: 280, label: '五孔插座', loadOn: true, leakOn: false },
      { id: 'lamp', type: 'lamp', x: 955, y: 280, label: 'EL 照明灯' },
    ],
    preset: [
      { from: 'power:L', to: 's1:L', color: COLORS.L, colorName: '红色火线', desc: '电源 L → S1 的 L', why: '火线先进入灯开关的公共进线端 L。' },
      { from: 's1:L1', to: 'lamp:L', color: COLORS.CTRL, colorName: '黄色控制线', desc: 'S1 的 L1 → 照明灯 L', why: '开关出线端 L1 输出受控火线，只给照明灯供电。' },
      { from: 'power:N', to: 'lamp:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 照明灯 N', why: '照明灯零线直接回电源 N。' },
      { from: 'power:L', to: 'c1:L', color: COLORS.L, colorName: '红色常火线', desc: '电源 L → 五孔插座 L', why: '关键：插座火线必须从开关之前的火线干线并接，不经过开关，才能保证灯灭时插座仍有电。' },
      { from: 'power:N', to: 'c1:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 五孔插座 N', why: '插座零线并接到电源零线干线，遵循左零右火。' },
      { from: 'power:PE', to: 'c1:PE', color: COLORS.PE, colorName: '黄绿地线', desc: '电源 PE → 五孔插座 PE', why: '保护地线可靠接入插座 ⏚ 端，防止电器漏电时外壳带电。' },
    ],
    tutorialTips: [
      '接线完成后点击 S1 翘板：灯会亮灭变化，但右侧“五孔插座”应始终显示 220V。若灯灭时插座也断电，说明插座误接到了 L1 出线侧。',
    ],
    logic: {
      mode: 'independent',
      lampControls: { lamp: ['s1:0'] },
      socketsAlwaysOn: ['c1'],
      passText: '✓ 接线正确：开关控灯，插座常通 220V',
      failText: '✗ 逻辑异常：灯或插座未按要求工作（检查插座是否误接在开关出线侧）',
      note: '说明：蓝色高亮行为当前开关状态。无论 S1 断开还是闭合，插座一列都应显示“有电 220V”。',
    },
    schematicSvg: `<svg viewBox="0 0 820 370" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一开五孔插座原理图">
      ${svgDefs}
      ${sourceLabels(48, 48, 55, 320)}
      <circle cx="48" cy="348" r="5" fill="#7cb342"/><text x="62" y="364" text-anchor="start" class="lbl" fill="#558b2f">PE 地线</text>
      <path d="M48 55 H160" class="wireL"/>
      ${spstSymbol(160, 330, 55, false, 'SA 灯开关')}
      <path d="M330 55 H730 V95" class="wireC"/>
      ${lampSymbol(730, 115, 'EL 照明灯')}
      <circle cx="100" cy="55" r="4" class="dot"/>
      <path d="M100 55 V195 H530" class="wireL"/>
      <text x="520" y="190" text-anchor="end" class="small" fill="#e53935">L</text>
      <text x="590" y="146" text-anchor="middle" class="small" fill="#e53935">插座 L 取自开关之前的常火线</text>
      <rect x="530" y="160" width="140" height="100" rx="10" fill="#fff" class="sym"/>
      <text x="600" y="186" text-anchor="middle" class="lbl">五孔插座</text>
      <text x="600" y="207" text-anchor="middle" class="small">常通 220V</text>
      <text x="600" y="228" text-anchor="middle" class="small">左零 · 右火 · 上接地</text>
      <path d="M730 135 V320" class="wireN"/>
      <path d="M48 320 H730" class="wireN"/>
      <circle cx="610" cy="320" r="4" class="dot"/>
      <path d="M610 320 V260" class="wireN"/>
      <path d="M48 348 H640 V260" class="wirePE"/>
      <circle cx="640" cy="348" r="4" class="dot"/>
      <text x="742" y="324" text-anchor="start" class="small" fill="#1e88e5">N 零线</text>
      <text x="742" y="352" text-anchor="start" class="small" fill="#558b2f">PE 地线</text>
    </svg>`,
  },

  {
    id: 'sockets',
    title: '一条线三个插座',
    subtitle: '同一回路线并联三个五孔插座（含接地保护）',
    badge: '实用',
    principle: '家庭插座必须并联：所有插座的 L 端并接到同一根火线干线，N 端并接到同一根零线干线，PE（⏚）端并接到保护地线。并联保证每个插座独立获得 220V 电压，且拔插或用电器开关互不影响；若错误串联，三个插座会分压导致无法正常工作。',
    keyPoints: [
      '接线规范：左零（N，蓝线）右火（L，红线）上接地（PE，黄绿线）。',
      '每个插座都必须可靠连接 PE 地线，本仿真会检测未接地插座并报警。',
      '切换插座上的“负载开关”（模拟插接电器），可观察独立工作互不影响；火线与零线误接一起会触发断路器跳闸！',
    ],
    wiringTable: [
      ['电源 L / 插座1 L / 插座2 L', '依次并接 L 端', '红色', '火线干线并联'],
      ['电源 N / 插座1 N / 插座2 N', '依次并接 N 端', '蓝色', '零线干线并联'],
      ['电源 PE / 插座1 PE / 插座2 PE', '依次并接 PE 端', '黄绿', '地线干线并联'],
      ['插座2 L/N/PE', '插座3 L/N/PE', '红/蓝/黄绿', '并联到第三个插座'],
    ],
    components: [
      { id: 'power', type: 'power', x: 115, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 'c1', type: 'socket', x: 405, y: 280, label: '插座 1', loadOn: true },
      { id: 'c2', type: 'socket', x: 690, y: 280, label: '插座 2', loadOn: true },
      { id: 'c3', type: 'socket', x: 975, y: 280, label: '插座 3', loadOn: true },
    ],
    preset: [
      { from: 'power:L', to: 'c1:L', color: COLORS.L, colorName: '红色火线', desc: '电源 L → 插座1 L', why: '火线干线先接到插座 1 的 L 接线端。' },
      { from: 'c1:L', to: 'c2:L', color: COLORS.L, colorName: '红色火线', desc: '插座1 L → 插座2 L', why: '并联：从插座 1 的 L 端并接引出火线到插座 2 的 L 端（也可使用分线端子）。' },
      { from: 'c2:L', to: 'c3:L', color: COLORS.L, colorName: '红色火线', desc: '插座2 L → 插座3 L', why: '火线干线继续并接到插座 3 的 L 端。' },
      { from: 'power:N', to: 'c1:N', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 插座1 N', why: '零线接插座 1 的 N 端。' },
      { from: 'c1:N', to: 'c2:N', color: COLORS.N, colorName: '蓝色零线', desc: '插座1 N → 插座2 N', why: '零线并联到插座 2 的 N 端。' },
      { from: 'c2:N', to: 'c3:N', color: COLORS.N, colorName: '蓝色零线', desc: '插座2 N → 插座3 N', why: '零线并联到插座 3 的 N 端。' },
      { from: 'power:PE', to: 'c1:PE', color: COLORS.PE, colorName: '黄绿地线', desc: '电源 PE → 插座1 PE', why: '保护接地（黄绿双色线）接入插座 1 的地线端 ⏚。' },
      { from: 'c1:PE', to: 'c2:PE', color: COLORS.PE, colorName: '黄绿地线', desc: '插座1 PE → 插座2 PE', why: '地线并接到插座 2，保障漏电保护。' },
      { from: 'c2:PE', to: 'c3:PE', color: COLORS.PE, colorName: '黄绿地线', desc: '插座2 PE → 插座3 PE', why: '地线并接到插座 3，三个插座全部完成接地。' },
    ],
    tutorialTips: [
      '试试在接好线后故意把某个插座 L 和 N 之间连一根红线模拟短路 —— 断路器会立即跳闸，灯全灭并提示故障！',
    ],
    socketPanelTitle: '三个插座并联状态检测',
    socketPassText: '✓ 全部插座并联且接地正常',
    socketNote: '提示：点击插座上的“负载开关”模拟插接电器，互不影响。可尝试串联接线观察分压（约 73V）。',
    doneText: '现在点击各插座的“负载开关”模拟插接电器，验证它们互不影响；也可故意短接 L-N 观察断路器跳闸。',
    schematicSvg: `<svg viewBox="0 0 820 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="三插座并联原理图">
      ${svgDefs}
      ${sourceLabels(50, 50, 50, 290)}
      <path d="M50 50 H760" class="wireL"/>
      <path d="M50 290 H760" class="wireN"/>
      <path d="M50 315 H760" class="wirePE"/>
      ${[220, 450, 680].map((x, i) => `
        <path d="M${x} 50 V140" class="wireL"/>
        <path d="M${x + 40} 290 V140" class="wireN"/>
        <path d="M${x + 20} 315 V165" class="wirePE"/>
        <rect x="${x - 22}" y="118" width="84" height="48" rx="8" fill="#fff" class="sym"/>
        <text x="${x + 20}" y="140" text-anchor="middle" class="small">插座${i + 1}</text>
        <text x="${x + 20}" y="155" text-anchor="middle" class="small">L N ⏚</text>
        <circle cx="${x}" cy="50" r="4" class="dot"/>
        <circle cx="${x + 40}" cy="290" r="4" class="dot"/>
        <circle cx="${x + 20}" cy="315" r="4" class="dot"/>
      `).join('')}
      <text x="795" y="54" class="small" text-anchor="end" fill="#e53935">L</text>
      <text x="795" y="294" class="small" text-anchor="end" fill="#1e88e5">N</text>
      <text x="795" y="319" class="small" text-anchor="end" fill="#558b2f">PE</text>
    </svg>`,
  },

  {
    id: 'rcd',
    title: '漏电保护插座回路',
    subtitle: '30mA 漏电保护器 + 两个并联五孔插座，模拟漏电自动跳闸',
    badge: '安全',
    principle: '漏电保护器（RCD/RCBO，额定剩余动作电流 30mA）串联在插座回路的火线与零线上：电源 L→L进、N→N进；L出、N出 接下游插座。正常时流进 L 的电流等于从 N 流回的电流，剩余电流为零。当电器漏电并经 PE 地线分流时，L 与 N 的电流出现差值；一旦剩余电流超过 30mA，漏保在极短时间内跳闸并同时切断 L、N 两路电源，保护人身安全。PE 地线不经过漏保触点，直接可靠接到每个插座的 ⏚ 端。',
    keyPoints: [
      '漏保必须“串”在回路里：进线接 L进/N进，出线接 L出/N出，不能把进出线接反或另接导线旁路。',
      'PE 保护地线不经过漏保，但必须与插座 PE 端可靠连通；否则漏电电流无法形成通路，漏保不会动作，而外壳仍会带 220V 危险电压。',
      '额定 30mA 是人身安全阈值；2P 漏保同时断开 L 和 N 两极，跳闸后下游插座全部失电。',
      '每月按一次漏保上的 T 测试按钮，确认脱扣机构能正常跳闸；跳闸后必须先排除漏电故障再合闸。',
      '本场景点击插座下方“漏电故障”开关模拟电器漏电，观察剩余电流与跳闸过程。',
    ],
    wiringTable: [
      ['电源 L（火线）', '漏保 Q1 的 L进', '红色', '火线进漏保进线端'],
      ['电源 N（零线）', '漏保 Q1 的 N进', '蓝色', '零线进漏保进线端'],
      ['漏保 Q1 的 L出', '插座1 L', '红色', '受保护火线到插座1'],
      ['漏保 Q1 的 N出', '插座1 N', '蓝色', '受保护零线到插座1'],
      ['电源 PE（地线）', '插座1 PE ⏚', '黄绿', '保护地线不经过漏保，直接接插座1'],
      ['插座1 L', '插座2 L', '红色', '火线并联到插座2'],
      ['插座1 N', '插座2 N', '蓝色', '零线并联到插座2'],
      ['插座1 PE', '插座2 PE', '黄绿', '地线并联到插座2'],
    ],
    components: [
      { id: 'power', type: 'power', x: 95, y: 280, label: '220V 电源', breaker: true, tripped: false },
      { id: 'rcd', type: 'rcd', x: 350, y: 280, label: 'Q1 漏电保护器', state: 1, tripped: false, ratingMA: 30 },
      { id: 'c1', type: 'socket', x: 650, y: 280, label: '插座 1', loadOn: true, leakOn: false },
      { id: 'c2', type: 'socket', x: 940, y: 280, label: '插座 2', loadOn: true, leakOn: false },
    ],
    preset: [
      { from: 'power:L', to: 'rcd:Lin', color: COLORS.L, colorName: '红色火线', desc: '电源 L → 漏保 L进', why: '火线接漏电保护器的进线端 L进，漏保才能检测并切断火线电流。' },
      { from: 'power:N', to: 'rcd:Nin', color: COLORS.N, colorName: '蓝色零线', desc: '电源 N → 漏保 N进', why: '零线接漏保进线端 N进，与火线一起穿过漏保的零序电流互感器。' },
      { from: 'rcd:Lout', to: 'c1:L', color: COLORS.L, colorName: '红色火线', desc: '漏保 L出 → 插座1 L', why: '从漏保出线端 L出 引出受保护火线，接到插座 1 的 L 端。' },
      { from: 'rcd:Nout', to: 'c1:N', color: COLORS.N, colorName: '蓝色零线', desc: '漏保 N出 → 插座1 N', why: '从漏保出线端 N出 引出受保护零线，接到插座 1 的 N 端。' },
      { from: 'power:PE', to: 'c1:PE', color: COLORS.PE, colorName: '黄绿地线', desc: '电源 PE → 插座1 PE', why: '保护地线 PE 不经过漏保触点，直接接到插座 1 的 ⏚ 端。' },
      { from: 'c1:L', to: 'c2:L', color: COLORS.L, colorName: '红色火线', desc: '插座1 L → 插座2 L', why: '受保护火线并联到插座 2 的 L 端，两个插座都处于漏保保护范围内。' },
      { from: 'c1:N', to: 'c2:N', color: COLORS.N, colorName: '蓝色零线', desc: '插座1 N → 插座2 N', why: '受保护零线并联到插座 2 的 N 端。' },
      { from: 'c1:PE', to: 'c2:PE', color: COLORS.PE, colorName: '黄绿地线', desc: '插座1 PE → 插座2 PE', why: '地线并联到插座 2，漏电电流才能经 PE 形成通路并被漏保检测到。' },
    ],
    tutorialTips: [
      '接好线后点击插座 1 下方“漏电故障：开”：约 100mA 电流经 PE 入地，超过 30mA 阈值，漏保立即跳闸；关闭故障后点击漏保手柄或“尝试合闸复位”恢复供电。也可按漏保上的 T 按钮测试脱扣。',
    ],
    socketPanelTitle: '漏电保护插座回路状态',
    socketPassText: '✓ 漏保合闸，插座供电与接地正常',
    socketNote: '提示：点击插座下方的“漏电故障”开关模拟电器漏电，观察剩余电流与漏保跳闸；关闭故障后再合闸复位。',
    doneText: '现在点击任一插座下方的“漏电故障”开关，观察剩余电流超过 30mA 后漏保自动跳闸；关闭漏电故障后，点击漏保手柄或“尝试合闸复位”恢复供电。',
    schematicSvg: `<svg viewBox="0 0 900 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="漏电保护插座回路原理图">
      ${svgDefs}
      ${sourceLabels(50, 50, 70, 320)}
      <circle cx="50" cy="345" r="5" fill="#7cb342"/><text x="62" y="363" text-anchor="start" class="lbl" fill="#558b2f">PE 地线</text>
      <path d="M50 70 H170" class="wireL"/>
      <path d="M50 320 V130 H170" class="wireN"/>
      <rect x="170" y="45" width="180" height="125" rx="10" fill="#fff" class="sym"/>
      <text x="260" y="72" text-anchor="middle" class="lbl">漏电保护器 RCBO</text>
      <ellipse cx="260" cy="105" rx="30" ry="15" fill="#fff7ed" stroke="#f59e0b" stroke-width="2"/>
      <text x="260" y="109" text-anchor="middle" class="lbl" fill="#b45309">30mA</text>
      <text x="260" y="145" text-anchor="middle" class="small">L / N 双极同时断开</text>
      <circle cx="170" cy="70" r="4" class="dot"/><circle cx="170" cy="130" r="4" class="dot"/>
      <circle cx="350" cy="70" r="4" class="dot"/><circle cx="350" cy="130" r="4" class="dot"/>
      <text x="158" y="62" text-anchor="end" class="small">L进</text><text x="158" y="150" text-anchor="end" class="small">N进</text>
      <text x="362" y="62" class="small">L出</text><text x="362" y="150" class="small">N出</text>
      <path d="M350 70 H710" class="wireL"/>
      <circle cx="540" cy="70" r="4" class="dot"/><circle cx="680" cy="70" r="4" class="dot"/>
      <path d="M540 70 V150 M680 70 V150" class="wireL"/>
      <path d="M350 130 H400 V300 H760" class="wireN"/>
      <circle cx="580" cy="300" r="4" class="dot"/><circle cx="730" cy="300" r="4" class="dot"/>
      <path d="M580 300 V230 M730 300 V230" class="wireN"/>
      <path d="M50 345 H700" class="wirePE"/>
      <path d="M550 345 V230 M700 345 V230" class="wirePE"/>
      <circle cx="550" cy="345" r="4" class="dot"/><circle cx="700" cy="345" r="4" class="dot"/>
      <rect x="500" y="150" width="100" height="80" rx="10" fill="#fff" class="sym"/>
      <text x="550" y="183" text-anchor="middle" class="lbl">插座1</text>
      <text x="550" y="203" text-anchor="middle" class="small">220V · 正常</text>
      <rect x="650" y="150" width="100" height="80" rx="10" fill="#fff" stroke="#ef5350" stroke-width="2.5"/>
      <text x="700" y="183" text-anchor="middle" class="lbl" fill="#c62828">插座2</text>
      <text x="700" y="203" text-anchor="middle" class="small" fill="#c62828">漏电故障点</text>
      <text x="715" y="78" class="small" fill="#e53935">L</text>
      <text x="765" y="304" class="small" fill="#1e88e5">N</text>
      <text x="706" y="357" class="small" fill="#558b2f">PE</text>
      <text x="790" y="205" class="small" fill="#c62828">L → PE 漏电</text>
      <text x="790" y="223" class="small" fill="#c62828">约 100mA &gt; 30mA</text>
    </svg>`,
  },
];

export function getScenario(id) {
  return SCENARIOS.find((s) => s.id === id) || SCENARIOS[0];
}

/** 生成可直接载入画布的预设标准接线导线 */
export function presetWires(scenario) {
  return scenario.preset.map((p, idx) => ({
    id: `preset-${scenario.id}-${idx}`,
    from: p.from,
    to: p.to,
    color: p.color,
    note: p.desc,
  }));
}
