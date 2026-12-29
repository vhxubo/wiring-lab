/**
 * 电工实操实训页面控制器
 * 标签：实操总览 / 科目一 安全用具使用 / 科目二 隐患排除 / 科目三 安全操作技术 / 科目四 应急处置
 */
import {
  PRACTICAL_SUBJECTS,
  PRACTICAL_VETO_LIST,
  METER_MODES,
  METER_TARGETS,
  measureMultimeter,
  CLAMP_ITEMS,
  measureClamp,
  MEGOHM_STEPS,
  SAFETY_TOOLS,
  SIGN_CATEGORIES,
  SAFETY_SIGNS,
  SIGN_PLACEMENTS,
  checkSignPlacement,
  HAZARD_SCENES,
  clickHazardItem,
  gradeHazardScene,
  MOTOR_WIRING_MODES,
  settleMotor,
  MOTOR_DIAGNOSE_CASES,
  ENERGY_METER_PRESETS,
  checkEnergyMeterWiring,
  checkCtWiring,
  WIRE_JOINS,
  POWER_TICKETS,
  checkTicketStep,
  checkTempPower,
  SHOCK_AID_STEPS,
  CPR_TARGET,
  evaluateCprTimestamps,
  EXTINGUISHERS,
  EXTINGUISHER_CASES,
  checkExtinguisher,
  EXTINGUISHER_STEPS,
} from '../src/engine/practical.js';
import {
  multimeterSvg,
  clampMeterSvg,
  signBadgeSvg,
  hazardSceneSvg,
  motorSchematicSvg,
  energyMeterSvg,
  ctSvg,
  wireJoinSvg,
  tempPowerSvg,
  extinguisherSceneSvg,
} from './practical-svg.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORAGE_KEY = 'wiringlab.practical.v1';

const TABS = [
  { id: 'overview', icon: '🧭', label: '实操总览与评分' },
  { id: 's1', icon: '🧰', label: '科目一 安全用具（20%）' },
  { id: 's2', icon: '🔍', label: '科目二 隐患排除（20%）' },
  { id: 's3', icon: '⚙️', label: '科目三 操作技术（40%）' },
  { id: 's4', icon: '🚑', label: '科目四 应急处置（20%）' },
];

const S1_SUBS = [
  { id: 'mm', label: '万用表模拟测量' },
  { id: 'clamp', label: '钳形电流表' },
  { id: 'megger', label: '兆欧表（摇表）步骤' },
  { id: 'tools', label: '安全工器具辨识' },
  { id: 'sign', label: '标示牌悬挂选择' },
];
const S3_SUBS = [
  { id: 'motor', label: '电动机点动/自锁/正反转' },
  { id: 'meter', label: '电能表与电流互感器' },
  { id: 'wire', label: '导线连接工艺' },
  { id: 'seq', label: '配电柜停送电操作票' },
  { id: 'temp', label: '临时用电 TN-S 设置' },
];
const S4_SUBS = [
  { id: 'shock', label: '触电急救流程演练' },
  { id: 'cpr', label: 'CPR 按压节奏训练' },
  { id: 'ext', label: '灭火器选择与灭火实操' },
];

const TOOL_QUIZ_IDS = SAFETY_TOOLS.map((t) => t.id);

let root = null;
let toastTimer = null;
let jogReleaseTimer = null;
let jogHoldActive = false;
let jogHoldDownAt = 0;

const defaultProgress = () => ({ hazardBest: {}, motorDiagBest: 0, completedTickets: {}, cprBestCycles: 0, toolsQuizBest: 0 });

const state = {
  tab: 'overview',
  s1Sub: 'mm',
  s3Sub: 'motor',
  s4Sub: 'shock',
  progress: defaultProgress(),

  // s1 万用表
  mm: { targetId: 'socket', mode: 'acV', range: 750, reversed: false },
  // s1 钳形表
  clamp: { targetId: 'ac-circuit', wires: 1, turns: 1, clampClosed: true },
  // s1 兆欧表
  megger: { done: [], log: [] },
  // s1 工器具与标示牌
  toolsQuiz: { targetId: null, options: [], picked: null, right: 0, answered: 0 },
  signIdx: 0,
  signPicked: null,

  // s2 隐患排除
  s2Scene: 'box',
  hz: {
    box: { found: [], wrong: [] },
    light: { found: [], wrong: [] },
    site: { found: [], wrong: [] },
  },
  hzFeedback: {},
  hzHints: true,
  hzShowAll: false,
  hzRevealId: null,

  // s3 电动机
  motorMode: 'jog',
  motorWiring: 'standard',
  motorFrTripped: false,
  motorPower: true,
  motorPrev: {},
  motorRes: null,
  motorDiagIdx: 0,
  motorDiagPicked: null,
  motorDiagRight: 0,
  motorDiagAnswered: 0,

  // s3 电能表与 CT
  emMap: { L_in: 1, N_in: 3, lampL: 2, lampN: 4 },
  emPower: false,
  switchOnNeutral: false,
  ct: { primarySeries: true, secondaryOpen: false, secondaryGrounded: true, ammeterSeries: true },

  // s3 导线连接与操作票与临时用电
  wireJoinId: 'straight',
  wireStep: 0,
  ticketId: 'off',
  ticketStepIdx: 0,
  ticketLogs: [],
  ticketHint: false,
  temp: { tns: true, twoLevelLeak: true, boxLeakMa: 30, oneBoxOneMachine: true, peFuse: false, nPeJoinAfterMain: false, switchBoxDistM: 2.5 },

  // s4
  shockDone: [],
  shockFeedback: null,
  cprTimestamps: [],
  cprCycleCount: 0,
  cprWaitingVent: false,
  cprVentCount: 0,
  cprDepthCm: 5.5,
  extCaseId: 'cabinet',
  extChoice: null,
  extStepIdx: 0,
  extLog: [],
  extSpraying: false,
};

/* ------------------------------ 存储与通用工具 ------------------------------ */

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state.progress = { ...defaultProgress(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress)); } catch { /* ignore */ }
}

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function clearJogTimer() {
  if (jogReleaseTimer) { clearTimeout(jogReleaseTimer); jogReleaseTimer = null; }
  jogHoldActive = false;
}

function hashFor(tab, sub) {
  let h = `#practical/${tab}`;
  if (sub) h += `/${sub}`;
  return h;
}

function currentSubFor(tab = state.tab) {
  if (tab === 's1') return state.s1Sub;
  if (tab === 's3') return state.s3Sub;
  if (tab === 's4') return state.s4Sub;
  return '';
}

function navigateTo(tab, sub) {
  const targetSub = sub !== undefined ? sub : currentSubFor(tab);
  if (tab === 's1' && targetSub) state.s1Sub = targetSub;
  if (tab === 's3' && targetSub) state.s3Sub = targetSub;
  if (tab === 's4' && targetSub) state.s4Sub = targetSub;
  state.tab = tab;
  const target = hashFor(tab, targetSub);
  clearJogTimer();
  if (location.hash !== target) location.hash = target;
  render();
}

export function handlePracticalRoute() {
  const parts = location.hash.slice(1).split('/');
  if (parts[0] !== 'practical') return;
  const tabIds = TABS.map((t) => t.id);
  const tab = tabIds.includes(parts[1]) ? parts[1] : 'overview';
  let changed = tab !== state.tab;
  if (tab === 's1' && S1_SUBS.some((s) => s.id === parts[2]) && state.s1Sub !== parts[2]) { state.s1Sub = parts[2]; changed = true; }
  if (tab === 's3' && S3_SUBS.some((s) => s.id === parts[2]) && state.s3Sub !== parts[2]) { state.s3Sub = parts[2]; changed = true; }
  if (tab === 's4' && S4_SUBS.some((s) => s.id === parts[2]) && state.s4Sub !== parts[2]) { state.s4Sub = parts[2]; changed = true; }
  state.tab = tab;
  if (changed || !root.innerHTML) render();
}

function syncFromHash() {
  if (location.hash.startsWith('#practical')) handlePracticalRoute();
}

/* ------------------------------ 各标签页渲染 ------------------------------ */

function renderTabs() {
  const el = document.getElementById('practical-tabs');
  if (!el) return;
  el.innerHTML = TABS.map((t) => `
    <button class="exam-tab ${state.tab === t.id ? 'active' : ''}" data-prac-tab="${t.id}" data-testid="prac-tab-${t.id}">
      <span>${t.icon} ${t.label}</span>
    </button>`).join('');
}

function subPills(list, active, attr) {
  return `<div class="prac-subpills">${list.map((s) => `<button class="pick-chip ${s.id === active ? 'active' : ''}" data-${attr}="${s.id}">${s.label}</button>`).join('')}</div>`;
}

function subjectHeader(subId) {
  const s = PRACTICAL_SUBJECTS.find((x) => x.id === subId);
  if (!s) return '';
  return `<div class="prac-subject-banner">
    <div class="prac-subject-icon">${s.icon}</div>
    <div class="prac-subject-info">
      <span class="badge-soft">${s.no} · 分值权重 ${s.weight}% · 80 分合格</span>
      <h2>${esc(s.title)}</h2>
      <p>${esc(s.short)}</p>
    </div>
    <div class="prac-mnemonic">🧠 口诀：${esc(s.mnemonic)}</div>
  </div>
  <div class="alert-box warn-soft prac-banner-tips"><strong>考场得分要点：</strong>${esc(s.tips)}<br/><strong>常见一票否决项：</strong>${s.veto.map((v) => `<span class="veto-chip">${esc(v)}</span>`).join('')}</div>`;
}

function renderOverview() {
  return `
    <div class="alert-box danger-soft prac-veto-box">
      <h3>⛔ 实操考核“一票否决项”（踩中直接判实操不合格，不论其它科目得分）</h3>
      <ul class="prac-veto-list">${PRACTICAL_VETO_LIST.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
    </div>
    <div class="prac-overview-grid">
      ${PRACTICAL_SUBJECTS.map((s) => {
        const completedHazards = Object.values(state.progress.hazardBest || {}).filter((x) => x >= 90).length;
        return `<section class="exam-card prac-overview-card">
          <div class="prac-card-head"><span class="prac-big-icon">${s.icon}</span><div><span class="badge-soft">权重 ${s.weight}%</span><h2>${esc(s.no)} ${esc(s.title)}</h2></div></div>
          <p class="body-text">${esc(s.short)}</p>
          <div class="weight-bar"><div class="weight-fill" style="width:${s.weight * 2.5}%"></div></div>
          <ul class="kb-list">
            <li><b>考试形式：</b>现场抽签/随机抽题，每科抽 1 道考题进行实际操作 + 考官口述提问。</li>
            <li><b>本站演示：</b>${s.id === 's1' ? '5 类仪表与工器具互动模拟' : s.id === 's2' ? `3 个看图找隐患现场（已达标 ${completedHazards}/3）` : s.id === 's3' ? '5 大安全操作技术仿真与故障注入' : '触电急救排序 + CPR 节奏器 + 灭火实操'}</li>
            <li><b>记忆口诀：</b>${esc(s.mnemonic)}</li>
          </ul>
          <div class="btn-row mt-12"><button class="btn btn-primary" data-prac-goto="${s.id}">进入${s.no}实训 →</button></div>
        </section>`;
      }).join('')}
    </div>
    <section class="exam-card">
      <h2>实操考试现场通用流程与礼仪（考官印象分 + 避免非技术扣分）</h2>
      <div class="prac-flow-cards">
        ${[
          ['① 抽题与穿戴', '核对抽签号，正确穿戴工作服（袖口扣紧）、绝缘鞋、安全帽；主动向考官报告“准备完毕”。'],
          ['② 工器具检查', '先检查万用表/验电笔/仪表外观、合格证与试验有效期；带电测试类工具先在有电处验证。'],
          ['③ 安全断电接线', '严格执行“停电 → 验电 →（必要时挂接地线/挂牌）”后接线；先主回路后控制回路，线色规范。'],
          ['④ 自检申请通电', '接线完毕不急于送电！先自查漏线错线，用万用表电阻档预检电源侧阻值，请考官确认后再通电。'],
          ['⑤ 操作与口述', '边做边规范口述目的与依据（考官按评分表采点给分）；测试完毕先断电再拆线，清点工具恢复现场。'],
        ].map(([t, d]) => `<div class="prac-flow-card"><h4>${t}</h4><p>${d}</p></div>`).join('')}
      </div>
      <p class="mini-note mt-16">配套理论学习：可前往 <a href="#exam">电工考证专区</a> 的「知识手册 → 第 13 章 实操考核四大科目详解」与「章节练习 → 实操章节」刷题巩固。</p>
    </section>`;
}

/* ------------------------------ 科目一 ------------------------------ */

function renderS1() {
  let body = '';
  if (state.s1Sub === 'mm') body = renderMultimeter();
  else if (state.s1Sub === 'clamp') body = renderClamp();
  else if (state.s1Sub === 'megger') body = renderMegger();
  else if (state.s1Sub === 'tools') body = renderTools();
  else if (state.s1Sub === 'sign') body = renderSigns();
  return `${subjectHeader('s1')}${subPills(S1_SUBS, state.s1Sub, 's1-sub')}${body}`;
}

function renderMultimeter() {
  const mm = state.mm;
  const res = measureMultimeter(mm);
  const modeDef = METER_MODES.find((m) => m.id === mm.mode) || METER_MODES[0];
  const target = METER_TARGETS.find((t) => t.id === mm.targetId) || METER_TARGETS[0];
  return `
    <div class="prac-grid-2">
      <section class="exam-card">
        <h3>数字万用表实时面板</h3>
        ${multimeterSvg({ ...mm, res })}
        <div class="prac-result ${res.verdict}" data-testid="mm-result">
          <div class="prac-result-top"><b>${esc(res.title)}</b><span class="prac-reading">${esc(res.reading)} <small>${esc(res.unit || '')}</small></span></div>
          <p>${esc(res.message)}</p>
          ${res.keyPoint ? `<div class="prac-keypoint">🎯 ${esc(res.keyPoint)}</div>` : ''}
        </div>
      </section>
      <section class="exam-card">
        <h3>选择测量对象与万用表设置</h3>
        <h4 class="prac-label">① 选择被测对象（当前：${esc(target.name)}）</h4>
        <p class="mini-note">提示：${esc(target.hint)}</p>
        <div class="prac-choice-grid">
          ${METER_TARGETS.map((t) => `<button class="pick-chip ${mm.targetId === t.id ? 'active' : ''}" data-mm-target="${t.id}">${esc(t.name)}</button>`).join('')}
        </div>
        <h4 class="prac-label">② 选择测量功能挡位</h4>
        <div class="prac-choice-grid">
          ${METER_MODES.map((m) => `<button class="pick-chip ${mm.mode === m.id ? 'active' : ''}" data-mm-mode="${m.id}">${m.label}</button>`).join('')}
        </div>
        <h4 class="prac-label">③ 选择量程（当前挡位上限）</h4>
        <div class="pick-row">
          ${modeDef.ranges.map((r) => `<button class="pick-chip ${mm.range === r ? 'active' : ''}" data-mm-range="${r}">${mm.mode === 'ohm' ? (r >= 1000 ? r / 1000 + 'k' : r) : r} ${modeDef.unit}</button>`).join('')}
        </div>
        ${mm.mode === 'dcV' ? `<label class="prac-check-label"><input type="checkbox" id="mm-reversed" ${mm.reversed ? 'checked' : ''}/> 模拟表笔接反（红笔接电池负极）</label>` : ''}
        <div class="kb-key mt-16">
          <b>万用表实操评分要点（科目一常见抽考题）</b>
          <ul>
            <li>使用前检查表笔绝缘无破损、表笔插孔正确（测电压插 COM 与 VΩ 孔，严禁插 10A/20A 电流孔去测电压——会造成电源短路）。</li>
            <li>测交流 220V：旋钮置交流电压挡 ~V，量程 750V（不能选 200V 挡），表笔并联在被测两端。</li>
            <li>测电阻：必须先断电！先粗略测一次，若指针/读数不准可“短路两表笔调零”；数字表读数稳定后读数。</li>
            <li>收工：旋钮置 OFF 或交流电压最高挡，表笔拔出整理归位。</li>
          </ul>
        </div>
      </section>
    </div>`;
}

function renderClamp() {
  const c = state.clamp;
  const res = measureClamp(c);
  return `
    <div class="prac-grid-2">
      <section class="exam-card">
        <h3>钳形电流表测量演示</h3>
        ${clampMeterSvg({ ...c, reading: res.reading })}
        <div class="prac-result ${res.verdict}" data-testid="clamp-result">
          <div class="prac-result-top"><b>${esc(res.title)}</b><span class="prac-reading">${esc(res.reading)}</span></div>
          <p>${esc(res.message)}</p>
          <div class="prac-keypoint">🎯 ${esc(res.keyPoint)}</div>
        </div>
      </section>
      <section class="exam-card">
        <h3>操作参数调节</h3>
        <h4 class="prac-label">被测回路</h4>
        <div class="prac-choice-grid">${CLAMP_ITEMS.map((i) => `<button class="pick-chip ${c.targetId === i.id ? 'active' : ''}" data-clamp-target="${i.id}">${esc(i.name)}（约 ${i.current} A）</button>`).join('')}</div>
        <h4 class="prac-label">钳口内放入几根导线？</h4>
        <div class="prac-choice-grid">
          <button class="pick-chip ${c.wires === 1 ? 'active' : ''}" data-clamp-wires="1">只钳 1 根导线（正确）</button>
          <button class="pick-chip ${c.wires === 2 ? 'active' : ''}" data-clamp-wires="2">同时钳住火线+零线（常见错误）</button>
        </div>
        <h4 class="prac-label">导线在钳口内绕几匝？</h4>
        <div class="pick-row">${[1, 3, 5].map((n) => `<button class="pick-chip ${c.turns === n ? 'active' : ''}" data-clamp-turns="${n}">${n} 匝</button>`).join('')}</div>
        <label class="prac-check-label"><input type="checkbox" id="clamp-closed" ${c.clampClosed ? 'checked' : ''}/> 钳口紧密闭合（不勾选模拟钳口有缝隙/未闭合）</label>
        <div class="kb-key mt-16">
          <b>钳形表安全使用 5 要点</b>
          <ul>
            <li>测前检查钳口清洁无锈，有机械调零螺钉的先调零；正确选择电流量程（测小电流选小量程，未知电流先大后小）。</li>
            <li>捏紧手柄压把张开钳口，套入<b>一根</b>被测导线后松开手柄让钳口自然闭合，导线尽量置于钳口几何中心。</li>
            <li>测量时身体不得同时接触两根裸露导体；在高低压密集母排中注意防止钳口碰相邻相造成相间短路。</li>
            <li>若钳两根工作相线，测的是“不平衡电流/漏电电流”，正常单相负载读数约为 0。</li>
          </ul>
        </div>
      </section>
    </div>`;
}

function renderMegger() {
  const done = state.megger.done;
  const nextStep = MEGOHM_STEPS[done.length];
  // 打乱展示顺序（固定顺序，避免顺序答案直给）
  const order = ['crank', 'select-check', 'wire', 'calibrate', 'discharge', 'cut-power'];
  const lastLog = state.megger.log[state.megger.log.length - 1];
  return `
    <div class="prac-grid-2">
      <section class="exam-card">
        <h3>兆欧表（摇表）操作顺序演练</h3>
        <p class="body-text">兆欧表输出的是直流高压，使用顺序错一步就可能触电或烧表。请按正确顺序依次点击下方步骤卡片：</p>
        <div class="prac-seq-list">
          ${order.map((id) => {
            const idx = MEGOHM_STEPS.findIndex((s) => s.id === id);
            const s = MEGOHM_STEPS[idx];
            const isDone = done.includes(id);
            const isNext = nextStep?.id === id;
            return `<button class="prac-seq-item ${isDone ? 'done' : ''} ${isNext ? 'next' : ''}" data-meg-step="${id}" ${isDone ? 'disabled' : ''}>
              <span class="seq-status">${isDone ? '✓' : idx + 1}</span>
              <div><b>${esc(s.title)}</b>${isDone ? `<p>${esc(s.detail)}</p>` : ''}</div>
            </button>`;
          }).join('')}
        </div>
        ${lastLog ? `<div class="q-feedback ${lastLog.ok ? 'good' : 'bad'}" data-testid="megger-feedback"><div class="q-feedback-head"><b>${lastLog.ok ? '✔ 步骤正确' : '✘ 顺序错误或严重违章'}</b></div><p class="q-explain">${esc(lastLog.msg)}</p></div>` : ''}
        <div class="btn-row mt-16"><button class="btn" data-meg-reset>↺ 重新演练</button><span class="mini-note">进度 ${done.length} / ${MEGOHM_STEPS.length} 步</span></div>
      </section>
      <section class="exam-card">
        <h3>兆欧表核心数字与易错点</h3>
        <svg viewBox="0 0 520 180" class="prac-svg"><rect width="520" height="180" rx="12" fill="#f8fafc"/>
          <circle cx="110" cy="95" r="62" fill="#fff" stroke="#475569" stroke-width="3"/>
          <path d="M 68 124 A 52 52 0 0 1 152 124" fill="none" stroke="#334155" stroke-width="3"/>
          <line x1="110" y1="124" x2="${done.includes('crank') ? 152 : 70}" y2="${done.includes('crank') ? 78 : 118}" stroke="#dc2626" stroke-width="3"/>
          <text x="110" y="156" text-anchor="middle" font-size="11" fill="#334155">${done.includes('crank') ? '绝缘良好（≥0.5MΩ）' : '刻度 ∞ ————— 0'}</text>
          <circle cx="268" cy="82" r="7" fill="#dc2626"/><text x="282" y="87" font-size="12" font-weight="700">L（线路端，红色测试线）</text>
          <circle cx="268" cy="114" r="7" fill="#111"/><text x="282" y="119" font-size="12" font-weight="700">E（接地端，接外壳/地）</text>
          <circle cx="392" cy="98" r="6" fill="#2563eb"/><text x="402" y="102" font-size="11" font-weight="700">G（屏蔽）</text>
          <rect x="26" y="166" width="0" height="0"/></svg>
        <div class="formula-grid">
          <div class="formula-card"><div class="formula-name">低压设备选表电压</div><div class="formula-expr">500 V</div><div class="formula-note">高压设备才选 1000V 或 2500V 兆欧表</div></div>
          <div class="formula-card"><div class="formula-name">额定摇速与读数时间</div><div class="formula-expr">120 r/min · 1 min</div><div class="formula-note">均匀摇动手柄，保持转速稳定</div></div>
          <div class="formula-card"><div class="formula-name">低压绝缘电阻下限</div><div class="formula-expr">≥ 0.5 MΩ</div><div class="formula-note">Ⅰ类手持工具 ≥2 MΩ、Ⅱ类 ≥7 MΩ、Ⅲ类 ≥1 MΩ</div></div>
        </div>
        <ul class="kb-list mt-12">
          <li>测电缆等电容性设备绝缘时，<b>测完必须先断开 L 线再停摇</b>，否则设备向摇表反充电会打坏表针，随后还要对被测物充分放电。</li>
          <li>测量过程中测试线不得与被测物其它带电部分接触，摇表应放平放稳，远离强磁场。</li>
          <li>兆欧表每半年至一年需经计量部门校验一次。</li>
        </ul>
      </section>
    </div>`;
}

function renderTools() {
  const q = state.toolsQuiz;
  const t = SAFETY_TOOLS.find((x) => x.id === q.targetId);
  let feedback = '';
  if (q.picked && t) {
    const ok = q.picked === t.id;
    feedback = `<div class="q-feedback ${ok ? 'good' : 'bad'}" data-testid="tools-feedback"><div class="q-feedback-head"><b>${ok ? '✔ 辨识正确！' : '✘ 辨识错误'}</b><button class="btn btn-primary btn-sm" data-tool-next>下一件工具 →</button></div>
      <p class="q-explain"><b>这是：${esc(t.icon)} ${esc(t.name)}（${esc(t.cat)}）</b></p>
      <p class="q-explain"><b>检查要点：</b>${esc(t.check)}</p>
      <p class="q-explain"><b>常见错误：</b>${esc(t.wrong)}</p></div>`;
  }
  return `
    <section class="exam-card">
      <h3>随机抽查：根据考官描述辨识安全工器具（模拟科目一口述抽考）</h3>
      <div class="practice-top">
        <span class="practice-acc">本轮已答对 ${q.right} / ${q.answered} 题（最高纪录 ${state.progress.toolsQuizBest || 0} 连对/累计） · 共 ${SAFETY_TOOLS.length} 种器具</span>
        <button class="btn btn-sm btn-primary" data-tool-random>🎲 随机抽考一件工器具</button>
      </div>
      ${t ? `
        <div class="prac-quiz-box mt-16">
          <p class="q-stem small">考官：请说出你手上这件工具的<b>名称、类别、用途和检查要点</b>——“${esc(t.use)}”</p>
          <div class="q-options compact">
            ${q.options.map((id) => {
              const tool = SAFETY_TOOLS.find((x) => x.id === id);
              let cls = q.picked ? 'disabled' : '';
              if (q.picked) {
                if (id === t.id) cls = 'correct';
                else if (id === q.picked) cls = 'wrong';
              }
              return `<button class="q-option ${cls}" data-tool-opt="${id}" ${q.picked ? 'disabled' : ''}><span class="q-option-text">${tool.icon} ${esc(tool.name)}</span></button>`;
            }).join('')}
          </div>
        </div>` : `<p class="mini-note mt-12">点击右上角“随机抽考一件工器具”开始。也可以在下方浏览全部 10 种工器具卡片复习。</p>`}
      ${feedback}
    </section>
    <div class="prac-tools-grid">
      ${SAFETY_TOOLS.map((tool) => `<article class="exam-card prac-tool-card">
        <div class="prac-tool-head"><span class="prac-tool-icon">${tool.icon}</span><div><h4>${esc(tool.name)}</h4><span class="badge-soft">${esc(tool.cat)}</span></div></div>
        <p><b>用途：</b>${esc(tool.use)}</p>
        <p class="tool-check"><b>检查：</b>${esc(tool.check)}</p>
        <p class="tool-wrong"><b>忌：</b>${esc(tool.wrong)}</p>
      </article>`).join('')}
    </div>`;
}

function renderSigns() {
  const p = SIGN_PLACEMENTS[state.signIdx];
  const res = state.signPicked ? checkSignPlacement(p.id, state.signPicked) : null;
  return `
    <section class="exam-card">
      <h3>标示牌辨识与悬挂位置选择（红禁止 / 黄警告 / 蓝指令 / 绿提示）</h3>
      <div class="prac-sign-layout">
        <div class="prac-sign-palette">
          <h4 class="prac-label">点击选择要悬挂的标示牌：</h4>
          <div class="prac-sign-grid">
            ${SAFETY_SIGNS.map((s) => `<button class="prac-sign-btn ${state.signPicked === s.id ? 'picked' : ''}" data-sign-pick="${s.id}" title="${esc(s.name)}">
              ${signBadgeSvg(s, 76)}<b>${esc(s.name)}</b><small>${esc(SIGN_CATEGORIES[s.cat].label)}</small>
            </button>`).join('')}
          </div>
        </div>
        <div class="prac-sign-scene">
          <span class="badge-soft">场景 ${state.signIdx + 1} / ${SIGN_PLACEMENTS.length}</span>
          <p class="q-stem small mt-12">${esc(p.scene)}</p>
          ${res ? `<div class="q-feedback ${res.correct ? 'good' : 'bad'}" data-testid="sign-feedback"><p class="q-explain">${esc(res.message)}</p></div>` : '<p class="mini-note">请先在左侧点选正确的标示牌进行悬挂。</p>'}
          <div class="btn-row mt-12">
            <button class="btn" data-sign-nav="-1">← 上一题</button>
            <button class="btn btn-primary" data-sign-nav="1">下一题 →</button>
          </div>
          <div class="kb-mnemonic mt-16"><b>🧠 颜色口诀</b><span>红禁止、黄警告、蓝指令（必须执行）、绿提示（安全状态/通行）。</span></div>
        </div>
      </div>
    </section>`;
}

/* ------------------------------ 科目二 ------------------------------ */

function renderS2() {
  const scene = HAZARD_SCENES.find((s) => s.id === state.s2Scene) || HAZARD_SCENES[0];
  const st = state.hz[scene.id];
  const grade = gradeHazardScene(scene.id, st);
  const fb = state.hzFeedback[scene.id];
  return `
    ${subjectHeader('s2')}
    <div class="prac-choice-row">
      ${HAZARD_SCENES.map((s) => {
        const g = gradeHazardScene(s.id, state.hz[s.id]);
        return `<button class="pick-chip ${s.id === scene.id ? 'active' : ''}" data-hz-scene="${s.id}">${esc(s.title)} <em>已找 ${g.foundCount}/${g.total}</em></button>`;
      }).join('')}
    </div>
    <div class="prac-hazard-layout">
      <section class="exam-card prac-hazard-canvas-card">
        <div class="prac-hazard-bar">
          <div>
            <h3 style="margin:0">${esc(scene.title)}</h3>
            <p class="mini-note" style="margin:4px 0 0">${esc(scene.subtitle)}</p>
          </div>
          <label class="xray-toggle"><input type="checkbox" id="hz-hints" ${state.hzHints ? 'checked' : ''}/> 悬停轮廓提示</label>
        </div>
        ${hazardSceneSvg(scene, { ...st, hints: state.hzHints })}
        <div class="prac-hz-legend">
          <span><i class="lg lg-hz-found"></i>已找到隐患 ✓</span>
          <span><i class="lg lg-hz-wrong"></i>误报（规范项）✘</span>
          <span>🔍 鼠标移入位置出现虚线框即可点击查看</span>
        </div>
      </section>
      <aside class="prac-hazard-side">
        <section class="exam-card">
          <div class="prac-score-row"><div><b class="prac-big-score">${grade.score}</b><span class="mini-note">模拟得分</span></div><div class="prac-hz-counts"><span>已找出 <b>${grade.foundCount}</b> / ${grade.total}</span><span>漏项 ${grade.missed} · 误报 ${grade.wrongCount}</span></div></div>
          <div class="weight-bar"><div class="weight-fill green" style="width:${(grade.foundCount / grade.total) * 100}%"></div></div>
          <p class="mini-note">评分规则（训练用）：满分 100，每漏报 1 处扣 10 分，每误报 1 处合规项扣 5 分。</p>
          ${grade.pass
            ? `<div class="q-feedback good"><b>🎉 全部找出且无误报！</b><p class="q-explain">隐患识别已达标（成绩已保存）。可切换其他场景或关闭“悬停提示”挑战盲找。</p></div>`
            : grade.foundCount === grade.total
              ? `<div class="q-feedback bad"><b>隐患已全部找到，但存在误报</b><p class="q-explain">真实考试中误报合规项会扣分，注意核对电气原理。</p></div>` : ''}
          <div class="btn-row mt-12">
            <button class="btn btn-sm" data-hz-reveal>💡 提示一处未找到的</button>
            <button class="btn btn-sm" data-hz-answers>${state.hzShowAll ? '收起' : '查看'}答案清单</button>
            <button class="btn btn-sm" data-hz-reset>↺ 重练本图</button>
          </div>
        </section>
        ${fb ? `<section class="exam-card prac-hz-fb ${fb.type}">
          <h4>${esc(fb.title)}</h4>
          <p>${esc(fb.message)}</p>
          ${fb.type === 'found' ? '<div class="prac-speak-tip">🗣 口述模板：“隐患是……，危害会导致触电/短路火灾，整改措施是……”（考场照着这个结构说才拿满采分点）</div>' : ''}
        </section>` : `<section class="exam-card"><h4>如何拿高分？</h4><p class="mini-note">按“① 保护装置（漏保/熔体/接地）→ ② 火线零线走向 → ③ 导线绝缘与端子 → ④ 环境与管理”四步扫描，每点中一处都要向考官口述危害与整改。</p></section>`}
      </aside>
    </div>
    ${state.hzShowAll ? `<section class="exam-card mt-16">
      <h3>本场景全部隐患与口述整改清单</h3>
      <div class="table-wrap"><table class="mini-table doc-table"><thead><tr><th>位置/现象（隐患）</th><th>危害（要口述给考官）</th><th>整改措施</th></tr></thead>
      <tbody>${scene.items.filter((i) => i.isHazard).map((i) => `<tr><td><b>${st.found.includes(i.id) ? '✅ ' : ''}${esc(i.label)}</b></td><td>${esc(i.harm)}</td><td>${esc(i.fix)}</td></tr>`).join('')}</tbody></table></div>
    </section>` : ''}`;
}

/* ------------------------------ 科目三 ------------------------------ */

function computeMotor() {
  state.motorRes = settleMotor({
    mode: state.motorMode,
    wiring: state.motorWiring,
    power: state.motorPower,
    frTripped: state.motorFrTripped,
    prev: state.motorPrev,
    btn: {},
  });
  state.motorPrev = { km1: state.motorRes.km1, km2: state.motorRes.km2, selfLocked: state.motorRes.selfLocked, qfTripped: state.motorRes.qfTripped, shortCircuitTrip: state.motorRes.shortCircuitTrip };
}

function runMotorAction(btnPatch) {
  const runOpts = (btn) => ({
    mode: state.motorMode,
    wiring: state.motorWiring,
    power: state.motorPower,
    frTripped: state.motorFrTripped,
    prev: state.motorPrev,
    btn,
  });
  // 第一拍按下（含触头动作过渡），第二拍松开（停止按钮松开时接触器已释放）
  const r1 = settleMotor(runOpts(btnPatch));
  state.motorPrev = { km1: r1.km1, km2: r1.km2, selfLocked: r1.selfLocked, qfTripped: r1.qfTripped, shortCircuitTrip: r1.shortCircuitTrip };
  const r2 = settleMotor(runOpts({}));
  state.motorRes = r2;
  state.motorPrev = { km1: r2.km1, km2: r2.km2, selfLocked: r2.selfLocked, qfTripped: r2.qfTripped, shortCircuitTrip: r2.shortCircuitTrip };
}

function runMotorHold(key, down) {
  const btn = down ? { [key]: true } : {};
  const r = settleMotor({
    mode: state.motorMode,
    wiring: state.motorWiring,
    power: state.motorPower,
    frTripped: state.motorFrTripped,
    prev: state.motorPrev,
    btn,
  });
  state.motorRes = r;
  state.motorPrev = { km1: r.km1, km2: r.km2, selfLocked: r.selfLocked, qfTripped: r.qfTripped, shortCircuitTrip: r.shortCircuitTrip };
}

function renderS3() {
  let body = '';
  if (state.s3Sub === 'motor') body = renderMotor();
  else if (state.s3Sub === 'meter') body = renderMeterCt();
  else if (state.s3Sub === 'wire') body = renderWireJoin();
  else if (state.s3Sub === 'seq') body = renderPowerTicket();
  else if (state.s3Sub === 'temp') body = renderTempPower();
  return `${subjectHeader('s3')}${subPills(S3_SUBS, state.s3Sub, 's3-sub')}${body}`;
}

function renderMotor() {
  if (!state.motorRes) computeMotor();
  const res = state.motorRes;
  const mode = state.motorMode;
  const isJog = mode === 'jog';
  const wiringModes = MOTOR_WIRING_MODES[mode];
  const rotorDir = res.running ? (res.actualDir === 'rev' ? 'reverse' : 'normal') : '';
  return `
    <div class="prac-motor-topbar">
      <div class="pick-row" style="margin:0">
        <button class="pick-chip ${isJog ? 'active' : ''}" data-motor-mode="jog">① 电动机单向连续运转（带点动）接线</button>
        <button class="pick-chip ${!isJog ? 'active' : ''}" data-motor-mode="reverse">② 电动机正反转运行（双重互锁）接线</button>
      </div>
      <span class="mini-note">灯泡/电机联动原理图通电路径实时高亮（红色亮线 = 有电流回路）</span>
    </div>
    <div class="prac-motor-layout">
      <div class="prac-motor-left">
        <section class="exam-card">
          <h3>电气原理图与主回路动态演示</h3>
          ${motorSchematicSvg(res, mode)}
          <div class="prac-motor-status-row">
            <span class="prac-stat-pill ${res.km1 ? 'on' : ''}" data-testid="motor-km1">KM1 ${isJog ? '接触器' : '正转接触器'}：${res.km1 ? '⚡ 吸合' : '释放'}</span>
            ${!isJog ? `<span class="prac-stat-pill ${res.km2 ? 'on-blue' : ''}" data-testid="motor-km2">KM2 反转接触器：${res.km2 ? '⚡ 吸合' : '释放'}</span>` : ''}
            ${isJog ? `<span class="prac-stat-pill">自锁状态：${res.selfLocked ? '🔒 已自锁' : '未自锁'}</span>` : ''}
            <span class="prac-stat-pill ${res.running ? 'on-green' : ''}" data-testid="motor-status">电动机：${res.qfTripped ? 'QF 跳闸停电' : res.running ? (res.actualDir === 'rev' ? '↺ 反转运行中' : '↻ 正转运行中') : '⏹ 停止'} ${res.shortCircuitTrip ? '' : ''}</span>
          </div>
          ${res.fault ? `<div class="q-feedback bad" data-testid="motor-fault"><b>🚨 ${res.qfTripped ? '故障跳闸' : '故障现象'}</b><p class="q-explain">${esc(res.fault)}</p></div>` : ''}
          ${res.warnings.map((w) => `<div class="q-feedback warn" style="background:#fffbeb;border-color:#fcd34d;margin-top:8px"><p class="q-explain" style="margin:0">⚠ ${esc(w)}</p></div>`).join('')}
        </section>
        ${renderMotorDiagnose()}
      </div>
      <aside class="prac-motor-side">
        <section class="exam-card">
          <h3>① 电源与过载保护（主回路控制）</h3>
          <div class="btn-row">
            <button class="btn btn-sm ${res.qfTripped ? 'btn-accent' : state.motorPower ? 'btn-danger-soft' : 'btn-primary'}" data-motor-qf>
              ${res.qfTripped ? '🟡 故障排除·合闸复位 QF' : state.motorPower ? '🔌 断开断路器 QF' : '⚡ 合上断路器 QF'}
            </button>
            ${res.frTripped
              ? `<button class="btn btn-sm btn-primary" data-motor-fr-reset>↺ 复位热继电器 FR</button>`
              : `<button class="btn btn-sm" data-motor-fr-trip>🔥 模拟过载（FR 动作）</button>`}
          </div>
          <h3 class="mt-16">② 按钮操作台（现场实操）</h3>
          <div class="prac-pushbtns">
            <button class="prac-pushbtn stop" data-motor-press="stop"><span class="pb-cap">SB1</span><b>停止按钮</b><small>常闭触点 · 按下断开</small></button>
            <button class="prac-pushbtn start" data-motor-press="start"><span class="pb-cap">SB2</span><b>${isJog ? '启动按钮' : '正转启动'}</b><small>常开触点 · 点按自锁</small></button>
            ${isJog
              ? `<button class="prac-pushbtn jog" data-motor-hold="jog"><span class="pb-cap">SB3</span><b>点动按钮（按住）</b><small>按住不放持续转，松开停</small></button>`
              : `<button class="prac-pushbtn rev" data-motor-press="rev"><span class="pb-cap">SB3</span><b>反转启动</b><small>常开启动 / 常闭互锁</small></button>`}
          </div>
          ${isJog ? `<button class="btn btn-sm mt-12" data-motor-demo-jog>▶ 自动演示一次标准点动（1.5 秒）</button>` : `<button class="btn btn-sm mt-12" data-motor-both-press>⚡ 同时按住 SB2+SB3（测试互锁）</button>`}
          <p class="mini-note mt-8">${isJog ? '小技巧：试着先按 SB2 启动（松手后仍自锁运转），再按住 SB3 看自锁断开，松开 SB3 电机停止！' : '小技巧：正转运行中直接按“反转启动”，观察按钮互锁先断开正转、再吸合反转的切换过程。'}</p>
          <h3 class="mt-16">③ 接线故障注入（查错与口述训练）</h3>
          <select id="motor-wiring-select" class="prac-select" data-testid="motor-wiring-select">
            ${wiringModes.map((w) => `<option value="${w.id}" ${state.motorWiring === w.id ? 'selected' : ''}>${esc(w.label)}</option>`).join('')}
          </select>
          <p class="mini-note mt-8">切换接线配置时会自动断电释放接触器（真实操作严禁带电改接线！）。</p>
          <div class="kb-key mt-12">
            <b>${isJog ? '复合按钮点动原理' : '双重互锁防短路原理'}</b>
            <ul>
              ${isJog
                ? `<li><b>连续运转：</b>按 SB2 → KM 线圈得电吸合 → KM 辅助常开触点闭合搭在 SB2 两端形成“自锁”，松开 SB2 电流仍经自锁触点供电。</li><li><b>点动：</b>SB3 是复合按钮（一常开一常闭）。按下 SB3 时其常闭先断开自锁回路、常开接通线圈；松开时常开先断开使线圈失电，自锁已解除故不保持。</li><li><b>保护：</b>熔断器 FU1/FU2 作短路保护；热继电器 FR 热元件串主回路、常闭触头 95-96 串控制回路作过载保护。</li>`
                : `<li><b>转向改变：</b>电动机转向由三相电源相序决定。KM1 正转相序 L1-L2-L3，KM2 反转须交换任意两相（如 L1↔L3 对调、L2 不动）。</li><li><b>按钮互锁：</b>反转按钮 SB3 的常闭触头串在正转 KM1 线圈支路中（正转按钮 SB2 常闭串反转支路），按下反转先强制断开正转。</li><li><b>电气互锁：</b>KM2 辅助常闭触头串在 KM1 线圈回路中（KM1 常闭串 KM2 回路），确保一个接触器吸合时另一个回路物理断开。</li>`}
            </ul>
          </div>
        </section>
      </aside>
    </div>`;
}

function renderMotorDiagnose() {
  const q = MOTOR_DIAGNOSE_CASES[state.motorDiagIdx];
  const picked = state.motorDiagPicked;
  return `<section class="exam-card mt-16">
    <div class="practice-top"><h3 style="margin:0">🔧 实操接线故障诊断口述题</h3><span class="practice-acc">本轮答对 ${state.motorDiagRight} / ${state.motorDiagAnswered}（历史最高 ${state.progress.motorDiagBest || 0}）</span></div>
    <p class="q-stem small mt-12">【${esc(q.mode)}】现象：${esc(q.symptom)}</p>
    <div class="q-options compact">
      ${q.options.map((opt, i) => {
        let cls = '';
        if (picked !== null) cls = i === q.answer ? 'correct' : i === picked ? 'wrong' : '';
        return `<button class="q-option ${cls}" data-motor-diag-opt="${i}" ${picked !== null ? 'disabled' : ''}><span class="q-option-key">${'ABCD'[i]}</span><span class="q-option-text">${esc(opt)}</span></button>`;
      }).join('')}
    </div>
    ${picked !== null ? `<div class="q-feedback ${picked === q.answer ? 'good' : 'bad'}"><div class="q-feedback-head"><b>${picked === q.answer ? '✔ 诊断正确！' : '✘ 判断有误'}</b><button class="btn btn-sm btn-primary" data-motor-diag-next>${state.motorDiagIdx + 1 < MOTOR_DIAGNOSE_CASES.length ? '下一道故障 →' : '重新练一轮'}</button></div><p class="q-explain">${esc(q.explain)}</p></div>` : ''}
  </section>`;
}

function renderMeterCt() {
  const emRes = checkEnergyMeterWiring(state.emMap, { switchOnNeutral: state.switchOnNeutral });
  const ctRes = checkCtWiring(state.ct);
  return `
    <div class="prac-grid-2">
      <section class="exam-card">
        <h3>操作项③：单相电能表带照明灯接线</h3>
        ${energyMeterSvg({ map: state.emMap, power: state.emPower, meterDir: emRes.meterDir, lampOk: emRes.lampOk, switchOnNeutral: state.switchOnNeutral })}
        <div class="prac-em-wires">
          ${[['L_in', '外部火线进线 (L)'], ['N_in', '外部零线进线 (N)'], ['lampL', '灯回火线（串开关后）'], ['lampN', '灯回零线']].map(([k, label]) => `
            <label class="prac-select-row"><span>${label}</span>
              <select class="prac-select" data-em-wire="${k}">
                ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${Number(state.emMap[k]) === n ? 'selected' : ''}>接电能表 ${n} 号端子</option>`).join('')}
              </select>
            </label>`).join('')}
        </div>
        <div class="btn-row mt-12">
          <button class="btn btn-sm ${state.emPower ? 'btn-danger-soft' : 'btn-primary'}" data-em-power>${state.emPower ? '⚡ 断电（停止测试）' : '⚡ 通电测试电能表与灯'}</button>
          <label class="xray-toggle"><input type="checkbox" id="em-switch-neutral" ${state.switchOnNeutral ? 'checked' : ''}/> 演示：开关改接到零线上</label>
        </div>
        <div class="q-feedback ${!state.emPower ? 'warn' : emRes.valid ? 'good' : 'bad'}" data-testid="em-result">
          <div class="q-feedback-head"><b>${!state.emPower ? '⏸ 未通电（接线检查预览）' : emRes.valid ? '✅ 计量与照明全部正常' : '⚠ 接线存在问题'}</b><span class="mini-note">铝盘：${state.emPower ? (emRes.meterDir === 'forward' ? '正转' : emRes.meterDir === 'reverse' ? '反转' : '不转') : '停转'}</span></div>
          <p class="q-explain">${esc(emRes.summary)}</p>
        </div>
        <h4 class="prac-label mt-12">常见错误一键载入（对照观察）：</h4>
        <div class="prac-choice-grid">
          ${ENERGY_METER_PRESETS.map((p) => `<button class="pick-chip" data-em-preset="${p.id}">${esc(p.name)}</button>`).join('')}
        </div>
        <div class="kb-key mt-12"><b>口诀与评分点</b><ul><li><b>“1、3 进，2、4 出；火线进开关，左零右火上接地。”</b></li><li>表盘中心距地面一般 1.8 m；电能表应垂直安装，倾斜度不超过 1°。</li><li>接线时先接出线（负载侧）后接进线（电源侧），拆线顺序相反，减少触电风险。</li></ul></div>
      </section>
      <section class="exam-card">
        <h3>操作项④：电流互感器、仪表与保护电器</h3>
        ${ctSvg({ ...state.ct, danger: ctRes.danger })}
        <div class="prac-toggles">
          <label class="prac-check-label"><input type="checkbox" data-ct-toggle="primarySeries" ${state.ct.primarySeries ? 'checked' : ''}/> 一次绕组串联接入主回路（不勾模拟并联误接/被旁路）</label>
          <label class="prac-check-label danger-toggle"><input type="checkbox" data-ct-toggle="secondaryOpen" ${state.ct.secondaryOpen ? 'checked' : ''}/> 模拟二次侧开路故障（危险演示！）</label>
          <label class="prac-check-label"><input type="checkbox" data-ct-toggle="secondaryGrounded" ${state.ct.secondaryGrounded ? 'checked' : ''}/> 二次侧一点可靠接地</label>
          <label class="prac-check-label"><input type="checkbox" data-ct-toggle="ammeterSeries" ${state.ct.ammeterSeries ? 'checked' : ''}/> 电流表串联在二次回路中</label>
        </div>
        <div class="prac-result ${ctRes.danger ? 'danger' : ctRes.ok ? 'pass' : 'warn'}" data-testid="ct-result">
          <div class="prac-result-top"><b>${ctRes.danger ? '🚨 存在严重安全故障' : ctRes.ok ? '✅ 互感器接线规范' : '⚠ 接线不规范'}</b><span class="prac-reading" style="font-size:18px">${esc(ctRes.reading)}</span></div>
          ${ctRes.issues.map((i) => `<p style="${ctRes.danger ? 'font-weight:700' : ''}">${esc(i)}</p>`).join('')}
          <div class="prac-keypoint">🎯 ${esc(ctRes.ratioNote)}</div>
        </div>
        <div class="kb-key mt-12">
          <b>保护电器功能分工（必考口述）</b>
          <ul>
            <li><b>断路器 / 熔断器：</b>短路保护与过流保护（熔断器按负载额定电流 1.5～2.5 倍或按规范选熔体）。</li>
            <li><b>热继电器 FR：</b>只作<b>过载保护</b>（利用双金属片热惯性），不能作短路保护！整定电流按电动机额定电流 0.95～1.05 倍调节。</li>
            <li><b>交流接触器 KM：</b>频繁接通分断主电路 + 失压（欠压）保护；无过载保护能力，必须与 FR 配合使用。</li>
            <li><b>CT 拆接安全：</b>运行中拆装电流表必须先将二次端子短接（用专用短接片），再拆表；恢复后先接表再拆短接片。</li>
          </ul>
        </div>
      </section>
    </div>`;
}

function renderWireJoin() {
  const wj = WIRE_JOINS.find((w) => w.id === state.wireJoinId) || WIRE_JOINS[0];
  const step = wj.steps[state.wireStep] || wj.steps[0];
  return `
    <section class="exam-card">
      <h3>操作项⑤：导线的连接与绝缘恢复工艺</h3>
      <div class="prac-choice-row">
        ${WIRE_JOINS.map((w) => `<button class="pick-chip ${w.id === wj.id ? 'active' : ''}" data-wire-join="${w.id}">${esc(w.title)}</button>`).join('')}
      </div>
      <p class="body-text"><b>应用场景：</b>${esc(wj.scene)}</p>
      <div class="prac-wire-layout">
        <div>
          ${wireJoinSvg(wj.id, state.wireStep)}
          <div class="prac-step-dots">${wj.steps.map((s, i) => `<button class="prac-step-dot ${i === state.wireStep ? 'active' : ''} ${i < state.wireStep ? 'done' : ''}" data-wire-step="${i}">${i + 1}</button>`).join('')}</div>
          <div class="btn-row mt-12"><button class="btn btn-sm" data-wire-step="${Math.max(0, state.wireStep - 1)}" ${state.wireStep === 0 ? 'disabled' : ''}>← 上一步</button><button class="btn btn-sm btn-primary" data-wire-step="${Math.min(wj.steps.length - 1, state.wireStep + 1)}" ${state.wireStep >= wj.steps.length - 1 ? 'disabled' : ''}>下一步：${esc(wj.steps[Math.min(wj.steps.length - 1, state.wireStep + 1)].title)} →</button></div>
        </div>
        <div class="prac-wire-detail">
          <span class="badge-soft">第 ${state.wireStep + 1} / ${wj.steps.length} 步</span>
          <h4>${esc(step.title)}</h4>
          <p class="body-text">${esc(step.text)}</p>
          <div class="kb-key"><b>🎯 工艺评分要点</b><ul><li>${esc(step.points)}</li></ul></div>
          <div class="kb-mnemonic"><b>📏 数字考点</b><span>接头机械强度不低于原导线的 80%～90%，接触电阻不大于同长度导线的电阻；胶布半叠包、往返至少 2 层，绝缘强度不低于原导线。</span></div>
        </div>
      </div>
    </section>`;
}

const TICKET_BTN_ORDERS = {
  off: ['src-qs', 'verify', 'cb-off', 'ground', 'load-qs', 'sign'],
  on: ['cb-on', 'ground', 'src-qs', 'sign', 'load-qs'],
};

function renderPowerTicket() {
  const t = POWER_TICKETS[state.ticketId];
  const last = state.ticketLogs[state.ticketLogs.length - 1];
  const btnOrder = TICKET_BTN_ORDERS[t.id];
  const doneCount = state.ticketStepIdx;
  const curStep = t.steps[doneCount];
  return `
    <section class="exam-card">
      <div class="practice-top">
        <div class="pick-row" style="margin:0">
          <button class="pick-chip ${t.id === 'off' ? 'active' : ''}" data-ticket-switch="off">⬇ 停电检修操作票</button>
          <button class="pick-chip ${t.id === 'on' ? 'active' : ''}" data-ticket-switch="on">⬆ 恢复送电操作票</button>
        </div>
        <button class="btn btn-sm" data-ticket-reset>↺ 重新操作</button>
      </div>
      <p class="body-text mt-12">${esc(t.intro)}</p>
      <div class="prac-ticket-progress">
        ${t.steps.map((s, i) => `<div class="prac-ticket-step ${i < doneCount ? 'done' : i === doneCount ? 'cur' : ''}"><b>${i < doneCount ? '✓' : i + 1}</b><span>${i < doneCount || state.ticketHint ? esc(s.title) : '（待执行步骤）'}</span></div>`).join('')}
      </div>
      <div class="prac-grid-2 mt-16">
        <div>
          <h4>请点击执行下一条操作（共 ${t.steps.length} 步，已完成 ${doneCount} 步）：</h4>
          <div class="prac-seq-list">
            ${btnOrder.map((id) => {
              const s = t.steps.find((x) => x.id === id);
              const isDone = iOfDone(t, id, doneCount);
              return `<button class="prac-seq-item ${isDone ? 'done' : ''}" data-ticket-action="${id}" ${isDone ? 'disabled' : ''}>
                <span class="seq-status">${isDone ? '✓' : '→'}</span><div><b>${esc(s.title)}</b></div>
              </button>`;
            }).join('')}
          </div>
          <label class="xray-toggle mt-12"><input type="checkbox" id="ticket-hint" ${state.ticketHint ? 'checked' : ''}/> 在上方进度条显示各步骤名称提示</label>
          ${curStep ? '' : `<div class="q-feedback good mt-12"><b>🎉 本张操作票已规范执行完毕！</b><p class="q-explain">${t.id === 'off' ? '停电五步骤（停电、验电、挂接地线、悬挂标示牌装设遮栏）顺序正确。' : '送电顺序正确，已确认人员撤离、接地线拆除后逐级合闸。'}</p></div>`}
        </div>
        <div>
          ${last ? `<div class="q-feedback ${last.ok ? 'good' : last.fatal ? 'bad' : 'warn'}" data-testid="ticket-feedback">
            <div class="q-feedback-head"><b>${last.ok ? '✔ 操作正确' : last.fatal ? '⛔ 严重违章（实操一票否决项）' : '✘ 顺序错误（扣分项）'}</b></div>
            <p class="q-explain">${esc(last.msg)}</p></div>` : '<p class="mini-note">提示：想想“为什么断路器与隔离开关（刀闸）的分合顺序不能颠倒？”断路器有灭弧能力，刀闸没有。</p>'}
          <div class="kb-key mt-12">
            <b>📜 倒闸操作安全制度（必背口述）</b>
            <ul>
              <li>必须执行<b>操作票制度</b>和<b>工作许可/监护制度</b>：一人操作、一人监护（监护人唱票、操作人复诵，核对设备名称编号无误后执行）。</li>
              <li>停电顺序：<b>断路器 → 负荷侧刀闸 → 电源侧刀闸</b>；送电顺序相反：<b>电源侧刀闸 → 负荷侧刀闸 → 断路器</b>。</li>
              <li>验电要求：验电器电压等级相符、先在已知有电设备上验明好坏；三相分别验电，戴绝缘手套。</li>
              <li>装接地线：<b>先接接地端、后接导体端</b>；拆时相反。禁止用缠绕方式代替线夹，接地线截面 ≥25 mm² 软铜线。</li>
            </ul>
          </div>
        </div>
      </div>
    </section>`;
}

function iOfDone(t, id, doneCount) {
  return t.steps.slice(0, doneCount).some((s) => s.id === id);
}

function renderTempPower() {
  const c = state.temp;
  const res = checkTempPower(c);
  return `
    <div class="prac-grid-2">
      <section class="exam-card">
        <h3>操作项⑦：临时用电系统（TN-S 三级配电两级保护）</h3>
        ${tempPowerSvg(c, res)}
        <div class="q-feedback ${res.ok ? 'good' : 'bad'}" data-testid="temp-result">
          <div class="q-feedback-head"><b>${res.ok ? '✅ 临时用电配置符合安全规范' : res.fatal ? '⛔ 存在否决项级严重隐患' : `⚠ 发现 ${res.hazards.length} 处配置不规范`}</b></div>
          ${res.hazards.length ? `<ul class="kb-list">${res.hazards.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '<p class="q-explain">已采用 TN-S 五线制、三级配电两级保护、一机一闸一漏一箱，开关箱漏保 ≤30mA/0.1s，PE 线独立无熔断器且重复接地 ≤10Ω。</p>'}
        </div>
      </section>
      <section class="exam-card">
        <h3>调整现场配电箱参数（观察隐患触发）</h3>
        <div class="prac-toggles">
          <label class="prac-check-label"><input type="checkbox" data-temp-check="tns" ${c.tns ? 'checked' : ''}/> 采用 TN-S 系统（PE 与 N 全程分开的五芯电缆）</label>
          <label class="prac-check-label"><input type="checkbox" data-temp-check="twoLevelLeak" ${c.twoLevelLeak ? 'checked' : ''}/> 总配电箱与开关箱设两级漏电保护</label>
          <label class="prac-check-label"><input type="checkbox" data-temp-check="oneBoxOneMachine" ${c.oneBoxOneMachine ? 'checked' : ''}/> 一机、一闸、一漏、一箱（不勾模拟一闸多机）</label>
          <label class="prac-check-label danger-toggle"><input type="checkbox" data-temp-check="peFuse" ${c.peFuse ? 'checked' : ''}/> 在 PE 保护线上加装熔断器（严重违章演示）</label>
          <label class="prac-check-label danger-toggle"><input type="checkbox" data-temp-check="nPeJoinAfterMain" ${c.nPeJoinAfterMain ? 'checked' : ''}/> 在总配电箱后把 N 线与 PE 线再次连接</label>
        </div>
        <div class="prac-select-row mt-12"><span>开关箱漏保额定动作电流：</span>
          <select class="prac-select" data-temp-select="boxLeakMa">
            <option value="30" ${Number(c.boxLeakMa) === 30 ? 'selected' : ''}>30 mA（一般场所规范值）</option>
            <option value="15" ${Number(c.boxLeakMa) === 15 ? 'selected' : ''}>15 mA（潮湿/特殊场所更严值）</option>
            <option value="100" ${Number(c.boxLeakMa) === 100 ? 'selected' : ''}>100 mA（过大，末端保护失效）</option>
          </select>
        </div>
        <div class="prac-select-row mt-8"><span>开关箱与设备水平距离：</span>
          <select class="prac-select" data-temp-select="switchBoxDistM">
            <option value="2.5" ${Number(c.switchBoxDistM) === 2.5 ? 'selected' : ''}>2.5 m（≤3m 合格）</option>
            <option value="5" ${Number(c.switchBoxDistM) === 5 ? 'selected' : ''}>5 m（＞3m 超限）</option>
          </select>
        </div>
        <div class="kb-key mt-16">
          <b>临时用电必背数字考点</b>
          <ul>
            <li>设备 <b>5 台及以上</b>或设备总容量 <b>50 kW 及以上</b>：必须编制《临时用电组织设计》。</li>
            <li>保护接地电阻 ≤4 Ω（重复接地 ≤10 Ω）；PE 线截面不小于相线的 1/2（相线 ≤16mm² 时 PE 同相线截面，常用五芯电缆 PE 为黄绿双色）。</li>
            <li>总配电箱漏保额定动作电流与动作时间乘积 ≤30 mA·s（如 100mA×0.2s 或 150mA×0.2s，且额定动作时间应＞0.1s 与末级配合）；开关箱漏保 ≤30mA、≤0.1s。</li>
            <li>潮湿场所行灯电压 ≤12V（特别潮湿或金属容器内），一般场所行灯 36V，须经隔离变压器变压。</li>
          </ul>
        </div>
      </section>
    </div>`;
}

/* ------------------------------ 科目四 ------------------------------ */

function renderS4() {
  let body = '';
  if (state.s4Sub === 'shock') body = renderShock();
  else if (state.s4Sub === 'cpr') body = `<section class="exam-card" id="cpr-widget">${renderCprInner()}</section>`;
  else if (state.s4Sub === 'ext') body = renderExtinguisher();
  return `${subjectHeader('s4')}${subPills(S4_SUBS, state.s4Sub, 's4-sub')}${body}`;
}

const SHOCK_DISPLAY_ORDER = ['cpr', 'pos', 'off', 'burn', 'call', 'eval'];
const SHOCK_WRONG_HINTS = {
  cpr: '还没切断电源就进行胸外按压！触电者身上仍带电，救护者会直接触电——必须先断电！',
  pos: '在未切断电源、未呼救确认现场安全前就摆体位，顺序不妥。',
  call: '断电后的首要动作：先将触电者脱离电源移至安全处，判断意识呼吸（≤10秒）并同时呼救/拨打 120，而不是直接烧烫处理或摆体位。',
  burn: '电烧伤处理是后期处理！抢救生命优先：必须先断电、呼救评估、必要时立即做心肺复苏。',
  eval: '还没有进行心肺复苏就评估循环恢复，顺序不对（应先做 5 个 30:2 循环后再评估）。',
};

function renderShock() {
  const done = state.shockDone;
  return `
    <div class="prac-grid-2">
      <section class="exam-card">
        <h3>触电事故现场应急处置流程（点击卡片按正确先后顺序排列）</h3>
        <p class="body-text">考场口述常按“脱离电源 → 现场评估呼救 → 心肺复苏 → 持续监护 → 电烧伤与送医”评分。</p>
        <div class="prac-seq-list">
          ${SHOCK_DISPLAY_ORDER.map((id, i) => {
            const idx = SHOCK_AID_STEPS.findIndex((s) => s.id === id);
            const s = SHOCK_AID_STEPS[idx];
            const isDone = done.includes(id);
            return `<button class="prac-seq-item ${isDone ? 'done' : ''}" data-shock-step="${id}" ${isDone ? 'disabled' : ''}>
              <span class="seq-status">${isDone ? done.indexOf(id) + 1 : '•'}</span><div>${isDone ? `<b>${esc(s.text)}</b>` : `<b>点击执行第 ${done.length + 1} 步</b>`}</div>
            </button>`;
          }).join('')}
        </div>
        ${state.shockFeedback ? `<div class="q-feedback ${state.shockFeedback.ok ? 'good' : 'bad'}" data-testid="shock-feedback"><p class="q-explain">${esc(state.shockFeedback.msg)}</p></div>` : ''}
        <div class="btn-row mt-12"><button class="btn" data-shock-reset>↺ 重新排列</button><span class="mini-note">已完成 ${done.length} / ${SHOCK_AID_STEPS.length} 步</span></div>
      </section>
      <section class="exam-card">
        <h3>让触电者迅速脱离电源的 4 种方法</h3>
        <ul class="kb-list">
          <li><b>拉（开关）：</b>距电源开关近时，立即拉开断路器或拔掉插头（注意拉闸要拉对回路，切勿拉零线闸）。</li>
          <li><b>挑（绝缘物）：</b>用干燥的木棒、竹竿、塑料管、干燥绳索等绝缘物将电线挑开或把触电者与电线拨开。</li>
          <li><b>切（断电）：</b>如无法找到开关，可用有绝缘柄的电工钳或有干燥木柄的斧头，在靠近绝缘子处一相一相分别切断电线（防止两相同时剪断短路打火！），并做好防止断线落地触电措施。</li>
          <li><b>拽（干燥绝缘）：</b>救护者站在干燥木板上或穿绝缘鞋，用一只手（切勿双手！）握住触电者干燥的衣服将其拖离带电体（严禁接触触电者皮肤、湿衣服或金属饰品）。</li>
        </ul>
        <div class="kb-key mt-12"><b>⚠ 高压触电特别注意</b><ul><li>高压触电应立即通知有关部门停电，不可贸然用普通绝缘棒或徒手施救。</li><li>高压线断落地面时，周围 <b>8～10 m</b> 内存在危险跨步电压，应设置警戒，进入该区域应穿绝缘靴并单脚/小碎步跳跃离开。</li></ul></div>
      </section>
    </div>`;
}

function cprStats() {
  return evaluateCprTimestamps(state.cprTimestamps);
}

function renderCprInner() {
  const st = cprStats();
  const inCycle = state.cprCycleCount % 30;
  return `
    <div class="prac-cpr-head">
      <div><h3 style="margin:0">单人徒手心肺复苏（CPR）按压节拍训练</h3><p class="mini-note">点击红色按压盘或按键盘空格键模拟胸外按压。系统实时计算最近按压间隔对应的频率，目标 <b>100～120 次/分</b>。</p></div>
      <button class="btn btn-sm" data-cpr-reset>↺ 重置练习</button>
    </div>
    <div class="prac-cpr-layout">
      <div class="prac-cpr-pad-wrap">
        <button class="prac-cpr-pad" data-cpr-press aria-label="胸外按压">
          <span class="cpr-pad-num" data-testid="cpr-beat">${inCycle}</span>
          <span class="cpr-pad-label">${state.cprWaitingVent ? '按压暂停' : '按压（空格键）'}</span>
          <small>位置：两乳头连线中点 / 胸骨下半部</small>
        </button>
        <div class="prac-cpr-substats">已完成循环：<b>${Math.floor(state.cprCycleCount / 30)} 组（含吹气组数见下）</b> · 完成 30 次按压为一组</div>
      </div>
      <div class="prac-cpr-metrics">
        <div class="prac-cpr-cards">
          <div class="result-stat"><b class="${st.rateOk ? 'text-green' : 'text-red'}" data-testid="cpr-bpm">${st.bpm || '--'}</b><span>当前按压频率（次/分）</span></div>
          <div class="result-stat"><b>${st.count}</b><span>累计按压次数</span></div>
          <div class="result-stat"><b>${CPR_TARGET.ratio}</b><span>按压 : 吹气比</span></div>
          <div class="result-stat"><b>${CPR_TARGET.minDepthCm}～${CPR_TARGET.maxDepthCm}</b><span>成人按压深度 cm</span></div>
        </div>
        ${state.cprWaitingVent
          ? `<div class="q-feedback good mt-12"><b>🫁 已完成 30 次按压！</b><p class="q-explain">现在请：① 开放气道（仰头抬颏法，清除口腔异物）→ ② 捏紧鼻子口对口吹气 2 次（每次约 1 秒，见胸廓起伏）。完成后点击右侧按钮继续下一组按压。</p><button class="btn btn-primary btn-sm mt-8" data-cpr-vent>已完成 2 次人工呼吸，继续按压 →</button></div>`
          : `<div class="q-feedback ${st.rateOk ? 'good' : 'warn'}" data-testid="cpr-feedback"><p class="q-explain">${esc(st.message || '请开始连续按压！节奏保持“嗒—嗒—嗒”（每秒约 2 次），30 次后系统会提示吹气。')}</p></div>`}
      </div>
    </div>
    <div class="kb-key mt-16">
      <b>CPR 评分关键细节（考官现场掐表看动作）</b>
      <ul>
        <li>判断意识与呼吸：轻拍双肩重喊“喂，你怎么了”，同时侧头观察胸廓起伏、听呼吸音、感觉气流，时间 <b>5～10 秒</b>（不超过 10 秒）。</li>
        <li>按压手势：双手掌根重叠、十指相扣翘起手指，双臂伸直垂直于胸壁，用上身重量下压；按压位置在两乳头连线中点（胸骨中下 1/3 处），按压深度 <b>5～6 cm</b>（不小于 5 cm 且避免超过 6 cm）。</li>
        <li>按压频率 <b>100～120 次/分</b>，每次按压后让胸廓完全回弹，掌根不离开胸壁，按压中断时间不超过 <b>10 秒</b>。</li>
        <li>婴儿/儿童、单人或双人复苏比例在特定场景有差异，低压电工成人心肺复苏统一按单人 <b>30:2</b> 执行，连续做 <b>5 个循环（约 2 分钟）</b>再评估。</li>
      </ul>
    </div>`;
}

function renderExtinguisher() {
  const c = EXTINGUISHER_CASES.find((x) => x.id === state.extCaseId) || EXTINGUISHER_CASES[0];
  const ch = state.extChoice;
  const unlocked = ch && ch.correct;
  // 火焰比例随完成的正确操作步骤减少
  const ratio = unlocked ? Math.max(0, 1 - (state.extStepIdx / EXTINGUISHER_STEPS.length)) : 1;
  const orderIds = ['拔', '压', '提', '握'];
  const lastLog = state.extLog[state.extLog.length - 1];
  return `
    <div class="prac-ext-case-bar">
      ${EXTINGUISHER_CASES.map((x) => `<button class="pick-chip ${x.id === c.id ? 'active' : ''}" data-ext-case="${x.id}">${x.id === 'cabinet' ? '⚡ 带电配电柜' : x.id === 'oil' ? '🛢 油类火灾' : x.id === 'server' ? '🖥 精密机房' : '📦 木材纸箱'}</button>`).join('')}
    </div>
    <div class="prac-grid-2 mt-16">
      <section class="exam-card">
        <h3>${esc(c.scene.split('，')[0])}</h3>
        <p class="body-text">${esc(c.scene)}</p>
        ${extinguisherSceneSvg(c.id, ratio, state.extSpraying, ch?.level === 'danger')}
        ${state.extSpraying ? `<p class="mini-note text-center">正在向火焰根部扫射喷射……</p>` : ''}
      </section>
      <section class="exam-card">
        <h3>第一步：选择正确的灭火器材</h3>
        <div class="prac-ext-choices">
          ${EXTINGUISHERS.map((a) => `<button class="pick-chip ${ch?.agentId === a.id ? (ch.level === 'danger' ? 'danger-picked' : 'active') : ''}" data-ext-agent="${a.id}" ${unlocked ? 'disabled' : ''}><b>${esc(a.name)}</b><em>${esc(a.note)}</em></button>`).join('')}
        </div>
        ${ch ? `<div class="prac-result ${ch.level}" data-testid="ext-result"><p style="margin:0">${esc(ch.message)}</p></div>` : '<p class="mini-note">请先点选一种灭火器，判断能否用于本场火灾。</p>'}
        ${unlocked ? `
          <h3 class="mt-16">第二步：按“提、拔、握、压”顺序操作</h3>
          <div class="prac-ext-steps">
            ${orderIds.map((key) => {
              const s = EXTINGUISHER_STEPS.find((x) => x.key === key);
              const idx = EXTINGUISHER_STEPS.findIndex((x) => x.key === key);
              const done = state.extStepIdx > idx;
              return `<button class="prac-ext-step-btn ${done ? 'done' : ''}" data-ext-step="${key}" ${done ? 'disabled' : ''}><b class="ext-key">${key}</b><span>${esc(s.text)}</span></button>`;
            }).join('')}
          </div>
          ${lastLog ? `<div class="q-feedback ${lastLog.ok ? 'good' : 'bad'}" data-testid="ext-step-fb"><p class="q-explain">${esc(lastLog.msg)}</p></div>` : ''}
          <button class="btn btn-sm mt-12" data-ext-restart>↺ 重新演练灭火</button>
        ` : ''}
      </section>
    </div>
    <section class="exam-card mt-16">
      <h3>灭火器实操评分标准与检查要点</h3>
      <div class="formula-grid">
        <div class="formula-card"><div class="formula-name">站立位置与安全距离</div><div class="formula-expr">上风方向 · 2～3 m</div><div class="formula-note">室外灭火站上风侧防烟热熏倒；油类火灾勿近距离猛喷液面防飞溅</div></div>
        <div class="formula-card"><div class="formula-name">压力表指针检查</div><div class="formula-expr">绿区正常 / 红区欠压 / 黄区超压</div><div class="formula-note">指针在红区或铅封破损的灭火器不得用于考试与作业</div></div>
        <div class="formula-card"><div class="formula-name">二氧化碳防冻伤</div><div class="formula-expr">手握喇叭筒金属手柄/支架</div><div class="formula-note">液态 CO₂ 喷出吸热降温至约 -78℃，裸手直接接触喇叭筒会严重冻伤</div></div>
      </div>
    </section>`;
}

/* ------------------------------ 主渲染 ------------------------------ */

function render() {
  renderTabs();
  const bodyEl = document.getElementById('practical-body');
  if (!bodyEl) return;
  if (state.tab === 'overview') bodyEl.innerHTML = renderOverview();
  else if (state.tab === 's1') bodyEl.innerHTML = renderS1();
  else if (state.tab === 's2') bodyEl.innerHTML = renderS2();
  else if (state.tab === 's3') bodyEl.innerHTML = renderS3();
  else if (state.tab === 's4') bodyEl.innerHTML = renderS4();
}

function rerenderCprOnly() {
  const w = document.getElementById('cpr-widget');
  if (w) w.innerHTML = renderCprInner();
}

/* ------------------------------ 业务动作 ------------------------------ */

function startNewToolQuiz() {
  const pool = [...TOOL_QUIZ_IDS];
  const idx = Math.floor(Math.random() * pool.length);
  const targetId = pool.splice(idx, 1)[0];
  const opts = [targetId];
  while (opts.length < 4 && pool.length) opts.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  // 打乱选项
  opts.sort(() => Math.random() - 0.5);
  state.toolsQuiz = { targetId, options: opts, picked: null, right: state.toolsQuiz.right, answered: state.toolsQuiz.answered };
}

function doCprPress() {
  if (state.cprWaitingVent) {
    toast('请先完成 2 次人工呼吸，再继续按压');
    return;
  }
  const now = Date.now();
  const last = state.cprTimestamps[state.cprTimestamps.length - 1];
  if (last && now - last > 1500) {
    // 中断超过 1.5 秒，重新开始新一轮计时样本
    state.cprTimestamps = [now];
  } else {
    state.cprTimestamps.push(now);
    if (state.cprTimestamps.length > 24) state.cprTimestamps.shift();
  }
  state.cprCycleCount += 1;
  if (state.cprCycleCount % 30 === 0) {
    state.cprWaitingVent = true;
    const cycles = state.cprCycleCount / 30;
    if (cycles > (state.progress.cprBestCycles || 0)) { state.progress.cprBestCycles = cycles; saveProgress(); }
  }
  rerenderCprOnly();
}

function handleClick(e) {
  const t = e.target;
  const closest = (sel) => t.closest(sel);
  let el;

  // 主导航标签
  if ((el = closest('[data-prac-tab]'))) {
    navigateTo(el.dataset.pracTab);
    return;
  }
  if ((el = closest('[data-prac-goto]'))) {
    const tab = el.dataset.pracGoto;
    const sub = tab === 's3' ? 'motor' : tab === 's1' ? 'mm' : tab === 's4' ? 'shock' : '';
    navigateTo(tab, sub);
    return;
  }

  // 子标签
  if ((el = closest('[data-s1-sub]'))) { navigateTo('s1', el.dataset.s1Sub); return; }
  if ((el = closest('[data-s3-sub]'))) { navigateTo('s3', el.dataset.s3Sub); return; }
  if ((el = closest('[data-s4-sub]'))) { navigateTo('s4', el.dataset.s4Sub); return; }

  // s1 万用表
  if ((el = closest('[data-mm-target]'))) { state.mm.targetId = el.dataset.mmTarget; render(); return; }
  if ((el = closest('[data-mm-mode]'))) {
    state.mm.mode = el.dataset.mmMode;
    const m = METER_MODES.find((x) => x.id === state.mm.mode);
    state.mm.range = m.ranges[m.ranges.length - 1]; // 默认最高量程
    render(); return;
  }
  if ((el = closest('[data-mm-range]'))) { state.mm.range = Number(el.dataset.mmRange); render(); return; }

  // s1 钳形表
  if ((el = closest('[data-clamp-target]'))) { state.clamp.targetId = el.dataset.clampTarget; render(); return; }
  if ((el = closest('[data-clamp-wires]'))) { state.clamp.wires = Number(el.dataset.clampWires); render(); return; }
  if ((el = closest('[data-clamp-turns]'))) { state.clamp.turns = Number(el.dataset.clampTurns); render(); return; }

  // s1 兆欧表
  if ((el = closest('[data-meg-step]'))) {
    const id = el.dataset.megStep;
    const expected = MEGOHM_STEPS[state.megger.done.length];
    const s = MEGOHM_STEPS.find((x) => x.id === id);
    if (expected && expected.id === id) {
      state.megger.done.push(id);
      state.megger.log.push({ ok: true, msg: `${s.detail}` });
    } else {
      const specific = s.warn ? s.warn : `当前应先执行“${expected?.title || ''}”，不能直接执行“${s.title}”。`;
      state.megger.log.push({ ok: false, msg: specific });
    }
    render(); return;
  }
  if (closest('[data-meg-reset]')) { state.megger = { done: [], log: [] }; render(); return; }

  // s1 工器具与标示牌
  if (closest('[data-tool-random]')) { startNewToolQuiz(); render(); return; }
  if (closest('[data-tool-next]')) { startNewToolQuiz(); render(); return; }
  if ((el = closest('[data-tool-opt]'))) {
    const id = el.dataset.toolOpt;
    state.toolsQuiz.picked = id;
    state.toolsQuiz.answered += 1;
    if (id === state.toolsQuiz.targetId) {
      state.toolsQuiz.right += 1;
      if (state.toolsQuiz.right > (state.progress.toolsQuizBest || 0)) { state.progress.toolsQuizBest = state.toolsQuiz.right; saveProgress(); }
    }
    render(); return;
  }
  if ((el = closest('[data-sign-pick]'))) { state.signPicked = el.dataset.signPick; render(); return; }
  if ((el = closest('[data-sign-nav]'))) {
    state.signIdx = (state.signIdx + Number(el.dataset.signNav) + SIGN_PLACEMENTS.length) % SIGN_PLACEMENTS.length;
    state.signPicked = null;
    render(); return;
  }

  // s2 隐患排除
  if ((el = closest('[data-hz-scene]'))) {
    state.s2Scene = el.dataset.hzScene;
    state.hzShowAll = false;
    state.hzRevealId = null;
    render(); return;
  }
  if ((el = closest('[data-hz-item]'))) {
    const sceneId = state.s2Scene;
    const r = clickHazardItem(sceneId, state.hz[sceneId], el.dataset.hzItem);
    state.hz[sceneId] = r.state;
    state.hzFeedback[sceneId] = r.feedback;
    if (r.feedback?.type !== 'repeat' && r.feedback?.type !== 'safe-repeat') state.hzRevealId = null;
    const g = gradeHazardScene(sceneId, state.hz[sceneId]);
    const prevBest = state.progress.hazardBest[sceneId] || 0;
    if (g.score > prevBest) { state.progress.hazardBest[sceneId] = g.score; saveProgress(); }
    render(); return;
  }
  if (closest('[data-hz-reset]')) {
    state.hz[state.s2Scene] = { found: [], wrong: [] };
    state.hzFeedback[state.s2Scene] = null;
    state.hzShowAll = false;
    state.hzRevealId = null;
    render(); return;
  }
  if (closest('[data-hz-answers]')) { state.hzShowAll = !state.hzShowAll; render(); return; }
  if (closest('[data-hz-reveal]')) {
    const scene = HAZARD_SCENES.find((s) => s.id === state.s2Scene);
    const missing = scene.items.find((i) => i.isHazard && !state.hz[state.s2Scene].found.includes(i.id));
    if (missing) {
      // 直接标记找到并给出提示
      const r = clickHazardItem(scene.id, state.hz[scene.id], missing.id);
      state.hz[scene.id] = r.state;
      state.hzFeedback[scene.id] = { ...r.feedback, title: `💡 提示已定位：${missing.label}` };
      render();
      const node = document.querySelector(`[data-hz-item="${missing.id}"] .hz-hit`);
      if (node) node.style.stroke = '#2563eb';
      toast('已在图上标出一处未找到的隐患，注意看它的位置');
    } else toast('本图隐患已经全部找到啦！');
    return;
  }

  // s3 电动机
  if ((el = closest('[data-motor-mode]'))) {
    clearJogTimer();
    state.motorMode = el.dataset.motorMode;
    state.motorWiring = 'standard';
    state.motorFrTripped = false;
    state.motorPower = true;
    state.motorPrev = {};
    computeMotor();
    render(); return;
  }
  if ((el = closest('[data-motor-press]'))) {
    const key = el.dataset.motorPress;
    runMotorAction({ [key]: true });
    render(); return;
  }
  if (closest('[data-motor-demo-jog]')) {
    clearJogTimer();
    runMotorHold('jog', true);
    render();
    jogReleaseTimer = setTimeout(() => {
      runMotorHold('jog', false);
      render();
      jogReleaseTimer = null;
    }, 1500);
    return;
  }
  if (closest('[data-motor-both-press]')) {
    runMotorAction({ start: true, rev: true });
    render(); return;
  }
  if (closest('[data-motor-qf]')) {
    if (state.motorRes?.qfTripped) {
      state.motorPower = true;
      state.motorPrev = {};
    } else {
      state.motorPower = !state.motorPower;
      state.motorPrev = {};
    }
    computeMotor();
    render(); return;
  }
  if (closest('[data-motor-fr-trip]')) { state.motorFrTripped = true; computeMotor(); render(); return; }
  if (closest('[data-motor-fr-reset]')) { state.motorFrTripped = false; computeMotor(); render(); return; }
  if ((el = closest('[data-motor-diag-opt]'))) {
    const pick = Number(el.dataset.motorDiagOpt);
    state.motorDiagPicked = pick;
    state.motorDiagAnswered += 1;
    if (pick === MOTOR_DIAGNOSE_CASES[state.motorDiagIdx].answer) state.motorDiagRight += 1;
    if (state.motorDiagRight > (state.progress.motorDiagBest || 0)) { state.progress.motorDiagBest = state.motorDiagRight; saveProgress(); }
    render(); return;
  }
  if (closest('[data-motor-diag-next]')) {
    state.motorDiagIdx = (state.motorDiagIdx + 1) % MOTOR_DIAGNOSE_CASES.length;
    state.motorDiagPicked = null;
    render(); return;
  }

  // s3 电能表与互感器
  if ((el = closest('[data-em-preset]'))) {
    const p = ENERGY_METER_PRESETS.find((x) => x.id === el.dataset.emPreset);
    if (p) { state.emMap = { ...p.map }; state.emPower = true; render(); }
    return;
  }
  if (closest('[data-em-power]')) { state.emPower = !state.emPower; render(); return; }

  // s3 导线连接
  if ((el = closest('[data-wire-join]'))) { state.wireJoinId = el.dataset.wireJoin; state.wireStep = 0; render(); return; }
  if ((el = closest('[data-wire-step]'))) { state.wireStep = Number(el.dataset.wireStep); render(); return; }

  // s3 操作票
  if ((el = closest('[data-ticket-switch]'))) {
    state.ticketId = el.dataset.ticketSwitch;
    state.ticketStepIdx = 0;
    state.ticketLogs = [];
    state.ticketHint = false;
    render(); return;
  }
  if (closest('[data-ticket-reset]')) {
    state.ticketStepIdx = 0; state.ticketLogs = []; render(); return;
  }
  if ((el = closest('[data-ticket-action]'))) {
    const r = checkTicketStep(state.ticketId, state.ticketStepIdx, el.dataset.ticketAction);
    state.ticketLogs.push({ ok: r.correct, fatal: r.fatal, msg: r.message });
    if (r.correct) state.ticketStepIdx += 1;
    if (r.done) { state.progress.completedTickets[state.ticketId] = true; saveProgress(); }
    render(); return;
  }

  // s4 触电急救
  if ((el = closest('[data-shock-step]'))) {
    const id = el.dataset.shockStep;
    const expected = SHOCK_AID_STEPS[state.shockDone.length];
    if (expected && expected.id === id) {
      state.shockDone.push(id);
      state.shockFeedback = { ok: true, msg: `✔ 第 ${state.shockDone.length} 步正确！${expected.text}。` };
    } else {
      state.shockFeedback = { ok: false, msg: `✘ 顺序不对：${SHOCK_WRONG_HINTS[id] || `当前应先执行“${expected?.text || ''}”。`}` };
    }
    render(); return;
  }
  if (closest('[data-shock-reset]')) { state.shockDone = []; state.shockFeedback = null; render(); return; }

  // s4 CPR
  if (closest('[data-cpr-press]')) { doCprPress(); return; }
  if (closest('[data-cpr-vent]')) { state.cprWaitingVent = false; state.cprVentCount += 2; rerenderCprOnly(); return; }
  if (closest('[data-cpr-reset]')) { state.cprTimestamps = []; state.cprCycleCount = 0; state.cprWaitingVent = false; state.cprVentCount = 0; rerenderCprOnly(); return; }

  // s4 灭火器
  if ((el = closest('[data-ext-case]'))) {
    state.extCaseId = el.dataset.extCase;
    state.extChoice = null; state.extStepIdx = 0; state.extLog = []; state.extSpraying = false;
    render(); return;
  }
  if ((el = closest('[data-ext-agent]'))) {
    const agentId = el.dataset.extAgent;
    state.extChoice = { agentId, ...checkExtinguisher(state.extCaseId, agentId) };
    state.extStepIdx = 0; state.extLog = []; state.extSpraying = false;
    render(); return;
  }
  if ((el = closest('[data-ext-step]'))) {
    const key = el.dataset.extStep;
    const expected = EXTINGUISHER_STEPS[state.extStepIdx];
    if (expected && expected.key === key) {
      state.extStepIdx += 1;
      state.extSpraying = true;
      state.extLog.push({ ok: true, msg: `✔ “${expected.key}”完成：${expected.text}${state.extStepIdx >= EXTINGUISHER_STEPS.length ? ' —— 火焰已全部扑灭！注意复查无复燃。' : ''}` });
      render();
      setTimeout(() => { state.extSpraying = false; if (document.querySelector('.prac-ext-steps')) render(); }, 600);
    } else {
      const msg = state.extStepIdx === 0 ? '还没拔出保险销就压压把！压把被保险销锁住根本压不下去——先拔掉保险销（拔）。'
        : key === '压' && state.extStepIdx < 2 ? '喷嘴还没握稳/保险销还没拔就压把！必须按“提→拔→握→压”顺序。'
        : `顺序错误：当前应执行“${expected.key}”，不是“${key}”。`;
      state.extLog.push({ ok: false, msg });
      render();
    }
    return;
  }
  if (closest('[data-ext-restart]')) { state.extStepIdx = 0; state.extLog = []; render(); return; }
}

function handleChange(e) {
  const t = e.target;
  if (t.id === 'mm-reversed') { state.mm.reversed = t.checked; render(); return; }
  if (t.id === 'clamp-closed') { state.clamp.clampClosed = t.checked; render(); return; }
  if (t.id === 'hz-hints') { state.hzHints = t.checked; render(); return; }
  if (t.id === 'motor-wiring-select') {
    state.motorWiring = t.value;
    state.motorPrev = {};
    computeMotor();
    toast('已断电切换接线配置（模拟安全改接流程）');
    render(); return;
  }
  if (t.dataset.emWire) {
    state.emMap[t.dataset.emWire] = Number(t.value);
    render(); return;
  }
  if (t.id === 'em-switch-neutral') { state.switchOnNeutral = t.checked; render(); return; }
  if (t.dataset.ctToggle) { state.ct[t.dataset.ctToggle] = t.checked; render(); return; }
  if (t.dataset.tempCheck) { state.temp[t.dataset.tempCheck] = t.checked; render(); return; }
  if (t.dataset.tempSelect) { state.temp[t.dataset.tempSelect] = Number(t.value); render(); return; }
  if (t.id === 'ticket-hint') { state.ticketHint = t.checked; render(); return; }
}

function handlePointerDown(e) {
  const el = e.target.closest('[data-motor-hold]');
  if (!el) return;
  e.preventDefault();
  const key = el.dataset.motorHold;
  clearJogTimer();
  jogHoldActive = true;
  jogHoldDownAt = Date.now();
  runMotorHold(key, true);
  render();
}

function handlePointerUpWindow() {
  if (!jogHoldActive) return;
  jogHoldActive = false;
  const heldMs = Date.now() - jogHoldDownAt;
  const release = () => {
    runMotorHold('jog', false);
    render();
  };
  if (heldMs < 900) {
    clearTimeout(jogReleaseTimer);
    jogReleaseTimer = setTimeout(() => { release(); jogReleaseTimer = null; }, 900 - heldMs);
  } else release();
}

function handleKeyDown(e) {
  if (e.repeat || e.code !== 'Space') return;
  if (!location.hash.startsWith('#practical')) return;
  if (state.tab !== 's4' || state.s4Sub !== 'cpr') return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'button') return;
  e.preventDefault();
  doCprPress();
}

export function initPracticalPage() {
  if (root) return;
  root = document.getElementById('practical-body');
  if (!root) return;
  loadProgress();
  computeMotor();
  root.addEventListener('click', handleClick);
  document.getElementById('practical-tabs')?.addEventListener('click', handleClick);
  document.addEventListener('change', (e) => {
    if (location.hash.startsWith('#practical')) handleChange(e);
  });
  document.addEventListener('pointerdown', (e) => {
    if (location.hash.startsWith('#practical')) handlePointerDown(e);
  });
  window.addEventListener('pointerup', handlePointerUpWindow);
  window.addEventListener('pointercancel', handlePointerUpWindow);
  window.addEventListener('keydown', handleKeyDown);
  syncFromHash();
  render();
}

export function getPracticalState() {
  return {
    tab: state.tab,
    s1Sub: state.s1Sub,
    s3Sub: state.s3Sub,
    s4Sub: state.s4Sub,
    motor: state.motorRes ? { km1: state.motorRes.km1, km2: state.motorRes.km2, running: state.motorRes.running, dir: state.motorRes.actualDir, selfLocked: state.motorRes.selfLocked, qfTripped: state.motorRes.qfTripped } : null,
    hzFound: state.hz[state.s2Scene]?.found.length || 0,
  };
}
