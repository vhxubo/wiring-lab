import {
  solveCircuit,
  evaluateWithProtection,
  analyzeSwitchLogic,
  COLORS,
} from '../src/engine/circuit.js';
import { getScenario, presetWires, makeWire } from '../src/engine/scenarios.js';
import { wireColorAdvice, checkWireColors, colorFamily } from '../src/engine/wiring.js';
import { computeWireRoutes, TRUNK } from '../src/engine/trunking.js';
import { buildMockPaper, gradeExam, isCorrect, EXAM_RULES } from '../src/engine/exam.js';
import { QUESTION_BANK } from '../src/engine/questions.js';
import { KNOWLEDGE_CHAPTERS } from '../src/engine/knowledge.js';

export async function runBrowserTests() {
  const cases = [];
  const run = (name, fn) => {
    const t0 = performance.now();
    try {
      fn();
      cases.push({ name, pass: true, durationMs: Math.round((performance.now() - t0) * 100) / 100 });
    } catch (e) {
      cases.push({ name, pass: false, error: e.message, durationMs: 0 });
    }
  };
  const assert = (cond, msg = '断言失败') => {
    if (!cond) throw new Error(msg);
  };
  const load = (id) => {
    const sc = getScenario(id);
    return { sc, components: structuredClone(sc.components), wires: presetWires(sc) };
  };

  run('单控：闭合开关灯亮 220V，断开熄灭', () => {
    const { components, wires } = load('single');
    assert(solveCircuit(components, wires).lamps.lamp.lit === true);
    components.find((c) => c.id === 's1').state = 0;
    assert(solveCircuit(components, wires).lamps.lamp.lit === false);
  });

  run('单控：开关控零线时触发触电隐患警告', () => {
    const sc = getScenario('single');
    const comps = structuredClone(sc.components);
    comps.find((c) => c.id === 's1').state = 0;
    const wires = [
      makeWire('power', 'N', 's1', 'L', COLORS.N),
      makeWire('s1', 'L1', 'lamp', 'N', COLORS.CTRL),
      makeWire('power', 'L', 'lamp', 'L', COLORS.L),
    ];
    assert(solveCircuit(comps, wires).warnings.some((w) => w.includes('控零不控火')));
  });

  run('双控：4 组真值表满足任意开关翻转逻辑', () => {
    const { components, wires } = load('double');
    const logic = analyzeSwitchLogic(components, wires);
    assert(logic.perfectControl === true);
    assert(logic.rows.filter((r) => r.lampLit).length === 2);
  });

  run('双控：少一根联络线判定为接线异常', () => {
    const { components, wires } = load('double');
    assert(analyzeSwitchLogic(components, wires.slice(0, 4)).perfectControl === false);
  });

  run('三控：8 组真值表满足任意开关翻转逻辑', () => {
    const { components, wires } = load('triple');
    const logic = analyzeSwitchLogic(components, wires);
    assert(logic.perfectControl === true);
    assert(logic.rows.filter((r) => r.lampLit).length === 4);
  });

  run('插座：三插座并联 220V 且全部可靠接地', () => {
    const { components, wires } = load('sockets');
    const res = solveCircuit(components, wires);
    assert(Object.values(res.sockets).every((s) => s.powered && s.grounded && s.polarityOk));
  });

  run('插座：错误串联三分压仅约 73V', () => {
    const sc = getScenario('sockets');
    const comps = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'L', 'c1', 'L', COLORS.L),
      makeWire('c1', 'N', 'c2', 'L', COLORS.L),
      makeWire('c2', 'N', 'c3', 'L', COLORS.L),
      makeWire('c3', 'N', 'power', 'N', COLORS.N),
    ];
    const res = solveCircuit(comps, wires);
    assert(Math.abs(res.sockets.c1.voltage - 73.3) < 2);
  });

  run('保护：L-N 短路触发断路器自动跳闸', () => {
    const { components, wires } = load('sockets');
    const { result } = evaluateWithProtection(components, [...wires, makeWire('c1', 'L', 'c1', 'N', COLORS.L)]);
    assert(result.trippedNow === true);
    assert(result.sockets.c1.powered === false);
  });

  run('四控：16 组真值表满足任意开关翻转逻辑', () => {
    const { components, wires, sc } = load('fourWay');
    const logic = analyzeSwitchLogic(components, wires, sc.logic);
    assert(logic.rows.length === 16);
    assert(logic.perfectControl === true);
    assert(logic.rows.filter((r) => r.lampLit).length === 8);
  });

  run('双联：两盏灯独立受控，4 组真值表判定通过', () => {
    const { components, wires, sc } = load('dualGang');
    const logic = analyzeSwitchLogic(components, wires, sc.logic);
    assert(logic.perfectControl === true);
    assert(logic.rows.filter((r) => r.lamps.lamp1).length === 2);
    assert(logic.rows.filter((r) => r.lamps.lamp2).length === 2);
  });

  run('一开五孔：开关控灯且插座常通 220V', () => {
    const { components, wires, sc } = load('switchSocket');
    components.find((c) => c.id === 's1').state = 0;
    assert(solveCircuit(components, wires).sockets.c1.powered === true);
    assert(analyzeSwitchLogic(components, wires, sc.logic).perfectControl === true);
  });

  run('漏保：100mA 漏电自动跳闸，清除故障后可复位', () => {
    const { components, wires } = load('rcd');
    components.find((c) => c.id === 'c1').leakOn = true;
    const tripped = evaluateWithProtection(components, wires);
    assert(tripped.result.rcdTrippedNow === true);
    assert(tripped.result.sockets.c1.powered === false);
    const fixed = tripped.components.map((c) => {
      if (c.type === 'socket') return { ...c, leakOn: false };
      if (c.id === 'rcd') return { ...c, state: 1, tripped: false };
      return c;
    });
    const reset = evaluateWithProtection(fixed, wires);
    assert(reset.result.rcdTrippedNow === false);
    assert(reset.result.sockets.c1.powered === true);
  });

  run('线色规范：八个场景标准预设导线颜色全部合规', () => {
    const ids = ['single', 'double', 'triple', 'fourWay', 'dualGang', 'switchSocket', 'sockets', 'rcd'];
    for (const id of ids) {
      const { sc, components, wires } = load(id);
      assert(checkWireColors(components, wires).length === 0, `${sc.id} 预设导线线色告警`);
      for (const w of wires) {
        const advice = wireColorAdvice(w.from, w.to, components);
        assert(advice.acceptable.includes(colorFamily(w.color)), `${sc.id} ${w.from}→${w.to} 线色不符`);
      }
    }
  });

  run('线色验收：蓝线接火线会被判定为不规范并给出正确建议', () => {
    const { components } = load('single');
    const wires = [
      makeWire('power', 'L', 's1', 'L', COLORS.N),
      makeWire('s1', 'L1', 'lamp', 'L', COLORS.CTRL),
      makeWire('power', 'N', 'lamp', 'N', COLORS.N),
    ];
    const issues = checkWireColors(components, wires);
    assert(issues.length === 1, '应只检出 1 根线色错误');
    assert(issues[0].expected === '红色火线', '火线应建议红色');
    assert(issues[0].message.includes('应使用红色火线'), '告警信息缺少建议线色');
  });

  run('线槽走线：所有场景标准导线路径均经过主线槽且不超出画布', () => {
    const ids = ['single', 'double', 'triple', 'fourWay', 'dualGang', 'switchSocket', 'sockets', 'rcd'];
    for (const id of ids) {
      const { components, wires } = load(id);
      const routes = computeWireRoutes(components, wires);
      assert(routes.size === wires.length, `${id} 存在未生成路径的导线`);
      for (const [, r] of routes) {
        assert(r.points.some((p) => p.y > TRUNK.y && p.y < TRUNK.y + TRUNK.h), `${id} 导线未经过主线槽`);
        assert(r.points.every((p) => p.x >= 0 && p.x <= 1120 && p.y <= 520), `${id} 导线超出画布`);
        assert(r.d.includes('Q') && !r.d.includes('C'), `${id} 导线应为带圆角的正交线槽路径`);
      }
    }
  });

  run('考证题库：知识手册 14 章、题库完整，模拟卷 70 判断 + 30 单选', () => {
    assert(KNOWLEDGE_CHAPTERS.length === 14, '知识手册应为 14 章');
    assert(QUESTION_BANK.length >= 150, `题库数量不足: ${QUESTION_BANK.length}`);
    const ids = new Set(QUESTION_BANK.map((q) => q.id));
    assert(ids.size === QUESTION_BANK.length, '存在重复题目 id');
    for (const q of QUESTION_BANK) {
      assert(KNOWLEDGE_CHAPTERS.some((c) => c.id === q.chapter), `${q.id} 章节不存在`);
      assert(q.answer.length >= 1 && q.answer.every((a) => a >= 0 && a < q.options.length), `${q.id} 答案越界`);
      assert(q.explanation && q.explanation.length >= 10, `${q.id} 缺少解析`);
    }
    const paper = buildMockPaper(QUESTION_BANK, { seed: 2026 });
    assert(paper.length === EXAM_RULES.total, '模拟卷应为 100 题');
    assert(paper.filter((q) => q.type === 'judge').length === 70, '判断题应为 70 道');
    assert(paper.filter((q) => q.type === 'single').length === 30, '单选题应为 30 道');
    assert(paper.every((q) => q.type !== 'multi'), '模拟卷不应包含多选题');
  });

  run('考证判分：80 分合格线、未答计错、多选严格判分', () => {
    const paper = buildMockPaper(QUESTION_BANK, { seed: 7 });
    const all = Object.fromEntries(paper.map((q) => [q.id, q.answer]));
    const full = gradeExam(paper, all);
    assert(full.score === 100 && full.passed === true, '全对应为 100 分合格');
    const eighty = Object.fromEntries(paper.slice(0, 80).map((q) => [q.id, q.answer]));
    const r80 = gradeExam(paper, eighty);
    assert(r80.score === 80 && r80.passed === true && r80.blank === 20, '80 分应为合格且 20 题未答');
    const seventyNine = Object.fromEntries(paper.slice(0, 79).map((q) => [q.id, q.answer]));
    assert(gradeExam(paper, seventyNine).passed === false, '79 分应为不合格');
    const multi = QUESTION_BANK.find((q) => q.type === 'multi' && q.answer.length >= 3);
    assert(isCorrect(multi, multi.answer) === true, '多选全对应判对');
    assert(isCorrect(multi, multi.answer.slice(0, -1)) === false, '多选少选应判错');
  });

  return {
    total: cases.length,
    passed: cases.filter((c) => c.pass).length,
    failed: cases.filter((c) => !c.pass).length,
    cases,
  };
}
