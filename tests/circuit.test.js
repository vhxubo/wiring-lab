import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  solveCircuit,
  evaluateWithProtection,
  analyzeSwitchLogic,
  COLORS,
} from '../src/engine/circuit.js';
import { SCENARIOS, getScenario, presetWires, makeWire } from '../src/engine/scenarios.js';

function loadPreset(scenarioId, overrides = {}) {
  const sc = getScenario(scenarioId);
  const components = structuredClone(sc.components).map((c) => ({ ...c, ...overrides[c.id] }));
  const wires = presetWires(sc);
  return { components, wires, scenario: sc };
}

describe('引擎基础与一灯单控', () => {
  test('标准接线：开关闭合时灯亮且两端电压为 220V', () => {
    const { components, wires } = loadPreset('single', { s1: { state: 1 } });
    const res = solveCircuit(components, wires);
    assert.equal(res.shortCircuit, false);
    assert.equal(res.lamps.lamp.lit, true);
    assert.equal(Math.round(res.lamps.lamp.voltage), 220);
  });

  test('标准接线：开关断开时灯灭', () => {
    const { components, wires } = loadPreset('single', { s1: { state: 0 } });
    const res = solveCircuit(components, wires);
    assert.equal(res.lamps.lamp.lit, false);
    assert.equal(res.lamps.lamp.voltage, 0);
  });

  test('断路器分闸后灯泡熄灭', () => {
    const { components, wires } = loadPreset('single', { power: { breaker: false } });
    const res = solveCircuit(components, wires);
    assert.equal(res.lamps.lamp.lit, false);
  });

  test('缺少零线回路时灯不亮', () => {
    const { components } = loadPreset('single');
    const wires = [makeWire('power', 'L', 's1', 'L', COLORS.L), makeWire('s1', 'L1', 'lamp', 'L', COLORS.CTRL)];
    const res = solveCircuit(components, wires);
    assert.equal(res.lamps.lamp.lit, false);
  });

  test('开关接零线：功能上虽能开关灯，但断开时触发“控零不控火”安全警告', () => {
    const sc = getScenario('single');
    const components = structuredClone(sc.components);
    components.find((c) => c.id === 's1').state = 0;
    const wires = [
      makeWire('power', 'N', 's1', 'L', COLORS.N),
      makeWire('s1', 'L1', 'lamp', 'N', COLORS.CTRL),
      makeWire('power', 'L', 'lamp', 'L', COLORS.L),
    ];
    const res = solveCircuit(components, wires);
    assert.equal(res.lamps.lamp.lit, false);
    assert.ok(res.lamps.lamp.lVoltage > 180 && res.lamps.lamp.nVoltage > 180);
    assert.ok(res.warnings.some((w) => w.includes('控零不控火')));

    // 闭合开关后灯亮且警告消失
    components.find((c) => c.id === 's1').state = 1;
    const onRes = solveCircuit(components, wires);
    assert.equal(onRes.lamps.lamp.lit, true);
    assert.equal(onRes.warnings.filter((w) => w.includes('控零不控火')).length, 0);
  });
});

describe('断路器短路保护与自动跳闸', () => {
  test('火线与零线直连触发短路标志', () => {
    const sc = getScenario('single');
    const components = structuredClone(sc.components);
    const wires = [makeWire('power', 'L', 'power', 'N', COLORS.L)];
    // power:L 与 power:N 同属于电源不同端子，允许同组件不同端子间连线
    const res = solveCircuit(components, wires);
    assert.equal(res.shortCircuit, true);
    assert.ok(res.shortTerminals.length >= 2);
  });

  test('evaluateWithProtection 自动将跳闸断路器断开并清除输出电压', () => {
    const sc = getScenario('sockets');
    const components = structuredClone(sc.components);
    const wires = [
      ...presetWires(sc),
      makeWire('c2', 'L', 'c2', 'N', COLORS.L), // 在插座 2 上制造 L-N 短接
    ];
    const { components: afterComps, result } = evaluateWithProtection(components, wires);
    const p = afterComps.find((c) => c.type === 'power');
    assert.equal(p.tripped, true);
    assert.equal(p.breaker, false);
    assert.equal(result.trippedNow, true);
    assert.equal(result.sockets.c1.powered, false);
    assert.ok(result.warnings[0].includes('短路跳闸'));
  });

  test('火线对保护地 PE 短路同样触发跳闸', () => {
    const sc = getScenario('sockets');
    const components = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'PE', 'c1', 'PE', COLORS.PE),
      makeWire('power', 'L', 'c1', 'PE', COLORS.L),
    ];
    const { result } = evaluateWithProtection(components, wires);
    assert.equal(result.trippedNow, true);
    assert.equal(result.sockets.c1.powered, false);
  });
});

describe('一灯双控逻辑验证', () => {
  test('标准接线的 4 组真值表满足完美双控逻辑（2 亮 2 灭，任意单键翻转灯态）', () => {
    const { components, wires } = loadPreset('double');
    const logic = analyzeSwitchLogic(components, wires);
    assert.equal(logic.rows.length, 4);
    assert.equal(logic.rows.filter((r) => r.lampLit).length, 2);
    assert.equal(logic.perfectControl, true);
  });

  test('交叉联络线接法（L1-L2, L2-L1）同样满足完美双控逻辑', () => {
    const sc = getScenario('double');
    const components = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'L', 'k1', 'L', COLORS.L),
      makeWire('k1', 'L1', 'k2', 'L2', COLORS.CTRL),
      makeWire('k1', 'L2', 'k2', 'L1', COLORS.TRAVEL2),
      makeWire('k2', 'L', 'lamp', 'L', COLORS.CTRL),
      makeWire('power', 'N', 'lamp', 'N', COLORS.N),
    ];
    assert.equal(analyzeSwitchLogic(components, wires).perfectControl, true);
  });

  test('漏接一根联络线时双控失效', () => {
    const { components, wires } = loadPreset('double');
    const partial = wires.filter((w) => !(w.from === 'k1:L2' && w.to === 'k2:L2'));
    assert.equal(analyzeSwitchLogic(components, partial).perfectControl, false);
  });

  test('火线误接到 K1 的 L1 而非公共端 L 时双控失效', () => {
    const { components } = loadPreset('double');
    const wires = [
      makeWire('power', 'L', 'k1', 'L1', COLORS.L),
      makeWire('k1', 'L', 'k2', 'L1', COLORS.CTRL),
      makeWire('k1', 'L2', 'k2', 'L2', COLORS.TRAVEL2),
      makeWire('k2', 'L', 'lamp', 'L', COLORS.CTRL),
      makeWire('power', 'N', 'lamp', 'N', COLORS.N),
    ];
    assert.equal(analyzeSwitchLogic(components, wires).perfectControl, false);
  });

  test('顺序点击 K1、K2 各两次，灯状态依次翻转并回到初始态', () => {
    const { components, wires } = loadPreset('double');
    let litSeq = [];
    for (const [id, st] of [['k1', 1], ['k1', 0], ['k2', 1], ['k2', 0]]) {
      const next = components.map((c) => (c.id === id ? { ...c, state: st } : c));
      components.splice(0, components.length, ...next);
      const r = solveCircuit(components, wires);
      litSeq.push(r.lamps.lamp.lit ? 1 : 0);
    }
    assert.deepEqual(litSeq, [0, 1, 0, 1]);
  });
});

describe('一灯三控逻辑验证', () => {
  test('标准接线的 8 组真值表满足完美三控逻辑（4 亮 4 灭，任意单键翻转灯态）', () => {
    const { components, wires } = loadPreset('triple');
    const logic = analyzeSwitchLogic(components, wires);
    assert.equal(logic.rows.length, 8);
    assert.equal(logic.rows.filter((r) => r.lampLit).length, 4);
    assert.equal(logic.perfectControl, true);
    // 当前状态按任意一个开关，灯状态都会变化
    for (const id of ['k1', 'k3', 'k2']) {
      const before = solveCircuit(components, wires).lamps.lamp.lit;
      const flipped = components.map((c) => (c.id === id ? { ...c, state: c.state ^ 1 } : c));
      const after = solveCircuit(flipped, wires).lamps.lamp.lit;
      assert.notEqual(before, after, `拨动 ${id} 应翻转灯状态`);
    }
  });

  test('中途开关第二组联络线错接到同一端导致三控失效', () => {
    const { components, wires } = loadPreset('triple');
    const bad = wires.map((w) =>
      w.from === 'k3:L21' ? { ...w, from: 'k3:L11' } : w
    );
    assert.equal(analyzeSwitchLogic(components, bad).perfectControl, false);
  });

  test('缺少零线时无论 8 种开关组合如何均不亮且无短路', () => {
    const { components, wires } = loadPreset('triple');
    const noN = wires.filter((w) => w.from !== 'power:N');
    const logic = analyzeSwitchLogic(components, noN);
    assert.equal(logic.anyLit, false);
    assert.equal(logic.perfectControl, false);
    assert.ok(logic.rows.every((r) => !r.anyShort));
  });
});

describe('一条线三个插座（并联）', () => {
  test('标准并联：三个插座均为 220V、极性正确、可靠接地且无警告', () => {
    const { components, wires } = loadPreset('sockets');
    const res = solveCircuit(components, wires);
    assert.equal(res.shortCircuit, false);
    assert.deepEqual(Object.values(res.sockets).map((s) => Math.round(s.voltage)), [220, 220, 220]);
    assert.ok(Object.values(res.sockets).every((s) => s.powered && s.grounded && s.polarityOk));
    assert.equal(res.warnings.length, 0);
  });

  test('插座负载独立：关闭插座 2 负载，插座 1 和插座 3 仍正常供电', () => {
    const { components, wires } = loadPreset('sockets', { c2: { loadOn: false } });
    const res = solveCircuit(components, wires);
    assert.equal(res.sockets.c1.powered, true);
    assert.equal(res.sockets.c2.powered, true); // 插座端子电压仍为 220V
    assert.equal(res.sockets.c3.powered, true);
  });

  test('错误串联三个插座：每个插座仅分得约 73V（220/3），无法正常工作', () => {
    const sc = getScenario('sockets');
    const components = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'L', 'c1', 'L', COLORS.L),
      makeWire('c1', 'N', 'c2', 'L', COLORS.CTRL),
      makeWire('c2', 'N', 'c3', 'L', COLORS.CTRL),
      makeWire('c3', 'N', 'power', 'N', COLORS.N),
    ];
    const res = solveCircuit(components, wires);
    for (const id of ['c1', 'c2', 'c3']) {
      assert.ok(Math.abs(res.sockets[id].voltage - 220 / 3) < 2, `${id} 电压应约为 73.3V，实际 ${res.sockets[id].voltage}`);
      assert.equal(res.sockets[id].powered, false);
    }
  });

  test('插座火零接反：电压虽为 220V，但报极性接反警告', () => {
    const sc = getScenario('sockets');
    const components = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'L', 'c1', 'N', COLORS.L),
      makeWire('power', 'N', 'c1', 'L', COLORS.N),
      makeWire('power', 'PE', 'c1', 'PE', COLORS.PE),
    ];
    const res = solveCircuit(components, wires);
    assert.equal(res.sockets.c1.powered, true);
    assert.equal(res.sockets.c1.polarityOk, false);
    assert.ok(res.warnings.some((w) => w.includes('火零线接反')));
  });

  test('插座未接地线 PE：正常供电但提示接地缺失警告', () => {
    const sc = getScenario('sockets');
    const components = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'L', 'c3', 'L', COLORS.L),
      makeWire('power', 'N', 'c3', 'N', COLORS.N),
    ];
    const res = solveCircuit(components, wires);
    assert.equal(res.sockets.c3.powered, true);
    assert.equal(res.sockets.c3.grounded, false);
    assert.ok(res.warnings.some((w) => w.includes('保护地线')));
  });
});

describe('一灯四控逻辑验证', () => {
  test('标准接线的 16 组真值表满足完美四控逻辑（8 亮 8 灭，任意单键翻转灯态）', () => {
    const { components, wires, scenario } = loadPreset('fourWay');
    const logic = analyzeSwitchLogic(components, wires, scenario.logic);
    assert.equal(logic.rows.length, 16);
    assert.equal(logic.rows.filter((r) => r.lampLit).length, 8);
    assert.equal(logic.perfectControl, true);
    for (const id of ['k1', 'k3', 'k4', 'k2']) {
      const before = solveCircuit(components, wires).lamps.lamp.lit;
      const flipped = components.map((c) => (c.id === id ? { ...c, state: c.state ^ 1 } : c));
      const after = solveCircuit(flipped, wires).lamps.lamp.lit;
      assert.notEqual(before, after, `拨动 ${id} 应翻转灯状态`);
    }
  });

  test('两个中途开关之间漏接一根联络线时四控失效', () => {
    const { components, wires, scenario } = loadPreset('fourWay');
    const bad = wires.filter((w) => !(w.from === 'k3:L21' && w.to === 'k4:L2'));
    assert.equal(analyzeSwitchLogic(components, bad, scenario.logic).perfectControl, false);
  });

  test('四控中途开关数量公式：4 控 = 2 个双控 + 2 个中途开关', () => {
    const { components } = loadPreset('fourWay');
    assert.equal(components.filter((c) => c.type === 'switch2').length, 2);
    assert.equal(components.filter((c) => c.type === 'switchMulti').length, 2);
  });
});

describe('两开单控（双联）逻辑验证', () => {
  test('标准接线的 4 组真值表：两盏灯各亮 2 行且独立受控', () => {
    const { components, wires, scenario } = loadPreset('dualGang');
    const logic = analyzeSwitchLogic(components, wires, scenario.logic);
    assert.equal(logic.rows.length, 4);
    assert.equal(logic.perfectControl, true);
    assert.equal(logic.rows.filter((r) => r.lamps.lamp1).length, 2);
    assert.equal(logic.rows.filter((r) => r.lamps.lamp2).length, 2);
    // 左键位(bit0)对应灯1，右键位(bit1)对应灯2
    for (const row of logic.rows) {
      assert.equal(row.lamps.lamp1, row.bitStates[0] === 1);
      assert.equal(row.lamps.lamp2, row.bitStates[1] === 1);
    }
  });

  test('拨动左键只改变灯1，拨动右键只改变灯2', () => {
    const { components, wires } = loadPreset('dualGang', { s1: { state: 0 } });
    const leftOn = components.map((c) => (c.id === 's1' ? { ...c, state: 1 } : c));
    const r1 = solveCircuit(leftOn, wires);
    assert.equal(r1.lamps.lamp1.lit, true);
    assert.equal(r1.lamps.lamp2.lit, false);
    const rightOn = components.map((c) => (c.id === 's1' ? { ...c, state: 2 } : c));
    const r2 = solveCircuit(rightOn, wires);
    assert.equal(r2.lamps.lamp1.lit, false);
    assert.equal(r2.lamps.lamp2.lit, true);
    const bothOn = components.map((c) => (c.id === 's1' ? { ...c, state: 3 } : c));
    const r3 = solveCircuit(bothOn, wires);
    assert.equal(r3.lamps.lamp1.lit, true);
    assert.equal(r3.lamps.lamp2.lit, true);
  });

  test('两盏灯误接到同一个出线端 L11 时双联逻辑失效', () => {
    const { components, wires, scenario } = loadPreset('dualGang');
    const bad = wires.map((w) => (w.from === 's1:L12' && w.to === 'lamp2:L' ? { ...w, from: 's1:L11' } : w));
    const logic = analyzeSwitchLogic(components, bad, scenario.logic);
    assert.equal(logic.perfectControl, false);
  });

  test('漏接 L1→L2 短并线时第二盏灯永远不亮，逻辑判定失败', () => {
    const { components, wires, scenario } = loadPreset('dualGang');
    const bad = wires.filter((w) => !(w.from === 's1:L1' && w.to === 's1:L2'));
    const logic = analyzeSwitchLogic(components, bad, scenario.logic);
    assert.equal(logic.rows.some((r) => r.lamps.lamp2), false);
    assert.equal(logic.perfectControl, false);
  });
});

describe('一开五孔插座（开关控灯、插座常通）', () => {
  test('标准接线：开关控灯且插座始终 220V，逻辑判定通过', () => {
    const { components, wires, scenario } = loadPreset('switchSocket', { s1: { state: 0 } });
    const resOff = solveCircuit(components, wires);
    assert.equal(resOff.lamps.lamp.lit, false);
    assert.equal(resOff.sockets.c1.powered, true);
    assert.equal(Math.round(resOff.sockets.c1.voltage), 220);
    assert.equal(resOff.sockets.c1.grounded, true);
    assert.equal(resOff.sockets.c1.polarityOk, true);

    const logic = analyzeSwitchLogic(components, wires, scenario.logic);
    assert.equal(logic.rows.length, 2);
    assert.equal(logic.perfectControl, true);
    // 所有开关组合下插座均有电
    assert.ok(logic.rows.every((r) => r.sockets.c1.powered));
  });

  test('插座误接在开关出线 L1 上：灯灭时插座失电，逻辑判定失败', () => {
    const { components, wires, scenario } = loadPreset('switchSocket', { s1: { state: 0 } });
    const bad = wires.map((w) => (w.from === 'power:L' && w.to === 'c1:L' ? { ...w, from: 's1:L1' } : w));
    const res = solveCircuit(components, bad);
    assert.equal(res.lamps.lamp.lit, false);
    assert.equal(res.sockets.c1.powered, false);
    assert.equal(analyzeSwitchLogic(components, bad, scenario.logic).perfectControl, false);
  });

  test('开关闭合时插座与灯同时正常工作，但诊断仍能发现 PE 缺失', () => {
    const { components, wires } = loadPreset('switchSocket', { s1: { state: 1 } });
    const noPe = wires.filter((w) => !(w.from === 'power:PE' && w.to === 'c1:PE'));
    const res = solveCircuit(components, noPe);
    assert.equal(res.lamps.lamp.lit, true);
    assert.equal(res.sockets.c1.powered, true);
    assert.equal(res.sockets.c1.grounded, false);
    assert.ok(res.warnings.some((w) => w.includes('保护地线')));
  });
});

describe('漏电保护器（RCD 30mA）逻辑验证', () => {
  test('标准接线无漏电：漏保合闸、剩余电流为 0、两个插座 220V 且可靠接地', () => {
    const { components, wires } = loadPreset('rcd');
    const res = solveCircuit(components, wires);
    assert.equal(res.rcds.rcd.closed, true);
    assert.equal(res.rcds.rcd.residualMA, 0);
    assert.equal(res.rcds.rcd.wouldTrip, false);
    assert.equal(res.rcds.rcd.reversed, false);
    assert.deepEqual(Object.values(res.sockets).map((s) => Math.round(s.voltage)), [220, 220]);
    assert.ok(Object.values(res.sockets).every((s) => s.grounded && s.polarityOk));
    assert.equal(res.warnings.length, 0);
  });

  test('插座1 漏电故障：约 100mA 剩余电流超过 30mA，判定应跳闸', () => {
    const { components, wires } = loadPreset('rcd', { c1: { leakOn: true } });
    const res = solveCircuit(components, wires);
    assert.ok(Math.abs(res.rcds.rcd.residualMA - 100) < 1, `剩余电流应约 100mA，实际 ${res.rcds.rcd.residualMA}`);
    assert.equal(res.rcds.rcd.wouldTrip, true);
    assert.equal(res.sockets.c1.rcdProtected, true);
    assert.equal(res.sockets.c1.leakOn, true);
    assert.ok(res.warnings.some((w) => w.includes('漏电故障') && w.includes('100mA')));
  });

  test('evaluateWithProtection 自动跳闸：漏保断开、下游两插座失电并记录跳闸电流', () => {
    const { components, wires } = loadPreset('rcd', { c1: { leakOn: true } });
    const { components: afterComps, result } = evaluateWithProtection(components, wires);
    const rcd = afterComps.find((c) => c.id === 'rcd');
    assert.equal(rcd.tripped, true);
    assert.equal(rcd.state, 0);
    assert.equal(result.rcdTrippedNow, true);
    assert.equal(result.rcds.rcd.tripped, true);
    assert.ok(Math.abs(result.rcds.rcd.tripCurrentMA - 100) < 1);
    assert.equal(result.sockets.c1.powered, false);
    assert.equal(result.sockets.c2.powered, false);
    assert.ok(result.warnings[0].includes('漏电保护器跳闸'));
    assert.equal(result.trippedNow, false);
  });

  test('插座2 漏电同样使漏保跳闸，两个插座同时断电', () => {
    const { components, wires } = loadPreset('rcd', { c2: { leakOn: true } });
    const { result } = evaluateWithProtection(components, wires);
    assert.equal(result.rcdTrippedNow, true);
    assert.equal(result.sockets.c1.powered, false);
    assert.equal(result.sockets.c2.powered, false);
  });

  test('漏电故障未排除时合闸复位会再次跳闸；清除故障后复位成功', () => {
    const { components, wires } = loadPreset('rcd', { c1: { leakOn: true } });
    const tripped = evaluateWithProtection(components, wires);
    // 故障仍在，仅复位漏保 → 再次跳闸
    const resetAttempt = tripped.components.map((c) => (c.id === 'rcd' ? { ...c, state: 1, tripped: false } : c));
    const again = evaluateWithProtection(resetAttempt, wires);
    assert.equal(again.result.rcdTrippedNow, true);
    assert.equal(again.components.find((c) => c.id === 'rcd').tripped, true);

    // 先清除漏电故障，再复位 → 成功供电
    const fixed = tripped.components.map((c) => {
      if (c.type === 'socket') return { ...c, leakOn: false };
      if (c.id === 'rcd') return { ...c, state: 1, tripped: false, tripCurrentMA: null, testTripped: false };
      return c;
    });
    const ok = evaluateWithProtection(fixed, wires);
    assert.equal(ok.result.rcdTrippedNow, false);
    assert.equal(ok.result.rcds.rcd.closed, true);
    assert.equal(ok.result.rcds.rcd.residualMA, 0);
    assert.deepEqual(Object.values(ok.result.sockets).map((s) => Math.round(s.voltage)), [220, 220]);
  });

  test('PE 未接地时漏电：无法形成剩余电流通路，漏保不动作但报外壳带电警告', () => {
    const { components, wires } = loadPreset('rcd', { c1: { leakOn: true } });
    const noPe = wires.filter((w) => !(w.to === 'c1:PE') && !(w.from === 'c1:PE'));
    const res = solveCircuit(components, noPe);
    assert.equal(res.sockets.c1.grounded, false);
    assert.ok(res.rcds.rcd.residualMA < 1, `PE 断开时剩余电流应接近 0，实际 ${res.rcds.rcd.residualMA}`);
    assert.equal(res.rcds.rcd.wouldTrip, false);
    assert.ok(res.warnings.some((w) => w.includes('PE 未接地') && w.includes('漏电保护器不会动作')));
    const { result } = evaluateWithProtection(components, noPe);
    assert.equal(result.rcdTrippedNow, false);
  });

  test('插座 L 绕过漏保直接接电源 L：漏电不受保护，漏保不会跳闸并告警', () => {
    const { components, wires } = loadPreset('rcd', { c1: { leakOn: true } });
    const bypass = wires.map((w) => (w.from === 'rcd:Lout' && w.to === 'c1:L' ? { ...w, from: 'power:L' } : w));
    const res = solveCircuit(components, bypass);
    assert.equal(res.sockets.c1.rcdProtected, false);
    assert.equal(res.rcds.rcd.residualMA, 0);
    assert.equal(res.rcds.rcd.wouldTrip, false);
    assert.ok(res.warnings.some((w) => w.includes('不在漏电保护器保护范围内')));
    const { result } = evaluateWithProtection(components, bypass);
    assert.equal(result.rcdTrippedNow, false);
    assert.equal(result.sockets.c1.voltage, 220);
  });

  test('漏保进出线接反时报警，但漏电仍在其保护范围内并可跳闸', () => {
    const sc = getScenario('rcd');
    const components = structuredClone(sc.components);
    const wires = [
      makeWire('power', 'L', 'rcd', 'Lout', COLORS.L),
      makeWire('power', 'N', 'rcd', 'Nin', COLORS.N),
      makeWire('rcd', 'Lin', 'c1', 'L', COLORS.L),
      makeWire('rcd', 'Nout', 'c1', 'N', COLORS.N),
      makeWire('power', 'PE', 'c1', 'PE', COLORS.PE),
    ];
    components.find((c) => c.id === 'c1').leakOn = true;
    const res = solveCircuit(components, wires);
    assert.equal(res.rcds.rcd.reversed, true);
    assert.ok(res.warnings.some((w) => w.includes('进出线接反')));
    assert.ok(Math.abs(res.rcds.rcd.residualMA - 100) < 1);
    assert.equal(res.rcds.rcd.wouldTrip, true);
  });

  test('漏保手动分闸后下游插座失电，剩余电流归零', () => {
    const { components, wires } = loadPreset('rcd', { rcd: { state: 0 } });
    const res = solveCircuit(components, wires);
    assert.equal(res.rcds.rcd.closed, false);
    assert.equal(res.rcds.rcd.wouldTrip, false);
    assert.equal(res.sockets.c1.powered, false);
    assert.equal(res.sockets.c2.powered, false);
  });
});

describe('场景配置与鲁棒性', () => {
  for (const sc of SCENARIOS) {
    test(`场景 ${sc.id} 预设导线引用的端子全部合法`, () => {
      const ids = new Set(sc.components.map((c) => c.id));
      for (const w of presetWires(sc)) {
        const [ca, ta] = w.from.split(':');
        const [cb, tb] = w.to.split(':');
        assert.ok(ids.has(ca) && ids.has(cb));
        assert.ok(ta && tb);
      }
      assert.ok(sc.preset.length > 0);
      assert.ok(sc.schematicSvg.startsWith('<svg'));
    });
  }

  test('自环导线与重复导线不会导致死循环或崩溃', () => {
    const { components, wires } = loadPreset('single');
    const messy = [...wires, ...wires, makeWire('s1', 'L', 's1', 'L', COLORS.L)];
    const res = solveCircuit(components, messy);
    assert.equal(res.lamps.lamp.lit, true);
  });
});
