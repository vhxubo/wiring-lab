/**
 * 电工实操实训 SVG 矢量图生成器（纯函数，返回 SVG 字符串）
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CONTACT_NO = (x, y, closed, label, sub = '', labelBelow = false) => {
  const stroke = closed ? '#ef4444' : '#334155';
  const blade = closed ? `<line x1="${x}" y1="${y}" x2="${x + 24}" y2="${y}" stroke="${stroke}" stroke-width="3"/>` : `<line x1="${x}" y1="${y}" x2="${x + 22}" y2="${y - 14}" stroke="${stroke}" stroke-width="3"/>`;
  const ly = labelBelow ? y + 25 : y - 20;
  return `<g class="sch-contact">
    <line x1="${x - 8}" y1="${y}" x2="${x}" y2="${y}" stroke="${stroke}" stroke-width="3"/>
    <circle cx="${x}" cy="${y}" r="3" fill="#334155"/><circle cx="${x + 24}" cy="${y}" r="3" fill="#334155"/>
    ${blade}
    <line x1="${x + 24}" y1="${y}" x2="${x + 32}" y2="${y}" stroke="${stroke}" stroke-width="3"/>
    <text x="${x + 12}" y="${ly}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${esc(label)}</text>
    ${sub ? `<text x="${x + 12}" y="${labelBelow ? y - 12 : y + 24}" text-anchor="middle" font-size="10" fill="${closed ? '#b91c1c' : '#64748b'}">${esc(sub)}</text>` : ''}
  </g>`;
};

const CONTACT_NC = (x, y, closed, label, sub = '') => {
  // 常闭触头：斜刀常态搭接在触点间，按下/吸合时断开（此处 closed=true 表示导通状态）
  const stroke = closed ? '#ef4444' : '#334155';
  const open = !closed;
  const blade = open
    ? `<line x1="${x}" y1="${y - 16}" x2="${x + 24}" y2="${y + 4}" stroke="${stroke}" stroke-width="3"/>`
    : `<line x1="${x}" y1="${y}" x2="${x + 24}" y2="${y - 10}" stroke="${stroke}" stroke-width="3"/>`;
  const bar = open
    ? `<line x1="${x + 4}" y1="${y - 10}" x2="${x + 22}" y2="${y - 16}" stroke="#64748b" stroke-width="2"/>`
    : `<line x1="${x + 2}" y1="${y + 3}" x2="${x + 22}" y2="${y - 7}" stroke="${stroke}" stroke-width="2.4"/>`;
  return `<g class="sch-contact">
    <line x1="${x - 8}" y1="${y}" x2="${x}" y2="${y}" stroke="${stroke}" stroke-width="3"/>
    <circle cx="${x}" cy="${y}" r="3" fill="#334155"/><circle cx="${x + 24}" cy="${y}" r="3" fill="#334155"/>
    ${open ? blade : `<line x1="${x}" y1="${y}" x2="${x + 24}" y2="${y}" stroke="${stroke}" stroke-width="2.6"/>`}
    ${open ? `<line x1="${x}" y1="${y}" x2="${x + 16}" y2="${y - 10}" stroke="#64748b" stroke-width="1.6" stroke-dasharray="2 2"/>` : bar}
    <text x="${x + 12}" y="${y - 20}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a">${esc(label)}</text>
    ${sub ? `<text x="${x + 12}" y="${y + 26}" text-anchor="middle" font-size="10.5" fill="${open ? '#b91c1c' : '#475569'}">${esc(open ? '已断开' : sub)}</text>` : ''}
  </g>`;
};

/* ------------------------------ 万用表 ------------------------------ */

export function multimeterSvg({ mode = 'acV', range = 750, res, targetId = 'socket', reversed = false }) {
  const angles = { acV: 18, dcV: 58, ohm: 132, beep: 158 };
  const angle = angles[mode] || 18;
  let targetArt = '';
  if (targetId === 'socket') {
    targetArt = `<rect x="392" y="96" width="96" height="110" rx="12" fill="#fff" stroke="#64748b" stroke-width="2.5"/>
      <rect x="404" y="106" width="72" height="20" rx="4" fill="#f1f5f9"/><text x="440" y="120" text-anchor="middle" font-size="10" fill="#475569">通电插座 AC220V</text>
      <rect x="408" y="142" width="26" height="34" rx="4" fill="#1e293b"/><rect x="448" y="142" width="26" height="34" rx="4" fill="#1e293b"/>
      <text x="421" y="198" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">N</text>
      <text x="461" y="198" text-anchor="middle" font-size="11" font-weight="700" fill="#dc2626">L</text>`;
  } else if (targetId === 'battery') {
    targetArt = `<rect x="402" y="108" width="78" height="86" rx="8" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>
      <rect x="402" y="108" width="26" height="86" rx="6" fill="#1e293b"/>
      <text x="415" y="150" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">−</text>
      <text x="446" y="150" text-anchor="middle" font-size="14" font-weight="800" fill="#7c2d12">+</text>
      <text x="440" y="214" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">1.5V 干电池</text>`;
  } else if (targetId === 'resistor') {
    targetArt = `<line x1="386" y1="146" x2="412" y2="146" stroke="#94a3b8" stroke-width="4"/><line x1="468" y1="146" x2="494" y2="146" stroke="#94a3b8" stroke-width="4"/>
      <rect x="412" y="132" width="56" height="28" rx="5" fill="#fde68a" stroke="#b45309" stroke-width="2"/>
      <line x1="422" y1="132" x2="422" y2="160" stroke="#dc2626" stroke-width="4"/><line x1="432" y1="132" x2="432" y2="160" stroke="#111" stroke-width="4"/><line x1="442" y1="132" x2="442" y2="160" stroke="#dc2626" stroke-width="4"/>
      <text x="440" y="184" text-anchor="middle" font-size="11" fill="#334155">R ≈ 200Ω（已断电）</text>`;
  } else if (targetId === 'wire') {
    targetArt = `<path d="M 386 146 C 410 100, 470 100, 494 146" fill="none" stroke="#dc2626" stroke-width="9" stroke-linecap="round"/>
      <line x1="380" y1="146" x2="390" y2="146" stroke="#d97706" stroke-width="6"/><line x1="490" y1="146" x2="500" y2="146" stroke="#d97706" stroke-width="6"/>
      <text x="440" y="96" text-anchor="middle" font-size="11" fill="#334155">完好铜导线（已脱离电源）</text>`;
  } else if (targetId === 'switchOff') {
    targetArt = `<line x1="384" y1="156" x2="414" y2="156" stroke="#334155" stroke-width="4"/><line x1="466" y1="156" x2="496" y2="156" stroke="#334155" stroke-width="4"/>
      <circle cx="414" cy="156" r="4" fill="#334155"/><circle cx="466" cy="156" r="4" fill="#334155"/>
      <line x1="414" y1="156" x2="460" y2="126" stroke="#334155" stroke-width="4"/>
      <text x="440" y="192" text-anchor="middle" font-size="11" fill="#334155">开关处于断开状态</text>`;
  } else {
    targetArt = `<circle cx="440" cy="146" r="36" fill="#fef08a" stroke="#ca8a04" stroke-width="2.5"/><path d="M 426 156 L 434 136 L 446 152 L 454 136" fill="none" stroke="#b45309" stroke-width="2.5"/>
      <text x="440" y="204" text-anchor="middle" font-size="11" fill="#334155">通电灯头两端</text>`;
  }
  const leftTargetY = 146;
  const leftTip = targetId === 'socket' || targetId === 'battery' ? '418' : targetId === 'switchOff' || targetId === 'wire' || targetId === 'resistor' ? '390' : '420';
  const rightTip = targetId === 'socket' || targetId === 'battery' ? '462' : '488';
  return `<svg viewBox="0 0 520 300" class="prac-svg" role="img" aria-label="万用表测量示意图">
    <rect x="0" y="0" width="520" height="300" rx="12" fill="#f8fafc"/>
    <!-- 表笔连线 -->
    <path d="M 92 258 C 60 290, 340 286, ${leftTip} ${leftTargetY}" fill="none" stroke="${reversed ? '#dc2626' : '#1e293b'}" stroke-width="3"/>
    <path d="M 136 258 C 160 294, 420 290, ${rightTip} ${leftTargetY}" fill="none" stroke="#dc2626" stroke-width="3"/>
    <!-- 万用表机身 -->
    <rect x="46" y="22" width="136" height="248" rx="20" fill="#facc15" stroke="#a16207" stroke-width="3"/>
    <rect x="58" y="34" width="112" height="224" rx="14" fill="#334155"/>
    <!-- LCD -->
    <rect x="68" y="46" width="92" height="46" rx="5" fill="${res?.verdict === 'danger' ? '#fee2e2' : '#d9f99d'}" stroke="#0f172a" stroke-width="2"/>
    <text x="152" y="76" text-anchor="end" font-size="21" font-family="monospace" font-weight="800" fill="#0f172a">${esc(res?.reading || '----')}</text>
    <text x="70" y="60" font-size="8.5" font-family="monospace" fill="#334155">${esc((mode || '').replace('V', 'V'))}${res?.unit ? ' ' + esc(String(res.unit).slice(0, 3)) : ''}</text>
    <!-- 转盘 -->
    <circle cx="114" cy="154" r="44" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
    <text x="80" y="116" font-size="9" fill="#fff">~V</text><text x="136" y="118" font-size="9" fill="#fff">⎓V</text>
    <text x="146" y="172" font-size="9" fill="#fff">Ω</text><text x="72" y="172" font-size="9" fill="#fff">·)))</text>
    <g transform="rotate(${angle} 114 154)"><rect x="105" y="116" width="18" height="38" rx="5" fill="#facc15"/><line x1="114" y1="122" x2="114" y2="136" stroke="#1e293b" stroke-width="3"/></g>
    <text x="114" y="214" text-anchor="middle" font-size="9.5" fill="#cbd5e1">量程 ${esc(range)}</text>
    <circle cx="92" cy="240" r="6" fill="#111"/><text x="92" y="256" text-anchor="middle" font-size="8" fill="#fff">COM</text>
    <circle cx="136" cy="240" r="6" fill="#dc2626"/><text x="136" y="256" text-anchor="middle" font-size="8" fill="#fff">VΩ</text>
    <!-- 目标探头 -->
    <line x1="${leftTip}" y1="${leftTargetY}" x2="${Number(leftTip) - 8}" y2="${leftTargetY}" stroke="${reversed ? '#1e293b' : '#1e293b'}" stroke-width="5" stroke-linecap="round"/>
    <line x1="${rightTip}" y1="${leftTargetY}" x2="${Number(rightTip) + 8}" y2="${leftTargetY}" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>
    ${targetArt}
  </svg>`;
}

/* ------------------------------ 钳形电流表 ------------------------------ */

export function clampMeterSvg({ wires = 1, turns = 1, clampClosed = true, reading = '0.00 A' }) {
  const loops = Math.min(6, Math.max(1, Number(turns) || 1));
  let coils = '';
  for (let i = 0; i < loops; i++) {
    const dx = (i - (loops - 1) / 2) * 9;
    coils += `<ellipse cx="${165 + dx}" cy="112" rx="24" ry="42" fill="none" stroke="${wires === 2 ? '#7c3aed' : '#dc2626'}" stroke-width="4.5"/>`;
  }
  if (wires === 2) {
    coils += `<ellipse cx="165" cy="112" rx="44" ry="34" fill="none" stroke="#2563eb" stroke-width="4.5" stroke-dasharray="6 3"/>`;
  }
  const jawGap = clampClosed ? 0 : 14;
  return `<svg viewBox="0 0 480 300" class="prac-svg" role="img" aria-label="钳形电流表示意图">
    <rect width="480" height="300" rx="12" fill="#f8fafc"/>
    <!-- 钳口铁芯环 -->
    <g transform="translate(${jawGap / 2},0)"><path d="M 92 112 A 72 72 0 0 1 165 40 L 176 52 A 56 56 0 0 0 106 112 Z" fill="#475569" stroke="#1e293b" stroke-width="2"/></g>
    <g transform="translate(${-jawGap / 2},0)"><path d="M 92 112 A 72 72 0 0 0 165 184 L 176 172 A 56 56 0 0 1 106 112 Z" fill="#475569" stroke="#1e293b" stroke-width="2"/></g>
    <g transform="translate(${-jawGap / 2},0)"><path d="M 238 112 A 72 72 0 0 0 165 40 L 154 52 A 56 56 0 0 1 224 112 Z" fill="#64748b" stroke="#1e293b" stroke-width="2"/></g>
    <g transform="translate(${jawGap / 2},0)"><path d="M 238 112 A 72 72 0 0 1 165 184 L 154 172 A 56 56 0 0 0 224 112 Z" fill="#64748b" stroke="#1e293b" stroke-width="2"/></g>
    ${clampClosed ? `<circle cx="92" cy="112" r="3.5" fill="#22c55e"/>` : `<text x="88" y="34" font-size="11" fill="#dc2626" font-weight="700">钳口有缝隙!</text>`}
    ${coils}
    <!-- 手柄与表体 -->
    <rect x="132" y="176" width="66" height="106" rx="12" fill="#f97316" stroke="#9a3412" stroke-width="2.5"/>
    <rect x="142" y="196" width="46" height="28" rx="3" fill="#d9f99d" stroke="#1e293b" stroke-width="1.5"/>
    <text x="165" y="214" text-anchor="middle" font-size="9" font-family="monospace" font-weight="800" fill="#0f172a">${esc(reading.split(' ')[0])}</text>
    <circle cx="165" cy="250" r="12" fill="#1e293b"/><text x="165" y="254" text-anchor="middle" font-size="10" fill="#fff">A</text>
    <!-- 说明 -->
    <text x="272" y="96" font-size="14" font-weight="800" fill="#0f172a">钳入导体：${wires === 1 ? '1 根导线' : '2 根导线（L+N）'}</text>
    <text x="272" y="124" font-size="13" fill="#334155">绕线匝数：${loops} 匝</text>
    <text x="272" y="152" font-size="13" fill="#334155">钳口状态：${clampClosed ? '✔ 紧密闭合' : '✘ 未闭合'}</text>
    <rect x="268" y="174" width="190" height="56" rx="8" fill="#eff6ff" stroke="#bfdbfe"/>
    <text x="278" y="196" font-size="11.5" fill="#1e3a8a">口诀：测流“钳一根”，小流绕匝</text>
    <text x="278" y="216" font-size="11.5" fill="#1e3a8a">测完除以匝数，严禁测量中换挡</text>
  </svg>`;
}

/* ------------------------------ 标示牌小图 ------------------------------ */

export function signBadgeSvg(sign, size = 64) {
  const textLines = {
    'no-close': ['禁止合闸', '有人工作'],
    'stop-hv': ['止步', '高压危险'],
    'work-here': ['在此工作'],
    'climb-here': ['从此上下'],
    'no-climb': ['禁止攀登', '高压危险'],
    'must-ground': ['戴绝缘', '手套'],
  }[sign.id] || [sign.name.slice(0, 4)];
  if (sign.cat === 'forbid') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="#fff" stroke="#dc2626" stroke-width="6"/>
      <line x1="12" y1="12" x2="52" y2="52" stroke="#dc2626" stroke-width="6"/>
      <text x="32" y="30" text-anchor="middle" font-size="9.5" font-weight="800" fill="#111">${textLines[0]}</text>
      <text x="32" y="42" text-anchor="middle" font-size="9.5" font-weight="800" fill="#111">${textLines[1] || ''}</text>
    </svg>`;
  }
  if (sign.cat === 'warn') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <polygon points="32,4 60,56 4,56" fill="#facc15" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
      <text x="32" y="42" text-anchor="middle" font-size="20" font-weight="900" fill="#111">⚡</text>
    </svg>`;
  }
  if (sign.cat === 'instruct') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="#2563eb"/>
      <text x="32" y="28" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${textLines[0]}</text>
      <text x="32" y="43" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${textLines[1] || ''}</text>
    </svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="4" y="8" width="56" height="48" rx="5" fill="#16a34a"/>
    <text x="32" y="30" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${textLines[0]}</text>
    <text x="32" y="45" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${textLines[1] || ''}</text>
  </svg>`;
}

/* ------------------------------ 隐患场景 SVG ------------------------------ */

function sceneBoxArt() {
  return `
    <rect width="900" height="500" fill="#e8eef5"/>
    <text x="24" y="30" font-size="15" font-weight="800" fill="#1e3a8a">配电室 / 低压配电箱现场</text>
    <!-- 箱体 -->
    <rect x="50" y="40" width="380" height="395" rx="8" fill="#94a3b8" stroke="#334155" stroke-width="3"/>
    <rect x="64" y="54" width="352" height="366" rx="4" fill="#f1f5f9" stroke="#64748b"/>
    <text x="72" y="78" font-size="12" font-weight="700" fill="#475569">XL-21 动力配电箱（箱门敞开、箱内放工具抹布）</text>
    <!-- 箱内杂物 -->
    <rect x="330" y="390" width="72" height="24" rx="3" fill="#b45309"/><text x="366" y="407" text-anchor="middle" font-size="10" fill="#fff">杂物/油布</text>
    <!-- 铜丝代熔 -->
    <rect x="124" y="112" width="72" height="40" rx="4" fill="#1e293b"/>
    <path d="M 132 132 L 146 126 L 156 138 L 168 124 L 180 136 L 190 130" fill="none" stroke="#f97316" stroke-width="3.5"/>
    <text x="160" y="166" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">铜丝代替熔体</text>
    <!-- 漏保与旁路 -->
    <rect x="250" y="122" width="46" height="36" rx="4" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
    <rect x="268" y="128" width="10" height="16" rx="2" fill="#2563eb"/>
    <text x="273" y="118" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1d4ed8">漏保</text>
    <path d="M 244 128 L 238 168 L 308 168 L 308 128" fill="none" stroke="#ef4444" stroke-width="4"/>
    <text x="273" y="166" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626" stroke="#f1f5f9" stroke-width="3" paint-order="stroke">旁路线</text>
    <!-- C16 断路器 -->
    <rect x="124" y="180" width="70" height="44" rx="4" fill="#fff" stroke="#475569" stroke-width="1.8"/>
    <rect x="148" y="186" width="16" height="24" rx="2" fill="#22c55e"/>
    <text x="159" y="218" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">C16</text>
    <!-- N/PE 混接 -->
    <rect x="334" y="222" width="36" height="18" rx="3" fill="#3b82f6"/>
    <rect x="362" y="222" width="38" height="18" rx="3" fill="#22c55e"/>
    <circle cx="352" cy="231" r="4" fill="#e2e8f0"/><circle cx="380" cy="231" r="4" fill="#e2e8f0"/>
    <line x1="366" y1="224" x2="366" y2="238" stroke="#dc2626" stroke-width="3"/>
    <text x="368" y="254" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">N、PE 混接</text>
    <!-- 独立 PE 排接地 -->
    <rect x="442" y="222" width="58" height="22" rx="3" fill="#a3e635" stroke="#15803d" stroke-width="2"/>
    <path d="M 452 222 L 452 228 M 466 222 L 466 228 M 480 222 L 480 228" stroke="#15803d" stroke-width="3"/>
    <path d="M 470 244 L 470 286 L 58 286" fill="none" stroke="#65a30d" stroke-width="4" stroke-dasharray="8 3"/>
    <text x="470" y="212" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">专用 PE 排</text>
    <!-- 当心触电标志 -->
    <polygon points="465,62 498,104 432,104" fill="#facc15" stroke="#111" stroke-width="2"/>
    <text x="465" y="96" text-anchor="middle" font-size="20" font-weight="900">⚡</text>
    <!-- 底部护口 -->
    <circle cx="246" cy="436" r="9" fill="#1e293b"/><circle cx="276" cy="436" r="9" fill="#1e293b"/><circle cx="306" cy="436" r="9" fill="#1e293b"/>
    <line x1="246" y1="436" x2="246" y2="492" stroke="#dc2626" stroke-width="4"/>
    <line x1="276" y1="436" x2="276" y2="492" stroke="#2563eb" stroke-width="4"/>
    <line x1="306" y1="436" x2="306" y2="492" stroke="#65a30d" stroke-width="4"/>
    <text x="345" y="456" font-size="10" fill="#15803d" font-weight="700">护口保护</text>
    <!-- 开关控零 -->
    <rect x="590" y="82" width="38" height="52" rx="4" fill="#fff" stroke="#475569" stroke-width="2"/>
    <circle cx="609" cy="108" r="5" fill="#dc2626"/>
    <path d="M 392 100 L 598 100 L 598 134 L 660 134" fill="none" stroke="#2563eb" stroke-width="3.5"/>
    <path d="M 392 92 L 666 92 L 666 112" fill="none" stroke="#dc2626" stroke-width="3.5"/>
    <circle cx="666" cy="124" r="18" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
    <text x="646" y="156" font-size="11" font-weight="700" fill="#dc2626">火线绕过开关直入灯头</text>
    <!-- 一闸多机 -->
    <rect x="716" y="176" width="44" height="44" rx="4" fill="#fff" stroke="#334155" stroke-width="2"/>
    <rect x="730" y="184" width="14" height="18" fill="#22c55e"/>
    <path d="M 760 198 L 786 198 L 786 208" stroke="#dc2626" stroke-width="3" fill="none"/>
    <path d="M 760 198 L 826 198 L 826 208" stroke="#dc2626" stroke-width="3" fill="none"/>
    <circle cx="786" cy="228" r="20" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><text x="786" y="233" text-anchor="middle" font-size="12" font-weight="800">M1</text>
    <circle cx="826" cy="228" r="20" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><text x="826" y="233" text-anchor="middle" font-size="12" font-weight="800">M2</text>
    <text x="786" y="268" font-size="11" font-weight="700" fill="#dc2626">一个开关带两台电机</text>
    <!-- 绝缘破损 -->
    <line x1="422" y1="366" x2="570" y2="366" stroke="#dc2626" stroke-width="6"/>
    <rect x="494" y="358" width="34" height="16" fill="#e8eef5"/>
    <path d="M 494 366 L 502 362 L 508 370 L 516 362 L 524 368 L 528 366" fill="none" stroke="#f59e0b" stroke-width="3"/>
    <polygon points="514,344 520,354 532,352 524,362 528,372 514,364 502,372 506,360 498,352 510,354" fill="#facc15" stroke="#dc2626" stroke-width="1.5"/>
    <text x="516" y="398" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">铜芯外露打火</text>
    <!-- PE 断开电机 -->
    <rect x="708" y="358" width="78" height="48" rx="8" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
    <circle cx="742" cy="382" r="14" fill="#e2e8f0"/><text x="742" y="387" text-anchor="middle" font-size="13" font-weight="800">M</text>
    <path d="M 698 444 L 698 392 L 706 392" fill="none" stroke="#65a30d" stroke-width="4"/>
    <line x1="720" y1="388" x2="720" y2="372" stroke="#65a30d" stroke-width="4" stroke-dasharray="3 3"/>
    <line x1="709" y1="390" x2="719" y2="390" stroke="#dc2626" stroke-width="3"/>
    <text x="748" y="432" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">外壳 PE 未接通</text>
  `;
}

function sceneLightArt() {
  return `
    <rect width="900" height="500" fill="#f3efe7"/>
    <rect x="0" y="454" width="900" height="46" fill="#d6cfc2"/>
    <line x1="0" y1="454" x2="900" y2="454" stroke="#a8a29e" stroke-width="3"/>
    <text x="24" y="28" font-size="15" font-weight="800" fill="#78350f">居民室内照明与插座安装现场</text>
    <!-- 控零开关 -->
    <rect x="82" y="106" width="60" height="60" rx="5" fill="#fff" stroke="#64748b" stroke-width="2"/>
    <rect x="98" y="118" width="28" height="34" rx="4" fill="#e2e8f0"/>
    <path d="M 100 20 L 100 110" stroke="#2563eb" stroke-width="4"/>
    <path d="M 124 106 L 124 72 L 272 72" stroke="#dc2626" stroke-width="3.5" fill="none"/>
    <text x="118" y="186" font-size="11" font-weight="700" fill="#dc2626">蓝零线进开关</text>
    <!-- 灯头接反 -->
    <line x1="298" y1="10" x2="298" y2="44" stroke="#475569" stroke-width="5"/>
    <path d="M 276 78 L 276 118 Q 298 132 320 118 L 320 78" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
    <rect x="280" y="48" width="36" height="30" fill="#cbd5e1" stroke="#64748b"/>
    <line x1="280" y1="56" x2="316" y2="56" stroke="#475569" stroke-width="2"/><line x1="280" y1="64" x2="316" y2="64" stroke="#475569" stroke-width="2"/><line x1="280" y1="72" x2="316" y2="72" stroke="#475569" stroke-width="2"/>
    <path d="M 316 60 L 344 60 L 344 42" stroke="#dc2626" stroke-width="3.5" fill="none"/>
    <circle cx="344" cy="40" r="4" fill="#dc2626"/>
    <text x="298" y="154" text-anchor="middle" font-size="11" font-weight="700" fill="#dc2626">红线接螺纹口！</text>
    <!-- 穿管保护 -->
    <rect x="376" y="40" width="28" height="242" rx="4" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
    <line x1="368" y1="92" x2="412" y2="92" stroke="#64748b" stroke-width="3"/><line x1="368" y1="198" x2="412" y2="198" stroke="#64748b" stroke-width="3"/>
    <text x="390" y="296" text-anchor="middle" font-size="10" fill="#15803d">线管保护 ✓</text>
    <!-- 金属灯壳 PE -->
    <rect x="268" y="170" width="68" height="20" rx="4" fill="#94a3b8"/>
    <path d="M 284 170 L 284 160 L 320 160 L 320 170" stroke="#65a30d" stroke-width="3.5" fill="none"/>
    <text x="302" y="202" text-anchor="middle" font-size="9.5" fill="#15803d">外壳 PE 已接 ✓</text>
    <!-- 左火右零插座 -->
    <rect x="446" y="156" width="116" height="120" rx="10" fill="#fff" stroke="#64748b" stroke-width="2.5"/>
    <rect x="458" y="170" width="40" height="34" rx="4" fill="#1e293b"/><text x="478" y="192" text-anchor="middle" font-size="13" font-weight="800" fill="#fca5a5">火L</text>
    <rect x="510" y="170" width="40" height="34" rx="4" fill="#1e293b"/><text x="530" y="192" text-anchor="middle" font-size="13" font-weight="800" fill="#93c5fd">零N</text>
    <path d="M 478 204 L 478 252 L 422 252" fill="none" stroke="#dc2626" stroke-width="4"/>
    <path d="M 530 204 L 530 252 L 568 252" fill="none" stroke="#2563eb" stroke-width="4"/>
    <text x="504" y="270" text-anchor="middle" font-size="11" font-weight="700" fill="#dc2626">左火右零</text>
    <!-- PE 未接插座 -->
    <rect x="626" y="156" width="116" height="120" rx="10" fill="#fff" stroke="#64748b" stroke-width="2.5"/>
    <rect x="670" y="168" width="28" height="24" rx="3" fill="#1e293b"/>
    <rect x="640" y="204" width="32" height="36" rx="3" fill="#1e293b"/><rect x="696" y="204" width="32" height="36" rx="3" fill="#1e293b"/>
    <path d="M 684 168 L 684 138" stroke="#65a30d" stroke-width="4" stroke-dasharray="4 3"/>
    <line x1="674" y1="144" x2="694" y2="132" stroke="#dc2626" stroke-width="3"/><line x1="694" y1="144" x2="674" y2="132" stroke="#dc2626" stroke-width="3"/>
    <text x="684" y="270" text-anchor="middle" font-size="11" font-weight="700" fill="#dc2626">PE 地线悬空</text>
    <!-- 胶布松散 -->
    <path d="M 200 280 L 234 280 M 250 280 L 286 280" stroke="#dc2626" stroke-width="5"/>
    <path d="M 234 280 L 240 274 L 246 286 L 250 280" stroke="#f59e0b" stroke-width="3" fill="none"/>
    <path d="M 226 268 Q 242 254 258 268" stroke="#1f2937" stroke-width="6" fill="none" opacity="0.7"/>
    <path d="M 258 268 L 268 288" stroke="#1f2937" stroke-width="5"/>
    <text x="242" y="310" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">接头胶布脱落</text>
    <!-- 面板破裂 -->
    <rect x="74" y="322" width="80" height="92" rx="6" fill="#fff" stroke="#64748b" stroke-width="2"/>
    <path d="M 90 322 L 104 350 L 96 366 L 120 396 L 112 414" stroke="#1f2937" stroke-width="3" fill="none"/>
    <polygon points="112,360 154,364 154,394 118,390" fill="#f1f5f9" stroke="#dc2626" stroke-dasharray="3 2"/>
    <circle cx="136" cy="376" r="7" fill="#d97706"/>
    <text x="114" y="430" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">面板破裂露铜</text>
    <!-- 插排串接 -->
    <rect x="438" y="380" width="92" height="34" rx="6" fill="#fff" stroke="#475569" stroke-width="2"/>
    <circle cx="454" cy="397" r="6" fill="#334155"/><circle cx="478" cy="397" r="6" fill="#334155"/><circle cx="502" cy="397" r="6" fill="#334155"/>
    <rect x="528" y="402" width="54" height="26" rx="5" fill="#e2e8f0" stroke="#475569"/>
    <path d="M 484 380 Q 480 350 520 356 Q 552 360 544 402" stroke="#1e293b" stroke-width="3" fill="none"/>
    <path d="M 446 370 Q 442 358 450 348 M 462 370 Q 458 358 466 348" stroke="#ef4444" stroke-width="3" fill="none"/>
    <text x="506" y="450" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">插排串插排 超负荷</text>
    <!-- 30mA 漏保箱 -->
    <rect x="618" y="366" width="92" height="82" rx="6" fill="#f8fafc" stroke="#475569" stroke-width="2"/>
    <rect x="642" y="376" width="42" height="34" rx="3" fill="#fff" stroke="#2563eb" stroke-width="1.5"/>
    <rect x="658" y="382" width="10" height="18" fill="#2563eb"/>
    <text x="664" y="426" text-anchor="middle" font-size="11" font-weight="800" fill="#15803d">30mA 漏保 ✓</text>
    <!-- 规范插座 -->
    <rect x="770" y="326" width="92" height="94" rx="8" fill="#fff" stroke="#64748b" stroke-width="2"/>
    <rect x="804" y="334" width="24" height="18" rx="2" fill="#1e293b"/>
    <rect x="778" y="364" width="24" height="28" rx="2" fill="#1e293b"/><text x="790" y="383" text-anchor="middle" font-size="10" font-weight="800" fill="#60a5fa">N</text>
    <rect x="830" y="364" width="24" height="28" rx="2" fill="#1e293b"/><text x="842" y="383" text-anchor="middle" font-size="10" font-weight="800" fill="#f87171">L</text>
    <text x="816" y="432" text-anchor="middle" font-size="9.5" fill="#15803d">左零右火上接地 ✓</text>
    <!-- 低垂灯泡 -->
    <path d="M 806 10 L 806 118" stroke="#475569" stroke-width="3"/>
    <circle cx="806" cy="138" r="20" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
    <line x1="820" y1="160" x2="856" y2="160" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 2"/>
    <text x="836" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">距地仅约 1.3m</text>
  `;
}

function sceneSiteArt() {
  return `
    <rect width="900" height="500" fill="#eef2f6"/>
    <rect x="0" y="440" width="900" height="60" fill="#cbd5e1"/>
    <line x1="0" y1="440" x2="900" y2="440" stroke="#64748b" stroke-width="3"/>
    <text x="24" y="28" font-size="15" font-weight="800" fill="#0f172a">建筑施工临时用电现场（TN-S 三级配电）</text>
    <!-- 开关箱 100mA -->
    <rect x="96" y="104" width="94" height="116" rx="6" fill="#f8fafc" stroke="#334155" stroke-width="2.5"/>
    <rect x="108" y="114" width="70" height="54" rx="3" fill="#fff" stroke="#2563eb"/>
    <text x="143" y="134" text-anchor="middle" font-size="11" font-weight="800" fill="#dc2626">IΔn</text>
    <text x="143" y="156" text-anchor="middle" font-size="16" font-weight="900" fill="#dc2626">100mA</text>
    <text x="143" y="192" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">末端开关箱</text>
    <!-- PEN 合并 -->
    <path d="M 236 76 L 270 104 M 236 136 L 270 112" stroke="#2563eb" stroke-width="4" fill="none"/>
    <path d="M 236 102 L 270 108" stroke="#65a30d" stroke-width="5"/>
    <line x1="270" y1="108" x2="330" y2="108" stroke="#0ea5e9" stroke-width="6"/>
    <circle cx="270" cy="108" r="7" fill="#dc2626"/>
    <text x="286" y="146" font-size="10.5" font-weight="700" fill="#dc2626">PE+N 又合并</text>
    <!-- PE 串熔断器 -->
    <line x1="238" y1="224" x2="338" y2="224" stroke="#65a30d" stroke-width="5"/>
    <rect x="266" y="210" width="44" height="28" rx="4" fill="#fff" stroke="#dc2626" stroke-width="2"/>
    <text x="288" y="229" text-anchor="middle" font-size="11" font-weight="800" fill="#dc2626">FU</text>
    <text x="288" y="254" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">PE 线串熔丝!</text>
    <!-- 规范开关箱 -->
    <rect x="434" y="76" width="98" height="116" rx="6" fill="#f8fafc" stroke="#15803d" stroke-width="2.5"/>
    <rect x="448" y="88" width="28" height="38" fill="#fff" stroke="#334155"/><rect x="456" y="96" width="12" height="18" fill="#22c55e"/>
    <rect x="486" y="88" width="34" height="38" fill="#eff6ff" stroke="#2563eb"/><text x="503" y="112" text-anchor="middle" font-size="10" font-weight="800" fill="#2563eb">30mA</text>
    <line x1="446" y1="152" x2="520" y2="152" stroke="#65a30d" stroke-width="5"/>
    <text x="483" y="178" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">一机一闸一漏一箱 ✓</text>
    <!-- 重复接地 -->
    <path d="M 620 110 L 620 186 L 594 186" stroke="#65a30d" stroke-width="4" fill="none"/>
    <line x1="594" y1="184" x2="594" y2="214" stroke="#b45309" stroke-width="5"/>
    <path d="M 582 196 L 606 196 M 584 202 L 604 202 M 587 208 L 601 208" stroke="#b45309" stroke-width="2"/>
    <text x="624" y="228" font-size="10" font-weight="700" fill="#15803d">PE 重复接地 ✓</text>
    <!-- 36V 变压器 -->
    <rect x="714" y="72" width="104" height="76" rx="8" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
    <text x="766" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">隔离变压器</text>
    <text x="766" y="124" text-anchor="middle" font-size="15" font-weight="900" fill="#15803d">220→36V</text>
    <circle cx="766" cy="172" r="14" fill="#fef08a" stroke="#ca8a04"/><text x="766" y="202" text-anchor="middle" font-size="10" fill="#15803d">安全电压行灯 ✓</text>
    <!-- 易燃物堆 -->
    <rect x="90" y="326" width="90" height="16" fill="#b45309"/><rect x="98" y="342" width="96" height="16" fill="#92400e"/><rect x="86" y="358" width="104" height="18" fill="#b45309"/>
    <rect x="192" y="322" width="44" height="54" fill="#f8fafc" stroke="#94a3b8"/>
    <text x="160" y="392" font-size="10.5" font-weight="700" fill="#dc2626">配电箱旁堆易燃物</text>
    <!-- 灭火器欠压遮挡 -->
    <rect x="288" y="346" width="30" height="70" rx="8" fill="#dc2626"/>
    <circle cx="303" cy="336" r="9" fill="#fff" stroke="#111"/><path d="M 303 336 L 297 331" stroke="#dc2626" stroke-width="2"/>
    <rect x="266" y="322" width="26" height="98" fill="#d97706" stroke="#92400e"/>
    <text x="306" y="430" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">欠压被遮挡</text>
    <!-- 积水电缆 -->
    <ellipse cx="464" cy="424" rx="92" ry="20" fill="#60a5fa" opacity="0.75"/>
    <path d="M 370 414 Q 420 398 462 422 T 560 418" stroke="#1f2937" stroke-width="7" fill="none"/>
    <path d="M 454 418 L 464 408 L 470 420 L 478 410" stroke="#fde047" stroke-width="3" fill="none"/>
    <text x="464" y="384" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">电缆泡水拖地+破皮</text>
    <!-- 手持工具 -->
    <rect x="616" y="238" width="62" height="34" rx="6" fill="#2563eb"/>
    <rect x="648" y="268" width="20" height="34" rx="4" fill="#1d4ed8"/>
    <rect x="678" y="248" width="22" height="12" fill="#475569"/>
    <path d="M 616 254 C 604 290, 604 300, 592 316" stroke="#1f2937" stroke-width="3" fill="none" stroke-dasharray="5 3"/>
    <line x1="612" y1="230" x2="688" y2="230" stroke="#dc2626" stroke-width="2"/>
    <text x="658" y="318" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">Ⅰ类工具无 PE 线破损</text>
    <!-- 单人带电作业 -->
    <circle cx="806" cy="236" r="14" fill="#fbbf24" stroke="#92400e"/>
    <rect x="790" y="222" width="32" height="8" rx="3" fill="#eab308"/>
    <rect x="792" y="252" width="28" height="50" rx="5" fill="#475569"/>
    <line x1="792" y1="262" x2="768" y2="270" stroke="#475569" stroke-width="7"/>
    <line x1="798" y1="302" x2="796" y2="344" stroke="#334155" stroke-width="8"/><line x1="814" y1="302" x2="818" y2="344" stroke="#334155" stroke-width="8"/>
    <ellipse cx="806" cy="352" rx="46" ry="10" fill="#60a5fa" opacity="0.7"/>
    <rect x="744" y="232" width="26" height="46" fill="#cbd5e1" stroke="#334155"/>
    <polygon points="776,248 770,264 780,264 772,282 788,260 778,260" fill="#facc15" stroke="#dc2626" stroke-width="1"/>
    <text x="810" y="382" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">湿地徒手带电接线</text>
    <!-- 畅通安全通道 -->
    <rect x="708" y="392" width="160" height="42" rx="4" fill="#dcfce7" stroke="#16a34a"/>
    <path d="M 722 413 L 762 413 M 754 406 L 764 413 L 754 420" stroke="#15803d" stroke-width="3" fill="none"/>
    <text x="822" y="417" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">安全通道畅通 ✓</text>
  `;
}

export function hazardSceneSvg(scene, { found = [], wrong = [], hints = true } = {}) {
  const art = scene.id === 'box' ? sceneBoxArt() : scene.id === 'light' ? sceneLightArt() : sceneSiteArt();
  const ordered = [...scene.items].sort((a, b) => (a.id === 'b-door' ? -1 : b.id === 'b-door' ? 1 : 0));
  const overlays = ordered.map((it, idx) => {
    const isFound = found.includes(it.id);
    const isWrong = wrong.includes(it.id);
    const cls = isFound ? 'hz-found' : isWrong ? 'hz-wrong' : hints ? 'hz-hint' : '';
    const marker = isFound
      ? `<rect x="${it.x + 4}" y="${it.y + 4}" width="26" height="22" rx="5" fill="#16a34a"/><text x="${it.x + 17}" y="${it.y + 20}" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">✓</text>`
      : isWrong
        ? `<rect x="${it.x + 4}" y="${it.y + 4}" width="26" height="22" rx="5" fill="#ea580c"/><text x="${it.x + 17}" y="${it.y + 20}" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">✘</text>`
        : '';
    return `<g class="hz-item ${cls}" data-hz-item="${it.id}" style="cursor:pointer;pointer-events:all">
      <title>${isFound || isWrong ? esc(it.label) : '点击检查此处是否存在隐患'}</title>
      <rect class="hz-hit" x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="6" style="fill:rgba(255,255,255,0);pointer-events:all"/>
      ${marker}
    </g>`;
  }).join('');
  return `<svg viewBox="${scene.viewBox}" class="prac-svg hazard-svg" data-hints="${hints}" role="img" aria-label="${esc(scene.title)}">
    ${art}
    ${overlays}
  </svg>`;
}

/* ------------------------------ 电动机控制原理图 ------------------------------ */


export function motorSchematicSvg(res, mode) {
  const b = res.branches || {};
  const col = (on) => (on ? '#ef4444' : '#475569');
  const sw = (on) => (on ? 3.8 : 2.2);

  // 三极断路器与熔断器画在顶部三根水平母线上（x=80..118 为 QF，x=150..176 为 FU1）
  const busHead = `
    <rect x="16" y="8" width="948" height="352" rx="12" fill="#f8fafc" stroke="#e2e8f0"/>
    <text x="520" y="28" font-size="13" font-weight="800" fill="#0f172a">主回路（三相 AC 380V）</text>
    <!-- 三根水平母线：L1 y=52, L2 y=78, L3 y=104 -->
    <line x1="42" y1="52" x2="${mode === 'reverse' ? 360 : 276}" y2="52" stroke="#dc2626" stroke-width="3"/>
    <line x1="42" y1="78" x2="${mode === 'reverse' ? 330 : 248}" y2="78" stroke="#ca8a04" stroke-width="3"/>
    <line x1="42" y1="104" x2="${mode === 'reverse' ? 300 : 222}" y2="104" stroke="#2563eb" stroke-width="3"/>
    <text x="20" y="56" font-size="11" font-weight="800" fill="#dc2626">L1</text>
    <text x="20" y="82" font-size="11" font-weight="800" fill="#ca8a04">L2</text>
    <text x="20" y="108" font-size="11" font-weight="800" fill="#2563eb">L3</text>
    <!-- QF 三极触头 -->
    ${[52, 78, 104].map((y) => {
      const on = !res.qfTripped && res.power;
      return `<line x1="80" y1="${y}" x2="90" y2="${y}" stroke="#334155" stroke-width="3"/>
        ${on ? `<line x1="90" y1="${y}" x2="112" y2="${y}" stroke="#16a34a" stroke-width="3"/>` : `<line x1="90" y1="${y}" x2="110" y2="${y - 11}" stroke="#dc2626" stroke-width="3"/>`}
        <circle cx="90" cy="${y}" r="2.8" fill="#334155"/><circle cx="112" cy="${y}" r="2.8" fill="#334155"/>
        <line x1="112" y1="${y}" x2="150" y2="${y}" stroke="#334155" stroke-width="2.6"/>`;
    }).join('')}
    <rect x="80" y="40" width="32" height="76" fill="none" stroke="#64748b" stroke-dasharray="3 2"/>
    <text x="96" y="34" text-anchor="middle" font-size="11" font-weight="800" fill="${res.qfTripped ? '#dc2626' : '#15803d'}">QF${res.qfTripped ? '跳闸' : res.power ? '' : '分闸'}</text>
    <!-- FU1 三只熔断器 -->
    ${[52, 78, 104].map((y) => `<rect x="150" y="${y - 7}" width="26" height="14" rx="2" fill="#fff" stroke="#334155" stroke-width="1.8"/><line x1="151" y1="${y}" x2="175" y2="${y}" stroke="#dc2626" stroke-width="2"/>`).join('')}
    <text x="163" y="30" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">FU1</text>
    <text x="22" y="152" font-size="10.5" font-weight="700" fill="${res.qfTripped ? '#dc2626' : '#15803d'}">${res.qfTripped ? 'QF 跳闸断电' : res.power ? 'QF 合闸供电' : 'QF 手动分闸'}</text>
    <text x="22" y="172" font-size="10.5" font-weight="700" fill="#475569">FU1 短路保护</text>
  `;

  const motorArt = (cx, cy, labelX) => {
    const run = res.running;
    const dir = res.actualDir;
    const spinCls = run ? (dir === 'rev' ? 'motor-rotor spin-rev' : 'motor-rotor spin-fwd') : 'motor-rotor';
    const label = res.qfTripped ? 'QF 跳闸停电' : run ? (dir === 'rev' ? '↺ 反转运行中' : '↻ 正转运行中') : '⏹ 停止';
    const colTxt = run ? (dir === 'rev' ? '#1d4ed8' : '#15803d') : '#64748b';
    return `<g>
      ${run ? `<circle cx="${cx}" cy="${cy}" r="50" fill="#dcfce7" opacity="0.7"/>` : ''}
      <circle cx="${cx}" cy="${cy}" r="34" fill="${run ? '#f0fdf4' : '#e2e8f0'}" stroke="${run ? '#16a34a' : '#64748b'}" stroke-width="3"/>
      <g class="${spinCls}" style="transform-origin:${cx}px ${cy}px">
        <line x1="${cx - 22}" y1="${cy}" x2="${cx + 22}" y2="${cy}" stroke="#475569" stroke-width="4"/>
        <line x1="${cx}" y1="${cy - 22}" x2="${cx}" y2="${cy + 22}" stroke="#475569" stroke-width="4"/>
      </g>
      <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="16" font-weight="900" fill="#0f172a">M</text>
      <line x1="${cx + 34}" y1="${cy}" x2="${cx + 54}" y2="${cy}" stroke="#65a30d" stroke-width="3.5"/>
      <text x="${cx + 58}" y="${cy + 4}" font-size="10.5" font-weight="700" fill="#15803d">PE</text>
      <text x="${labelX || cx}" y="${cy + 56}" text-anchor="middle" font-size="13.5" font-weight="900" fill="${colTxt}">${label}</text>
    </g>`;
  };

  const blockKm = (x1, y1, name, on, labelRight, phaseLabels) => {
    // 三极主触头盒：宽 84、高 58，三极水平间距 26（x1, x1+26, x1+52）
    const ys = [y1 + 14, y1 + 29, y1 + 44];
    return `<g>
      <rect x="${x1 - 14}" y="${y1}" width="80" height="58" rx="5" fill="${on ? '#fef2f2' : '#fff'}" stroke="${on ? '#ef4444' : '#64748b'}" stroke-width="2"/>
      ${[0, 1, 2].map((i) => {
        const x = x1 + i * 26;
        const yc = ys[i];
        return on
          ? `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y1 + 58}" stroke="#ef4444" stroke-width="3"/>`
          : `<line x1="${x}" y1="${y1}" x2="${x}" y2="${yc - 4}" stroke="#334155" stroke-width="2.4"/><line x1="${x}" y1="${yc + 4}" x2="${x}" y2="${y1 + 58}" stroke="#334155" stroke-width="2.4"/><line x1="${x}" y1="${yc - 4}" x2="${x + 10}" y2="${yc + 7}" stroke="#334155" stroke-width="2.4"/>`;
      }).join('')}
      <line x1="${x1 - 8}" y1="${y1 + 29}" x2="${x1 + 52}" y2="${y1 + 29}" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3 2"/>
      <text x="${x1 + 76}" y="${y1 + 25}" font-size="12" font-weight="900" fill="#0f172a">${esc(name)}</text>
      <text x="${x1 + 76}" y="${y1 + 42}" font-size="11" font-weight="700" fill="${on ? '#dc2626' : '#64748b'}">${labelRight}</text>
      ${(phaseLabels || []).map((t, i) => `<text x="${x1 + i * 26}" y="${y1 - 7}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${t === 'L3' ? '#2563eb' : t === 'L2' ? '#ca8a04' : '#dc2626'}">${t}</text>`).join('')}
    </g>`;
  };

  let mainMid = '';
  let ctrlArt = '';

  if (mode === 'jog') {
    // KM 三极 x = 210, 236, 262（恰好对应母线 L1(48→52 的 x210 垂线无交叉：L1 左起 x210，L2 x236，L3 x262）
    const px = [210, 236, 262];
    // 输入垂线：L1 在 y=52，L2 在 y=78，L3 在 y=104，x 递增保证不交叉
    const feeds = `<line x1="210" y1="52" x2="210" y2="128" stroke="${col(b.main1Live)}" stroke-width="${sw(b.main1Live)}"/><circle cx="210" cy="52" r="3.5" fill="#dc2626"/>
      <line x1="236" y1="78" x2="236" y2="128" stroke="${col(b.main1Live)}" stroke-width="${sw(b.main1Live)}"/><circle cx="236" cy="78" r="3.5" fill="#ca8a04"/>
      <line x1="262" y1="104" x2="262" y2="128" stroke="${col(b.main1Live)}" stroke-width="${sw(b.main1Live)}"/><circle cx="262" cy="104" r="3.5" fill="#2563eb"/>`;
    mainMid = `
      ${feeds}
      ${blockKm(210, 128, 'KM 主触头', b.main1Live, b.main1Live ? '已吸合' : '释放分断')}
      <!-- FR 热元件三只（y=204..222） -->
      ${px.map((x) => `<line x1="${x}" y1="186" x2="${x}" y2="204" stroke="${col(b.main1Live)}" stroke-width="${sw(b.main1Live)}"/><rect x="${x - 8}" y="204" width="16" height="20" fill="${res.frTripped ? '#fee2e2' : '#fff7ed'}" stroke="#ea580c" stroke-width="2"/><line x1="${x}" y1="224" x2="${x}" y2="272" stroke="${col(b.main1Live)}" stroke-width="${sw(b.main1Live)}"/>`).join('')}
      <text x="286" y="220" font-size="11.5" font-weight="700" fill="${res.frTripped ? '#dc2626' : '#c2410c'}">FR 热元件 ${res.frTripped ? '（过载动作）' : ''}</text>
      ${motorArt(236, 308)}
    `;

    // 控制回路清晰梯形图
    const yMain = 496, yB = 432, yJ = 568;
    const c = b.ctrlSupply && b.stopClosed;
    ctrlArt = `
      <rect x="16" y="368" width="948" height="304" rx="12" fill="#ffffff" stroke="#e2e8f0"/>
      <text x="28" y="392" font-size="12.5" font-weight="800" fill="#0f172a">控制回路（AC380V 控制电源：FU2 → FR常闭 → SB1停止 → 点动/自锁）</text>
      <line x1="170" y1="384" x2="170" y2="654" stroke="#334155" stroke-width="4"/>
      <line x1="910" y1="384" x2="910" y2="654" stroke="#334155" stroke-width="4"/>
      <text x="170" y="384" text-anchor="middle" font-size="11" font-weight="900" fill="#dc2626">L1</text>
      <text x="910" y="384" text-anchor="middle" font-size="11" font-weight="900" fill="#ca8a04">L2</text>
      <!-- 公共干线 -->
      <line x1="170" y1="${yMain}" x2="214" y2="${yMain}" stroke="${col(b.ctrlSupply)}" stroke-width="${sw(b.ctrlSupply)}"/>
      <rect x="214" y="${yMain - 9}" width="22" height="18" rx="2" fill="#fff" stroke="#334155" stroke-width="2"/>
      <text x="225" y="${yMain + 25}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#334155">FU2</text>
      <line x1="236" y1="${yMain}" x2="264" y2="${yMain}" stroke="${col(b.ctrlSupply && b.frClosed)}" stroke-width="${sw(b.ctrlSupply && b.frClosed)}"/>
      ${CONTACT_NC(264, yMain, b.frClosed, 'FR 95-96', '过载保护')}
      <line x1="296" y1="${yMain}" x2="326" y2="${yMain}" stroke="${col(b.ctrlSupply && b.frClosed)}" stroke-width="${sw(b.ctrlSupply && b.frClosed)}"/>
      ${CONTACT_NC(326, yMain, b.stopClosed, 'SB1 停止', '常闭')}
      <line x1="358" y1="${yMain}" x2="402" y2="${yMain}" stroke="${col(c)}" stroke-width="${sw(c)}"/>
      <!-- 节点 X (402) 上至支路 A y=432 -->
      <line x1="402" y1="${yMain}" x2="402" y2="${yB}" stroke="${col(c)}" stroke-width="${sw(c)}"/>
      <line x1="402" y1="${yB}" x2="418" y2="${yB}" stroke="${col(c)}" stroke-width="${sw(c)}"/>
      ${CONTACT_NC(418, yB, b.sb3NcClosed, 'SB3 常闭', '点动断自锁')}
      <line x1="450" y1="${yB}" x2="490" y2="${yB}" stroke="${col(b.runBranchLive || (c && b.sb3NcClosed))}" stroke-width="${sw(b.runBranchLive || (c && b.sb3NcClosed))}"/>
      <!-- 并联：SB2 启动常开（上 y=408） ∥ KM 自锁常开（下 y=456） -->
      <path d="M 490 ${yB} L 490 408 L 510 408" fill="none" stroke="#334155" stroke-width="2.2"/>
      ${CONTACT_NO(510, 408, b.startClosed, 'SB2 启动', '')}
      <line x1="542" y1="408" x2="618" y2="408" stroke="${col(b.runBranchLive)}" stroke-width="${sw(b.runBranchLive)}"/>
      <path d="M 490 ${yB} L 490 456 L 510 456" fill="none" stroke="#334155" stroke-width="2.2"/>
      ${CONTACT_NO(510, 456, b.kmAuxNowClosed, 'KM 自锁', '', true)}
      <line x1="542" y1="456" x2="618" y2="456" stroke="${col(b.runBranchLive)}" stroke-width="${sw(b.runBranchLive)}"/>
      <line x1="490" y1="408" x2="490" y2="456" stroke="#334155" stroke-width="2.2"/>
      <line x1="618" y1="408" x2="618" y2="456" stroke="#334155" stroke-width="2.2"/>
      <line x1="618" y1="${yB}" x2="796" y2="${yB}" stroke="${col(b.runBranchLive)}" stroke-width="${sw(b.runBranchLive)}"/>
      <!-- 支路 B：点动 SB3 常开直达线圈（y=568） -->
      <line x1="402" y1="${yMain}" x2="402" y2="${yJ}" stroke="${col(c)}" stroke-width="${sw(c)}"/>
      <line x1="402" y1="${yJ}" x2="418" y2="${yJ}" stroke="${col(c)}" stroke-width="${sw(c)}"/>
      ${CONTACT_NO(418, yJ, b.sb3NoClosed, 'SB3 点动常开', '按住闭合')}
      <line x1="450" y1="${yJ}" x2="796" y2="${yJ}" stroke="${col(b.jogBranchLive)}" stroke-width="${sw(b.jogBranchLive)}"/>
      <!-- 节点 X、Z 连接点 -->
      <circle cx="402" cy="${yMain}" r="4" fill="#0f172a"/>
      <circle cx="796" cy="${yMain}" r="4" fill="#0f172a"/>
      <!-- 汇流 Z 总线至线圈 -->
      <line x1="796" y1="${yB}" x2="796" y2="${yJ}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
      <line x1="796" y1="${yMain}" x2="818" y2="${yMain}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
      <rect x="818" y="${yMain - 20}" width="60" height="40" rx="6" fill="${b.coil1Live ? '#fef08a' : '#f1f5f9'}" stroke="${b.coil1Live ? '#eab308' : '#475569'}" stroke-width="2.5"/>
      <text x="848" y="${yMain + 5}" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">KM</text>
      <text x="848" y="${yMain + 38}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${b.coil1Live ? '#b91c1c' : '#64748b'}">${b.coil1Live ? '带电吸合' : '失电释放'}</text>
      <line x1="878" y1="${yMain}" x2="910" y2="${yMain}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
    `;
  } else {
    // 正反转主回路：KM1 x=170,196,222；KM2 x=290,316,342（换相输入标签 L3 L2 L1）
    const f1 = b.main1Live, f2 = b.main2Live;
    const swap = res.wiring !== 'phase-not-swapped';
    mainMid = `
      <line x1="170" y1="52" x2="170" y2="128" stroke="${col(f1)}" stroke-width="${sw(f1)}"/><circle cx="170" cy="52" r="3.5" fill="#dc2626"/>
      <line x1="196" y1="78" x2="196" y2="128" stroke="${col(f1)}" stroke-width="${sw(f1)}"/><circle cx="196" cy="78" r="3.5" fill="#ca8a04"/>
      <line x1="222" y1="104" x2="222" y2="128" stroke="${col(f1)}" stroke-width="${sw(f1)}"/><circle cx="222" cy="104" r="3.5" fill="#2563eb"/>
      ${blockKm(170, 128, 'KM1 正转', f1, f1 ? '已吸合' : '分断')}
      <!-- KM2 输入线（正反转：L3 经 x290 从 y104 直落；L2 经 x316 从 y78 直落；L1 经 x342 从 y52 走线） -->
      ${swap
        ? `<path d="M 290 104 L 290 128" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="290" cy="104" r="3.5" fill="#2563eb"/>
           <path d="M 316 78 L 316 128" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="316" cy="78" r="3.5" fill="#ca8a04"/>
           <path d="M 342 52 L 342 112 L 342 128" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="342" cy="52" r="3.5" fill="#dc2626"/>`
        : `<line x1="290" y1="52" x2="290" y2="128" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="290" cy="52" r="3.5" fill="#dc2626"/>
           <line x1="316" y1="78" x2="316" y2="128" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="316" cy="78" r="3.5" fill="#ca8a04"/>
           <line x1="342" y1="104" x2="342" y2="128" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="342" cy="104" r="3.5" fill="#2563eb"/>`}
      ${blockKm(290, 128, 'KM2 反转', f2, f2 ? '已吸合' : '分断')}
      <text x="486" y="144" font-size="12" font-weight="800" fill="${swap ? '#1d4ed8' : '#dc2626'}">${swap ? 'KM2 换相：L1 与 L3 对调' : 'KM2 未换相（相序同 KM1）'}</text>
      <text x="486" y="165" font-size="11" fill="#475569">${swap ? '相序相反 → 电动机反转' : 'L1→U、L2→V、L3→W（方向不变）'}</text>
      <!-- 电机三相端子汇流轨：U y=226 (x452)，V y=240 (x486)，W y=254 (x520) -->
      <path d="M 170 186 L 170 226 L 452 226 L 452 264" fill="none" stroke="${col(f1)}" stroke-width="${sw(f1)}"/>
      <path d="M 196 186 L 196 240 L 486 240 L 486 264" fill="none" stroke="${col(f1)}" stroke-width="${sw(f1)}"/>
      <path d="M 222 186 L 222 254 L 520 254 L 520 264" fill="none" stroke="${col(f1)}" stroke-width="${sw(f1)}"/>
      ${swap
        ? `<path d="M 290 186 L 290 254" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="290" cy="254" r="3.8" fill="#ef4444"/>
           <path d="M 316 186 L 316 240" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="316" cy="240" r="3.8" fill="#ef4444"/>
           <path d="M 342 186 L 342 226" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="342" cy="226" r="3.8" fill="#ef4444"/>`
        : `<path d="M 290 186 L 290 226" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="290" cy="226" r="3.8" fill="#ef4444"/>
           <path d="M 316 186 L 316 240" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="316" cy="240" r="3.8" fill="#ef4444"/>
           <path d="M 342 186 L 342 254" stroke="${col(f2)}" stroke-width="${sw(f2)}"/><circle cx="342" cy="254" r="3.8" fill="#ef4444"/>`}
      <!-- FR 热元件在电机进线竖线上 -->
      ${[452, 486, 520].map((x) => `<rect x="${x - 7}" y="264" width="14" height="18" fill="${res.frTripped ? '#fee2e2' : '#fff7ed'}" stroke="#ea580c" stroke-width="2"/><line x1="${x}" y1="282" x2="${x}" y2="290" stroke="${col(f1 || f2)}" stroke-width="2.8"/>`).join('')}
      <text x="530" y="278" font-size="11" font-weight="700" fill="#c2410c">FR</text>
      ${motorArt(486, 324, 580)}
    `;

    // 正反转控制回路：上支路 yF=464，下支路 yR=588
    const yF = 464, yR = 588;
    const btnIntOff = res.wiring === 'no-btn-interlock' || res.wiring === 'interlock-bypassed';
    const elecIntOff = res.wiring === 'no-elec-interlock' || res.wiring === 'interlock-bypassed';
    const commonLive = b.ctrlSupply && b.stopClosed;
    const bypassNote = (x, y, show, normalSub) => show ? `<text x="${x + 12}" y="${y + 24}" text-anchor="middle" font-size="10" font-weight="900" fill="#dc2626">被短接!</text>` : `<text x="${x + 12}" y="${y + 24}" text-anchor="middle" font-size="10" fill="#64748b">${normalSub}</text>`;
    const bypassMark = (x, y, show) => show ? `<path d="M ${x - 6} ${y - 12} Q ${x + 12} ${y - 26} ${x + 30} ${y - 12}" fill="none" stroke="#dc2626" stroke-width="2.4"/><text x="${x + 12}" y="${y - 28}" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626">短接</text>` : '';

    ctrlArt = `
      <rect x="16" y="368" width="948" height="324" rx="12" fill="#ffffff" stroke="#e2e8f0"/>
      <text x="28" y="392" font-size="12.5" font-weight="800" fill="#0f172a">控制回路（按钮互锁 + 接触器常闭互锁双重保护）</text>
      <line x1="100" y1="380" x2="100" y2="678" stroke="#334155" stroke-width="4"/>
      <line x1="940" y1="380" x2="940" y2="678" stroke="#334155" stroke-width="4"/>
      <text x="100" y="378" text-anchor="middle" font-size="11" font-weight="900" fill="#dc2626">L1</text>
      <text x="940" y="378" text-anchor="middle" font-size="11" font-weight="900" fill="#ca8a04">L2</text>
      <!-- 公共串联储能：FU2 → FR NC → SB1 NC -->
      <line x1="100" y1="${yF}" x2="136" y2="${yF}" stroke="${col(commonLive)}" stroke-width="${sw(commonLive)}"/>
      <rect x="136" y="${yF - 9}" width="22" height="18" rx="2" fill="#fff" stroke="#334155" stroke-width="2"/>
      <text x="147" y="${yF + 25}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#334155">FU2</text>
      <line x1="158" y1="${yF}" x2="184" y2="${yF}" stroke="${col(commonLive)}" stroke-width="${sw(commonLive)}"/>
      ${CONTACT_NC(184, yF, b.frClosed && b.ctrlSupply, 'FR 常闭', '95-96')}
      <line x1="216" y1="${yF}" x2="244" y2="${yF}" stroke="${col(commonLive && b.frClosed)}" stroke-width="${sw(commonLive && b.frClosed)}"/>
      ${CONTACT_NC(244, yF, b.stopClosed, 'SB1 停止', '常闭')}
      <line x1="276" y1="${yF}" x2="330" y2="${yF}" stroke="${col(commonLive)}" stroke-width="${sw(commonLive)}"/>
      <circle cx="330" cy="${yF}" r="4" fill="#0f172a"/>
      <!-- 公共节点竖直下引至反转支路 -->
      <line x1="330" y1="${yF}" x2="330" y2="${yR}" stroke="${col(commonLive)}" stroke-width="${sw(commonLive)}"/>
      <line x1="330" y1="${yR}" x2="358" y2="${yR}" stroke="${col(commonLive)}" stroke-width="${sw(commonLive)}"/>

      <!-- 正转支路 yF：SB3 常闭(按钮互锁) → [SB2 ∥ KM1] → KM2 常闭(电气互锁) → KM1 线圈 -->
      ${CONTACT_NC(358, yF, b.sbRevNcClosed, 'SB3 常闭', '')}
      ${bypassNote(358, yF, btnIntOff, '按钮互锁')}
      ${bypassMark(358, yF, btnIntOff)}
      <line x1="390" y1="${yF}" x2="434" y2="${yF}" stroke="${col(commonLive && b.fwdBtnInterlockClosed)}" stroke-width="${sw(commonLive && b.fwdBtnInterlockClosed)}"/>
      <path d="M 434 ${yF} L 434 ${yF - 24} L 460 ${yF - 24}" fill="none" stroke="#334155" stroke-width="2"/>
      ${CONTACT_NO(460, yF - 24, b.sbStartNoClosed, 'SB2 正转', '')}
      <line x1="492" y1="${yF - 24}" x2="548" y2="${yF - 24}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
      <path d="M 434 ${yF} L 434 ${yF + 24} L 460 ${yF + 24}" fill="none" stroke="#334155" stroke-width="2"/>
      ${CONTACT_NO(460, yF + 24, b.km1AuxNoClosed, 'KM1 自锁', '', true)}
      <line x1="492" y1="${yF + 24}" x2="548" y2="${yF + 24}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
      <line x1="434" y1="${yF - 24}" x2="434" y2="${yF + 24}" stroke="#334155" stroke-width="2"/>
      <line x1="548" y1="${yF - 24}" x2="548" y2="${yF + 24}" stroke="#334155" stroke-width="2"/>
      <line x1="548" y1="${yF}" x2="596" y2="${yF}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
      ${CONTACT_NC(596, yF, b.km2AuxNcClosed, 'KM2 常闭', '')}
      ${bypassNote(596, yF, elecIntOff, '电气互锁')}
      ${bypassMark(596, yF, elecIntOff)}
      <line x1="628" y1="${yF}" x2="792" y2="${yF}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>
      <rect x="792" y="${yF - 19}" width="66" height="38" rx="6" fill="${b.coil1Live ? '#dcfce7' : '#f1f5f9'}" stroke="${b.coil1Live ? '#16a34a' : '#475569'}" stroke-width="2.4"/>
      <text x="825" y="${yF + 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">KM1</text>
      <line x1="858" y1="${yF}" x2="940" y2="${yF}" stroke="${col(b.coil1Live)}" stroke-width="${sw(b.coil1Live)}"/>

      <!-- 反转支路 yR：SB2 常闭(按钮互锁) → [SB3 ∥ KM2] → KM1 常闭(电气互锁) → KM2 线圈 -->
      ${CONTACT_NC(358, yR, b.sbStartNcClosed, 'SB2 常闭', '')}
      ${bypassNote(358, yR, btnIntOff, '按钮互锁')}
      ${bypassMark(358, yR, btnIntOff)}
      <line x1="390" y1="${yR}" x2="434" y2="${yR}" stroke="${col(commonLive && b.revBtnInterlockClosed)}" stroke-width="${sw(commonLive && b.revBtnInterlockClosed)}"/>
      <path d="M 434 ${yR} L 434 ${yR - 24} L 460 ${yR - 24}" fill="none" stroke="#334155" stroke-width="2"/>
      ${CONTACT_NO(460, yR - 24, b.sbRevNoClosed, 'SB3 反转', '')}
      <line x1="492" y1="${yR - 24}" x2="548" y2="${yR - 24}" stroke="${col(b.coil2Live)}" stroke-width="${sw(b.coil2Live)}"/>
      <path d="M 434 ${yR} L 434 ${yR + 24} L 460 ${yR + 24}" fill="none" stroke="#334155" stroke-width="2"/>
      ${CONTACT_NO(460, yR + 24, b.km2AuxNoClosed, 'KM2 自锁', '', true)}
      <line x1="492" y1="${yR + 24}" x2="548" y2="${yR + 24}" stroke="${col(b.coil2Live)}" stroke-width="${sw(b.coil2Live)}"/>
      <line x1="434" y1="${yR - 24}" x2="434" y2="${yR + 24}" stroke="#334155" stroke-width="2"/>
      <line x1="548" y1="${yR - 24}" x2="548" y2="${yR + 24}" stroke="#334155" stroke-width="2"/>
      <line x1="548" y1="${yR}" x2="596" y2="${yR}" stroke="${col(b.coil2Live)}" stroke-width="${sw(b.coil2Live)}"/>
      ${CONTACT_NC(596, yR, b.km1AuxNcClosed, 'KM1 常闭', '')}
      ${bypassNote(596, yR, elecIntOff, '电气互锁')}
      ${bypassMark(596, yR, elecIntOff)}
      <line x1="628" y1="${yR}" x2="792" y2="${yR}" stroke="${col(b.coil2Live)}" stroke-width="${sw(b.coil2Live)}"/>
      <rect x="792" y="${yR - 19}" width="66" height="38" rx="6" fill="${b.coil2Live ? '#dbeafe' : '#f1f5f9'}" stroke="${b.coil2Live ? '#2563eb' : '#475569'}" stroke-width="2.4"/>
      <text x="825" y="${yR + 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">KM2</text>
      <line x1="858" y1="${yR}" x2="940" y2="${yR}" stroke="${col(b.coil2Live)}" stroke-width="${sw(b.coil2Live)}"/>
    `;
  }

  const shortOverlay = res.shortCircuit
    ? `<g><rect x="430" y="38" width="330" height="82" rx="12" fill="#fee2e2" stroke="#dc2626" stroke-width="3"/>
       <text x="595" y="70" text-anchor="middle" font-size="17" font-weight="900" fill="#dc2626">⚡ 相间短路！QF 已跳闸！</text>
       <text x="595" y="98" text-anchor="middle" font-size="12.5" font-weight="700" fill="#991b1b">KM1 与 KM2 同时吸合使 L1–L3 直接短接</text></g>`
    : '';

  return `<svg viewBox="0 0 980 ${mode === 'jog' ? 688 : 708}" class="prac-svg motor-svg" role="img" aria-label="电动机控制电路原理图">
    <rect width="980" height="${mode === 'jog' ? 688 : 708}" fill="#f8fafc" rx="12"/>
    ${busHead}
    ${mainMid}
    ${ctrlArt}
    ${shortOverlay}
  </svg>`;
}

function kmTextColor(on) { return on ? '#dc2626' : '#475569'; }
function wiringSwapNotCrossed(w) { return w === 'phase-not-swapped'; }

/* ------------------------------ 单相电能表 ------------------------------ */

export function energyMeterSvg({ map = {}, power = false, meterDir = 'forward', lampOk = true, switchOnNeutral = false }) {
  const tx = { 1: 110, 2: 205, 3: 335, 4: 430 };
  const sx = { L_in: 62, N_in: 180, lampL: 390, lampN: 500 };
  const cols = { L_in: '#dc2626', N_in: '#2563eb', lampL: '#dc2626', lampN: '#2563eb' };
  const labels = { L_in: '火线进 L', N_in: '零线进 N', lampL: '去灯火线(经开关)', lampN: '去灯零线' };
  const wires = Object.entries(map).map(([src, term], i) => {
    const x1 = sx[src] || 100, x2 = tx[term] || 110;
    const yMid = 248 + i * 18;
    return `<path d="M ${x1} 344 L ${x1} ${yMid} L ${x2} ${yMid} L ${x2} 212" fill="none" stroke="${cols[src] || '#333'}" stroke-width="4"/>`;
  }).join('');
  const lampOn = power && lampOk;
  const spinCls = power && meterDir !== 'stop' ? (meterDir === 'reverse' ? 'disc-rotor spin-rev' : 'disc-rotor spin-fwd') : 'disc-rotor';
  return `<svg viewBox="0 0 560 410" class="prac-svg" role="img" aria-label="单相电能表接线图">
    <rect width="560" height="410" rx="12" fill="#f8fafc"/>
    <!-- 开关位置示意 -->
    ${switchOnNeutral
      ? `<rect x="${sx.lampN - 22}" y="302" width="44" height="20" rx="3" fill="#fff" stroke="#dc2626" stroke-width="2"/><text x="${sx.lampN}" y="292" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">开关在零线上!</text>`
      : `<rect x="${sx.lampL - 24}" y="302" width="48" height="20" rx="3" fill="#fff" stroke="#16a34a" stroke-width="2"/><text x="${sx.lampL}" y="292" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">开关控火 ✓</text>`}
    <!-- 电能表主体 -->
    <rect x="62" y="20" width="416" height="192" rx="12" fill="#f1f5f9" stroke="#475569" stroke-width="3"/>
    <rect x="78" y="34" width="384" height="100" rx="8" fill="#fff" stroke="#94a3b8" stroke-width="2"/>
    <text x="270" y="56" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">单相感应式电能表 DD 型（1、3 进，2、4 出）</text>
    <!-- 计度器窗口 -->
    <rect x="150" y="66" width="180" height="28" rx="4" fill="#1e293b"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${156 + i * 33}" y="70" width="28" height="20" fill="#fff" rx="2"/><text x="${170 + i * 33}" y="85" text-anchor="middle" font-size="14" font-weight="800" fill="#0f172a">${[0, 1, 2, 8, 6][i]}</text>`).join('')}
    <!-- 铝盘 -->
    <circle cx="270" cy="112" r="14" fill="#cbd5e1"/>
    <ellipse cx="270" cy="114" rx="110" ry="10" fill="#e2e8f0" stroke="#64748b"/>
    <g class="${spinCls}" style="transform-origin:270px 114px"><line x1="168" y1="114" x2="372" y2="114" stroke="#dc2626" stroke-width="2"/><circle cx="270" cy="114" r="5" fill="#334155"/></g>
    <!-- 底部 4 个接线端子 -->
    ${[1, 2, 3, 4].map((n) => `<rect x="${tx[n] - 30}" y="182" width="60" height="30" rx="4" fill="${n === 1 || n === 2 ? '#fef2f2' : '#eff6ff'}" stroke="#475569" stroke-width="2"/>
      <circle cx="${tx[n]}" cy="194" r="6" fill="#d97706" stroke="#78350f"/>
      <text x="${tx[n]}" y="230" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">${n}</text>`).join('')}
    <text x="${tx[1]}" y="246" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">火线进</text>
    <text x="${tx[2]}" y="246" text-anchor="middle" font-size="10.5" font-weight="700" fill="#dc2626">火线出</text>
    <text x="${tx[3]}" y="246" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2563eb">零线进</text>
    <text x="${tx[4]}" y="246" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2563eb">零线出</text>
    ${wires}
    <!-- 外部电源与灯 -->
    ${Object.keys(sx).map((k) => `<circle cx="${sx[k]}" cy="350" r="6" fill="${cols[k]}"/><text x="${sx[k]}" y="374" text-anchor="middle" font-size="11" font-weight="800" fill="${cols[k]}">${labels[k]}</text>`).join('')}
    <!-- 灯 -->
    <circle cx="445" cy="392" r="15" fill="${lampOn ? '#facc15' : '#e2e8f0'}" stroke="${lampOn ? '#ca8a04' : '#64748b'}" stroke-width="2"/>
    <text x="445" y="397" text-anchor="middle" font-size="10" font-weight="800" fill="#78350f">灯</text>
    ${meterDir === 'reverse' && power ? `<text x="270" y="152" text-anchor="middle" font-size="14" font-weight="900" fill="#dc2626">⚠ 铝盘反转（倒走字）！</text>` : ''}
  </svg>`;
}

/* ------------------------------ 电流互感器 ------------------------------ */

export function ctSvg({ primarySeries = true, secondaryOpen = false, secondaryGrounded = true, ammeterSeries = true, danger = false }) {
  return `<svg viewBox="0 0 520 280" class="prac-svg" role="img" aria-label="电流互感器接线示意图">
    <rect width="520" height="280" rx="12" fill="#f8fafc"/>
    <!-- 一次主回路 -->
    ${primarySeries
      ? `<line x1="30" y1="78" x2="490" y2="78" stroke="#dc2626" stroke-width="8"/><text x="34" y="64" font-size="12" font-weight="800" fill="#dc2626">一次主回路 L1（串联穿过互感器铁芯窗口）</text>`
      : `<path d="M 30 78 L 150 78 L 150 52 L 370 52 L 370 78 L 490 78" fill="none" stroke="#dc2626" stroke-width="8"/><path d="M 150 52 L 150 118 L 370 118 L 370 52" fill="none" stroke="#dc2626" stroke-width="6" stroke-dasharray="6 4"/><text x="260" y="40" text-anchor="middle" font-size="12" font-weight="900" fill="#dc2626">⚠ 互感器被并接/旁路短路！</text>`}
    <!-- CT 铁芯环 -->
    <circle cx="260" cy="78" r="56" fill="none" stroke="#475569" stroke-width="26"/>
    <circle cx="260" cy="78" r="56" fill="none" stroke="#64748b" stroke-width="2"/>
    <text x="260" y="152" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">电流互感器 TA</text>
    <!-- 二次绕组与端子 -->
    <path d="M 230 118 L 230 184 L ${ammeterSeries ? 150 : 160} 184" fill="none" stroke="#334155" stroke-width="3"/>
    <path d="M 290 118 L 290 184 L ${ammeterSeries ? 370 : 340} 184" fill="none" stroke="#334155" stroke-width="3"/>
    <circle cx="230" cy="184" r="5" fill="#b45309"/><circle cx="290" cy="184" r="5" fill="#b45309"/>
    <text x="220" y="176" font-size="11" font-weight="800" fill="#334155">K1</text><text x="296" y="176" font-size="11" font-weight="800" fill="#334155">K2</text>
    <!-- 电流表回路（K1 → A → K2 串联） -->
    ${ammeterSeries
      ? `<line x1="230" y1="184" x2="180" y2="184" stroke="${secondaryOpen ? '#dc2626' : '#334155'}" stroke-width="3"/>
         <line x1="180" y1="184" x2="180" y2="184" stroke="#334155" stroke-width="3"/>
         <path d="M 180 184 L 180 156 L 238 156 M 282 156 L 338 156 L 338 184 L 290 184" fill="none" stroke="${secondaryOpen ? '#dc2626' : '#334155'}" stroke-width="3"/>
         ${!secondaryOpen ? `<line x1="180" y1="184" x2="180" y2="184" stroke="#334155" stroke-width="3"/>` : ''}
         <rect x="154" y="140" width="52" height="32" rx="4" fill="#fff" stroke="#334155"/>
         <circle cx="180" cy="156" r="0.1" fill="none"/>
         ${secondaryOpen ? `<line x1="180" y1="156" x2="180" y2="184" stroke="#dc2626" stroke-width="3" stroke-dasharray="4 3"/><text x="180" y="132" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">二次回路断开!</text>` : ''}
         <circle cx="260" cy="156" r="22" fill="#fff" stroke="${secondaryOpen ? '#dc2626' : '#16a34a'}" stroke-width="3"/>
         <text x="260" y="162" text-anchor="middle" font-size="15" font-weight="900" fill="#0f172a">A</text>
         ${!secondaryOpen ? `<line x1="180" y1="156" x2="238" y2="156" stroke="#16a34a" stroke-width="3"/><line x1="282" y1="156" x2="338" y2="156" stroke="#16a34a" stroke-width="3"/>` : ''}
         ${secondaryOpen ? `<line x1="234" y1="156" x2="246" y2="146" stroke="#dc2626" stroke-width="3"/><line x1="286" y1="156" x2="274" y2="146" stroke="#dc2626" stroke-width="3"/>
         <polygon points="260,96 268,114 288,112 274,128 280,148 260,136 240,148 246,128 232,112 252,114" fill="#facc15" stroke="#dc2626" stroke-width="2"/>
         <text x="388" y="110" font-size="13" font-weight="900" fill="#dc2626">⚡ 二次开路数千伏高压!</text>` : ''}`
      : `<path d="M 230 184 L 140 184 L 140 224 L 380 224 L 380 184 L 290 184" fill="none" stroke="#dc2626" stroke-width="3"/>
         <circle cx="260" cy="224" r="20" fill="#fff" stroke="#dc2626" stroke-width="2.5"/><text x="260" y="230" text-anchor="middle" font-size="13" font-weight="900">A</text>
         <text x="260" y="262" text-anchor="middle" font-size="11" font-weight="700" fill="#dc2626">⚠ 电流表被并联在二次两端（接线错误）</text>`}
    <!-- 二次接地 -->
    ${secondaryGrounded
      ? `<path d="M 290 184 L 420 184 L 420 224 M 406 224 L 434 224 M 411 231 L 429 231 M 415 238 L 425 238" fill="none" stroke="#16a34a" stroke-width="3"/><text x="440" y="232" font-size="11" font-weight="700" fill="#15803d">可靠接地</text>`
      : `<path d="M 290 184 L 400 184" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="4 3"/><text x="410" y="224" font-size="11" font-weight="700" fill="#dc2626">未接地!</text>`}
  </svg>`;
}

/* ------------------------------ 导线连接步骤图 ------------------------------ */

const INS = '#2563eb';
const CU = '#d97706';

export function wireJoinSvg(joinId, stepIndex = 0) {
  let art = '';
  const label = (x, y, t, c = '#0f172a') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="13" font-weight="800" fill="${c}">${esc(t)}</text>`;
  const arrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#dc2626" stroke-width="2.5" marker-end="url(#arrRed)"/>`;
  const defs = `<defs><marker id="arrRed" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#dc2626"/></marker></defs>`;

  if (joinId === 'straight') {
    if (stepIndex === 0) {
      art = `<line x1="40" y1="130" x2="240" y2="130" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <line x1="238" y1="130" x2="330" y2="130" stroke="${CU}" stroke-width="9"/>
        <line x1="360" y1="130" x2="452" y2="130" stroke="${CU}" stroke-width="9"/>
        <line x1="450" y1="130" x2="560" y2="130" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <line x1="238" y1="80" x2="330" y2="80" stroke="#dc2626" stroke-width="1.8"/><text x="284" y="72" text-anchor="middle" font-size="13" font-weight="700" fill="#dc2626">剥线约 50～80 mm</text>
        ${label(300, 210, '剥线钳切口平整，不伤铜芯、不留下划痕')}`;
    } else if (stepIndex === 1) {
      art = `<line x1="50" y1="130" x2="252" y2="130" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <line x1="550" y1="130" x2="348" y2="130" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <path d="M 252 130 L 356 112" stroke="${CU}" stroke-width="9" stroke-linecap="round"/>
        <path d="M 348 130 L 244 146" stroke="${CU}" stroke-width="9" stroke-linecap="round"/>
        <circle cx="300" cy="129" r="34" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"/>
        ${label(300, 208, '在离绝缘切口约 3 mm 处 X 形交叉，互绕 2～3 圈')}`;
    } else if (stepIndex === 2) {
      let loops = '';
      for (let i = 0; i < 6; i++) {
        const x = 230 + i * 11;
        loops += `<ellipse cx="${x}" cy="130" rx="5" ry="14" fill="none" stroke="${CU}" stroke-width="4"/>`;
      }
      for (let i = 0; i < 6; i++) {
        const x = 320 + i * 11;
        loops += `<ellipse cx="${x}" cy="130" rx="5" ry="14" fill="none" stroke="${CU}" stroke-width="4"/>`;
      }
      art = `<line x1="50" y1="130" x2="230" y2="130" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <line x1="370" y1="130" x2="550" y2="130" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <line x1="226" y1="130" x2="376" y2="130" stroke="${CU}" stroke-width="8"/>${loops}
        ${label(300, 206, '一端缠绕 5～6 圈后剪平线头，另一端同样紧密缠绕')}`;
    } else if (stepIndex === 3) {
      art = `<line x1="60" y1="120" x2="250" y2="120" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <line x1="540" y1="120" x2="350" y2="120" stroke="${INS}" stroke-width="22" stroke-linecap="round"/>
        <rect x="248" y="106" width="104" height="28" rx="10" fill="${CU}"/>
        ${arrow(200, 120, 96, 120)}${arrow(400, 120, 504, 120)}
        <circle cx="300" cy="186" r="20" fill="#16a34a"/><text x="300" y="194" text-anchor="middle" font-size="22" font-weight="900" fill="#fff">✓</text>
        ${label(300, 228, '双手轻拉无松脱、无刺头毛刺，机械强度达标')}`;
    } else {
      art = `<line x1="50" y1="120" x2="195" y2="120" stroke="${INS}" stroke-width="24" stroke-linecap="round"/>
        <line x1="550" y1="120" x2="405" y2="120" stroke="${INS}" stroke-width="24" stroke-linecap="round"/>
        <rect x="192" y="98" width="216" height="44" rx="8" fill="#1f2937" stroke="#0f172a" stroke-width="2"/>
        ${[222, 248, 274, 300, 326, 352, 378].map((x) => `<line x1="${x}" y1="99" x2="${x}" y2="141" stroke="#4b5563" stroke-width="2"/>`).join('')}
        <line x1="176" y1="76" x2="422" y2="76" stroke="#2563eb" stroke-width="2"/>
        ${label(300, 66, '胶布每圈压叠上一圈 1/2 宽度（半叠包），两端伸出原绝缘 ≥20 mm', '#1d4ed8')}
        ${label(300, 190, '先内后外缠 2 层以上，末端回程压紧封口')}`;
    }
  } else if (joinId === 'tJoint') {
    if (stepIndex === 0) {
      art = `<line x1="50" y1="120" x2="252" y2="120" stroke="${INS}" stroke-width="22"/><line x1="348" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="22"/>
        <line x1="252" y1="120" x2="348" y2="120" stroke="${CU}" stroke-width="8"/>
        <line x1="300" y1="120" x2="300" y2="60" stroke="${CU}" stroke-width="8"/>
        <line x1="300" y1="60" x2="300" y2="26" stroke="${CU}" stroke-width="8"/>
        <line x1="300" y1="44" x2="300" y2="24" stroke="#22c55e" stroke-width="0"/>
        ${label(300, 214, '干线剥削约 40mm 不断线芯；支线端剥线约 60mm')}`;
    } else if (stepIndex === 1) {
      art = `<line x1="50" y1="120" x2="550" y2="120" stroke="${CU}" stroke-width="8"/>
        <line x1="50" y1="120" x2="180" y2="120" stroke="${INS}" stroke-width="22"/><line x1="420" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="22"/>
        <path d="M 300 34 L 300 112 C 300 132 268 132 272 114 C 276 96 324 96 328 114" fill="none" stroke="${CU}" stroke-width="8"/>
        <circle cx="300" cy="120" r="46" fill="none" stroke="#dc2626" stroke-dasharray="4 4" stroke-width="2"/>
        ${label(300, 208, '支线环绕干线先打一个自锁结，承受拉力不脱开')}`;
    } else if (stepIndex === 2) {
      let wraps = '';
      for (let i = 0; i < 8; i++) wraps += `<ellipse cx="${268 + i * 9}" cy="120" rx="4" ry="15" fill="none" stroke="${CU}" stroke-width="4"/>`;
      art = `<line x1="50" y1="120" x2="550" y2="120" stroke="${CU}" stroke-width="8"/>
        <line x1="50" y1="120" x2="210" y2="120" stroke="${INS}" stroke-width="22"/><line x1="390" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="22"/>
        <line x1="300" y1="120" x2="300" y2="30" stroke="${CU}" stroke-width="8"/>${wraps}
        ${label(300, 206, '沿一个方向紧密缠绕 6～8 圈，匝间无缝、线头剪平')}`;
    } else {
      art = `<line x1="50" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="24"/>
        <rect x="202" y="98" width="196" height="44" rx="8" fill="#1f2937"/>
        <path d="M 300 98 L 300 36" stroke="${INS}" stroke-width="20"/>
        <path d="M 294 98 L 300 38 M 306 98 L 300 38" stroke="#4b5563" stroke-width="2"/>
        ${label(300, 208, '半叠包覆盖至两侧原绝缘层外 20 mm 并回包封口')}`;
    }
  } else {
    if (stepIndex === 0) {
      art = `<line x1="60" y1="120" x2="240" y2="120" stroke="${INS}" stroke-width="28" stroke-linecap="round"/>
        ${[104, 113, 122, 131, 140].map((y) => `<line x1="240" y1="120" x2="330" y2="${y}" stroke="${CU}" stroke-width="4.5"/>`).join('')}
        ${label(300, 206, '剥去绝缘，按原绞向理顺多股细铜丝，不散股不乱丝')}`;
    } else if (stepIndex === 1) {
      art = `<line x1="50" y1="120" x2="238" y2="120" stroke="${INS}" stroke-width="26"/><line x1="362" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="26"/>
        <rect x="212" y="104" width="176" height="32" rx="6" fill="rgba(251,191,36,0.45)" stroke="#b45309" stroke-width="2"/>
        <line x1="236" y1="120" x2="292" y2="120" stroke="${CU}" stroke-width="9"/><line x1="364" y1="120" x2="308" y2="120" stroke="${CU}" stroke-width="9"/>
        ${label(300, 192, '两端线芯各插入匹配压接管一半深度（中点对齐）', '#b45309')}`;
    } else if (stepIndex === 2) {
      art = `<line x1="50" y1="120" x2="212" y2="120" stroke="${INS}" stroke-width="26"/><line x1="388" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="26"/>
        <path d="M 212 104 L 250 104 L 266 112 L 286 112 L 300 104 L 320 112 L 334 112 L 350 104 L 388 104 L 388 136 L 350 136 L 334 128 L 320 128 L 300 136 L 286 128 L 266 128 L 250 136 L 212 136 Z" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>
        <polygon points="266,62 300,62 310,90 290,100 256,90" fill="#64748b"/><polygon points="300,62 334,62 344,90 324,100 310,90" fill="#475569"/>
        ${label(300, 196, '六角压模压 2～3 个压坑至规定深度（均匀受力）')}`;
    } else {
      art = `<line x1="50" y1="120" x2="195" y2="120" stroke="${INS}" stroke-width="26"/><line x1="405" y1="120" x2="550" y2="120" stroke="${INS}" stroke-width="26"/>
        <rect x="192" y="96" width="216" height="48" rx="10" fill="#1f2937"/>
        ${label(300, 190, '压接管无裂纹毛刺，半叠包恢复绝缘至原绝缘强度')}`;
    }
  }
  return `<svg viewBox="0 0 600 250" class="prac-svg" role="img" aria-label="导线连接步骤演示图"><rect width="600" height="250" rx="12" fill="#f8fafc"/>${defs}${art}</svg>`;
}

/* ------------------------------ 临时用电 TN-S 图 ------------------------------ */

export function tempPowerSvg(cfg, res) {
  return `<svg viewBox="0 0 600 350" class="prac-svg" role="img" aria-label="临时用电三级配电示意图">
    <rect width="600" height="350" rx="12" fill="#f8fafc"/>
    <text x="20" y="26" font-size="13" font-weight="800" fill="#0f172a">三级配电、两级保护示意（${cfg.tns ? 'TN-S 五线制' : '非规范系统'}）</text>
    <!-- 总配电箱 -->
    <rect x="18" y="76" width="146" height="176" rx="8" fill="#fff" stroke="#334155" stroke-width="2.5"/>
    <rect x="26" y="82" width="130" height="24" rx="4" fill="#1e3a8a"/><text x="91" y="99" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">① 总配电箱</text>
    <text x="91" y="132" text-anchor="middle" font-size="11" fill="#334155">总断路器 QF1</text>
    <rect x="44" y="146" width="94" height="34" rx="4" fill="${cfg.twoLevelLeak ? '#eff6ff' : '#fee2e2'}" stroke="${cfg.twoLevelLeak ? '#2563eb' : '#dc2626'}" stroke-width="2"/>
    <text x="91" y="168" text-anchor="middle" font-size="11" font-weight="800" fill="${cfg.twoLevelLeak ? '#1d4ed8' : '#dc2626'}">${cfg.twoLevelLeak ? '总漏保 RCD1 ✓' : '无漏保！'}</text>
    <text x="91" y="206" text-anchor="middle" font-size="10.5" fill="#15803d">N 排绝缘 / PE 接地</text>
    <text x="91" y="232" text-anchor="middle" font-size="10" fill="#64748b">剩余动作电流＞30mA·s</text>
    <!-- 分配电箱 -->
    <rect x="206" y="96" width="120" height="136" rx="8" fill="#fff" stroke="#334155" stroke-width="2.2"/>
    <rect x="214" y="102" width="104" height="22" rx="4" fill="#334155"/><text x="266" y="118" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">② 分配电箱</text>
    <text x="266" y="154" text-anchor="middle" font-size="11" fill="#334155">分配断路器</text>
    <text x="266" y="186" text-anchor="middle" font-size="10" fill="#64748b">（动力照明分路）</text>
    <!-- 开关箱 -->
    <rect x="368" y="76" width="214" height="196" rx="8" fill="#fff" stroke="${res.fatal ? '#dc2626' : '#334155'}" stroke-width="2.5"/>
    <rect x="376" y="82" width="198" height="24" rx="4" fill="#b45309"/><text x="475" y="99" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">③ 开关箱（距设备 ${esc(cfg.switchBoxDistM)} m）</text>
    <rect x="386" y="120" width="82" height="48" rx="4" fill="${Number(cfg.boxLeakMa) > 30 ? '#fee2e2' : '#ecfdf5'}" stroke="${Number(cfg.boxLeakMa) > 30 ? '#dc2626' : '#16a34a'}" stroke-width="2"/>
    <text x="427" y="139" text-anchor="middle" font-size="10.5" font-weight="700" fill="#334155">开关箱漏保</text>
    <text x="427" y="160" text-anchor="middle" font-size="13" font-weight="900" fill="${Number(cfg.boxLeakMa) > 30 ? '#dc2626' : '#15803d'}">${esc(cfg.boxLeakMa)} mA</text>
    ${cfg.peFuse
      ? `<rect x="490" y="122" width="66" height="26" rx="3" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/><text x="523" y="140" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">PE 串熔丝</text>`
      : `<line x1="490" y1="136" x2="556" y2="136" stroke="#65a30d" stroke-width="6"/><text x="523" y="128" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">PE 直通无开关</text>`}
    <!-- 箱间连线 -->
    <line x1="164" y1="156" x2="206" y2="156" stroke="#dc2626" stroke-width="3"/><line x1="164" y1="166" x2="206" y2="166" stroke="#2563eb" stroke-width="3"/><line x1="164" y1="176" x2="206" y2="176" stroke="#65a30d" stroke-width="3"/>
    <line x1="326" y1="156" x2="368" y2="156" stroke="#dc2626" stroke-width="3"/><line x1="326" y1="166" x2="368" y2="166" stroke="#2563eb" stroke-width="3"/><line x1="326" y1="176" x2="368" y2="176" stroke="#65a30d" stroke-width="3"/>
    <!-- 到电动机 -->
    ${cfg.oneBoxOneMachine
      ? `<path d="M 470 272 L 470 296" stroke="#dc2626" stroke-width="4"/><circle cx="470" cy="316" r="20" fill="#e2e8f0" stroke="#475569" stroke-width="2"/><text x="470" y="321" text-anchor="middle" font-size="12" font-weight="800">M1</text>`
      : `<path d="M 470 272 L 470 288 L 410 288 L 410 298 M 470 288 L 530 288 L 530 298" stroke="#dc2626" stroke-width="4" fill="none"/><circle cx="410" cy="316" r="18" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/><text x="410" y="321" text-anchor="middle" font-size="11" font-weight="800">M1</text><circle cx="530" cy="316" r="18" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/><text x="530" y="321" text-anchor="middle" font-size="11" font-weight="800">M2</text><text x="470" y="292" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626">一闸多机!</text>`}
    <!-- N / PE 混接标识 -->
    ${(cfg.nPeJoinAfterMain || !cfg.tns) ? `<g><circle cx="186" cy="166" r="8" fill="#dc2626"/><text x="186" y="218" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626">${!cfg.tns ? '未用 TN-S' : 'N/PE 混接'}</text></g>` : ''}
  </svg>`;
}

/* ------------------------------ 灭火器演示图 ------------------------------ */

export function extinguisherSceneSvg(caseId, flameScale = 1, spraying = false, badAgent = false) {
  const fs = Math.max(0, Math.min(1, flameScale));
  let bg = '';
  if (caseId === 'cabinet') {
    bg = `<rect x="200" y="50" width="150" height="200" rx="8" fill="#94a3b8" stroke="#334155" stroke-width="3"/>
      <rect x="216" y="66" width="118" height="164" fill="#e2e8f0" stroke="#475569"/>
      <rect x="230" y="82" width="40" height="60" fill="#fff" stroke="#2563eb"/><rect x="286" y="82" width="40" height="60" fill="#fff" stroke="#2563eb"/>
      <text x="275" y="236" text-anchor="middle" font-size="11" font-weight="800" fill="#dc2626">带电运行配电柜</text>`;
  } else if (caseId === 'oil') {
    bg = `<ellipse cx="275" cy="244" rx="140" ry="20" fill="#292524"/><rect x="180" y="150" width="74" height="96" rx="8" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="3"/><text x="217" y="204" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">柴油</text>`;
  } else if (caseId === 'server') {
    bg = `<rect x="196" y="44" width="160" height="210" rx="6" fill="#334155" stroke="#0f172a" stroke-width="3"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="210" y="${58 + i * 36}" width="132" height="26" rx="3" fill="#0f172a" stroke="#64748b"/>`).join('')}<text x="276" y="268" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">已断电精密机柜</text>`;
  } else {
    bg = `<rect x="190" y="160" width="76" height="84" fill="#b45309" stroke="#78350f" stroke-width="2"/><rect x="266" y="176" width="70" height="68" fill="#d97706" stroke="#92400e" stroke-width="2"/><text x="260" y="266" text-anchor="middle" font-size="11" font-weight="700" fill="#78350f">木材纸箱（无带电）</text>`;
  }
  const flames = fs > 0.02
    ? `<g class="flame-group" style="transform-origin:275px 236px;transform:scale(${fs})">
        <path d="M 220 238 C 204 190, 244 166, 248 120 C 272 146, 268 172, 286 150 C 304 128, 298 108, 304 96 C 336 142, 350 196, 326 238 Z" fill="#f97316"/>
        <path d="M 242 238 C 234 202, 264 186, 272 154 C 292 178, 314 200, 306 238 Z" fill="#fde047"/>
      </g>` : `<g opacity="0.55"><path d="M 256 226 Q 240 200 258 184 Q 276 168 262 146" stroke="#94a3b8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M 292 228 Q 308 204 292 188" stroke="#cbd5e1" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  const jet = spraying
    ? `<path d="M 86 210 L 232 ${badAgent ? 190 : 214} L 230 ${badAgent ? 150 : 232} Z" fill="${badAgent ? 'rgba(59,130,246,0.55)' : 'rgba(226,232,240,0.8)'}"/>`
    : '';
  return `<svg viewBox="0 0 560 290" class="prac-svg" role="img" aria-label="灭火演示场景">
    <rect width="560" height="290" rx="12" fill="#1e293b"/>
    <rect x="0" y="242" width="560" height="48" fill="#0f172a"/>
    ${bg}
    ${flames}
    ${jet}
    <!-- 灭火器小人/位置 -->
    <rect x="48" y="184" width="30" height="60" rx="8" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
    <path d="M 62 184 L 62 170 L 88 172 L 92 204" fill="none" stroke="#1f2937" stroke-width="4"/>
    <text x="63" y="266" text-anchor="middle" font-size="10.5" fill="#e2e8f0">操作者（上风侧）</text>
    ${badAgent ? `<text x="380" y="80" text-anchor="middle" font-size="16" font-weight="900" fill="#f87171">⚠ 用水/泡沫引发触电或火势扩散！</text>` : ''}
    ${fs <= 0.02 ? `<text x="376" y="106" text-anchor="middle" font-size="17" font-weight="900" fill="#4ade80">✓ 火焰已扑灭！</text>` : ''}
  </svg>`;
}
