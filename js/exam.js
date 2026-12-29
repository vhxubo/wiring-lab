/**
 * 电工考证页面控制器：考证指南 / 知识手册 / 章节练习 / 模拟考试 / 错题本
 * 纯前端交互，学习记录（错题本、模考成绩、章节练习统计）保存在 localStorage。
 */
import { EXAM_META, EXAM_GUIDE, KNOWLEDGE_CHAPTERS } from '../src/engine/knowledge.js';
import { QUESTION_BANK } from '../src/engine/questions.js';
import {
  EXAM_RULES,
  QUESTION_TYPES,
  buildMockPaper,
  buildPracticeSet,
  filterQuestions,
  formatClock,
  gradeExam,
  isCorrect,
  normalizeAnswer,
  pickWrongIds,
  recordWrong,
  removeWrong,
  summarizeBank,
} from '../src/engine/exam.js';
import { escapeHtml as esc } from './renderer.js';

const STORAGE_KEY = 'wiringlab.exam.v1';
const TAB_LIST = [
  { id: 'guide', icon: '📌', label: '考证指南' },
  { id: 'knowledge', icon: '📚', label: '知识手册' },
  { id: 'practice', icon: '✍️', label: '章节练习' },
  { id: 'mock', icon: '📝', label: '模拟考试' },
  { id: 'wrong', icon: '❌', label: '错题本' },
];

const BANK_STATS = summarizeBank(QUESTION_BANK, KNOWLEDGE_CHAPTERS);
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

let root = null;
let initialized = false;
let timerId = null;
let toastTimer = null;

function defaultData() {
  return { wrong: {}, mockHistory: [], practice: {} };
}

const state = {
  tab: 'guide',
  kbChapter: KNOWLEDGE_CHAPTERS[0].id,
  data: defaultData(),
  practiceChapter: 'all',
  practiceType: 'all',
  practice: { phase: 'setup', filter: null, questions: [], index: 0, answers: {}, pending: [], submitted: false, startedAt: 0 },
  mock: { phase: 'idle', questions: [], answers: {}, index: 0, remaining: EXAM_RULES.durationSec, startedAt: 0, confirmSubmit: false, result: null },
  wrongChapter: 'all',
  wrongConfirmClear: false,
};

/* ------------------------------ 存储 ------------------------------ */

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const bankIds = new Set(QUESTION_BANK.map((q) => q.id));
    const wrong = {};
    for (const [id, v] of Object.entries(parsed.wrong || {})) {
      if (bankIds.has(id)) wrong[id] = { count: Number(v?.count) || 1, at: Number(v?.at) || 0 };
    }
    state.data = {
      wrong,
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory.slice(0, 10) : [],
      practice: parsed.practice && typeof parsed.practice === 'object' ? parsed.practice : {},
    };
  } catch {
    state.data = defaultData();
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  } catch {
    /* 存储不可用时忽略 */
  }
}

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

/* ------------------------------ 小工具 ------------------------------ */

const chapterById = (id) => KNOWLEDGE_CHAPTERS.find((c) => c.id === id) || { id, title: id, icon: '📘' };
const questionById = (id) => QUESTION_BANK.find((q) => q.id === id);
const wrongCount = () => Object.keys(state.data.wrong).length;

function renderTable(table, cls = '') {
  return `<div class="table-wrap"><table class="mini-table doc-table ${cls}">
    <thead><tr>${table.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function typeBadge(type) {
  return `<span class="q-type q-type-${type}">${QUESTION_TYPES[type]?.label || type}</span>`;
}

function optionText(q, i) {
  if (q.type === 'judge') return q.options[i];
  return `${LETTERS[i]}. ${q.options[i]}`;
}

/* ------------------------------ 考证指南 ------------------------------ */

function renderGuide() {
  const g = EXAM_GUIDE;
  return `
    <div class="exam-guide">
      <div class="exam-meta-strip">
        <div class="exam-meta-card"><b>100 题</b><span>判断 70 + 单选 30</span></div>
        <div class="exam-meta-card"><b>80 分</b><span>理论 / 实操合格线</span></div>
        <div class="exam-meta-card"><b>120 分钟</b><span>理论机考时长</span></div>
        <div class="exam-meta-card"><b>6 年</b><span>证书有效期（已取消 3 年复审）</span></div>
        <div class="exam-meta-card"><b>80 学时</b><span>初训 ≥80（理论 32 + 实操 48）</span></div>
      </div>

      <section class="exam-card">
        <h2>一、先搞清楚：电工证有哪几种？</h2>
        ${g.intro.map((p) => `<p class="body-text">${p}</p>`).join('')}
        ${renderTable(g.certTypes, 'exam-table')}
        <div class="alert-box warn-soft">
          <strong>2026 新规提示：</strong>《特种作业人员安全技术培训考核管理规定》（应急管理部令第 19 号）自 <b>2026 年 6 月 1 日</b>起施行，<b>取消 3 年复审、改为 6 年换证</b>，理论考试与实操考试均为 80 分合格。网上大量旧题库仍写“每 3 年复审”，做旧题时注意甄别。
        </div>
      </section>

      <div class="exam-two-col">
        <section class="exam-card">
          <h2>二、报考条件</h2>
          <ul class="kb-list">${g.conditions.map((c) => `<li>${c}</li>`).join('')}</ul>
          <h3>报名材料</h3>
          <ul class="kb-list">${g.materials.map((c) => `<li>${c}</li>`).join('')}</ul>
        </section>
        <section class="exam-card">
          <h2>三、考试规则</h2>
          ${renderTable(g.examRules, 'exam-table')}
        </section>
      </div>

      <section class="exam-card">
        <h2>四、取证流程（五步）</h2>
        <ol class="exam-flow">
          ${g.flow.map((f, i) => `<li><b class="flow-no">${i + 1}</b><div><h4>${f.title}</h4><p>${f.desc}</p></div></li>`).join('')}
        </ol>
      </section>

      <section class="exam-card">
        <h2>五、2026 年新规六大变化</h2>
        <div class="exam-rule-grid">
          ${g.newRules.map((r) => `<div class="exam-rule-item"><h4>${r.title}</h4><p>${r.desc}</p></div>`).join('')}
        </div>
      </section>

      <section class="exam-card">
        <h2>六、实操考试四个科目（100 分，80 分合格）</h2>
        ${renderTable(g.practical, 'exam-table')}
        <p class="mini-note">每个科目抽取 1 道考题，分值权重为 20%、20%、40%、20%；设有“否决项”的，否决项未通过则实际操作考核不合格。科目三 7 个操作项的详细接线要点见“知识手册 → 实操考核四大科目详解”。</p>
        <div class="prac-exam-link-card">
          <div><b>🧰 光看文字不够？进入「电工实操」互动实训与演示</b><p>万用表/兆欧表/钳形表模拟、现场看图找隐患、电动机自锁/点动/正反转通电演示与故障注入、停送电操作票演练、CPR 按压节拍与灭火器实操。</p></div>
          <div class="btn-row">
            <a href="#practical/s1" class="btn btn-sm">科目一仪表</a>
            <a href="#practical/s2" class="btn btn-sm">科目二找隐患</a>
            <a href="#practical/s3/motor" class="btn btn-sm">电动机控制</a>
            <a href="#practical/s4" class="btn btn-sm">应急与灭火</a>
            <a href="#practical" class="btn btn-primary">进入实操专区 →</a>
          </div>
        </div>
      </section>

      <section class="exam-card">
        <h2>七、四周备考计划</h2>
        ${renderTable(g.studyPlan, 'exam-table')}
      </section>

      <div class="exam-two-col">
        <section class="exam-card">
          <h2>八、常见问题</h2>
          ${g.faq.map((f) => `<details class="exam-faq"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}
        </section>
        <section class="exam-card">
          <h2>九、防骗与证书查询</h2>
          <ul class="kb-list">${g.antiFraud.map((c) => `<li>${c}</li>`).join('')}</ul>
          <h3>内容依据</h3>
          <ul class="kb-list kb-basis">${EXAM_META.basis.map((b) => `<li>${b}</li>`).join('')}</ul>
          <p class="mini-note">各地报名流程、收费标准与实操考题以当地应急管理部门及考试点最新通知为准（资料整理时间：${EXAM_META.updatedAt}）。</p>
        </section>
      </div>
    </div>`;
}

/* ------------------------------ 知识手册 ------------------------------ */

function renderSection(sec) {
  return `<div class="kb-section">
    <h4>${sec.title}</h4>
    ${(sec.paras || []).map((p) => `<p class="kb-para">${p}</p>`).join('')}
    ${sec.list ? `<ul class="kb-list">${sec.list.map((i) => `<li>${i}</li>`).join('')}</ul>` : ''}
    ${sec.steps ? `<ol class="kb-steps">${sec.steps.map((i) => `<li>${i}</li>`).join('')}</ol>` : ''}
    ${sec.table ? renderTable(sec.table, 'exam-table') : ''}
    ${sec.formula ? `<div class="formula-grid">${sec.formula.map((f) => `
      <div class="formula-card">
        <div class="formula-name">${f.name}</div>
        <div class="formula-expr">${f.expr}</div>
        ${f.note ? `<div class="formula-note">${f.note}</div>` : ''}
      </div>`).join('')}</div>` : ''}
    ${sec.key ? `<div class="kb-key"><b>🎯 考点提示</b><ul>${sec.key.map((k) => `<li>${k}</li>`).join('')}</ul></div>` : ''}
    ${sec.mnemonic ? `<div class="kb-mnemonic"><b>🧠 记忆口诀</b><span>${sec.mnemonic}</span></div>` : ''}
    ${sec.demo ? `<div class="btn-row kb-demo-links"><span class="mini-note">🔧 动手演示：</span>${(Array.isArray(sec.demo) ? sec.demo : [sec.demo]).map((d) => `<a class="btn btn-sm btn-primary" href="${d.href}">${d.label} →</a>`).join('')}</div>` : ''}
  </div>`;
}

function renderKnowledge() {
  const ch = chapterById(state.kbChapter);
  const stat = BANK_STATS.byChapter[ch.id] || { total: 0 };
  return `
    <div class="exam-kb-layout">
      <aside class="exam-kb-nav">
        <strong>知识手册 · ${KNOWLEDGE_CHAPTERS.length} 章</strong>
        <span class="kb-nav-sub">对照 2025 版培训大纲整理</span>
        ${KNOWLEDGE_CHAPTERS.map((c) => `
          <button class="kb-nav-item ${c.id === ch.id ? 'active' : ''}" data-kb-chapter="${c.id}">
            <span class="kb-nav-icon">${c.icon}</span>
            <span class="kb-nav-text"><b>${c.title}</b><small>${BANK_STATS.byChapter[c.id]?.total || 0} 题</small></span>
          </button>`).join('')}
      </aside>
      <div class="exam-kb-content">
        <div class="kb-head">
          <div class="kb-head-icon">${ch.icon}</div>
          <div>
            <span class="badge-soft">${ch.tag}</span>
            <h2>${ch.title}</h2>
            <p>${ch.summary}</p>
          </div>
          <button class="btn btn-primary btn-sm" data-practice-chapter="${ch.id}">练本章 ${stat.total} 题 →</button>
        </div>
        ${ch.id === 'practical' ? `<div class="prac-exam-link-card kb-prac-banner"><div><b>🧰 本章配套：电工实操互动实训与演示专区</b><p>包含电动机自锁/点动/正反转通电原理图（支持故障注入）、3 大现场看图找隐患、仪表测量模拟、操作票排序与急救灭火实操。</p></div><a href="#practical" class="btn btn-primary">打开实操实训 →</a></div>` : ''}
        ${ch.sections.map(renderSection).join('')}
        <div class="kb-foot">
          <button class="btn" data-kb-chapter="${KNOWLEDGE_CHAPTERS[(KNOWLEDGE_CHAPTERS.findIndex((c) => c.id === ch.id) + KNOWLEDGE_CHAPTERS.length - 1) % KNOWLEDGE_CHAPTERS.length].id}">← 上一章</button>
          <button class="btn btn-primary" data-kb-chapter="${KNOWLEDGE_CHAPTERS[(KNOWLEDGE_CHAPTERS.findIndex((c) => c.id === ch.id) + 1) % KNOWLEDGE_CHAPTERS.length].id}">下一章 →</button>
        </div>
      </div>
    </div>`;
}

/* ------------------------------ 章节练习 ------------------------------ */

function practiceCount(chapter, type) {
  return filterQuestions(QUESTION_BANK, { chapter, type }).length;
}

function renderPracticeSetup() {
  const ch = state.practiceChapter;
  const ty = state.practiceType;
  const count = practiceCount(ch, ty);
  const all = BANK_STATS;
  return `
    <div class="exam-card">
      <h2>章节练习</h2>
      <p class="body-text">按知识章节逐题练习，答完立即判分并显示解析；答错的题自动进入错题本，答对错题本中的题会自动移出（视为已掌握）。题库共 <b>${all.total}</b> 题：判断 ${all.byType.judge} 题、单选 ${all.byType.single} 题、多选 ${all.byType.multi} 题（多选仅作拓展巩固，真实机考无多选题）。</p>
      <h3>① 选择题库范围</h3>
      <div class="pick-grid">
        <button class="pick-chip ${ch === 'all' ? 'active' : ''}" data-practice-chapter-pick="all">全部章节 <em>${all.total} 题</em></button>
        ${KNOWLEDGE_CHAPTERS.map((c) => {
          const s = all.byChapter[c.id] || { total: 0 };
          const p = state.data.practice[c.id];
          const acc = p && p.answered ? ` · 正确率 ${Math.round((p.correct / p.answered) * 100)}%` : '';
          return `<button class="pick-chip ${ch === c.id ? 'active' : ''}" data-practice-chapter-pick="${c.id}">${c.icon} ${c.title} <em>${s.total} 题${acc}</em></button>`;
        }).join('')}
      </div>
      <h3>② 选择题型</h3>
      <div class="pick-row">
        <button class="pick-chip ${ty === 'all' ? 'active' : ''}" data-practice-type-pick="all">全部题型</button>
        <button class="pick-chip ${ty === 'judge' ? 'active' : ''}" data-practice-type-pick="judge">判断题</button>
        <button class="pick-chip ${ty === 'single' ? 'active' : ''}" data-practice-type-pick="single">单选题</button>
        <button class="pick-chip ${ty === 'multi' ? 'active' : ''}" data-practice-type-pick="multi">多选题（拓展）</button>
      </div>
      <div class="practice-start-bar">
        <span>当前范围可练 <b>${count}</b> 题</span>
        <button class="btn btn-primary btn-lg" data-practice-start ${count ? '' : 'disabled'}>开始练习 →</button>
      </div>
    </div>`;
}

function renderPracticeRunning() {
  const p = state.practice;
  const q = p.questions[p.index];
  const total = p.questions.length;
  const answeredCount = Object.keys(p.answers).length;
  const correctCount = p.questions.filter((x) => p.answers[x.id] && isCorrect(x, p.answers[x.id])).length;
  const ch = chapterById(q.chapter);
  const selected = p.submitted ? p.answers[q.id] || [] : p.pending;
  const ans = normalizeAnswer(q.answer);

  const optionsHtml = q.options.map((opt, i) => {
    let cls = '';
    if (p.submitted) {
      if (ans.includes(i)) cls = 'correct';
      else if (selected.includes(i)) cls = 'wrong';
    } else if (selected.includes(i)) {
      cls = 'selected';
    }
    return `<button class="q-option ${cls}" data-option="${i}" ${p.submitted ? 'disabled' : ''}>
      <span class="q-option-key">${q.type === 'judge' ? (i === 0 ? '✓' : '✗') : LETTERS[i]}</span>
      <span class="q-option-text">${esc(opt)}</span>
    </button>`;
  }).join('');

  const ok = p.submitted && isCorrect(q, p.answers[q.id]);
  const isLast = p.index === total - 1;

  return `
    <div class="exam-card practice-card">
      <div class="practice-top">
        <div class="practice-progress-text">
          <b>第 ${p.index + 1} / ${total} 题</b>
          <span class="q-chapter-tag">${ch.icon} ${ch.title}</span>
          ${typeBadge(q.type)}
          <span class="practice-acc">已答 ${answeredCount} 题 · 正确 ${correctCount} 题</span>
        </div>
        <button class="btn btn-sm" data-practice-quit>结束练习</button>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${Math.round(((p.index + (p.submitted ? 1 : 0)) / total) * 100)}%"></div></div>
      <div class="q-stem">${esc(q.q)}</div>
      ${q.type === 'multi' ? '<p class="mini-note">多选题：选出所有正确选项后点击“提交答案”（少选、多选、错选均不得分）。</p>' : ''}
      <div class="q-options">${optionsHtml}</div>
      ${q.type === 'multi' && !p.submitted ? `<div class="btn-row"><button class="btn btn-primary" data-practice-submit ${p.pending.length ? '' : 'disabled'}>提交答案</button></div>` : ''}
      ${p.submitted ? `
        <div class="q-feedback ${ok ? 'good' : 'bad'}">
          <div class="q-feedback-head">
            <b>${ok ? '✓ 回答正确' : '✗ 回答错误'}</b>
            <span>正确答案：${ans.map((i) => (q.type === 'judge' ? q.options[i] : LETTERS[i])).join('、')}${ok ? '' : `　你的答案：${(p.answers[q.id] || []).map((i) => (q.type === 'judge' ? q.options[i] : LETTERS[i])).join('、') || '未作答'}`}</span>
          </div>
          <p class="q-explain"><b>解析：</b>${esc(q.explanation)}</p>
          <div class="btn-row">
            <button class="btn btn-primary" data-practice-next>${isLast ? '查看练习结果 →' : '下一题 →'}</button>
          </div>
        </div>` : ''}
    </div>`;
}

function renderPracticeDone() {
  const p = state.practice;
  const total = p.questions.length;
  const answered = p.questions.filter((q) => p.answers[q.id]);
  const correct = answered.filter((q) => isCorrect(q, p.answers[q.id]));
  const wrongQs = answered.filter((q) => !isCorrect(q, p.answers[q.id]));
  const acc = answered.length ? Math.round((correct.length / answered.length) * 100) : 0;
  const skipped = total - answered.length;
  return `
    <div class="exam-card">
      <h2>练习完成</h2>
      <div class="exam-result-grid">
        <div class="result-big ${acc >= 80 ? 'good' : 'warn'}"><b>${acc}%</b><span>正确率</span></div>
        <div class="result-stat"><b>${answered.length} / ${total}</b><span>已答 / 总题数</span></div>
        <div class="result-stat"><b class="text-ok">${correct.length}</b><span>答对</span></div>
        <div class="result-stat"><b class="text-bad">${wrongQs.length}</b><span>答错</span></div>
        <div class="result-stat"><b>${skipped}</b><span>未答</span></div>
      </div>
      ${wrongQs.length ? `
        <h3>本次答错的题（已存入错题本）</h3>
        <div class="review-list">
          ${wrongQs.map((q) => `
            <div class="review-item">
              <div class="review-head">${typeBadge(q.type)}<span class="q-chapter-tag">${chapterById(q.chapter).title}</span></div>
              <div class="q-stem small">${esc(q.q)}</div>
              <p class="review-ans">正确答案：<b class="text-ok">${normalizeAnswer(q.answer).map((i) => optionText(q, i)).join('；')}</b>　你的答案：<b class="text-bad">${(p.answers[q.id] || []).map((i) => optionText(q, i)).join('；') || '未作答'}</b></p>
              <p class="q-explain"><b>解析：</b>${esc(q.explanation)}</p>
            </div>`).join('')}
        </div>` : '<div class="alert-box success"><strong>全部答对，太棒了！</strong>可以换一个章节或直接去模拟考试检验一下。</div>'}
      <div class="btn-row">
        <button class="btn btn-primary" data-practice-again>再练一组</button>
        ${wrongQs.length ? '<button class="btn" data-practice-retry-wrong>只练本次错题</button>' : ''}
        <button class="btn" data-practice-back>返回练习设置</button>
      </div>
    </div>`;
}

function renderPractice() {
  if (state.practice.phase === 'running') return renderPracticeRunning();
  if (state.practice.phase === 'done') return renderPracticeDone();
  return renderPracticeSetup();
}

/* ------------------------------ 模拟考试 ------------------------------ */

function renderMockIdle() {
  const hist = state.data.mockHistory;
  const best = hist.reduce((m, h) => Math.max(m, h.score), 0);
  return `
    <div class="exam-card">
      <h2>模拟考试（仿真机考）</h2>
      <div class="exam-meta-strip">
        <div class="exam-meta-card"><b>${EXAM_RULES.judgeCount} + ${EXAM_RULES.singleCount}</b><span>判断题 + 单选题（共 ${EXAM_RULES.total} 题）</span></div>
        <div class="exam-meta-card"><b>${EXAM_RULES.passScore} 分</b><span>合格线（每题 1 分）</span></div>
        <div class="exam-meta-card"><b>${EXAM_RULES.durationSec / 60} 分钟</b><span>考试时长，到时自动交卷</span></div>
        <div class="exam-meta-card"><b>${BANK_STATS.byType.judge} / ${BANK_STATS.byType.single}</b><span>题库判断 / 单选总量</span></div>
      </div>
      <p class="body-text">试卷从题库随机抽取 <b>${EXAM_RULES.judgeCount} 道判断题 + ${EXAM_RULES.singleCount} 道单选题</b>并打乱顺序，满分 100 分，<b>80 分及以上合格</b>。多选题不进入模拟卷（真实机考无多选）。交卷后逐题给出正确答案与解析，错题和未答题自动进入错题本。</p>
      <div class="btn-row">
        <button class="btn btn-primary btn-lg" data-mock-start>开始模拟考试 →</button>
        ${hist.length ? `<span class="mini-note">历史最高分：<b>${best}</b> 分（共考 ${hist.length} 次）</span>` : ''}
      </div>
      ${hist.length ? `
        <h3>最近模拟考试成绩</h3>
        <div class="table-wrap"><table class="mini-table">
          <thead><tr><th>时间</th><th>得分</th><th>结果</th><th>答对</th><th>用时</th></tr></thead>
          <tbody>${hist.map((h) => `<tr>
            <td>${new Date(h.at).toLocaleString('zh-CN', { hour12: false })}</td>
            <td><b>${h.score}</b> 分</td>
            <td class="${h.passed ? 'text-ok' : 'text-bad'}">${h.passed ? '✓ 合格' : '✗ 不合格'}</td>
            <td>${h.correct} / ${h.total}</td>
            <td>${formatClock(h.usedSec)}</td>
          </tr>`).join('')}</tbody>
        </table></div>` : ''}
    </div>`;
}

function renderMockRunning() {
  const m = state.mock;
  const total = m.questions.length;
  const q = m.questions[m.index];
  const selected = m.answers[q.id] || [];
  const answeredCount = Object.keys(m.answers).length;
  const ch = chapterById(q.chapter);
  const confirmLabel = m.confirmSubmit ? `确认交卷（未答 ${total - answeredCount} 题）` : '交卷';

  return `
    <div class="mock-topbar">
      <div class="mock-timer-box"><span class="mock-timer-label">剩余时间</span><b id="mock-timer">${formatClock(m.remaining)}</b></div>
      <div class="mock-progress-info">已答 <b>${answeredCount}</b> / ${total} 题</div>
      <div class="mock-progress-track"><div class="progress-fill" style="width:${Math.round((answeredCount / total) * 100)}%"></div></div>
      <button class="btn ${m.confirmSubmit ? 'btn-danger' : 'btn-primary'}" data-mock-submit>${confirmLabel}</button>
    </div>
    <div class="mock-layout">
      <div class="exam-card mock-question-card">
        <div class="practice-top">
          <div class="practice-progress-text">
            <b>第 ${m.index + 1} 题 / 共 ${total} 题</b>
            <span class="q-chapter-tag">${ch.icon} ${ch.title}</span>
            ${typeBadge(q.type)}
            <span class="mini-note">本题 ${EXAM_RULES.pointsPerQuestion} 分</span>
          </div>
        </div>
        <div class="q-stem">${esc(q.q)}</div>
        <div class="q-options">
          ${q.options.map((opt, i) => `<button class="q-option ${selected.includes(i) ? 'selected' : ''}" data-mock-option="${i}">
            <span class="q-option-key">${q.type === 'judge' ? (i === 0 ? '✓' : '✗') : LETTERS[i]}</span>
            <span class="q-option-text">${esc(opt)}</span>
          </button>`).join('')}
        </div>
        <div class="btn-row mock-nav-row">
          <button class="btn" data-mock-prev ${m.index === 0 ? 'disabled' : ''}>← 上一题</button>
          <button class="btn" data-mock-next ${m.index === total - 1 ? 'disabled' : ''}>下一题 →</button>
          <span class="mini-note">${q.type === 'judge' ? '判断题选择后自动跳到下一题；可用右侧答题卡返回修改。' : '单选题选择后自动跳到下一题；可用右侧答题卡返回修改。'}</span>
        </div>
      </div>
      <aside class="exam-card mock-sheet">
        <h3>答题卡</h3>
        <div class="sheet-legend"><span><i class="lg done"></i>已答</span><span><i class="lg"></i>未答</span><span><i class="lg cur"></i>当前</span></div>
        <div class="sheet-grid">
          ${m.questions.map((x, i) => `<button class="sheet-cell ${m.answers[x.id] ? 'done' : ''} ${i === m.index ? 'cur' : ''}" data-mock-goto="${i}">${i + 1}</button>`).join('')}
        </div>
      </aside>
    </div>`;
}

function renderMockDone() {
  const m = state.mock;
  const r = m.result;
  const wrongDetails = r.details.filter((d) => !d.correct);
  return `
    <div class="exam-card">
      <h2>模拟考试成绩</h2>
      <div class="exam-result-grid">
        <div class="result-big ${r.passed ? 'good' : 'bad'}"><b>${r.score}</b><span>分 · ${r.passed ? '合格 ✓' : '不合格 ✗'}</span></div>
        <div class="result-stat"><b>${r.correct} / ${r.total}</b><span>答对 / 总题数</span></div>
        <div class="result-stat"><b class="text-bad">${r.wrong}</b><span>答错</span></div>
        <div class="result-stat"><b>${r.blank}</b><span>未答</span></div>
        <div class="result-stat"><b>${formatClock(r.usedSec)}</b><span>用时${r.autoSubmitted ? '（到时自动交卷）' : ''}</span></div>
      </div>
      <div class="alert-box ${r.passed ? 'success' : 'danger'}">
        ${r.passed
          ? `<strong>恭喜，达到 ${EXAM_RULES.passScore} 分合格线！</strong>正式考试还包含实操四个科目（80 分合格），别忘了对照“知识手册 → 实操考核四大科目详解”练习接线与应急处置。`
          : `<strong>距离 ${EXAM_RULES.passScore} 分合格线还差 ${EXAM_RULES.passScore - r.score} 分。</strong>建议先看下方错题解析，再到“错题本”里专项练习，然后重新模考。`}
      </div>
      <h3>分题型统计</h3>
      <div class="table-wrap"><table class="mini-table">
        <thead><tr><th>题型</th><th>题数</th><th>答对</th><th>正确率</th></tr></thead>
        <tbody>${Object.entries(r.byType).map(([t, v]) => `<tr><td>${QUESTION_TYPES[t]?.label || t}</td><td>${v.total}</td><td>${v.correct}</td><td>${Math.round((v.correct / v.total) * 100)}%</td></tr>`).join('')}</tbody>
      </table></div>
      ${wrongDetails.length ? `
        <h3>错题与未答题解析（共 ${wrongDetails.length} 题，已存入错题本）</h3>
        <div class="review-list">
          ${wrongDetails.map((d) => {
            const q = d.question;
            return `<div class="review-item">
              <div class="review-head"><span class="q-no">原第 ${r.details.indexOf(d) + 1} 题</span>${typeBadge(q.type)}<span class="q-chapter-tag">${chapterById(q.chapter).title}</span></div>
              <div class="q-stem small">${esc(q.q)}</div>
              <p class="review-ans">正确答案：<b class="text-ok">${d.answer.map((i) => optionText(q, i)).join('；')}</b>　你的答案：<b class="text-bad">${d.selected.map((i) => optionText(q, i)).join('；') || '未作答'}</b></p>
              <p class="q-explain"><b>解析：</b>${esc(q.explanation)}</p>
            </div>`;
          }).join('')}
        </div>` : '<div class="alert-box success"><strong>全部答对，满分通过！</strong></div>'}
      <div class="btn-row">
        <button class="btn btn-primary" data-mock-start>再考一次</button>
        <button class="btn" data-exam-tab="wrong">去错题本专项练习 →</button>
      </div>
    </div>`;
}

function renderMock() {
  if (state.mock.phase === 'running') return renderMockRunning();
  if (state.mock.phase === 'done') return renderMockDone();
  return renderMockIdle();
}

/* ------------------------------ 错题本 ------------------------------ */

function renderWrong() {
  const ids = Object.keys(state.data.wrong);
  const chaptersWithWrong = KNOWLEDGE_CHAPTERS.filter((c) => ids.some((id) => questionById(id)?.chapter === c.id));
  const filter = chaptersWithWrong.some((c) => c.id === state.wrongChapter) ? state.wrongChapter : 'all';
  const filteredIds = pickWrongIds(QUESTION_BANK, state.data.wrong, { chapter: filter });

  return `
    <div class="exam-card">
      <div class="wrong-head">
        <div>
          <h2>错题本</h2>
          <p class="body-text">共 <b>${ids.length}</b> 道错题（按最近答错统计）。在“章节练习”中答对会自动移出；模拟考试中的错题和未答题会自动加入。</p>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" data-wrong-practice ${ids.length ? '' : 'disabled'}>错题专项练习（${ids.length} 题）</button>
          <button class="btn ${state.wrongConfirmClear ? 'btn-danger' : ''}" data-wrong-clear ${ids.length ? '' : 'disabled'}>${state.wrongConfirmClear ? '再点一次确认清空' : '清空错题本'}</button>
        </div>
      </div>
      ${ids.length ? `
        <div class="pick-row">
          <button class="pick-chip ${filter === 'all' ? 'active' : ''}" data-wrong-filter="all">全部（${ids.length}）</button>
          ${chaptersWithWrong.map((c) => `<button class="pick-chip ${filter === c.id ? 'active' : ''}" data-wrong-filter="${c.id}">${c.icon} ${c.title}（${ids.filter((id) => questionById(id)?.chapter === c.id).length}）</button>`).join('')}
        </div>
        <div class="review-list">
          ${filteredIds.map((id) => {
            const q = questionById(id);
            const w = state.data.wrong[id];
            const ans = normalizeAnswer(q.answer);
            return `<div class="review-item">
              <div class="review-head">${typeBadge(q.type)}<span class="q-chapter-tag">${chapterById(q.chapter).icon} ${chapterById(q.chapter).title}</span><span class="wrong-count">已答错 ${w?.count || 1} 次</span>
                <button class="btn btn-sm btn-link" data-wrong-remove="${id}">移出错题本</button>
              </div>
              <div class="q-stem small">${esc(q.q)}</div>
              <div class="q-options compact">
                ${q.options.map((opt, i) => `<div class="q-option static ${ans.includes(i) ? 'correct' : ''}">
                  <span class="q-option-key">${q.type === 'judge' ? (i === 0 ? '✓' : '✗') : LETTERS[i]}</span>
                  <span class="q-option-text">${esc(opt)}</span>
                </div>`).join('')}
              </div>
              <p class="q-explain"><b>解析：</b>${esc(q.explanation)}</p>
            </div>`;
          }).join('')}
        </div>` : `
        <div class="exam-empty">
          <div class="exam-empty-icon">🎉</div>
          <h3>错题本还是空的</h3>
          <p>去“章节练习”或“模拟考试”做几套题，答错的题会自动收集到这里，方便考前集中回炉。</p>
          <div class="btn-row"><button class="btn btn-primary" data-exam-tab="practice">去做章节练习</button><button class="btn" data-exam-tab="mock">去模拟考试</button></div>
        </div>`}
    </div>`;
}

/* ------------------------------ 主渲染 ------------------------------ */

function renderTabs() {
  return TAB_LIST.map((t) => {
    let count = '';
    if (t.id === 'knowledge') count = `<span class="exam-tab-count">${KNOWLEDGE_CHAPTERS.length} 章</span>`;
    else if (t.id === 'practice') count = `<span class="exam-tab-count">${BANK_STATS.total} 题</span>`;
    else if (t.id === 'mock') count = `<span class="exam-tab-count">${EXAM_RULES.total} 题</span>`;
    else if (t.id === 'wrong') count = `<span class="exam-tab-count ${wrongCount() ? 'has-wrong' : ''}">${wrongCount()}</span>`;
    const running = t.id === 'mock' && state.mock.phase === 'running' ? '<i class="exam-tab-dot" title="考试进行中"></i>' : '';
    return `<button class="exam-tab ${state.tab === t.id ? 'active' : ''}" data-exam-tab="${t.id}"><span>${t.icon} ${t.label}</span>${running}${count}</button>`;
  }).join('');
}

function renderBody() {
  switch (state.tab) {
    case 'knowledge': return renderKnowledge();
    case 'practice': return renderPractice();
    case 'mock': return renderMock();
    case 'wrong': return renderWrong();
    default: return renderGuide();
  }
}

function render() {
  if (!root) return;
  const tabsEl = root.querySelector('#exam-tabs');
  const bodyEl = root.querySelector('#exam-body');
  tabsEl.innerHTML = renderTabs();
  bodyEl.innerHTML = renderBody();
}

/* ------------------------------ 计时器 ------------------------------ */

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    const m = state.mock;
    if (m.phase !== 'running') {
      stopTimer();
      return;
    }
    m.remaining -= 1;
    const el = document.getElementById('mock-timer');
    if (el) el.textContent = formatClock(m.remaining);
    if (m.remaining <= 0) finishMock(true);
  }, 1000);
}

/* ------------------------------ 练习逻辑 ------------------------------ */

function startPractice({ chapter = 'all', type = 'all', onlyIds = null } = {}) {
  const questions = buildPracticeSet(QUESTION_BANK, { chapter, type, onlyIds });
  if (!questions.length) {
    toast('当前范围没有可练习的题目');
    return;
  }
  state.tab = 'practice';
  state.practice = {
    phase: 'running',
    filter: { chapter, type, onlyIds },
    questions,
    index: 0,
    answers: {},
    pending: [],
    submitted: false,
    startedAt: Date.now(),
  };
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function recordPracticeResult(q, ok) {
  const stat = state.data.practice[q.chapter] || { answered: 0, correct: 0 };
  stat.answered += 1;
  if (ok) stat.correct += 1;
  state.data.practice[q.chapter] = stat;
  if (ok) state.data.wrong = removeWrong(state.data.wrong, q.id);
  else state.data.wrong = recordWrong(state.data.wrong, q.id, Date.now());
  saveData();
}

function submitPractice(selected) {
  const p = state.practice;
  const q = p.questions[p.index];
  if (p.submitted || !selected.length) return;
  const sel = normalizeAnswer(selected);
  p.answers[q.id] = sel;
  p.submitted = true;
  const ok = isCorrect(q, sel);
  recordPracticeResult(q, ok);
  render();
}

function nextPractice() {
  const p = state.practice;
  if (p.index < p.questions.length - 1) {
    p.index += 1;
    p.submitted = false;
    p.pending = [];
  } else {
    p.phase = 'done';
  }
  render();
}

function endPracticeEarly() {
  const p = state.practice;
  p.phase = Object.keys(p.answers).length ? 'done' : 'setup';
  render();
}

/* ------------------------------ 模考逻辑 ------------------------------ */

function startMock() {
  const questions = buildMockPaper(QUESTION_BANK);
  state.tab = 'mock';
  state.mock = {
    phase: 'running',
    questions,
    answers: {},
    index: 0,
    remaining: EXAM_RULES.durationSec,
    startedAt: Date.now(),
    confirmSubmit: false,
    result: null,
  };
  startTimer();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function answerMock(optIndex) {
  const m = state.mock;
  if (m.phase !== 'running') return;
  const q = m.questions[m.index];
  m.answers[q.id] = [optIndex];
  m.confirmSubmit = false;
  if (m.index < m.questions.length - 1) m.index += 1;
  render();
}

function submitMockClick() {
  const m = state.mock;
  if (m.phase !== 'running') return;
  if (!m.confirmSubmit) {
    m.confirmSubmit = true;
    render();
    toast(`还有 ${m.questions.length - Object.keys(m.answers).length} 题未答，再点一次确认交卷`);
    return;
  }
  finishMock(false);
}

function finishMock(auto) {
  const m = state.mock;
  if (m.phase !== 'running') return;
  stopTimer();
  const result = gradeExam(m.questions, m.answers);
  result.usedSec = Math.max(0, EXAM_RULES.durationSec - Math.max(0, m.remaining));
  result.autoSubmitted = !!auto;
  const now = Date.now();
  for (const d of result.details) {
    if (!d.correct) state.data.wrong = recordWrong(state.data.wrong, d.id, now);
  }
  state.data.mockHistory = [
    { at: now, score: result.score, passed: result.passed, usedSec: result.usedSec, total: result.total, correct: result.correct },
    ...state.data.mockHistory,
  ].slice(0, 10);
  saveData();
  m.result = result;
  m.phase = 'done';
  m.confirmSubmit = false;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ------------------------------ 事件处理 ------------------------------ */

function switchTab(tab) {
  if (!TAB_LIST.some((t) => t.id === tab)) return;
  state.tab = tab;
  state.wrongConfirmClear = false;
  if (tab !== 'practice' || state.practice.phase !== 'running') {
    // 切换标签时保留进行中的练习；无操作
  }
  render();
  window.scrollTo({ top: 0 });
}

function onClick(e) {
  const t = e.target;
  const tabBtn = t.closest('[data-exam-tab]');
  if (tabBtn) {
    switchTab(tabBtn.dataset.examTab);
    return;
  }
  const kbBtn = t.closest('[data-kb-chapter]');
  if (kbBtn) {
    state.kbChapter = kbBtn.dataset.kbChapter;
    render();
    const body = root.querySelector('#exam-body');
    if (body) body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const practiceChapterBtn = t.closest('[data-practice-chapter]');
  if (practiceChapterBtn) {
    startPractice({ chapter: practiceChapterBtn.dataset.practiceChapter, type: 'all' });
    return;
  }

  // 练习设置
  const pickChapter = t.closest('[data-practice-chapter-pick]');
  if (pickChapter) {
    state.practiceChapter = pickChapter.dataset.practiceChapterPick;
    render();
    return;
  }
  const pickType = t.closest('[data-practice-type-pick]');
  if (pickType) {
    state.practiceType = pickType.dataset.practiceTypePick;
    render();
    return;
  }
  if (t.closest('[data-practice-start]')) {
    startPractice({ chapter: state.practiceChapter, type: state.practiceType });
    return;
  }

  // 练习作答
  const optBtn = t.closest('[data-option]');
  if (optBtn && !optBtn.disabled) {
    const p = state.practice;
    const q = p.questions[p.index];
    const idx = Number(optBtn.dataset.option);
    if (p.submitted) return;
    if (q.type === 'multi') {
      p.pending = p.pending.includes(idx) ? p.pending.filter((v) => v !== idx) : [...p.pending, idx].sort((a, b) => a - b);
      render();
    } else {
      submitPractice([idx]);
    }
    return;
  }
  if (t.closest('[data-practice-submit]')) {
    submitPractice(state.practice.pending);
    return;
  }
  if (t.closest('[data-practice-next]')) {
    nextPractice();
    return;
  }
  if (t.closest('[data-practice-quit]')) {
    endPracticeEarly();
    return;
  }
  if (t.closest('[data-practice-again]')) {
    const f = state.practice.filter || { chapter: 'all', type: 'all', onlyIds: null };
    startPractice(f);
    return;
  }
  if (t.closest('[data-practice-retry-wrong]')) {
    const ids = state.practice.questions.filter((q) => state.practice.answers[q.id] && !isCorrect(q, state.practice.answers[q.id])).map((q) => q.id);
    if (ids.length) startPractice({ onlyIds: ids });
    return;
  }
  if (t.closest('[data-practice-back]')) {
    state.practice.phase = 'setup';
    render();
    return;
  }

  // 模拟考试
  if (t.closest('[data-mock-start]')) {
    startMock();
    return;
  }
  const mockOpt = t.closest('[data-mock-option]');
  if (mockOpt) {
    answerMock(Number(mockOpt.dataset.mockOption));
    return;
  }
  const gotoBtn = t.closest('[data-mock-goto]');
  if (gotoBtn) {
    state.mock.index = Number(gotoBtn.dataset.mockGoto);
    render();
    return;
  }
  if (t.closest('[data-mock-prev]')) {
    if (state.mock.index > 0) state.mock.index -= 1;
    render();
    return;
  }
  if (t.closest('[data-mock-next]')) {
    if (state.mock.index < state.mock.questions.length - 1) state.mock.index += 1;
    render();
    return;
  }
  if (t.closest('[data-mock-submit]')) {
    submitMockClick();
    return;
  }

  // 错题本
  const wf = t.closest('[data-wrong-filter]');
  if (wf) {
    state.wrongChapter = wf.dataset.wrongFilter;
    state.wrongConfirmClear = false;
    render();
    return;
  }
  const wr = t.closest('[data-wrong-remove]');
  if (wr) {
    state.data.wrong = removeWrong(state.data.wrong, wr.dataset.wrongRemove);
    saveData();
    render();
    toast('已移出错题本');
    return;
  }
  if (t.closest('[data-wrong-clear]')) {
    if (!Object.keys(state.data.wrong).length) return;
    if (!state.wrongConfirmClear) {
      state.wrongConfirmClear = true;
      render();
      toast('再点一次确认清空全部错题');
    } else {
      state.data.wrong = {};
      state.wrongConfirmClear = false;
      saveData();
      render();
      toast('错题本已清空');
    }
    return;
  }
  if (t.closest('[data-wrong-practice]')) {
    const ids = pickWrongIds(QUESTION_BANK, state.data.wrong);
    if (ids.length) startPractice({ onlyIds: ids });
    return;
  }
}

/* ------------------------------ 初始化 ------------------------------ */

export function initExamPage() {
  root = document.getElementById('page-exam');
  if (!root || initialized) return;
  initialized = true;
  loadData();
  root.addEventListener('click', onClick);
  render();
}

/** 供测试与调试读取的只读状态入口 */
export function getExamState() {
  return state;
}
