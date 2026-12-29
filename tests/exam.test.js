import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAM_RULES,
  QUESTION_TYPES,
  mulberry32,
  shuffle,
  normalizeAnswer,
  isCorrect,
  filterQuestions,
  summarizeBank,
  buildMockPaper,
  buildPracticeSet,
  gradeExam,
  recordWrong,
  removeWrong,
  pickWrongIds,
  formatClock,
} from '../src/engine/exam.js';
import { QUESTION_BANK } from '../src/engine/questions.js';
import { KNOWLEDGE_CHAPTERS, EXAM_GUIDE, EXAM_META } from '../src/engine/knowledge.js';

const CHAPTER_IDS = KNOWLEDGE_CHAPTERS.map((c) => c.id);

describe('考证规则常量', () => {
  test('理论机考：判断 70 + 单选 30，100 分制，80 分合格，120 分钟', () => {
    assert.equal(EXAM_RULES.judgeCount, 70);
    assert.equal(EXAM_RULES.singleCount, 30);
    assert.equal(EXAM_RULES.total, 100);
    assert.equal(EXAM_RULES.passScore, 80);
    assert.equal(EXAM_RULES.durationSec, 7200);
    assert.deepEqual(Object.keys(QUESTION_TYPES), ['judge', 'single', 'multi']);
  });

  test('可复现随机数与洗牌：同种子结果一致且不修改原数组', () => {
    const src = [1, 2, 3, 4, 5, 6, 7, 8];
    const a = shuffle(src, mulberry32(2026));
    const b = shuffle(src, mulberry32(2026));
    assert.deepEqual(a, b);
    assert.deepEqual(src, [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual([...a].sort((x, y) => x - y), src);
  });
});

describe('知识手册内容完整性', () => {
  test('共 14 章，章节 id 唯一且与题库章节一致', () => {
    assert.equal(KNOWLEDGE_CHAPTERS.length, 14);
    assert.equal(new Set(CHAPTER_IDS).size, 14);
    assert.deepEqual(CHAPTER_IDS, ['law', 'basics', 'safety', 'tools', 'meters', 'lowvoltage', 'motor', 'wiring', 'lighting', 'capacitor', 'temporary', 'emergency', 'practical', 'formulas']);
  });

  test('每章均有标题、摘要与实质内容（列表 / 步骤 / 表格 / 公式至少一种）', () => {
    for (const ch of KNOWLEDGE_CHAPTERS) {
      assert.ok(ch.title && ch.title.length >= 2, `${ch.id} 缺少标题`);
      assert.ok(ch.summary && ch.summary.length >= 10, `${ch.id} 缺少摘要`);
      assert.ok(ch.icon, `${ch.id} 缺少图标`);
      assert.ok(ch.sections.length >= 2, `${ch.id} 小节数量不足`);
      for (const sec of ch.sections) {
        assert.ok(sec.title, `${ch.id} 存在无标题小节`);
        const hasBody = (sec.list && sec.list.length) || (sec.steps && sec.steps.length) || (sec.table && sec.table.rows.length) || (sec.formula && sec.formula.length) || (sec.paras && sec.paras.length);
        assert.ok(hasBody, `${ch.id} / ${sec.title} 缺少正文内容`);
        if (sec.table) {
          for (const row of sec.table.rows) {
            assert.equal(row.length, sec.table.head.length, `${ch.id} / ${sec.title} 表格列数不一致`);
          }
        }
      }
    }
  });

  test('考证指南包含证书对比、报考条件、考试规则、2026 新规与实操四科目', () => {
    assert.ok(EXAM_META.basis.length >= 3);
    assert.ok(EXAM_GUIDE.certTypes.rows.length >= 4);
    assert.ok(EXAM_GUIDE.conditions.length >= 3);
    assert.ok(EXAM_GUIDE.flow.length === 5);
    assert.ok(EXAM_GUIDE.examRules.rows.length >= 5);
    assert.ok(EXAM_GUIDE.newRules.length >= 5);
    assert.equal(EXAM_GUIDE.practical.rows.length, 4);
    assert.ok(EXAM_GUIDE.studyPlan.rows.length === 4);
    assert.ok(EXAM_GUIDE.faq.length >= 4);
    const newRulesText = EXAM_GUIDE.newRules.map((r) => r.title + r.desc).join('');
    assert.ok(newRulesText.includes('取消 3 年复审') || newRulesText.includes('取消 3 年复审'), '缺少 2026 取消复审新规');
    assert.ok(newRulesText.includes('6 年换证'));
    assert.ok(newRulesText.includes('2026 年 6 月 1 日'));
    const practicalText = JSON.stringify(EXAM_GUIDE.practical);
    for (const kw of ['安全用具使用', '作业现场安全隐患排除', '安全操作技术', '作业现场应急处置']) {
      assert.ok(practicalText.includes(kw), `实操科目缺少 ${kw}`);
    }
  });
});

describe('题库完整性', () => {
  test('题库总量与题型分布满足模拟组卷需要（判断 ≥70、单选 ≥30）', () => {
    const s = summarizeBank(QUESTION_BANK, KNOWLEDGE_CHAPTERS);
    assert.ok(s.total >= 150, `题库总量偏少: ${s.total}`);
    assert.ok(s.byType.judge >= EXAM_RULES.judgeCount, '判断题不足 70 道');
    assert.ok(s.byType.single >= EXAM_RULES.singleCount, '单选题不足 30 道');
    assert.ok(s.byType.multi >= 10, '多选题偏少');
    assert.equal(s.byType.judge + s.byType.single + s.byType.multi, s.total);
  });

  test('每道题字段合法：id 唯一、章节存在、题型合法、选项与答案匹配、有解析', () => {
    const seen = new Set();
    for (const q of QUESTION_BANK) {
      assert.ok(q.id && !seen.has(q.id), `题目 id 重复或缺失: ${q.id}`);
      seen.add(q.id);
      assert.ok(CHAPTER_IDS.includes(q.chapter), `${q.id} 章节不存在: ${q.chapter}`);
      assert.ok(QUESTION_TYPES[q.type], `${q.id} 题型非法: ${q.type}`);
      assert.ok(q.q && q.q.length >= 6, `${q.id} 题干过短`);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${q.id} 选项缺失`);
      assert.equal(new Set(q.options).size, q.options.length, `${q.id} 选项重复`);
      assert.ok(Array.isArray(q.answer) && q.answer.length >= 1, `${q.id} 缺少答案`);
      for (const a of q.answer) {
        assert.ok(Number.isInteger(a) && a >= 0 && a < q.options.length, `${q.id} 答案下标越界`);
      }
      assert.equal(new Set(q.answer).size, q.answer.length, `${q.id} 答案下标重复`);
      if (q.type === 'judge') {
        assert.deepEqual(q.options, ['正确', '错误'], `${q.id} 判断题选项应为 正确/错误`);
        assert.equal(q.answer.length, 1, `${q.id} 判断题只能有一个答案`);
      }
      if (q.type === 'single') {
        assert.equal(q.options.length, 4, `${q.id} 单选题应为四选一`);
        assert.equal(q.answer.length, 1, `${q.id} 单选题只能有一个答案`);
      }
      if (q.type === 'multi') {
        assert.ok(q.options.length >= 4, `${q.id} 多选题选项不足`);
        assert.ok(q.answer.length >= 2, `${q.id} 多选题至少两个正确选项`);
      }
      assert.ok(q.explanation && q.explanation.length >= 10, `${q.id} 缺少解析`);
    }
  });

  test('每个章节都有足够题目（≥5 道），覆盖全部 14 章', () => {
    const s = summarizeBank(QUESTION_BANK, KNOWLEDGE_CHAPTERS);
    for (const ch of KNOWLEDGE_CHAPTERS) {
      const c = s.byChapter[ch.id];
      assert.ok(c && c.total >= 5, `${ch.id} 题目不足: ${c?.total}`);
    }
  });
});

describe('组卷与练习筛选', () => {
  test('模拟试卷：70 判断 + 30 单选，共 100 题，无多选、无重复', () => {
    const paper = buildMockPaper(QUESTION_BANK, { seed: 2026 });
    assert.equal(paper.length, 100);
    assert.equal(paper.filter((q) => q.type === 'judge').length, 70);
    assert.equal(paper.filter((q) => q.type === 'single').length, 30);
    assert.equal(paper.filter((q) => q.type === 'multi').length, 0);
    assert.equal(new Set(paper.map((q) => q.id)).size, 100);
    assert.ok(paper.every((q) => QUESTION_BANK.includes(q)));
  });

  test('模拟试卷：同种子可复现、不同种子题目不同', () => {
    const a = buildMockPaper(QUESTION_BANK, { seed: 7 }).map((q) => q.id);
    const b = buildMockPaper(QUESTION_BANK, { seed: 7 }).map((q) => q.id);
    const c = buildMockPaper(QUESTION_BANK, { seed: 8 }).map((q) => q.id);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
  });

  test('练习组卷：按章节、题型、错题 id、数量限制筛选', () => {
    const lawJudge = buildPracticeSet(QUESTION_BANK, { chapter: 'law', type: 'judge', shuffle: false });
    assert.ok(lawJudge.length >= 5);
    assert.ok(lawJudge.every((q) => q.chapter === 'law' && q.type === 'judge'));

    const multi = buildPracticeSet(QUESTION_BANK, { type: 'multi', shuffle: false });
    assert.ok(multi.length >= 10);
    assert.ok(multi.every((q) => q.type === 'multi'));

    const ids = ['law-j01', 'safety-s01', 'basics-m01'];
    const only = buildPracticeSet(QUESTION_BANK, { onlyIds: ids, shuffle: false });
    assert.deepEqual(only.map((q) => q.id).sort(), [...ids].sort());

    const limited = buildPracticeSet(QUESTION_BANK, { chapter: 'safety', limit: 5, seed: 1 });
    assert.equal(limited.length, 5);
    assert.equal(new Set(limited.map((q) => q.id)).size, 5);
    assert.ok(limited.every((q) => q.chapter === 'safety'));
  });

  test('filterQuestions 支持全部章节 / 全部题型', () => {
    assert.equal(filterQuestions(QUESTION_BANK, { chapter: 'all', type: 'all' }).length, QUESTION_BANK.length);
    assert.equal(filterQuestions(QUESTION_BANK, { chapter: 'law' }).length, summarizeBank(QUESTION_BANK).byChapter.law.total);
  });
});

describe('判题与判卷', () => {
  const judgeQ = QUESTION_BANK.find((q) => q.type === 'judge' && q.answer[0] === 1);
  const singleQ = QUESTION_BANK.find((q) => q.type === 'single');
  const multiQ = QUESTION_BANK.find((q) => q.type === 'multi' && q.answer.length >= 3);

  test('单选 / 判断题：答案一致才得分', () => {
    assert.equal(isCorrect(singleQ, [singleQ.answer[0]]), true);
    assert.equal(isCorrect(singleQ, [(singleQ.answer[0] + 1) % 4]), false);
    assert.equal(isCorrect(judgeQ, [1]), true);
    assert.equal(isCorrect(judgeQ, [0]), false);
    assert.equal(isCorrect(singleQ, []), false);
  });

  test('多选题：少选、多选、错选均不得分（严格判分）', () => {
    const ans = multiQ.answer;
    assert.equal(isCorrect(multiQ, ans), true);
    assert.equal(isCorrect(multiQ, [...ans].reverse()), true, '选项顺序不影响判分');
    assert.equal(isCorrect(multiQ, ans.slice(0, -1)), false, '少选不得分');
    const extra = [...ans, [0, 1, 2, 3].find((i) => !ans.includes(i))];
    assert.equal(isCorrect(multiQ, extra), false, '多选不得分');
    assert.equal(isCorrect(multiQ, [ans[0], 3].filter((v, i, a) => a.indexOf(v) === i)), false);
  });

  test('normalizeAnswer 去重、排序并过滤非法值', () => {
    assert.deepEqual(normalizeAnswer([2, 0, 2, 1]), [0, 1, 2]);
    assert.deepEqual(normalizeAnswer(null), []);
    assert.deepEqual(normalizeAnswer([1, 'x', -1, 1.5]), [1]);
  });

  test('判卷：全对 100 分合格；80 分压线合格；79 分不合格', () => {
    const paper = buildMockPaper(QUESTION_BANK, { seed: 99 });
    const allRight = Object.fromEntries(paper.map((q) => [q.id, q.answer]));
    const full = gradeExam(paper, allRight);
    assert.equal(full.score, 100);
    assert.equal(full.passed, true);
    assert.equal(full.correct, 100);
    assert.equal(full.blank, 0);
    assert.equal(full.wrong, 0);

    const eighty = Object.fromEntries(paper.slice(0, 80).map((q) => [q.id, q.answer]));
    const r80 = gradeExam(paper, eighty);
    assert.equal(r80.score, 80);
    assert.equal(r80.passed, true);
    assert.equal(r80.blank, 20);
    assert.equal(r80.correct, 80);

    const seventyNine = Object.fromEntries(paper.slice(0, 79).map((q) => [q.id, q.answer]));
    const r79 = gradeExam(paper, seventyNine);
    assert.equal(r79.score, 79);
    assert.equal(r79.passed, false);
    assert.equal(r79.blank, 21);
  });

  test('判卷：答错计入 wrong、未答计入 blank、按题型统计正确率', () => {
    const paper = buildMockPaper(QUESTION_BANK, { seed: 5 });
    const answers = {};
    paper.slice(0, 10).forEach((q, i) => {
      answers[q.id] = i < 6 ? q.answer : [q.type === 'judge' ? 1 - q.answer[0] : (q.answer[0] + 1) % 4];
    });
    const r = gradeExam(paper, answers);
    assert.equal(r.correct, 6);
    assert.equal(r.wrong, 4);
    assert.equal(r.blank, 90);
    assert.equal(r.total, 100);
    assert.equal(r.byType.judge.total + r.byType.single.total, 100);
    assert.equal(r.byType.judge.correct + r.byType.single.correct, 6);
    const wrongDetail = r.details.find((d) => d.id === paper[9].id);
    assert.equal(wrongDetail.correct, false);
    assert.equal(wrongDetail.answered, true);
  });

  test('判卷：支持 Map 形式的答案，空试卷不判合格', () => {
    const paper = buildMockPaper(QUESTION_BANK, { seed: 3 }).slice(0, 5);
    const map = new Map(paper.map((q) => [q.id, q.answer]));
    assert.equal(gradeExam(paper, map).correct, 5);
    const empty = gradeExam([], {});
    assert.equal(empty.total, 0);
    assert.equal(empty.passed, false);
    assert.equal(empty.score, 0);
  });
});

describe('错题本纯函数', () => {
  test('recordWrong 累加错误次数且不修改原对象', () => {
    const base = {};
    const once = recordWrong(base, 'law-j01', 1000);
    const twice = recordWrong(once, 'law-j01', 2000);
    assert.deepEqual(base, {});
    assert.deepEqual(once, { 'law-j01': { count: 1, at: 1000 } });
    assert.deepEqual(twice, { 'law-j01': { count: 2, at: 2000 } });
  });

  test('removeWrong 移除指定错题且对不存在的 id 幂等', () => {
    const map = { a: { count: 1, at: 1 }, b: { count: 2, at: 2 } };
    const next = removeWrong(map, 'a');
    assert.deepEqual(Object.keys(next), ['b']);
    assert.deepEqual(Object.keys(map), ['a', 'b']);
    assert.equal(removeWrong(next, 'zzz'), next);
  });

  test('pickWrongIds 按章节 / 题型筛选错题', () => {
    const wrong = { 'law-j01': { count: 1 }, 'basics-s01': { count: 1 }, 'safety-m01': { count: 1 } };
    assert.deepEqual(pickWrongIds(QUESTION_BANK, wrong).sort(), ['basics-s01', 'law-j01', 'safety-m01']);
    assert.deepEqual(pickWrongIds(QUESTION_BANK, wrong, { chapter: 'law' }), ['law-j01']);
    assert.deepEqual(pickWrongIds(QUESTION_BANK, wrong, { type: 'multi' }), ['safety-m01']);
    assert.deepEqual(pickWrongIds(QUESTION_BANK, {}), []);
  });

  test('formatClock 格式化为 mm:ss', () => {
    assert.equal(formatClock(7200), '120:00');
    assert.equal(formatClock(0), '00:00');
    assert.equal(formatClock(61), '01:01');
    assert.equal(formatClock(-5), '00:00');
  });
});
