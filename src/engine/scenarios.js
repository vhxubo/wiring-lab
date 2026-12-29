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
  return `<circle cx="${xL}" cy="${yL}" r="5" fill="#e53935"/><text x="${xL - 14}" y="${yL + 5}" text-anchor="end" class="lbl" fill="#e53935">L 火线</text>
  <circle cx="${xN}" cy="${yN}" r="5" fill="#1e88e5"/><text x="${xN - 14}" y="${yN + 5}" text-anchor="end" class="lbl" fill="#1e88e5">N 零线</text>`;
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
      { id: 'c1', type: 'socket', x: 405, y: 265, label: '插座 1', loadOn: true },
      { id: 'c2', type: 'socket', x: 690, y: 265, label: '插座 2', loadOn: true },
      { id: 'c3', type: 'socket', x: 975, y: 265, label: '插座 3', loadOn: true },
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
