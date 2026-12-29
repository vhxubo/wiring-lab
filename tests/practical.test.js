import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRACTICAL_SUBJECTS,
  PRACTICAL_VETO_LIST,
  measureMultimeter,
  measureClamp,
  MEGOHM_STEPS,
  SAFETY_TOOLS,
  SAFETY_SIGNS,
  SIGN_PLACEMENTS,
  checkSignPlacement,
  HAZARD_SCENES,
  clickHazardItem,
  gradeHazardScene,
  MOTOR_WIRING_MODES,
  simulateMotor,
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
  evaluateCprTimestamps,
  EXTINGUISHERS,
  EXTINGUISHER_CASES,
  checkExtinguisher,
  EXTINGUISHER_STEPS,
} from '../src/engine/practical.js';

describe('电工实操实训规则与电机控制逻辑', () => {
  test('实操四科目元数据：权重 20/20/40/20 合计 100，均含否决项与口诀', () => {
    assert.equal(PRACTICAL_SUBJECTS.length, 4);
    assert.deepEqual(PRACTICAL_SUBJECTS.map((s) => s.weight), [20, 20, 40, 20]);
    assert.equal(PRACTICAL_SUBJECTS.reduce((a, s) => a + s.weight, 0), 100);
    for (const s of PRACTICAL_SUBJECTS) {
      assert.ok(s.veto.length >= 1);
      assert.ok(s.tips.length > 10);
      assert.ok(s.mnemonic.length > 5);
    }
    assert.ok(PRACTICAL_VETO_LIST.length >= 6);
  });

  test('万用表：交流 220V 用 750V 挡测量正确，200V 小量程超量程告警', () => {
    const ok = measureMultimeter({ targetId: 'socket', mode: 'acV', range: 750 });
    assert.equal(ok.verdict, 'pass');
    assert.equal(ok.reading, '221.4');
    const over = measureMultimeter({ targetId: 'socket', mode: 'acV', range: 200 });
    assert.equal(over.verdict, 'danger');
    assert.equal(over.reading, 'OL');
  });

  test('万用表：带电电阻/蜂鸣测量给出危险拦截', () => {
    for (const mode of ['ohm', 'beep']) {
      const r = measureMultimeter({ targetId: 'lamp', mode, range: 200 });
      assert.equal(r.verdict, 'danger');
      assert.ok(r.message.includes('断开电源'));
    }
  });

  test('万用表：交直流挡位选错不误判“无电”，直流电池反接读负值', () => {
    const dcOnAc = measureMultimeter({ targetId: 'socket', mode: 'dcV', range: 200 });
    assert.equal(dcOnAc.verdict, 'warn');
    assert.ok(dcOnAc.message.includes('触电'));
    const acOnDc = measureMultimeter({ targetId: 'battery', mode: 'acV', range: 200 });
    assert.equal(acOnDc.verdict, 'warn');
    const pos = measureMultimeter({ targetId: 'battery', mode: 'dcV', range: 2 });
    assert.equal(pos.reading, '1.52');
    assert.equal(pos.verdict, 'pass');
    const neg = measureMultimeter({ targetId: 'battery', mode: 'dcV', range: 2, reversed: true });
    assert.equal(neg.reading, '-1.52');
    assert.equal(neg.verdict, 'warn');
  });

  test('万用表：电阻与蜂鸣档测量阻值/开路/导通', () => {
    const r = measureMultimeter({ targetId: 'resistor', mode: 'ohm', range: 200 });
    assert.equal(r.verdict, 'pass');
    assert.ok(r.reading.includes('198'));
    const ol = measureMultimeter({ targetId: 'switchOff', mode: 'beep', range: 200 });
    assert.equal(ol.reading, 'OL');
    const wire = measureMultimeter({ targetId: 'wire', mode: 'beep', range: 200 });
    assert.equal(wire.reading, '0.2');
    assert.ok(wire.title.includes('导通'));
  });

  test('钳形电流表：钳一根、钳两根抵消、绕匝放大与钳口未闭合', () => {
    assert.equal(measureClamp({ wires: 1, turns: 1 }).reading, '8.60 A');
    const two = measureClamp({ wires: 2 });
    assert.equal(two.verdict, 'warn');
    assert.ok(two.message.includes('相互抵消'));
    const threeTurns = measureClamp({ wires: 1, turns: 3 });
    assert.equal(threeTurns.reading, '25.80 A');
    assert.ok(threeTurns.message.includes('8.60'));
    assert.equal(measureClamp({ clampClosed: false }).verdict, 'warn');
  });

  test('兆欧表步骤：断电在摇测之前、放电在最后一步', () => {
    assert.equal(MEGOHM_STEPS.length, 6);
    const ids = MEGOHM_STEPS.map((s) => s.id);
    assert.ok(ids.indexOf('cut-power') < ids.indexOf('crank'));
    assert.equal(ids[0], 'select-check');
    assert.equal(ids[ids.length - 1], 'discharge');
  });

  test('安全工器具与标示牌：数据完整、悬挂场景判题正确', () => {
    assert.ok(SAFETY_TOOLS.length >= 10);
    for (const t of SAFETY_TOOLS) assert.ok(t.use && t.check && t.wrong);
    assert.ok(SAFETY_SIGNS.length >= 6);
    assert.equal(SIGN_PLACEMENTS.length, 5);
    for (const p of SIGN_PLACEMENTS) {
      assert.equal(checkSignPlacement(p.id, p.answer).correct, true);
      const wrongSign = SAFETY_SIGNS.find((s) => s.id !== p.answer).id;
      assert.equal(checkSignPlacement(p.id, wrongSign).correct, false);
    }
  });

  test('隐患排除 3 个场景：各 8 处隐患 + 4 处合规干扰项，坐标均在画布内', () => {
    assert.equal(HAZARD_SCENES.length, 3);
    for (const sc of HAZARD_SCENES) {
      const ids = sc.items.map((i) => i.id);
      assert.equal(new Set(ids).size, ids.length, `${sc.id} id 重复`);
      const hazards = sc.items.filter((i) => i.isHazard);
      const safe = sc.items.filter((i) => !i.isHazard);
      assert.equal(hazards.length, 8, `${sc.id} 隐患数应为 8`);
      assert.equal(safe.length, 4, `${sc.id} 干扰项应为 4`);
      for (const h of hazards) {
        assert.ok(h.harm.length > 10 && h.fix.length > 8, `${h.id} 缺少危害或整改说明`);
      }
      for (const it of sc.items) {
        assert.ok(it.x >= 0 && it.y >= 0 && it.w > 10 && it.h > 10);
        assert.ok(it.x + it.w <= 900, `${it.id} x 越界`);
        assert.ok(it.y + it.h <= 500, `${it.id} y 越界`);
      }
    }
  });

  test('隐患点击与评分：防重复计数、误报合规项扣分、全对无误报合格', () => {
    const sc = HAZARD_SCENES[0];
    const hazardId = sc.items.find((i) => i.isHazard).id;
    const safeId = sc.items.find((i) => !i.isHazard).id;
    let st = { found: [], wrong: [] };
    let r = clickHazardItem(sc.id, st, hazardId);
    st = r.state;
    assert.equal(st.found.length, 1);
    assert.equal(r.feedback.type, 'found');
    r = clickHazardItem(sc.id, st, hazardId);
    assert.equal(r.state.found.length, 1);
    assert.equal(r.feedback.type, 'repeat');

    st = { found: sc.items.filter((i) => i.isHazard).map((i) => i.id), wrong: [] };
    assert.equal(gradeHazardScene(sc.id, st).pass, true);
    assert.equal(gradeHazardScene(sc.id, st).score, 100);
    const wrongR = clickHazardItem(sc.id, st, safeId);
    const g = gradeHazardScene(sc.id, wrongR.state);
    assert.equal(g.pass, false);
    assert.equal(g.score, 95);
    assert.equal(g.wrongCount, 1);
  });

  /* ------------------------------ 电动机控制 ------------------------------ */

  test('电动机单向带点动：启动自锁保持、停止按钮解除、按住点动松开即停', () => {
    let r = settleMotor({ mode: 'jog' });
    assert.equal(r.km1, false);
    // 按下 SB2
    r = settleMotor({ mode: 'jog', btn: { start: true }, prev: r });
    assert.equal(r.km1, true);
    assert.equal(r.selfLocked, true);
    // 松开 SB2 自锁保持
    r = settleMotor({ mode: 'jog', prev: r });
    assert.equal(r.km1, true);
    assert.equal(r.running, true);
    // 按住 SB3 点动：仍转但自锁解除
    const jog = settleMotor({ mode: 'jog', btn: { jog: true }, prev: r });
    assert.equal(jog.km1, true);
    assert.equal(jog.selfLocked, false);
    // 松开 SB3 停止
    const afterJog = settleMotor({ mode: 'jog', prev: jog });
    assert.equal(afterJog.km1, false);
    assert.equal(afterJog.running, false);
    // 再启动后按停止 SB1
    const run = settleMotor({ mode: 'jog', btn: { start: true }, prev: afterJog });
    const stopped = settleMotor({ mode: 'jog', btn: { stop: true }, prev: run });
    assert.equal(stopped.km1, false);
  });

  test('电动机故障注入：缺自锁松手即停；点动常闭短接松手不停', () => {
    const ns = settleMotor({ mode: 'jog', wiring: 'no-self-lock', btn: { start: true } });
    assert.equal(ns.km1, true);
    const nsRel = settleMotor({ mode: 'jog', wiring: 'no-self-lock', prev: ns });
    assert.equal(nsRel.km1, false);

    const jn = settleMotor({ mode: 'jog', wiring: 'jog-no-nc', btn: { jog: true } });
    assert.equal(jn.km1, true);
    const jnRel = settleMotor({ mode: 'jog', wiring: 'jog-no-nc', prev: jn });
    assert.equal(jnRel.km1, true, '常闭短接后点动仍保持自锁');
    const jnStop = settleMotor({ mode: 'jog', wiring: 'jog-no-nc', btn: { stop: true }, prev: jnRel });
    assert.equal(jnStop.km1, false);
  });

  test('电动机热继电器过载跳闸与复位后重新启动', () => {
    const run = settleMotor({ mode: 'jog', btn: { start: true } });
    const trip = settleMotor({ mode: 'jog', frTripped: true, prev: run });
    assert.equal(trip.km1, false);
    assert.equal(trip.running, false);
    assert.ok(trip.warnings.some((w) => w.includes('FR')));
    const stillOff = settleMotor({ mode: 'jog', frTripped: true, prev: trip, btn: { start: true } });
    assert.equal(stillOff.km1, false);
    const reRun = settleMotor({ mode: 'jog', frTripped: false, prev: stillOff, btn: { start: true } });
    assert.equal(reRun.km1, true);
  });

  test('电动机正反转标准接线：自锁、运行中直接切换反转、总停', () => {
    let r = settleMotor({ mode: 'reverse' });
    r = settleMotor({ mode: 'reverse', btn: { start: true }, prev: r });
    assert.equal(r.km1, true);
    assert.equal(r.motorDir, 'fwd');
    const rev = settleMotor({ mode: 'reverse', btn: { rev: true }, prev: r });
    assert.equal(rev.shortCircuit, false);
    assert.equal(rev.km1, false);
    assert.equal(rev.km2, true);
    assert.equal(rev.actualDir, 'rev');
    const rel = settleMotor({ mode: 'reverse', prev: rev });
    assert.equal(rel.km2, true, '反转松手后自锁保持');
    const stop = settleMotor({ mode: 'reverse', btn: { stop: true }, prev: rel });
    assert.equal(stop.km1, false);
    assert.equal(stop.km2, false);
  });

  test('正反转互锁：标准接线同时按两启动按钮也不短路；无按钮互锁不能直接换向', () => {
    const bothStd = settleMotor({ mode: 'reverse', wiring: 'standard', btn: { start: true, rev: true } });
    assert.equal(bothStd.shortCircuit, false);
    assert.equal(bothStd.km1, false);
    assert.equal(bothStd.km2, false);

    let nb = settleMotor({ mode: 'reverse', wiring: 'no-btn-interlock' });
    nb = settleMotor({ mode: 'reverse', wiring: 'no-btn-interlock', btn: { start: true }, prev: nb });
    const stillFwd = settleMotor({ mode: 'reverse', wiring: 'no-btn-interlock', btn: { rev: true }, prev: nb });
    assert.equal(stillFwd.km1, true, '缺按钮互锁时正转接触器仍自锁');
    assert.equal(stillFwd.km2, false, '电气互锁阻止反转接触器吸合');
    assert.equal(stillFwd.shortCircuit, false);
  });

  test('正反转双重互锁均被短接：同时吸合造成相间短路、QF 跳闸且锁存告警，复位后恢复', () => {
    const sc = settleMotor({ mode: 'reverse', wiring: 'interlock-bypassed', btn: { start: true, rev: true } });
    assert.equal(sc.shortCircuit, true);
    assert.equal(sc.qfTripped, true);
    assert.equal(sc.running, false);
    assert.ok(sc.fault.includes('相间短路'));
    // 松手后 QF 仍跳闸，告警保留
    const afterRel = settleMotor({ mode: 'reverse', wiring: 'interlock-bypassed', prev: sc });
    assert.equal(afterRel.qfTripped, true);
    assert.equal(afterRel.shortCircuit, true);
    // 排除接线故障后复位 QF（prev 不带 qfTripped）可重新启动
    const reset = settleMotor({ mode: 'reverse', wiring: 'standard', prev: {} });
    assert.equal(reset.qfTripped, false);
    assert.equal(reset.shortCircuit, false);
  });

  test('KM2 未换相故障：反转接触器吸合但电机仍正转并给出提示', () => {
    let r = settleMotor({ mode: 'reverse', wiring: 'phase-not-swapped' });
    r = settleMotor({ mode: 'reverse', wiring: 'phase-not-swapped', btn: { rev: true }, prev: r });
    assert.equal(r.km2, true);
    assert.equal(r.actualDir, 'fwd');
    assert.ok(r.fault && r.fault.includes('未交换任意两相'));
  });

  test('故障诊断题库选项与答案索引匹配', () => {
    assert.ok(MOTOR_DIAGNOSE_CASES.length >= 5);
    for (const q of MOTOR_DIAGNOSE_CASES) {
      assert.equal(q.options.length, 4);
      assert.ok(q.answer >= 0 && q.answer < 4);
      assert.ok(q.explain.length > 20);
    }
  });

  /* ------------------------------ 电能表与互感器 ------------------------------ */

  test('单相电能表接线：1、3 进 2、4 出正确，进出反接反转或计量异常', () => {
    const std = checkEnergyMeterWiring(ENERGY_METER_PRESETS[0].map);
    assert.equal(std.valid, true);
    assert.equal(std.meterDir, 'forward');
    assert.equal(std.lampOk, true);

    const rev12 = checkEnergyMeterWiring(ENERGY_METER_PRESETS[1].map);
    assert.equal(rev12.valid, false);
    assert.equal(rev12.meterDir, 'reverse');

    const allRev = checkEnergyMeterWiring(ENERGY_METER_PRESETS[2].map);
    assert.equal(allRev.valid, false);
    assert.equal(allRev.meterDir, 'reverse');

    const nSw = checkEnergyMeterWiring(ENERGY_METER_PRESETS[0].map, { switchOnNeutral: true });
    assert.equal(nSw.neutralHazard, true);
    assert.equal(nSw.valid, false);

    const dup = checkEnergyMeterWiring({ L_in: 1, N_in: 1, lampL: 2, lampN: 4 });
    assert.equal(dup.valid, false);
  });

  test('电流互感器：二次开路触发高压危险，未接地告警，正常接法通过', () => {
    assert.equal(checkCtWiring({}).ok, true);
    const open = checkCtWiring({ secondaryOpen: true });
    assert.equal(open.danger, true);
    assert.ok(open.issues.some((s) => s.includes('数千伏') || s.includes('高压')));
    const noGnd = checkCtWiring({ secondaryGrounded: false });
    assert.equal(noGnd.danger, false);
    assert.equal(noGnd.ok, false);
    assert.equal(checkCtWiring({ primarySeries: false }).danger, true);
  });

  test('导线连接三种工艺步骤数据完整', () => {
    assert.equal(WIRE_JOINS.length, 3);
    for (const w of WIRE_JOINS) {
      assert.ok(w.steps.length >= 4);
      for (const s of w.steps) assert.ok(s.title && s.text.length > 15 && s.points);
    }
  });

  /* ------------------------------ 操作票、临时用电与应急 ------------------------------ */

  test('配电柜停电与送电操作票：正确顺序通关，违章顺序触发否决项', () => {
    let idx = 0;
    for (const s of POWER_TICKETS.off.steps) {
      const r = checkTicketStep('off', idx, s.id);
      assert.equal(r.correct, true, s.id);
      idx += 1;
      if (idx < POWER_TICKETS.off.steps.length) assert.equal(r.done, false);
      else assert.equal(r.done, true);
    }
    assert.equal(checkTicketStep('off', 0, 'load-qs').fatal, true, '带负荷拉刀闸否决');
    assert.equal(checkTicketStep('off', 0, 'src-qs').fatal, true);
    assert.equal(checkTicketStep('off', 0, 'ground').fatal, true, '未验电挂地线否决');

    let onIdx = 0;
    for (const s of POWER_TICKETS.on.steps) {
      const r = checkTicketStep('on', onIdx, s.id);
      assert.equal(r.correct, true, s.id);
      onIdx += 1;
    }
    assert.equal(checkTicketStep('on', 0, 'cb-on').fatal, true, '带接地线合闸风险否决');
    assert.equal(checkTicketStep('on', 0, 'ground').fatal, true);
  });

  test('临时用电 TN-S 配置：默认规范，违规项逐项识别', () => {
    assert.equal(checkTempPower({}).ok, true);
    assert.equal(checkTempPower({ boxLeakMa: 100 }).ok, false);
    const pf = checkTempPower({ peFuse: true });
    assert.equal(pf.fatal, true);
    assert.equal(checkTempPower({ oneBoxOneMachine: false }).ok, false);
    assert.equal(checkTempPower({ switchBoxDistM: 5 }).ok, false);
  });

  test('触电急救步骤与灭火器选择：带电用水/泡沫危险，CO₂/干粉正确', () => {
    assert.equal(SHOCK_AID_STEPS[0].id, 'off');
    assert.ok(SHOCK_AID_STEPS.some((s) => s.id === 'cpr'));
    assert.equal(EXTINGUISHERS.length, 4);
    assert.equal(EXTINGUISHER_STEPS.map((s) => s.key).join(''), '提拔握压');
    assert.ok(EXTINGUISHER_CASES.length >= 4);

    const waterOnLive = checkExtinguisher('cabinet', 'water');
    assert.equal(waterOnLive.level, 'danger');
    assert.equal(waterOnLive.correct, false);
    const co2OnLive = checkExtinguisher('cabinet', 'co2');
    assert.equal(co2OnLive.level, 'pass');
    assert.equal(co2OnLive.correct, true);
    assert.equal(checkExtinguisher('oil', 'water').correct, false);
    assert.equal(checkExtinguisher('wood', 'water').correct, true);
  });

  test('CPR 按压节奏评估：109 次/分合格，过慢过快均提示纠正', () => {
    const goodTs = Array.from({ length: 15 }, (_, i) => i * 550); // 约 109 bpm
    const good = evaluateCprTimestamps(goodTs);
    assert.ok(good.bpm >= 100 && good.bpm <= 120);
    assert.equal(good.rateOk, true);
    assert.equal(good.rhythmOk, true);

    const slow = evaluateCprTimestamps(Array.from({ length: 15 }, (_, i) => i * 900));
    assert.equal(slow.rateOk, false);
    const fast = evaluateCprTimestamps(Array.from({ length: 15 }, (_, i) => i * 380));
    assert.equal(fast.rateOk, false);
    assert.equal(evaluateCprTimestamps([1, 2]).count, 2);
  });
});
