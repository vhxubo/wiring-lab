/**
 * 低压电工考证：组卷、判分、错题本纯逻辑模块（不依赖 DOM，可在 Node 与浏览器运行）
 *
 * 规则依据：
 *  - 应急管理部《低压电工作业人员安全技术培训大纲和考核标准》（应急〔2025〕59 号）
 *  - 《特种作业人员安全技术培训考核管理规定》（应急管理部令第 19 号，2026-06-01 施行）
 *  - 全国统一理论机考：判断题 70 道 + 单选题 30 道，共 100 题，每题 1 分，80 分合格，120 分钟
 */

export const EXAM_RULES = {
  judgeCount: 70,
  singleCount: 30,
  total: 100,
  passScore: 80,
  durationSec: 120 * 60,
  pointsPerQuestion: 1,
};

export const QUESTION_TYPES = {
  judge: { label: '判断题', short: '判断' },
  single: { label: '单选题', short: '单选' },
  multi: { label: '多选题', short: '多选' },
};

/** 可复现的伪随机数发生器（用于单元测试与固定种子组卷） */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates 洗牌，返回新数组，不修改入参 */
export function shuffle(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 将答案数组规范化为升序去重数字数组 */
export function normalizeAnswer(answer) {
  const arr = Array.isArray(answer) ? answer : answer == null ? [] : [answer];
  return [...new Set(arr.map(Number).filter((n) => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b);
}

/** 判题：单选/判断为答案完全一致；多选为所选集合与标准答案完全一致（少选、多选、错选均不得分） */
export function isCorrect(question, selected) {
  const sel = normalizeAnswer(selected);
  const ans = normalizeAnswer(question.answer);
  if (sel.length === 0 || sel.length !== ans.length) return false;
  return sel.every((v, i) => v === ans[i]);
}

/** 按章节 / 题型筛选题目 */
export function filterQuestions(bank, { chapter = 'all', type = 'all' } = {}) {
  return bank.filter((q) => (chapter === 'all' || q.chapter === chapter) && (type === 'all' || q.type === type));
}

/** 统计题库：按题型与章节分布 */
export function summarizeBank(bank, chapters = []) {
  const byType = { judge: 0, single: 0, multi: 0 };
  const byChapter = {};
  for (const c of chapters) byChapter[c.id] = { total: 0, judge: 0, single: 0, multi: 0 };
  for (const q of bank) {
    if (byType[q.type] != null) byType[q.type]++;
    if (!byChapter[q.chapter]) byChapter[q.chapter] = { total: 0, judge: 0, single: 0, multi: 0 };
    byChapter[q.chapter].total++;
    if (byChapter[q.chapter][q.type] != null) byChapter[q.chapter][q.type]++;
  }
  return { total: bank.length, byType, byChapter };
}

/**
 * 组一套模拟考试卷：判断题 70 + 单选题 30，顺序打乱（多选不进入模考，贴合真实机考题型）。
 * 若题库某题型不足，则按实际数量取用，total 随之为实际题数。
 */
export function buildMockPaper(bank, { seed = null, rng = null } = {}) {
  const rand = rng || (seed == null ? Math.random : mulberry32(seed));
  const judges = shuffle(bank.filter((q) => q.type === 'judge'), rand).slice(0, EXAM_RULES.judgeCount);
  const singles = shuffle(bank.filter((q) => q.type === 'single'), rand).slice(0, EXAM_RULES.singleCount);
  return shuffle([...judges, ...singles], rand);
}

/**
 * 组练习卷：按章节/题型筛选，可指定只练错题 id 列表，打乱后可截取 limit 道。
 */
export function buildPracticeSet(bank, { chapter = 'all', type = 'all', onlyIds = null, limit = 0, shuffle: doShuffle = true, rng = null, seed = null } = {}) {
  const rand = rng || (seed == null ? Math.random : mulberry32(seed));
  let list = filterQuestions(bank, { chapter, type });
  if (Array.isArray(onlyIds)) {
    const set = new Set(onlyIds);
    list = list.filter((q) => set.has(q.id));
  }
  list = doShuffle ? shuffle(list, rand) : list;
  if (limit > 0) list = list.slice(0, limit);
  return list;
}

/**
 * 判卷。
 * @param {Array} questions 试卷题目
 * @param {Object|Map} answers 题号/题目 id -> 所选选项下标数组
 * @returns 统计结果与逐题明细
 */
export function gradeExam(questions, answers) {
  const getAns = (id) => {
    if (answers instanceof Map) return answers.get(id) || [];
    return (answers && answers[id]) || [];
  };
  const details = questions.map((q) => {
    const selected = normalizeAnswer(getAns(q.id));
    const ok = isCorrect(q, selected);
    return {
      id: q.id,
      question: q,
      selected,
      answer: normalizeAnswer(q.answer),
      answered: selected.length > 0,
      correct: ok,
    };
  });
  const total = details.length;
  const correct = details.filter((d) => d.correct).length;
  const blank = details.filter((d) => !d.answered).length;
  const wrong = total - correct - blank;
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const byType = {};
  for (const d of details) {
    const t = d.question.type;
    if (!byType[t]) byType[t] = { total: 0, correct: 0 };
    byType[t].total++;
    if (d.correct) byType[t].correct++;
  }
  return {
    total,
    correct,
    wrong,
    blank,
    score,
    passed: total > 0 && score >= EXAM_RULES.passScore,
    byType,
    details,
  };
}

/** 错题本纯函数：记录一道错题（返回新对象，不修改入参） */
export function recordWrong(wrongMap, questionId, now = 0) {
  const prev = wrongMap[questionId];
  return {
    ...wrongMap,
    [questionId]: { count: (prev?.count || 0) + 1, at: now },
  };
}

/** 错题本纯函数：移除一道错题（答对后“掌握”） */
export function removeWrong(wrongMap, questionId) {
  if (!wrongMap[questionId]) return wrongMap;
  const next = { ...wrongMap };
  delete next[questionId];
  return next;
}

/** 错题本纯函数：按章节 / 题型筛选错题 id */
export function pickWrongIds(bank, wrongMap, { chapter = 'all', type = 'all' } = {}) {
  const ids = new Set(Object.keys(wrongMap || {}));
  return bank.filter((q) => ids.has(q.id) && (chapter === 'all' || q.chapter === chapter) && (type === 'all' || q.type === type)).map((q) => q.id);
}

/** 秒 -> mm:ss */
export function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
