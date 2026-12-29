import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, COMPONENT_DEFS } from '../src/engine/circuit.js';
import { SCENARIOS, getScenario, presetWires } from '../src/engine/scenarios.js';
import {
  DIFFICULTIES,
  DEFAULT_DIFFICULTY,
  getDifficulty,
  colorFamily,
  colorName,
  wireColorAdvice,
  checkWireColors,
  describeTerminal,
  terminalRole,
} from '../src/engine/wiring.js';
import {
  TRUNK,
  railX,
  trunkingBranches,
  computeWireRoutes,
  simplifyOrthogonal,
  roundedPolylineD,
  findTerminal,
} from '../src/engine/trunking.js';

describe('接线难度配置', () => {
  test('提供入门 / 标准 / 真实施工三档难度，默认“标准”', () => {
    assert.deepEqual(DIFFICULTIES.map((d) => d.id), ['easy', 'normal', 'real']);
    assert.equal(DEFAULT_DIFFICULTY, 'normal');
    assert.equal(getDifficulty('real').name, '真实施工');
    assert.equal(getDifficulty('not-exist').id, 'normal');
  });

  test('入门难度：不显示线槽、智能配色、端子彩色提示、面板已装', () => {
    const d = getDifficulty('easy');
    assert.equal(d.trunking, false);
    assert.equal(d.roughIn, false);
    assert.equal(d.manualColor, false);
    assert.equal(d.colorCodedTerminals, true);
    assert.equal(d.strictColors, false);
  });

  test('标准难度：显示线槽并沿线槽走线，面板已装、智能配色', () => {
    const d = getDifficulty('normal');
    assert.equal(d.trunking, true);
    assert.equal(d.roughIn, false);
    assert.equal(d.manualColor, false);
    assert.equal(d.strictColors, false);
  });

  test('真实施工难度：线槽 + 先走线后装面板 + 手动选色 + 线色验收', () => {
    const d = getDifficulty('real');
    assert.equal(d.trunking, true);
    assert.equal(d.roughIn, true);
    assert.equal(d.manualColor, true);
    assert.equal(d.colorCodedTerminals, false);
    assert.equal(d.strictColors, true);
  });
});

describe('导线颜色规范与线色验收', () => {
  test('颜色归类：红/蓝/黄绿/黄/绿/白与未知颜色', () => {
    assert.equal(colorFamily('#e53935'), 'red');
    assert.equal(colorFamily('#1e88e5'), 'blue');
    assert.equal(colorFamily('#8bc34a'), 'pe');
    assert.equal(colorFamily('#fbc02d'), 'yellow');
    assert.equal(colorFamily('#fdd835'), 'yellow');
    assert.equal(colorFamily('#43a047'), 'green');
    assert.equal(colorFamily('#eceff1'), 'white');
    assert.equal(colorFamily('#123456'), 'unknown');
    assert.equal(colorFamily(null), 'unknown');
    assert.match(colorName(COLORS.L), /红色/);
    assert.match(colorName(COLORS.PE), /黄绿双色/);
  });

  test('八个场景的标准预设导线颜色全部符合规范（验收零告警）', () => {
    for (const sc of SCENARIOS) {
      const comps = structuredClone(sc.components);
      const wires = presetWires(sc);
      assert.equal(checkWireColors(comps, wires).length, 0, `${sc.id} 预设导线存在线色告警`);
      for (const w of wires) {
        const advice = wireColorAdvice(w.from, w.to, comps);
        assert.ok(advice.acceptable.includes(colorFamily(w.color)), `${sc.id} ${w.from}→${w.to} 线色与建议不符`);
      }
    }
  });

  test('推荐线色：火线进开关红、控制线到灯黄、零线回电源蓝、PE 黄绿', () => {
    const comps = structuredClone(getScenario('switchSocket').components);
    assert.equal(wireColorAdvice('power:L', 's1:L', comps).family, 'red');
    assert.equal(wireColorAdvice('s1:L1', 'lamp:L', comps).family, 'yellow');
    assert.equal(wireColorAdvice('power:N', 'lamp:N', comps).family, 'blue');
    assert.equal(wireColorAdvice('power:L', 'c1:L', comps).family, 'red');
    assert.equal(wireColorAdvice('power:PE', 'c1:PE', comps).family, 'pe');
  });

  test('双联开关 L1→L2 短并线推荐红色火线，出线到灯推荐黄色控制线', () => {
    const comps = structuredClone(getScenario('dualGang').components);
    assert.equal(wireColorAdvice('power:L', 's1:L1', comps).family, 'red');
    assert.equal(wireColorAdvice('s1:L1', 's1:L2', comps).family, 'red');
    assert.equal(wireColorAdvice('s1:L11', 'lamp1:L', comps).family, 'yellow');
    assert.equal(wireColorAdvice('s1:L12', 'lamp2:L', comps).family, 'yellow');
  });

  test('双控联络线：同路第一路黄、第二路绿，交叉接法黄绿均可', () => {
    const comps = structuredClone(getScenario('double').components);
    assert.equal(wireColorAdvice('k1:L1', 'k2:L1', comps).family, 'yellow');
    assert.equal(wireColorAdvice('k1:L2', 'k2:L2', comps).family, 'green');
    const cross = wireColorAdvice('k1:L1', 'k2:L2', comps);
    assert.deepEqual(cross.acceptable, ['yellow', 'green']);
    assert.ok(checkWireColors(comps, [{ id: 'x', from: 'k1:L1', to: 'k2:L2', color: COLORS.TRAVEL2 }]).length === 0);
  });

  test('中途开关两侧同名触点属于同一路：L11 与 L1 同为第一路，L21 与 L2 同为第二路', () => {
    const comps = structuredClone(getScenario('triple').components);
    const multi = comps.find((c) => c.id === 'k3');
    assert.equal(terminalRole(multi, 'L1'), 'throwA');
    assert.equal(terminalRole(multi, 'L11'), 'throwA');
    assert.equal(terminalRole(multi, 'L2'), 'throwB');
    assert.equal(terminalRole(multi, 'L21'), 'throwB');
    assert.equal(wireColorAdvice('k1:L2', 'k3:L2', comps).family, 'green');
    assert.equal(wireColorAdvice('k3:L11', 'k2:L1', comps).family, 'yellow');
    assert.equal(wireColorAdvice('k3:L21', 'k2:L2', comps).family, 'green');
  });

  test('线色验收：蓝线接火线、红线接零线都会被判为不规范', () => {
    const comps = structuredClone(getScenario('single').components);
    const wires = [
      { id: 'w1', from: 'power:L', to: 's1:L', color: COLORS.N },
      { id: 'w2', from: 'power:N', to: 'lamp:N', color: COLORS.L },
      { id: 'w3', from: 's1:L1', to: 'lamp:L', color: COLORS.CTRL },
    ];
    const issues = checkWireColors(comps, wires);
    assert.equal(issues.length, 2);
    const w1 = issues.find((i) => i.wireId === 'w1');
    assert.equal(w1.expected, '红色火线');
    assert.match(w1.message, /应使用红色火线/);
    assert.match(w1.message, /当前为蓝色/);
    const w2 = issues.find((i) => i.wireId === 'w2');
    assert.equal(w2.expected, '蓝色零线');
    assert.equal(w2.actual, '红色');
  });

  test('把黄绿双色地线挪作火线使用会被线色验收告警', () => {
    const comps = structuredClone(getScenario('sockets').components);
    const wires = presetWires(getScenario('sockets'));
    const liveWire = wires.find((w) => w.from === 'power:L');
    liveWire.color = COLORS.PE;
    const issues = checkWireColors(comps, wires);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].wireId, liveWire.id);
    assert.match(issues[0].message, /黄绿双色/);
  });

  test('describeTerminal 输出“器件名·端子标识”，便于告警定位', () => {
    const comps = structuredClone(getScenario('single').components);
    const text = describeTerminal(comps, 'power:L');
    assert.match(text, /220V 电源/);
    assert.match(text, /·L$/);
  });
});

describe('线槽与导线沿线槽敷设几何', () => {
  test('主线槽位于画布底部且所有线道都落在槽体内部', () => {
    assert.ok(TRUNK.y > 440, '主线槽应位于画布下方');
    assert.ok(TRUNK.y + TRUNK.h <= 520, '主线槽不应超出画布底部');
    assert.ok(TRUNK.x1 >= 0 && TRUNK.x2 <= 1120);
    const half = TRUNK.h / 2;
    for (const off of TRUNK.laneOffsets) {
      assert.ok(Math.abs(off) + 1.3 < half, '主线槽线道超出槽体');
    }
    for (const off of TRUNK.branchLaneOffsets) {
      assert.ok(Math.abs(off) + 1.3 < TRUNK.branchW / 2, '分支槽线道超出槽体');
    }
  });

  test('五孔插座 N 走左侧分支槽、L 与 PE 走右侧分支槽，其余器件走中轴', () => {
    const socket = { id: 'c1', type: 'socket', x: 650, y: 255 };
    assert.equal(railX(socket, 'N'), 650 - 64);
    assert.equal(railX(socket, 'L'), 650 + 64);
    assert.equal(railX(socket, 'PE'), 650 + 64);
    const sw = { id: 's1', type: 'switch2', x: 390, y: 280 };
    assert.equal(railX(sw, 'L'), 390);
    assert.equal(railX(sw, 'L1'), 390);
  });

  test('每个器件的每个端子都有竖直分支线槽，且分支从最高端子延伸到主线槽', () => {
    for (const sc of SCENARIOS) {
      const comps = structuredClone(sc.components);
      const branches = trunkingBranches(comps);
      const byX = new Map(branches.map((b) => [b.x, b]));
      for (const comp of comps) {
        for (const t of COMPONENT_DEFS[comp.type].terminals) {
          const rx = railX(comp, t.key);
          const branch = byX.get(rx);
          assert.ok(branch, `${sc.id} 缺少 ${comp.id}:${t.key} 的分支线槽`);
          assert.ok(branch.y1 <= comp.y + t.dy + 0.001, `${sc.id} 分支槽起点低于端子`);
          assert.equal(branch.y2, TRUNK.centerY);
        }
      }
      for (let i = 1; i < branches.length; i++) {
        assert.ok(branches[i].x > branches[i - 1].x, '分支槽应按横坐标合并排序');
      }
    }
  });

  test('八个场景标准导线均生成沿线槽的正交路径，端点落在端子上且在画布范围内', () => {
    for (const sc of SCENARIOS) {
      const comps = structuredClone(sc.components);
      const wires = presetWires(sc);
      const routes = computeWireRoutes(comps, wires);
      assert.equal(routes.size, wires.length, `${sc.id} 存在未生成路径的导线`);
      const compMap = new Map(comps.map((c) => [c.id, c]));
      for (const w of wires) {
        const route = routes.get(w.id);
        const [ca, ka] = w.from.split(':');
        const [cb, kb] = w.to.split(':');
        const c1 = compMap.get(ca);
        const c2 = compMap.get(cb);
        const t1 = findTerminal(c1, ka);
        const t2 = findTerminal(c2, kb);
        const p = route.points;
        assert.ok(p.length >= 4, `${sc.id} 路径顶点过少`);
        assert.equal(p[0].x, c1.x + t1.dx);
        assert.equal(p[0].y, c1.y + t1.dy);
        assert.equal(p[p.length - 1].x, c2.x + t2.dx);
        assert.equal(p[p.length - 1].y, c2.y + t2.dy);
        for (let i = 1; i < p.length; i++) {
          const a = p[i - 1];
          const b = p[i];
          const horizontal = Math.abs(a.y - b.y) < 0.01;
          const vertical = Math.abs(a.x - b.x) < 0.01;
          assert.ok(horizontal || vertical, `${sc.id} 路径存在斜线段`);
          for (const q of [a, b]) {
            assert.ok(q.x >= 0 && q.x <= 1120, `${sc.id} 路径超出画布横向范围`);
            assert.ok(q.y >= -34 && q.y <= 520, `${sc.id} 路径超出画布纵向范围`);
          }
        }
        // 路径必须经过主线槽内部
        const inTrunk = p.filter((q) => q.y > TRUNK.y && q.y < TRUNK.y + TRUNK.h);
        assert.ok(inTrunk.length >= 2, `${sc.id} 导线未经过主线槽`);
        assert.match(route.d, /^M /);
        assert.ok(route.d.includes('Q'), '路径应带圆角');
        assert.ok(!route.d.includes('C'), '沿线槽路径不应使用贝塞尔曲线');
        assert.ok(route.mid.y > TRUNK.y && route.mid.y < TRUNK.y + TRUNK.h, '告警标记应位于主线槽内');
      }
    }
  });

  test('同一分支槽内的多根导线分配不同线道，不会完全重叠', () => {
    const comps = structuredClone(getScenario('dualGang').components);
    const wires = presetWires(getScenario('dualGang'));
    const routes = computeWireRoutes(comps, wires);
    // s1:L1 → s1:L2 的两端都在双联开关中轴分支槽上
    const loop = routes.get(wires[1].id);
    const verticalXs = new Set();
    const p = loop.points;
    for (let i = 1; i < p.length; i++) {
      if (Math.abs(p[i].x - p[i - 1].x) < 0.01) verticalXs.add(Math.round(p[i].x * 10) / 10);
    }
    assert.ok(verticalXs.size >= 2, '同一分支槽去程与回程应使用不同线道');
    // power:L → s1:L1 与 s1:L1 → s1:L2 在双联开关中轴分支槽（x=420）上各自占用不同线道
    const s1 = comps.find((c) => c.id === 's1');
    const first = routes.get(wires[0].id).points;
    const firstRailXs = first
      .filter((q, i) => i > 0 && Math.abs(q.x - first[i - 1].x) < 0.01 && Math.abs(q.y - first[i - 1].y) > 1)
      .map((q) => Math.round(q.x * 10) / 10)
      .filter((x) => Math.abs(x - s1.x) < 8);
    assert.equal(firstRailXs.length, 1, '火线进入双联开关分支槽应只有一条竖直段');
    assert.ok(!verticalXs.has(firstRailXs[0]), '不同导线在同一分支槽内不应共用同一条线道');
  });

  test('非法 / 未知端子导线不会生成路径，也不会抛错', () => {
    const comps = structuredClone(getScenario('single').components);
    const routes = computeWireRoutes(comps, [
      { id: 'bad1', from: 'nope:L', to: 's1:L' },
      { id: 'bad2', from: 's1:L', to: 's1:ZZZ' },
      { id: 'ok', from: 'power:L', to: 's1:L' },
    ]);
    assert.equal(routes.has('bad1'), false);
    assert.equal(routes.has('bad2'), false);
    assert.equal(routes.has('ok'), true);
  });

  test('simplifyOrthogonal 合并重复点与共线点，roundedPolylineD 生成圆角折线', () => {
    const pts = simplifyOrthogonal([
      { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 },
      { x: 20, y: 10 }, { x: 20, y: 20 },
    ]);
    assert.deepEqual(pts, [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }]);
    const d = roundedPolylineD(pts, 5);
    assert.match(d, /^M 0\.0 0\.0/);
    assert.ok(d.includes('Q 20.0 0.0'));
    assert.ok(d.endsWith('L 20.0 20.0'));
    assert.equal(roundedPolylineD([{ x: 0, y: 0 }]), '');
  });
});
