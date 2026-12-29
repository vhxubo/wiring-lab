import { COMPONENT_DEFS, getTerminalPos } from '../src/engine/circuit.js';

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function wirePathD(x1, y1, x2, y2, extraSag = 0) {
  const dx = x2 - x1;
  const dist = Math.hypot(dx, y2 - y1);
  const sag = Math.min(110, Math.max(28, dist * 0.16 + 24)) + extraSag;
  const cx1 = x1 + dx * 0.3;
  const cx2 = x2 - dx * 0.3;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${(y1 + sag).toFixed(1)}, ${cx2.toFixed(1)} ${(y2 + sag).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function termLabelPlacement(comp, t) {
  // 标签放在端子圆点上方偏内侧，带白色描边底衬确保清晰
  return { x: t.dx * 0.92, y: t.dy - 14 };
}

function renderPower(comp, result, interactive) {
  const closed = comp.breaker && !comp.tripped;
  const statusColor = comp.tripped ? '#e53935' : closed ? '#43a047' : '#90a4ae';
  const statusText = comp.tripped ? '已跳闸(点击复位)' : closed ? '合闸供电中' : '已分闸断电';
  const cursor = interactive ? 'cursor:pointer' : '';
  const leverY = closed ? -31 : comp.tripped ? -6 : -10;
  return `
    <g class="comp-body">
      <rect x="-58" y="-82" width="116" height="164" rx="14" fill="#eceff1" stroke="#90a4ae" stroke-width="1.5" filter="url(#cardShadow)"/>
      <text x="0" y="-62" text-anchor="middle" font-size="12" font-weight="700" fill="#37474f">AC 220V 配电箱</text>
      <rect x="-38" y="-50" width="76" height="100" rx="8" fill="#fff" stroke="#b0bec5" stroke-width="1.5"/>
      <g data-action="breaker" data-comp="${comp.id}" style="${cursor}" class="${interactive ? 'action-target' : ''}">
        <rect x="-20" y="-40" width="40" height="62" rx="5" fill="${closed ? '#e3f2fd' : '#fbe9e7'}" stroke="#cfd8dc"/>
        <rect x="-14" y="${leverY}" width="28" height="24" rx="4" fill="${closed ? '#1565c0' : comp.tripped ? '#c62828' : '#546e7a'}"/>
        <text x="0" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="${statusColor}">${closed ? '合闸' : comp.tripped ? '跳闸' : '分闸'}</text>
        <title>点击切换断路器合闸/分闸（短路时会自动跳闸）</title>
      </g>
      <circle cx="-32" cy="68" r="5" fill="${statusColor}"/>
      <text x="6" y="72" text-anchor="middle" font-size="11" fill="#455a64">${statusText}</text>
      <text x="0" y="89" text-anchor="middle" font-size="10" fill="#78909c">点击开关扳手操作</text>
    </g>`;
}

function renderSwitch1(comp, interactive) {
  const on = comp.state === 1;
  const cursor = interactive ? 'cursor:pointer' : '';
  const tipX = on ? 20 : 14;
  const tipY = on ? 0 : -18;
  return `
    <g class="comp-body">
      <rect x="-44" y="-54" width="88" height="108" rx="12" fill="#ffffff" stroke="#90a4ae" stroke-width="1.5" filter="url(#cardShadow)"/>
      <text x="0" y="-40" text-anchor="middle" font-size="11" font-weight="700" fill="#546e7a">单控开关</text>
      <g data-action="toggle" data-comp="${comp.id}" style="${cursor}" class="${interactive ? 'action-target' : ''}">
        <rect x="-32" y="-32" width="64" height="66" rx="8" fill="${on ? '#fff8e1' : '#f5f7fa'}" stroke="${on ? '#ffb300' : '#cfd8dc'}" stroke-width="1.5"/>
        <line x1="-32" y1="0" x2="-18" y2="0" stroke="#78909c" stroke-width="2"/>
        <line x1="18" y1="0" x2="32" y2="0" stroke="#78909c" stroke-width="2"/>
        <circle cx="-18" cy="0" r="3.2" fill="#37474f"/>
        <circle cx="18" cy="0" r="3.2" fill="#37474f"/>
        <line x1="-18" y1="0" x2="${tipX}" y2="${tipY}" stroke="${on ? '#f57c00' : '#37474f'}" stroke-width="4" stroke-linecap="round"/>
        <text x="0" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="${on ? '#ef6c00' : '#78909c'}">${on ? 'ON 闭合' : 'OFF 断开'}</text>
        <title>点击切换开关（当前${on ? '闭合' : '断开'}）</title>
      </g>
    </g>`;
}

function renderSwitch2(comp, interactive) {
  const s1 = comp.state === 1;
  const cursor = interactive ? 'cursor:pointer' : '';
  const armEndY = s1 ? -20 : 20;
  return `
    <g class="comp-body">
      <rect x="-48" y="-58" width="96" height="116" rx="12" fill="#ffffff" stroke="#90a4ae" stroke-width="1.5" filter="url(#cardShadow)"/>
      <text x="0" y="-44" text-anchor="middle" font-size="11" font-weight="700" fill="#546e7a">双控开关 SPDT</text>
      <g data-action="toggle" data-comp="${comp.id}" style="${cursor}" class="${interactive ? 'action-target' : ''}">
        <rect x="-36" y="-36" width="74" height="74" rx="8" fill="${s1 ? '#f3e5f5' : '#e3f2fd'}" opacity="0.55"/>
        <line x1="-48" y1="0" x2="-22" y2="0" stroke="#90a4ae" stroke-width="2"/>
        <line x1="22" y1="-20" x2="48" y2="-34" stroke="#90a4ae" stroke-width="1.6"/>
        <line x1="22" y1="20" x2="48" y2="34" stroke="#90a4ae" stroke-width="1.6"/>
        <circle cx="-22" cy="0" r="4" fill="#37474f"/>
        <circle cx="22" cy="-20" r="3.5" fill="${s1 ? '#9e9e9e' : '#e53935'}"/>
        <circle cx="22" cy="20" r="3.5" fill="${s1 ? '#e53935' : '#9e9e9e'}"/>
        <line x1="-22" y1="0" x2="20" y2="${armEndY}" stroke="#263238" stroke-width="4" stroke-linecap="round"/>
        <text x="-34" y="24" font-size="10" font-weight="700" fill="#1565c0">L</text>
        <text x="28" y="-22" font-size="10" font-weight="700" fill="#455a64">L1</text>
        <text x="28" y="32" font-size="10" font-weight="700" fill="#455a64">L2</text>
        <text x="0" y="50" text-anchor="middle" font-size="11" font-weight="700" fill="#37474f">当前导通 L-${s1 ? 'L2' : 'L1'}</text>
        <title>点击切换双控开关档位（当前接通 L-${s1 ? 'L2' : 'L1'}）</title>
      </g>
    </g>`;
}

function renderSwitchMulti(comp, interactive) {
  const cross = comp.state === 1;
  const cursor = interactive ? 'cursor:pointer' : '';
  const active = (x1, y1, x2, y2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e65100" stroke-width="3.5" stroke-linecap="round"/>`;
  const idle = (x1, y1, x2, y2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b0bec5" stroke-width="2" stroke-dasharray="4 3"/>`;
  return `
    <g class="comp-body">
      <rect x="-52" y="-63" width="104" height="126" rx="12" fill="#ffffff" stroke="#90a4ae" stroke-width="1.5" filter="url(#cardShadow)"/>
      <text x="0" y="-48" text-anchor="middle" font-size="11" font-weight="700" fill="#546e7a">中途开关 DPDT</text>
      <g data-action="toggle" data-comp="${comp.id}" style="${cursor}" class="${interactive ? 'action-target' : ''}">
        <rect x="-40" y="-40" width="80" height="82" rx="8" fill="#fff8e1" opacity="0.5"/>
        ${cross ? idle(-30, -22, 30, -22) + idle(-30, 22, 30, 22) + active(-30, -22, 30, 22) + active(-30, 22, 30, -22)
                : active(-30, -22, 30, -22) + active(-30, 22, 30, 22) + idle(-30, -22, 30, 22) + idle(-30, 22, 30, -22)}
        <circle cx="-30" cy="-22" r="3.5" fill="#37474f"/><circle cx="-30" cy="22" r="3.5" fill="#37474f"/>
        <circle cx="30" cy="-22" r="3.5" fill="#37474f"/><circle cx="30" cy="22" r="3.5" fill="#37474f"/>
        <text x="-30" y="-27" text-anchor="middle" font-size="9" font-weight="700" fill="#546e7a" style="paint-order:stroke;stroke:#fff8e1;stroke-width:3px">L1</text>
        <text x="-30" y="34" text-anchor="middle" font-size="9" font-weight="700" fill="#546e7a" style="paint-order:stroke;stroke:#fff8e1;stroke-width:3px">L2</text>
        <text x="30" y="-27" text-anchor="middle" font-size="9" font-weight="700" fill="#546e7a" style="paint-order:stroke;stroke:#fff8e1;stroke-width:3px">L11</text>
        <text x="30" y="34" text-anchor="middle" font-size="9" font-weight="700" fill="#546e7a" style="paint-order:stroke;stroke:#fff8e1;stroke-width:3px">L21</text>
        <text x="0" y="55" text-anchor="middle" font-size="11" font-weight="800" fill="${cross ? '#7b1fa2' : '#ef6c00'}">${cross ? '交叉导通位' : '直通导通位'}</text>
        <title>点击切换中途开关（当前${cross ? '交叉位：L1→L21, L2→L11' : '直通位：L1→L11, L2→L21'}）</title>
      </g>
    </g>`;
}

function renderLamp(comp, result) {
  const st = result?.lamps?.[comp.id] || { lit: false, brightness: 0, voltage: 0, powerW: 0, dim: false };
  const b = st.brightness;
  const glassFill = b > 0.1 ? 'url(#bulbOnGrad)' : '#f4f6f8';
  const glowOp = Math.min(1, b * 0.95).toFixed(2);
  const stateText = st.lit ? `点亮 ${st.powerW}W` : st.dim ? `微亮/欠压 ${Math.round(st.voltage)}V` : '熄灭';
  const stateColor = st.lit ? '#ef6c00' : st.dim ? '#b45309' : '#78909c';
  return `
    <g class="comp-body">
      <circle cx="0" cy="0" r="78" fill="url(#lampGlow)" opacity="${glowOp}" pointer-events="none"/>
      <circle cx="0" cy="0" r="42" fill="${glassFill}" stroke="${st.lit ? '#f9a825' : '#78909c'}" stroke-width="2.5" ${st.lit ? 'filter="url(#glowFilter)"' : 'filter="url(#cardShadow)"'}/>
      <path d="M-20 -6 L-14 -14 L-7 10 L0 -14 L7 10 L14 -14 L20 -6" fill="none" stroke="${st.lit ? '#ff6f00' : '#90a4ae'}" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="-42" y1="0" x2="-22" y2="0" stroke="#b0bec5" stroke-width="2"/>
      <line x1="42" y1="0" x2="64" y2="0" stroke="#b0bec5" stroke-width="2"/>
      <rect x="-36" y="50" width="72" height="22" rx="11" fill="${st.lit ? '#fff3e0' : '#eceff1'}"/>
      <text x="0" y="65" text-anchor="middle" font-size="11" font-weight="700" fill="${stateColor}">${stateText}</text>
      <text x="0" y="88" text-anchor="middle" font-size="10" fill="#78909c">两端电压 ${Math.round(st.voltage)}V</text>
    </g>`;
}

function renderSocket(comp, result, interactive) {
  const st = result?.sockets?.[comp.id] || { voltage: 0, powered: false, grounded: false, polarityOk: true, loadOn: comp.loadOn };
  const cursor = interactive ? 'cursor:pointer' : '';
  const ledColor = !st.polarityOk ? '#e53935' : st.voltage > 180 ? '#43a047' : st.voltage > 20 ? '#ffa000' : '#b0bec5';
  const vText = `${Math.round(st.voltage)}V`;
  return `
    <g class="comp-body">
      <rect x="-56" y="-62" width="112" height="124" rx="14" fill="#ffffff" stroke="${st.grounded ? '#90a4ae' : '#ef9a9a'}" stroke-width="1.8" filter="url(#cardShadow)"/>
      <text x="0" y="-47" text-anchor="middle" font-size="11" font-weight="700" fill="#37474f">五孔插座</text>
      <circle cx="40" cy="-46" r="4.5" fill="${ledColor}"/>
      <!-- 五孔面板示意 -->
      <rect x="-32" y="-38" width="64" height="56" rx="9" fill="#f7f9fa" stroke="#cfd8dc"/>
      <line x1="-18" y1="-26" x2="-22" y2="-16" stroke="#37474f" stroke-width="3" stroke-linecap="round"/>
      <line x1="18" y1="-26" x2="22" y2="-16" stroke="#37474f" stroke-width="3" stroke-linecap="round"/>
      <line x1="-14" y1="-4" x2="-17" y2="5" stroke="#37474f" stroke-width="3" stroke-linecap="round"/>
      <line x1="14" y1="-4" x2="17" y2="5" stroke="#37474f" stroke-width="3" stroke-linecap="round"/>
      <line x1="0" y1="-13" x2="0" y2="-4" stroke="#558b2f" stroke-width="3" stroke-linecap="round"/>
      <!-- 数显窗 -->
      <rect x="-32" y="-6" width="64" height="0" fill="none"/>
      <rect x="-28" y="22" width="56" height="20" rx="4" fill="#263238"/>
      <text x="0" y="36" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="12" font-weight="700" fill="${st.polarityOk && st.powered ? '#69f0ae' : st.powered ? '#ff5252' : '#ffd740'}">${vText}</text>
      <g data-action="load" data-comp="${comp.id}" style="${cursor}" class="${interactive ? 'action-target' : ''}">
        <rect x="-44" y="47" width="88" height="22" rx="11" fill="${st.loadOn ? '#e8f5e9' : '#f5f5f5'}" stroke="${st.loadOn ? '#81c784' : '#e0e0e0'}"/>
        <text x="0" y="62" text-anchor="middle" font-size="10.5" font-weight="700" fill="${st.loadOn ? '#2e7d32' : '#757575'}">负载开关: ${st.loadOn ? '开' : '关'}</text>
        <title>模拟在插座上插接/断开电器（开启时显示功率消耗）</title>
      </g>
      <text x="0" y="84" text-anchor="middle" font-size="9.5" fill="${st.grounded && st.polarityOk ? '#78909c' : '#e53935'}">
        ${!st.grounded ? '⚠ PE 未接地' : !st.polarityOk ? '⚠ 火零接反' : st.loadOn ? `负载功率 ${st.powerW || 0}W` : '空载待机'}
      </text>
    </g>`;
}

function renderTerminal(comp, t, result, opts) {
  const id = `${comp.id}:${t.key}`;
  const x = comp.x + t.dx;
  const y = comp.y + t.dy;
  const lp = termLabelPlacement(comp, t);
  const isPending = opts.pendingTerm === id;
  const isDragStart = opts.dragWire && opts.dragWire.from === id;
  const isHighlight = (opts.highlightTerms || []).includes(id);
  const v = result?.voltages?.[id];
  const ringColor = isPending || isDragStart ? '#d50000' : t.kind === 'PE' ? '#558b2f' : t.color;
  const titleText = `${comp.label || comp.id} — ${t.label} 端子${typeof v === 'number' ? `（当前对地电位 ${Math.round(v)}V）` : ''}。点击后点另一接线柱，或直接拖拽连线。`;

  return `
    <g class="terminal" data-term="${id}" transform="translate(${x},${y})" style="cursor:crosshair">
      <title>${escapeHtml(titleText)}</title>
      ${isHighlight ? `<circle class="tutorial-pulse" cx="0" cy="0" r="14" fill="none" stroke="#ff5252" stroke-width="3"/>` : ''}
      ${isPending ? `<circle cx="0" cy="0" r="14" fill="#ff5252" opacity="0.2"/>` : ''}
      <circle r="8" fill="#ffffff" stroke="${ringColor}" stroke-width="3"/>
      <circle r="2.6" fill="${ringColor}"/>
      <text y="-13" text-anchor="middle" font-size="11" font-weight="800" fill="#263238" style="paint-order:stroke;stroke:#ffffff;stroke-width:4px;stroke-linejoin:round;pointer-events:none">${escapeHtml(t.label)}</text>
      <circle class="terminal-hit" r="18" fill="rgba(0,0,0,0)" data-term="${id}"/>
    </g>
    ${id === `${comp.id}:L` || id === `${comp.id}:N` || id === `${comp.id}:PE` || id === `${comp.id}:L1` || id === `${comp.id}:L11` || id === `${comp.id}:L2` || id === `${comp.id}:L21` ? '' : ''}`;
}

export function renderComponentInner(comp, result, interactive) {
  switch (comp.type) {
    case 'power': return renderPower(comp, result, interactive);
    case 'switch1': return renderSwitch1(comp, interactive);
    case 'switch2': return renderSwitch2(comp, interactive);
    case 'switchMulti': return renderSwitchMulti(comp, interactive);
    case 'lamp': return renderLamp(comp, result, interactive);
    case 'socket': return renderSocket(comp, result, interactive);
    default: return '';
  }
}

/**
 * 生成完整 SVG 字符串
 */
export function renderCircuitSVG(components, wires, result, options = {}) {
  const opts = {
    interactive: true,
    selectedWireId: null,
    pendingTerm: null,
    dragWire: null,
    highlightTerms: [],
    shortTerms: [],
    ...options,
  };
  const compMap = new Map(components.map((c) => [c.id, c]));

  const wireEls = wires.map((w) => {
    const [ca, ka] = w.from.split(':');
    const [cb, kb] = w.to.split(':');
    const c1 = compMap.get(ca);
    const c2 = compMap.get(cb);
    if (!c1 || !c2) return '';
    const t1 = COMPONENT_DEFS[c1.type].terminals.find((t) => t.key === ka);
    const t2 = COMPONENT_DEFS[c2.type].terminals.find((t) => t.key === kb);
    if (!t1 || !t2) return '';
    const x1 = c1.x + t1.dx;
    const y1 = c1.y + t1.dy;
    const x2 = c2.x + t2.dx;
    const y2 = c2.y + t2.dy;
    const extraSag = ((hashStr(w.id) % 5) - 2) * 9;
    const d = wirePathD(x1, y1, x2, y2, extraSag);
    const isSel = opts.selectedWireId === w.id;
    const isShort = opts.shortTerms.length > 0 && opts.shortTerms.includes(w.from) && opts.shortTerms.includes(w.to);
    const halo = isSel
      ? `<path d="${d}" fill="none" stroke="#1e88e5" stroke-width="13" stroke-linecap="round" opacity="0.28" pointer-events="none"/>`
      : '';
    const shortGlow = isShort
      ? `<path d="${d}" fill="none" stroke="#ff1744" stroke-width="8" stroke-linecap="round" opacity="0.45" class="short-flash" pointer-events="none"/>`
      : '';
    // PE 地线增加绿色细内芯模拟黄绿双色效果
    const inner = w.color === '#8bc34a'
      ? `<path d="${d}" fill="none" stroke="#f9a825" stroke-width="1.6" stroke-dasharray="7 6" stroke-linecap="round" pointer-events="none"/>`
      : '';
    const hit = opts.interactive
      ? `<path class="wire-hit" data-wire-id="${w.id}" d="${d}" fill="none" stroke="rgba(0,0,0,0)" stroke-width="16" style="cursor:pointer;pointer-events:stroke"><title>点击选中导线（可改色或删除）</title></path>`
      : '';
    return `${halo}${shortGlow}<path class="wire-line" data-wire="${w.id}" d="${d}" fill="none" stroke="${w.color}" stroke-width="4.5" stroke-linecap="round" style="pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.22))"/>${inner}${hit}`;
  }).join('');

  const bodies = components.map((c) => `<g transform="translate(${c.x},${c.y})">${renderComponentInner(c, result, opts.interactive)}</g>`).join('');
  const terminals = components
    .map((c) => COMPONENT_DEFS[c.type].terminals.map((t) => renderTerminal(c, t, result, opts)).join(''))
    .join('');

  let dragPath = '';
  if (opts.dragWire && typeof opts.dragWire.x === 'number') {
    const compT = opts.dragWire.from;
    const [cid, tk] = compT.split(':');
    const c = compMap.get(cid);
    const t = c && COMPONENT_DEFS[c.type].terminals.find((x) => x.key === tk);
    if (t) {
      dragPath = `<path d="${wirePathD(c.x + t.dx, c.y + t.dy, opts.dragWire.x, opts.dragWire.y, -6)}" fill="none" stroke="#ef5350" stroke-width="3.5" stroke-dasharray="8 5" stroke-linecap="round" pointer-events="none"/>`;
    }
  }

  const capH = opts.caption ? 34 : 0;
  const vb = opts.viewBox || `0 ${-capH} 1120 560`;
  const vbParts = vb.split(/\s+/).map(Number);
  const [vx, vy, vw, vh] = vbParts;
  const capY = opts.viewBox ? vy + 26 : -10;
  return `<svg viewBox="${vb}" class="circuit-svg ${opts.interactive ? 'interactive' : 'static-svg'}" xmlns="http://www.w3.org/2000/svg" role="application" aria-label="电路仿真画布">
    <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#f7fafc"/>
    <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#gridPattern)"/>
    ${opts.caption ? `<text x="${vx + 22}" y="${capY}" font-size="14" font-weight="700" fill="#455a64">${escapeHtml(opts.caption)}</text>` : ''}
    <g class="layer-wires">${wireEls}</g>
    <g class="layer-bodies">${bodies}</g>
    <g class="layer-terminals">${terminals}</g>
    <g class="layer-drag">${dragPath}</g>
  </svg>`;
}
