import { COMPONENT_DEFS } from '../src/engine/circuit.js';
import { TRUNK, TRUNK_CLIPS, trunkingBranches, computeWireRoutes } from '../src/engine/trunking.js';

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

/* ---------------- 面板通用部件 ---------------- */

// 86 型国标开关面板外框（86mm × 86mm 雅白大板）
function gb86Frame(innerFill = '#fbfcfd') {
  return `
    <rect x="-48" y="-48" width="96" height="96" rx="9" fill="url(#panelFrameGrad)" stroke="#c5cdd8" stroke-width="1.4" filter="url(#cardShadow)"/>
    <rect x="-45" y="-45" width="90" height="90" rx="7" fill="none" stroke="#ffffff" stroke-width="1.2"/>
    <rect x="-40" y="-40" width="80" height="80" rx="5" fill="${innerFill}" stroke="#d5dce6" stroke-width="1"/>`;
}

// 大翘板按键（透视梯形呈现 3D 按压倾斜、倒角阴影与橙色指示点）
// opts: { x, scale, gang, compact } —— 供双联开关在同一 86 面板内并排绘制两个小翘板
function gbRocker(stateOn, actionComp, interactive, opts = {}) {
  const { x = 0, scale = 1, gang = null, compact = false } = opts;
  const cursor = interactive ? 'cursor:pointer' : '';
  const on = stateOn;
  const grad = on ? 'url(#rockerOnGrad)' : 'url(#rockerOffGrad)';
  // on：下端按下（下端内缩、底部形成深缝阴影）；off：上端按下（上端内缩、顶部深缝阴影）
  const pts = on ? '-32,-34 32,-34 28,33 -28,33' : '-28,-33 28,-33 32,34 -32,34';
  const ridgeY1 = on ? -20 : -8;
  const ridgeY2 = on ? 12 : 22;
  const gangText = gang === null ? '' : `（${gang === 0 ? '左键' : '右键'}）`;
  return `
    <g transform="translate(${x},0) scale(${scale})" data-action="toggle" data-comp="${actionComp.id}"${gang !== null ? ` data-gang="${gang}"` : ''} style="${cursor}" class="${interactive ? 'action-target' : ''}">
      <rect x="-35" y="-38" width="70" height="76" rx="6" fill="#cbd5e1" stroke="#b8c4d2" stroke-width="1.2"/>
      <!-- 深缝阴影表现按压一侧凹入 -->
      <path d="${on ? 'M-28 29 L28 29 L27 35 L-27 35 Z' : 'M-28 -29 L28 -29 L27 -35 L-27 -35 Z'}" fill="#64748b" opacity="0.55"/>
      <polygon points="${pts}" fill="${grad}" stroke="${on ? '#f8fafc' : '#cbd5e1'}" stroke-width="1.2"/>
      <!-- 翘板弧形高光折痕 -->
      <path d="M-26 ${ridgeY1} Q0 ${ridgeY2} 26 ${ridgeY1}" fill="none" stroke="${on ? '#ffffff' : '#b9c5d3'}" stroke-width="1.6" opacity="0.85"/>
      <circle cx="0" cy="${on ? -23 : 23}" r="3.4" fill="${on ? '#f97316' : '#cbd5e1'}" stroke="${on ? '#c2410c' : '#94a3b8'}" stroke-width="0.8"/>
      ${compact ? '' : `<text x="0" y="${on ? 19 : -14}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#94a3b8">${on ? 'I' : 'O'}</text>`}
      <title>点击翘板切换开关状态${gangText}（当前${on ? '闭合/导通位' : '断开/另一档位'}）</title>
    </g>`;
}

// 开关下方状态铭牌（不遮挡面板外观，清楚显示电气状态）
function compStateTag(y, text, bg = '#eff6ff', color = '#1d4ed8') {
  return `
    <rect x="-48" y="${y}" width="96" height="20" rx="10" fill="${bg}" stroke="#dbeafe"/>
    <text x="0" y="${y + 14}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${color}">${escapeHtml(text)}</text>`;
}

// 底部端子排的分组虚线（双联左右两组、中途开关进出两组、漏保进出线两组）
function terminalDivider() {
  return `<line x1="0" y1="50" x2="0" y2="89" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 3" pointer-events="none"/>`;
}

// 开关内部触点透视图（xray 模式开启时叠加显示）
function xrayOverlay(type, state) {
  let inner = '';
  if (type === 'switch1') {
    const tipY = state === 1 ? 0 : -16;
    inner = `<line x1="-28" y1="0" x2="-14" y2="0" stroke="#475569" stroke-width="2"/>
      <line x1="14" y1="0" x2="28" y2="0" stroke="#475569" stroke-width="2"/>
      <circle cx="-14" cy="0" r="3" fill="#1e293b"/><circle cx="14" cy="0" r="3" fill="#1e293b"/>
      <line x1="-14" y1="0" x2="${state === 1 ? 12 : 10}" y2="${tipY}" stroke="#ea580c" stroke-width="3.5" stroke-linecap="round"/>`;
  } else if (type === 'switch2') {
    inner = `<circle cx="-20" cy="0" r="3.5" fill="#1d4ed8"/>
      <circle cx="18" cy="-16" r="3" fill="${state === 1 ? '#94a3b8' : '#dc2626'}"/>
      <circle cx="18" cy="16" r="3" fill="${state === 1 ? '#dc2626' : '#94a3b8'}"/>
      <line x1="-20" y1="0" x2="15" y2="${state === 1 ? 14 : -14}" stroke="#ea580c" stroke-width="3.5" stroke-linecap="round"/>
      <text x="-29" y="17" font-size="9" font-weight="700" fill="#1d4ed8">L</text>
      <text x="21" y="-12" font-size="9" font-weight="700" fill="#334155">L1</text>
      <text x="21" y="23" font-size="9" font-weight="700" fill="#334155">L2</text>`;
  } else if (type === 'switchMulti') {
    const active = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ea580c" stroke-width="3" stroke-linecap="round"/>`;
    const idle = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="3 2"/>`;
    inner = state === 1
      ? idle(-22, -16, 22, -16) + idle(-22, 16, 22, 16) + active(-22, -16, 22, 16) + active(-22, 16, 22, -16)
      : active(-22, -16, 22, -16) + active(-22, 16, 22, 16) + idle(-22, -16, 22, 16) + idle(-22, 16, 22, -16);
    inner += `<circle cx="-22" cy="-16" r="2.5" fill="#334155"/><circle cx="-22" cy="16" r="2.5" fill="#334155"/>
      <circle cx="22" cy="-16" r="2.5" fill="#334155"/><circle cx="22" cy="16" r="2.5" fill="#334155"/>`;
  } else if (type === 'switchDual') {
    const one = (cx, on, label) => {
      const tipY = on ? 0 : -11;
      return `<line x1="${cx - 14}" y1="0" x2="${cx - 5}" y2="0" stroke="#475569" stroke-width="2"/>
        <line x1="${cx + 5}" y1="0" x2="${cx + 14}" y2="0" stroke="#475569" stroke-width="2"/>
        <circle cx="${cx - 5}" cy="0" r="2.2" fill="#1e293b"/><circle cx="${cx + 5}" cy="0" r="2.2" fill="#1e293b"/>
        <line x1="${cx - 5}" y1="0" x2="${cx + 4}" y2="${tipY}" stroke="${on ? '#ea580c' : '#94a3b8'}" stroke-width="3" stroke-linecap="round"/>
        <text x="${cx}" y="17" text-anchor="middle" font-size="7" font-weight="700" fill="#334155">${label}</text>`;
    };
    inner = one(-19, (state & 1) === 1, 'L1-L11') + one(19, ((state >> 1) & 1) === 1, 'L2-L12');
  }
  return `
    <g class="xray-layer" pointer-events="none">
      <rect x="-40" y="-40" width="80" height="80" rx="6" fill="#ffffff" fill-opacity="0.92" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="4 3"/>
      ${inner}
      <text x="0" y="-27" text-anchor="middle" font-size="8.5" font-weight="700" fill="#b45309">内部触点透视</text>
    </g>`;
}

/* ---------------- 各元器件正面造型 ---------------- */

function renderPower(comp, result, interactive) {
  const closed = comp.breaker && !comp.tripped;
  const cursor = interactive ? 'cursor:pointer' : '';
  const handleFill = closed ? '#2563eb' : comp.tripped ? '#dc2626' : '#475569';
  const statusBg = closed ? '#f0fdf4' : '#fef2f2';
  const statusColor = closed ? '#15803d' : '#dc2626';
  const statusText = comp.tripped ? '短路跳闸 · 点击复位' : closed ? '合闸供电 I' : '已分闸 O';
  return `
    <g class="comp-body">
      <!-- 配电箱底盒与 DIN 导轨 -->
      <rect x="-54" y="-84" width="108" height="168" rx="8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" filter="url(#cardShadow)"/>
      <rect x="-44" y="-79" width="88" height="6" rx="2" fill="#94a3b8"/>
      <text x="0" y="-61" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">家用配电箱</text>
      <!-- DZ47-63 2P 小型断路器本体 -->
      <rect x="-26" y="-53" width="52" height="100" rx="4" fill="#f8fafc" stroke="#64748b" stroke-width="1.4"/>
      <rect x="-19" y="-46" width="38" height="13" rx="2" fill="${closed ? '#dc2626' : '#16a34a'}"/>
      <text x="0" y="-36.5" text-anchor="middle" font-size="8" font-weight="800" fill="#ffffff">${closed ? 'ON 合' : 'OFF 断'}</text>
      <g data-action="breaker" data-comp="${comp.id}" style="${cursor}" class="${interactive ? 'action-target' : ''}">
        <rect x="-15" y="-27" width="30" height="42" rx="4" fill="#cbd5e1" stroke="#94a3b8"/>
        <rect x="-11" y="${closed ? -25 : -8}" width="22" height="20" rx="3" fill="${handleFill}" stroke="#1e293b" stroke-width="0.6"/>
        <text x="0" y="31" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">C16</text>
        <text x="0" y="42" text-anchor="middle" font-size="8.5" fill="#64748b">DZ47-63</text>
        <title>点击断路器扳手分闸/合闸（发生短路时自动跳闸）</title>
      </g>
      <rect x="-44" y="54" width="88" height="22" rx="11" fill="${statusBg}"/>
      <circle cx="-31" cy="65" r="4" fill="${statusColor}"/>
      <text x="5" y="69" text-anchor="middle" font-size="10" font-weight="700" fill="${statusColor}">${statusText}</text>
      <text x="0" y="90" text-anchor="middle" font-size="10" fill="#64748b">AC 220V / 50Hz</text>
    </g>`;
}

function renderSwitch1(comp, opts) {
  const on = comp.state === 1;
  return `
    <g class="comp-body">
      ${gb86Frame()}
      ${gbRocker(on, comp, opts.interactive)}
      ${opts.xray ? xrayOverlay('switch1', comp.state) : ''}
      ${compStateTag(-78, `${comp.label || 'S1'} · ${on ? '闭合 ON' : '断开 OFF'}`, on ? '#fff7ed' : '#f8fafc', on ? '#c2410c' : '#64748b')}
    </g>`;
}

function renderSwitch2(comp, opts) {
  const s1 = comp.state === 1;
  return `
    <g class="comp-body">
      ${gb86Frame()}
      ${gbRocker(s1, comp, opts.interactive)}
      ${opts.xray ? xrayOverlay('switch2', comp.state) : ''}
      ${compStateTag(-78, `${comp.label || 'K1'} · L↔${s1 ? 'L2' : 'L1'}`, s1 ? '#faf5ff' : '#eff6ff', s1 ? '#7e22ce' : '#1d4ed8')}
    </g>`;
}

function renderSwitchMulti(comp, opts) {
  const cross = comp.state === 1;
  return `
    <g class="comp-body">
      ${gb86Frame()}
      ${gbRocker(cross, comp, opts.interactive)}
      ${opts.xray ? xrayOverlay('switchMulti', comp.state) : ''}
      ${terminalDivider()}
      ${compStateTag(-78, `${comp.label || 'K3'} · ${cross ? '交叉位' : '直通位'}`, cross ? '#fdf4ff' : '#fff7ed', cross ? '#a21caf' : '#c2410c')}
    </g>`;
}

function renderSwitchDual(comp, opts) {
  const left = comp.state & 1;
  const right = (comp.state >> 1) & 1;
  const tag = `${comp.label || 'S1'} · 左${left ? '合' : '分'} 右${right ? '合' : '分'}`;
  return `
    <g class="comp-body">
      ${gb86Frame()}
      ${gbRocker(left, comp, opts.interactive, { x: -18, scale: 0.46, gang: 0, compact: true })}
      ${gbRocker(right, comp, opts.interactive, { x: 18, scale: 0.46, gang: 1, compact: true })}
      ${opts.xray ? xrayOverlay('switchDual', comp.state) : ''}
      ${terminalDivider()}
      ${compStateTag(-78, tag, left || right ? '#fff7ed' : '#f8fafc', left || right ? '#c2410c' : '#64748b')}
    </g>`;
}

function renderRcd(comp, result, opts) {
  const st = result?.rcds?.[comp.id] || {
    closed: comp.state === 1 && !comp.tripped,
    tripped: Boolean(comp.tripped),
    residualMA: 0,
    ratingMA: comp.ratingMA || 30,
    tripCurrentMA: comp.tripCurrentMA ?? null,
    testTripped: Boolean(comp.testTripped),
  };
  const closed = comp.state === 1 && !comp.tripped;
  const cursor = opts.interactive ? 'cursor:pointer' : '';
  const handleFill = closed ? '#2563eb' : comp.tripped ? '#dc2626' : '#475569';
  const statusBg = closed ? '#f0fdf4' : '#fef2f2';
  const statusColor = closed ? '#15803d' : '#dc2626';
  const statusText = comp.tripped ? '已跳闸 · 点击复位' : closed ? '合闸供电 I' : '已分闸 O';
  const residualText = comp.tripped && st.tripCurrentMA
    ? `跳闸前 IΔ ${st.tripCurrentMA}mA`
    : `IΔ ${Number(st.residualMA || 0).toFixed(0)}mA / ${st.ratingMA || 30}mA`;
  return `
    <g class="comp-body">
      <!-- 配电箱底盒与 DIN 导轨 -->
      <rect x="-62" y="-84" width="124" height="168" rx="8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" filter="url(#cardShadow)"/>
      <rect x="-52" y="-79" width="104" height="6" rx="2" fill="#94a3b8"/>
      <text x="0" y="-61" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">漏电保护器 RCBO</text>
      <!-- RCBO 2P 模块本体 -->
      <rect x="-38" y="-53" width="76" height="92" rx="5" fill="#f8fafc" stroke="#64748b" stroke-width="1.4"/>
      <rect x="-38" y="-53" width="76" height="13" rx="4" fill="${closed ? '#dc2626' : '#16a34a'}"/>
      <text x="0" y="-43.5" text-anchor="middle" font-size="8" font-weight="800" fill="#ffffff">${closed ? 'ON 合' : 'OFF 断'}</text>
      <!-- 合闸手柄：点击分/合闸，跳闸后点击尝试复位 -->
      <g data-action="toggle" data-comp="${comp.id}" style="${cursor}" class="${opts.interactive ? 'action-target' : ''}">
        <rect x="-27" y="-34" width="26" height="42" rx="4" fill="#cbd5e1" stroke="#94a3b8"/>
        <rect x="-23" y="${closed ? -32 : -15}" width="18" height="20" rx="3" fill="${handleFill}" stroke="#1e293b" stroke-width="0.6"/>
        <text x="-14" y="20" text-anchor="middle" font-size="8.5" font-weight="800" fill="#334155">${comp.tripped ? '复位' : '手柄'}</text>
        <title>点击漏保手柄：合闸/分闸；跳闸后点击尝试复位（漏电故障未排除会再次跳闸）</title>
      </g>
      <!-- T 测试按钮 -->
      <g data-action="rcd-test" data-comp="${comp.id}" style="${cursor}" class="${opts.interactive ? 'action-target' : ''}">
        <circle cx="20" cy="-22" r="9" fill="#f59e0b" stroke="#b45309" stroke-width="1.2"/>
        <text x="20" y="-18.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffffff">T</text>
        <text x="20" y="-5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#92400e">测试</text>
        <title>按 T 测试按钮：模拟 30mA 剩余电流，正常时应立即跳闸</title>
      </g>
      <text x="0" y="36" text-anchor="middle" font-size="8.5" font-weight="700" fill="#475569">30mA · C16</text>
      <rect x="-46" y="48" width="92" height="19" rx="9.5" fill="${statusBg}"/>
      <circle cx="-34" cy="57.5" r="3.6" fill="${statusColor}"/>
      <text x="4" y="61" text-anchor="middle" font-size="9.2" font-weight="700" fill="${statusColor}">${statusText}</text>
      <text x="0" y="79" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="9" font-weight="700" fill="${comp.tripped ? '#dc2626' : closed ? '#15803d' : '#64748b'}">${residualText}</text>
      ${terminalDivider()}
    </g>`;
}

function renderLamp(comp, result) {
  const st = result?.lamps?.[comp.id] || { lit: false, brightness: 0, voltage: 0, powerW: 0, dim: false };
  const b = st.brightness;
  const glassFill = b > 0.1 ? 'url(#bulbOnGrad)' : 'url(#bulbOffGrad)';
  const glowOp = Math.min(1, b * 1.05).toFixed(2);
  const stateText = st.lit ? `点亮 ${st.powerW}W` : st.dim ? `微亮 ${Math.round(st.voltage)}V` : '熄灭';
  const stateColor = st.lit ? '#c2410c' : st.dim ? '#b45309' : '#64748b';
  return `
    <g class="comp-body">
      <circle cx="0" cy="-6" r="72" fill="url(#lampGlow)" opacity="${glowOp}" pointer-events="none"/>
      <!-- E27 LED 球泡灯灯罩与散热颈 -->
      <path d="M-13 24 L-13 14 C-34 2 -33 -40 0 -42 C33 -40 34 2 13 14 L13 24 Z" fill="${glassFill}" stroke="${st.lit ? '#f59e0b' : '#cbd5e1'}" stroke-width="1.6" filter="url(#cardShadow)"/>
      <ellipse cx="-11" cy="-21" rx="7" ry="11" fill="#ffffff" opacity="${st.lit ? 0.45 : 0.7}" transform="rotate(-22 -11 -21)"/>
      <!-- E27 螺口金属灯头（螺壳为 N，底部触点为 L） -->
      <rect x="-12" y="23" width="24" height="23" rx="2" fill="url(#metalGrad)" stroke="#64748b" stroke-width="1"/>
      <path d="M-12 28 Q0 31 12 28 M-12 33 Q0 36 12 33 M-12 38 Q0 41 12 38 M-12 43 Q0 46 12 43" fill="none" stroke="#64748b" stroke-width="1.4"/>
      <ellipse cx="0" cy="46" rx="7" ry="3" fill="#334155"/>
      ${compStateTag(-78, `${stateText} · ${Math.round(st.voltage)}V`, st.lit ? '#fff7ed' : '#f8fafc', stateColor)}
    </g>`;
}

function renderSocket(comp, result, opts) {
  const st = result?.sockets?.[comp.id] || {
    voltage: 0, powered: false, grounded: false, polarityOk: true, loadOn: comp.loadOn, leakOn: comp.leakOn, powerW: 0,
  };
  const cursor = opts.interactive ? 'cursor:pointer' : '';
  // 底部 2×2 控制区：数显 | 状态 / 负载 | 漏电（位于面板下方、底部接线端子上方）
  const statusShort = st.leakOn ? '漏电故障' : !st.polarityOk ? '火零反接' : !st.grounded ? '地线未接' : st.powered ? '已接地' : '未供电';
  const statusColor = st.leakOn || !st.polarityOk || !st.grounded ? '#dc2626' : st.powered ? '#16a34a' : '#64748b';
  const statusBg = st.leakOn || !st.polarityOk || !st.grounded ? '#fef2f2' : st.powered ? '#f0fdf4' : '#f1f5f9';
  const statusBorder = st.leakOn || !st.polarityOk || !st.grounded ? '#fca5a5' : st.powered ? '#86efac' : '#cbd5e1';
  const displayColor = st.leakOn ? '#f87171' : st.powered && st.polarityOk ? '#4ade80' : '#fbbf24';
  const slotBevel = (x, y, w, h) => `<rect x="${x - 1.4}" y="${y - 1.4}" width="${w + 2.8}" height="${h + 2.8}" rx="1.6" fill="#cbd5e1"/>`;
  return `
    <g class="comp-body">
      ${gb86Frame('#f8fafc')}
      <!-- 上部：新国标二极扁孔（左零 N、右火 L） -->
      ${slotBevel(-15, -33, 4.4, 16)}
      ${slotBevel(11, -33, 4.4, 16)}
      <rect x="-15" y="-33" width="4.4" height="16" rx="1" fill="#1f2937"/>
      <rect x="11" y="-33" width="4.4" height="16" rx="1" fill="#1f2937"/>
      <text x="-24" y="-21" font-size="8.5" font-weight="700" fill="#64748b" text-anchor="end">N</text>
      <text x="24" y="-21" font-size="8.5" font-weight="700" fill="#64748b">L</text>
      <!-- 下部：新国标三极扁孔（上接地 ⏚、左下零线斜孔、右下火线斜孔） -->
      ${slotBevel(-2.2, -4, 4.4, 14)}
      <rect x="-2.2" y="-4" width="4.4" height="14" rx="1" fill="#1f2937"/>
      <line x1="-6" y1="18" x2="-15" y2="31" stroke="#cbd5e1" stroke-width="7" stroke-linecap="butt"/>
      <line x1="6" y1="18" x2="15" y2="31" stroke="#cbd5e1" stroke-width="7" stroke-linecap="butt"/>
      <line x1="-6" y1="18" x2="-15" y2="31" stroke="#1f2937" stroke-width="4.4" stroke-linecap="butt"/>
      <line x1="6" y1="18" x2="15" y2="31" stroke="#1f2937" stroke-width="4.4" stroke-linecap="butt"/>
      <text x="10" y="9" font-size="9" font-weight="800" fill="#64748b">⏚</text>
      <!-- 2×2 控制区：数显 | 状态；负载开关 | 漏电故障（位于面板下方、底部接线端子上方） -->
      <rect x="-46" y="54" width="44" height="22" rx="5" fill="#1e293b"/>
      <circle cx="-39" cy="65" r="3.2" fill="${statusColor}"/>
      <text x="-19" y="69.5" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="11.5" font-weight="700" fill="${displayColor}">${Math.round(st.voltage)}V</text>
      <rect x="2" y="54" width="44" height="22" rx="5" fill="${statusBg}" stroke="${statusBorder}"/>
      <text x="24" y="69" text-anchor="middle" font-size="8.8" font-weight="700" fill="${statusColor}">${statusShort}</text>
      <g data-action="load" data-comp="${comp.id}" style="${cursor}" class="${opts.interactive ? 'action-target' : ''}">
        <rect x="-46" y="80" width="44" height="22" rx="11" fill="${st.loadOn ? '#dcfce7' : '#f1f5f9'}" stroke="${st.loadOn ? '#86efac' : '#cbd5e1'}"/>
        <text x="-24" y="94.5" text-anchor="middle" font-size="9" font-weight="700" fill="${st.loadOn ? '#15803d' : '#64748b'}">负载 ${st.loadOn ? '开' : '关'}</text>
        <title>模拟在该插座上插接/断开电器负载${st.loadOn && st.powerW ? `（当前约 ${st.powerW}W）` : ''}</title>
      </g>
      <g data-action="leak" data-comp="${comp.id}" style="${cursor}" class="${opts.interactive ? 'action-target' : ''}">
        <rect x="2" y="80" width="44" height="22" rx="11" fill="${st.leakOn ? '#fee2e2' : '#f8fafc'}" stroke="${st.leakOn ? '#fca5a5' : '#cbd5e1'}"/>
        <text x="24" y="94.5" text-anchor="middle" font-size="9" font-weight="700" fill="${st.leakOn ? '#b91c1c' : '#64748b'}">漏电 ${st.leakOn ? '开' : '关'}</text>
        <title>模拟电器绝缘损坏漏电：插座 L 经约 2.2kΩ 漏电电阻向 PE 泄放约 100mA 电流</title>
      </g>
    </g>`;
}

/* ---------------- 真实施工：底盒（面板未安装） ---------------- */

function renderRoughInBox(comp) {
  const title = comp.type === 'lamp' ? '灯头底盒' : comp.type === 'socket' ? '插座底盒' : '开关底盒';
  return `
    <g class="comp-body rough-box" data-rough="${comp.id}">
      <rect x="-48" y="-48" width="96" height="96" rx="9" fill="#dde4ec" stroke="#8d9aab" stroke-width="1.6" filter="url(#cardShadow)"/>
      <rect x="-42" y="-42" width="84" height="84" rx="6" fill="#c6d0dc" stroke="#9aa8b8" stroke-width="1"/>
      <rect x="-31" y="-31" width="62" height="62" rx="4" fill="#8593a5" stroke="#66748a" stroke-width="1.2"/>
      <rect x="-27" y="-27" width="54" height="54" rx="3" fill="#6d7c90" opacity="0.8"/>
      <circle cx="-37" cy="-37" r="3.2" fill="#a8b4c2" stroke="#64748b" stroke-width="0.8"/>
      <circle cx="37" cy="-37" r="3.2" fill="#a8b4c2" stroke="#64748b" stroke-width="0.8"/>
      <circle cx="-37" cy="37" r="3.2" fill="#a8b4c2" stroke="#64748b" stroke-width="0.8"/>
      <circle cx="37" cy="37" r="3.2" fill="#a8b4c2" stroke="#64748b" stroke-width="0.8"/>
      <text x="0" y="-6" text-anchor="middle" font-size="12" font-weight="800" fill="#e2e8f0">${title}</text>
      <text x="0" y="11" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fbbf24">面板未安装</text>
      <text x="0" y="25" text-anchor="middle" font-size="8.5" fill="#e2e8f0">预留线头待接线</text>
      ${compStateTag(-78, `${comp.label || comp.id} · 底盒`, '#f1f5f9', '#475569')}
    </g>`;
}

/* ---------------- 接线柱（真实背面铜接线端子 + 十字螺丝） ---------------- */

function renderBackMounts(comp) {
  const def = COMPONENT_DEFS[comp.type];
  // 深灰色尼龙背面接线座外沿与接线柱支撑柱（置于面板下方图层，不会遮挡面板正面）
  const parts = [`<rect x="-44" y="-44" width="88" height="88" rx="9" fill="#475569" opacity="0.22" transform="translate(3,4)"/>`];
  for (const t of def.terminals) {
    const len = Math.hypot(t.dx, t.dy) || 1;
    const stopX = t.dx - (t.dx / len) * 24;
    const stopY = t.dy - (t.dy / len) * 24;
    parts.push(`<line x1="${t.dx}" y1="${t.dy}" x2="${stopX}" y2="${stopY}" stroke="#475569" stroke-width="11" stroke-linecap="round"/>`);
  }
  return `<g transform="translate(${comp.x},${comp.y})" pointer-events="none">${parts.join('')}</g>`;
}

function renderTerminal(comp, t, result, opts) {
  const id = `${comp.id}:${t.key}`;
  const x = comp.x + t.dx;
  const y = comp.y + t.dy;
  const isPending = opts.pendingTerm === id;
  const isDragStart = opts.dragWire && opts.dragWire.from === id;
  const isHighlight = (opts.highlightTerms || []).includes(id);
  const v = result?.voltages?.[id];
  const coded = opts.colorCodedTerminals !== false;
  const haloColor = !coded
    ? '#475569'
    : t.kind === 'PE' ? '#65a30d' : t.kind === 'N' ? '#2563eb' : t.kind === 'L' ? '#dc2626' : '#ea580c';
  const voltageText = !opts.hideVoltages && typeof v === 'number' ? `（当前对地电位 ${Math.round(v)}V）` : '';
  const titleText = `${comp.label || comp.id} — 接线端子 ${t.label}${voltageText}。点击后点另一接线柱，或按住直接拖拽连线。`;

  return `
    <g class="terminal" data-term="${id}" transform="translate(${x},${y})" style="cursor:crosshair">
      <title>${escapeHtml(titleText)}</title>
      ${isHighlight ? `<circle class="tutorial-pulse" cx="0" cy="0" r="16" fill="none" stroke="#ff3d00" stroke-width="3.2"/>` : ''}
      ${isPending || isDragStart ? `<circle cx="0" cy="0" r="16" fill="${haloColor}" opacity="0.22"/><circle cx="0" cy="0" r="14" fill="none" stroke="${haloColor}" stroke-width="2.5"/>` : ''}
      <!-- 黄铜接线端子块 -->
      <rect x="-10.5" y="-10.5" width="21" height="21" rx="3.5" fill="url(#brassGrad)" stroke="#8c6d1f" stroke-width="1.2" filter="url(#cardShadow)"/>
      <circle r="5.6" fill="url(#screwGrad)" stroke="#4b5563" stroke-width="0.9"/>
      <path d="M-3.4 0 H3.4 M0 -3.4 V3.4" stroke="#374151" stroke-width="1.5" stroke-linecap="round"/>
      <!-- 端子标识（带白底描边，压线也清晰） -->
      <text y="-15" text-anchor="middle" font-size="11" font-weight="800" fill="${haloColor}" style="paint-order:stroke;stroke:#ffffff;stroke-width:4px;stroke-linejoin:round;pointer-events:none">${escapeHtml(t.label)}</text>
      <circle class="terminal-hit" r="19" fill="rgba(0,0,0,0)" data-term="${id}"/>
    </g>`;
}

export function renderComponentInner(comp, result, options = {}) {
  const opts = typeof options === 'boolean' ? { interactive: options } : options;
  if (opts.rough) return renderRoughInBox(comp);
  switch (comp.type) {
    case 'power': return renderPower(comp, result, opts.interactive);
    case 'switch1': return renderSwitch1(comp, opts);
    case 'switch2': return renderSwitch2(comp, opts);
    case 'switchMulti': return renderSwitchMulti(comp, opts);
    case 'switchDual': return renderSwitchDual(comp, opts);
    case 'rcd': return renderRcd(comp, result, opts);
    case 'lamp': return renderLamp(comp, result);
    case 'socket': return renderSocket(comp, result, opts);
    default: return '';
  }
}

/** 线槽底座（槽体 + 内凹阴影） */
function trunkBaseLayer(components) {
  const branches = trunkingBranches(components);
  const mainW = TRUNK.x2 - TRUNK.x1;
  const branchEls = branches.map((b) => {
    const x = b.x - TRUNK.branchW / 2;
    const y = b.y1;
    const h = TRUNK.centerY + TRUNK.h / 2 - b.y1;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${TRUNK.branchW}" height="${h.toFixed(1)}" rx="2.5" fill="#e6ebf1" stroke="#a9b7c6" stroke-width="1.1"/>
      <line x1="${(x + 2).toFixed(1)}" y1="${(y + 2).toFixed(1)}" x2="${(x + 2).toFixed(1)}" y2="${(TRUNK.centerY + TRUNK.h / 2 - 2).toFixed(1)}" stroke="#ffffff" stroke-width="1.2" opacity="0.85"/>`;
  }).join('');
  return `
    <g class="trunk-main" pointer-events="none">
      <rect x="${TRUNK.x1}" y="${TRUNK.y}" width="${mainW}" height="${TRUNK.h}" rx="4" fill="#e6ebf1" stroke="#a9b7c6" stroke-width="1.2"/>
      <line x1="${TRUNK.x1 + 5}" y1="${TRUNK.y + 2.5}" x2="${TRUNK.x2 - 5}" y2="${TRUNK.y + 2.5}" stroke="#ffffff" stroke-width="1.4" opacity="0.9"/>
      <line x1="${TRUNK.x1 + 4}" y1="${TRUNK.y + TRUNK.h - 3}" x2="${TRUNK.x2 - 4}" y2="${TRUNK.y + TRUNK.h - 3}" stroke="#c3cfdb" stroke-width="1"/>
    </g>
    <g class="trunk-branches" pointer-events="none">${branchEls}</g>`;
}

/** 线槽盖板（半透明压在线缆上方，让导线呈现“敷设在槽内”的质感，并绘制固定卡扣） */
function trunkCoverLayer(components) {
  const branches = trunkingBranches(components);
  const mainW = TRUNK.x2 - TRUNK.x1;
  const clips = TRUNK_CLIPS.map((x) => `<rect x="${x - 4}" y="${TRUNK.y - 1.5}" width="8" height="${TRUNK.h + 3}" rx="2" fill="#cbd5e1" stroke="#8fa0b3" stroke-width="0.8"/>`).join('');
  const branchEls = branches.map((b) => {
    const x = b.x - TRUNK.branchW / 2;
    const y = b.y1;
    const h = TRUNK.centerY + TRUNK.h / 2 - b.y1;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${TRUNK.branchW}" height="${h.toFixed(1)}" rx="2.5" fill="#ffffff" fill-opacity="0.1" stroke="#93a4b6" stroke-width="1"/>`;
  }).join('');
  return `
    <g class="trunk-cover" pointer-events="none">
      <rect x="${TRUNK.x1}" y="${TRUNK.y}" width="${mainW}" height="${TRUNK.h}" rx="4" fill="#ffffff" fill-opacity="0.1" stroke="#93a4b6" stroke-width="1.1"/>
      ${branchEls}
      ${clips}
    </g>`;
}

/**
 * 生成完整 SVG 字符串
 * options 新增：
 *   trunking           是否绘制线槽并沿线槽敷设导线（标准 / 真实施工难度）
 *   roughInIds         尚未安装面板、仅显示底盒的器件 id 列表（真实施工·走线阶段）
 *   colorCodedTerminals 端子标识是否按线色着色（真实施工阶段为 false，需自行辨认 L/N/PE）
 *   hideVoltages       是否隐藏端子电位提示（未通电时）
 *   colorIssueWireIds  线色验收不合格的导线 id 列表（绘制告警角标）
 */
export function renderCircuitSVG(components, wires, result, options = {}) {
  const opts = {
    interactive: true,
    selectedWireId: null,
    pendingTerm: null,
    dragWire: null,
    highlightTerms: [],
    shortTerms: [],
    xray: false,
    trunking: false,
    roughInIds: [],
    colorCodedTerminals: true,
    hideVoltages: false,
    colorIssueWireIds: [],
    ...options,
  };
  const compMap = new Map(components.map((c) => [c.id, c]));
  const roughSet = new Set(opts.roughInIds || []);
  const colorIssueSet = new Set(opts.colorIssueWireIds || []);
  const routes = opts.trunking ? computeWireRoutes(components, wires) : null;
  const wireW = opts.trunking ? 2.4 : 4.5;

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
    const route = routes ? routes.get(w.id) : null;
    let d;
    let mid;
    if (route) {
      d = route.d;
      mid = route.mid;
    } else {
      const extraSag = ((hashStr(w.id) % 5) - 2) * 9;
      d = wirePathD(x1, y1, x2, y2, extraSag);
      mid = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 + 46 };
    }
    const isSel = opts.selectedWireId === w.id;
    const isShort = opts.shortTerms.length > 0 && opts.shortTerms.includes(w.from) && opts.shortTerms.includes(w.to);
    const halo = isSel
      ? `<path d="${d}" fill="none" stroke="#1e88e5" stroke-width="${opts.trunking ? 10 : 13}" stroke-linecap="round" opacity="0.3" pointer-events="none"/>`
      : '';
    const shortGlow = isShort
      ? `<path d="${d}" fill="none" stroke="#ff1744" stroke-width="8" stroke-linecap="round" opacity="0.45" class="short-flash" pointer-events="none"/>`
      : '';
    // 黄绿双色地线：绿色外皮 + 黄色螺旋纹（原始线色还原）
    const inner = w.color === '#8bc34a'
      ? `<path d="${d}" fill="none" stroke="#facc15" stroke-width="${opts.trunking ? 1.25 : 1.6}" stroke-dasharray="${opts.trunking ? '5 4' : '7 6'}" stroke-linecap="round" pointer-events="none"/>`
      : '';
    const colorBadge = colorIssueSet.has(w.id)
      ? `<g class="wire-color-badge" pointer-events="none">
          <circle cx="${mid.x.toFixed(1)}" cy="${mid.y.toFixed(1)}" r="8" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"/>
          <text x="${mid.x.toFixed(1)}" y="${(mid.y + 3.5).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">!</text>
          <title>导线颜色不符合规范：点击选中后可在上方色板改色</title>
        </g>`
      : '';
    const hit = opts.interactive
      ? `<path class="wire-hit" data-wire-id="${w.id}" d="${d}" fill="none" stroke="rgba(0,0,0,0)" stroke-width="16" style="cursor:pointer;pointer-events:stroke"><title>点击选中导线（可改色或删除）</title></path>`
      : '';
    return `${halo}${shortGlow}<path class="wire-line" data-wire="${w.id}" d="${d}" fill="none" stroke="${w.color}" stroke-width="${wireW}" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.22))"/>${inner}${hit}${colorBadge}`;
  }).join('');

  const backs = components.map((c) => renderBackMounts(c)).join('');
  const bodies = components.map((c) => `<g transform="translate(${c.x},${c.y})">${renderComponentInner(c, result, { interactive: opts.interactive, xray: opts.xray, rough: roughSet.has(c.id) })}</g>`).join('');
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

  const vb = opts.viewBox || '0 88 1120 448';
  const vbParts = vb.split(/\s+/).map(Number);
  const [vx, vy, vw, vh] = vbParts;
  const capY = vy + 26;
  const bg = opts.trunking
    ? `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#wallGrad)"/>
    <line x1="${vx}" y1="${TRUNK.y + TRUNK.h + 6}" x2="${vx + vw}" y2="${TRUNK.y + TRUNK.h + 6}" stroke="#d7dfe8" stroke-width="1" opacity="0.7"/>
    <text x="${TRUNK.x1 + 2}" y="${TRUNK.y + TRUNK.h + 18}" font-size="9.5" font-weight="700" fill="#8796a8">PVC 线槽 · 导线沿槽敷设（红=火线 蓝=零线 黄绿=PE 黄=控制线 绿=联络线）</text>`
    : `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#f7fafc"/>
    <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#gridPattern)"/>`;
  const trunkBase = opts.trunking ? trunkBaseLayer(components) : '';
  const trunkCover = opts.trunking ? trunkCoverLayer(components) : '';
  return `<svg viewBox="${vb}" class="circuit-svg ${opts.interactive ? 'interactive' : 'static-svg'}" xmlns="http://www.w3.org/2000/svg" role="application" aria-label="电路仿真画布">
    ${bg}
    ${opts.caption ? `<text x="${vx + 22}" y="${capY}" font-size="14" font-weight="700" fill="#455a64">${escapeHtml(opts.caption)}</text>` : ''}
    <g class="layer-trunk">${trunkBase}</g>
    <g class="layer-backs">${backs}</g>
    <g class="layer-wires">${wireEls}</g>
    <g class="layer-trunk-cover">${trunkCover}</g>
    <g class="layer-bodies">${bodies}</g>
    <g class="layer-terminals">${terminals}</g>
    <g class="layer-drag">${dragPath}</g>
  </svg>`;
}
