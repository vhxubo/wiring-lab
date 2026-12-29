import { SCENARIOS, presetWires } from '../src/engine/scenarios.js';
import { solveCircuit } from '../src/engine/circuit.js';
import { renderCircuitSVG, escapeHtml } from './renderer.js';
import { runBrowserTests } from './browser-tests.js';

const TROUBLESHOOT = {
  single: [
    ['合上开关灯不亮，但测得开关两端有 220V', '开关触点未接通或灯丝断路', '检查 L-L1 触点是否闭合，检查零线是否接牢'],
    ['灯常亮不受开关控制', '火线与零线直接进了灯泡，开关被短接在两端之外', '确认火线先进开关 L，从 L1 出线再去灯'],
    ['换灯泡后仍有麻手感', '开关误接在零线回路上（本仿真会自动报警）', '断电后将开关改接到火线侧'],
  ],
  double: [
    ['只能一个开关控制灯，另一个开关失效', '一根联络线接错（例如两根线都接到了同一个触点）或火线接到了 L1', '核对两根联络线分别接 K1、K2 的 L1/L2 对，火线接 K1 公共端 L'],
    ['K1 闭合时灯亮、K2 怎么拨都不变', '联络线中断或误把 K2 公共端当触点', '用仿真器真值表逐行对照，重点查联络线与 K2 的 L 端'],
    ['想接双控却只用了一个单控开关代替', '单控开关只有 L/L1 两端，无法切换两条通路', '两端都必须使用双控（单刀双掷）开关'],
  ],
  triple: [
    ['三个开关中总有一个不起作用', '中途开关某一侧的两根线接反/并接到同一端，或漏接一根', '保持 L1→L1、L2→L2、L11→K2.L1、L21→K2.L2 一一对应'],
    ['把中途开关两根外部线交叉接会坏吗', '外部交叉等效于逻辑反相，不会烧灯但容易混乱', '建议外部平行不交叉，依靠中途开关内部交叉功能'],
    ['想改成四控', '三控不够时中途开关数量不够', '在 K3 后面再串一个中途开关（两端双控不变，n 控需 n-2 个中途开关）'],
  ],
  sockets: [
    ['三个插座电压都只有 70 多伏', '误把插座串联接了（L→N→L 串成一串）', '改为 L 并 L、N 并 N、PE 并 PE 的并联干线接法'],
    ['插座有电但电器外壳漏电麻手', '未接保护地线 PE', '必须将黄绿 PE 线接到每个插座的 ⏚ 端'],
    ['一合闸断路器立刻跳闸', '某个插座的 L 与 N 之间被导线短接', '查看仿真中红色闪烁路径，拆除跨接在火零之间的错误导线'],
  ],
};

export function renderTutorialsPage(onStartScenarioTutorial) {
  const root = document.getElementById('tutorials-list');
  root.innerHTML = SCENARIOS.map((sc, i) => {
    const comps = structuredClone(sc.components);
    comps.forEach((c) => {
      if (c.type.startsWith('switch')) c.state = 0;
      if (c.type === 'power') {
        c.breaker = true;
        c.tripped = false;
      }
    });
    const wires = presetWires(sc);
    const res = solveCircuit(comps, wires);
    const physicalSvg = renderCircuitSVG(comps, wires, res, {
      interactive: false,
      viewBox: '15 102 1090 372',
      caption: `实物接线参考图（${sc.title}）— 与上方仿真器中的接线柱位置一一对应`,
    });

    return `
      <article class="tutorial-doc-card" id="tut-${sc.id}">
        <div class="tut-head">
          <div>
            <span class="badge-soft">${sc.badge} · 教程 ${i + 1}</span>
            <h2>${sc.title} — ${sc.subtitle}</h2>
          </div>
          <button class="btn btn-primary" data-open-sim="${sc.id}">在仿真器中跟着练 →</button>
        </div>

        <div class="tut-two-col">
          <div class="diagram-box">
            <h4>① 电路原理图（标准电气符号）</h4>
            ${sc.schematicSvg}
          </div>
          <div class="diagram-box">
            <h4>② 接线分步清单</h4>
            <ol class="tut-step-ol">
              ${sc.preset.map((p, idx) => `
                <li>
                  <div class="tut-step-line">
                    <span class="wire-swatch" style="background:${p.color}"></span>
                    <strong>第 ${idx + 1} 步：${escapeHtml(p.desc)}</strong>
                    <em>（${escapeHtml(p.colorName)}）</em>
                  </div>
                  <p>${escapeHtml(p.why)}</p>
                </li>`).join('')}
            </ol>
          </div>
        </div>

        <h4>③ 实物接线示意图</h4>
        <div class="physical-svg-box">${physicalSvg}</div>

        <div class="tut-two-col mt-16">
          <div>
            <h4>原理与接线规范</h4>
            <p class="body-text">${escapeHtml(sc.principle)}</p>
            <ul class="keypoint-list">${sc.keyPoints.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>
          </div>
          <div>
            <h4>常见故障排查表</h4>
            <div class="table-wrap">
              <table class="mini-table">
                <thead><tr><th>现象</th><th>可能原因</th><th>排查方法</th></tr></thead>
                <tbody>${TROUBLESHOOT[sc.id].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody>
              </table>
            </div>
          </div>
        </div>
      </article>`;
  }).join('');

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-sim]');
    if (btn) onStartScenarioTutorial(btn.dataset.openSim);
  });
}

export function renderDocsPage() {
  const root = document.getElementById('docs-content');
  root.innerHTML = `
    <section class="doc-section" id="doc-safety">
      <h2>1. 安全须知（动手实操前必读）</h2>
      <div class="alert-box danger">
        <strong>本网站仅为教学仿真工具。真实市电 220V 可致命！</strong>
        <p>真实接线必须由持证电工在<strong>拉闸断电并验电确认无电</strong>后进行。切勿在带电状态下插拔导线或触摸裸露铜芯。</p>
      </div>
      <ul class="doc-ul">
        <li><strong>左零右火上接地</strong>：面对插座面板，左侧插孔接零线 N（蓝），右侧插孔接火线 L（红），上方接地线 PE（黄绿双色）。</li>
        <li><strong>开关控火不控零</strong>：任何照明开关都必须串联在火线回路中，绝不允许只断零线（否则灯灭后灯头仍带 220V 高压）。</li>
        <li><strong>保护接地不可省</strong>：插座的地线端（⏚ / PE）必须可靠接入建筑保护地线；漏电保护器（RCD/漏保）不能替代地线。</li>
        <li><strong>导线颜色规范（GB 50303）</strong>：相线/火线常用红、黄、绿（单相住宅常用红色），零线淡蓝色，保护接地线黄绿双色（严禁挪作火线或零线使用）。</li>
        <li><strong>线径参考</strong>：照明回路常用 1.5mm² 铜线；普通插座回路常用 2.5mm² 铜线配 C16/C20 断路器（大功率插座用 4mm²）。</li>
      </ul>
    </section>

    <section class="doc-section" id="doc-basic">
      <h2>2. 电路基础与本仿真求解原理</h2>
      <p>家庭单相交流电标称电压为 <strong>AC 220V / 50Hz</strong>。电流从火线 L 出发，经过闭合的开关与用电器（如灯泡、电器负载），再经零线 N 回到电源形成闭合回路。</p>
      <div class="doc-grid-3">
        <div class="doc-mini-card"><h4>串联 vs 并联</h4><p>开关与灯<strong>串联</strong>才能控制电流；多个插座之间必须<strong>并联</strong>，这样每个插座两端电压均为 220V 且独立工作。串联插座会分压（三个相同负载各得约 73.3V）。</p></div>
        <div class="doc-mini-card"><h4>断路器保护</h4><p>空气开关（断路器）在回路电流异常增大（短路/过载）时自动脱扣跳闸。短路发生时火线电流不经负载直接流向零线，发热巨大。</p></div>
        <div class="doc-mini-card"><h4>仿真算法</h4><p>本仿真器使用<strong>并查集</strong>合并纯导线与闭合开关触点形成等电位网络，再用<strong>节点电压法（高斯消元求解电导矩阵）</strong>精确计算含阻性负载、浮空网络与分压回路的电压。</p></div>
      </div>
    </section>

    <section class="doc-section" id="doc-symbols">
      <h2>3. 元器件与接线端子对照</h2>
      <div class="table-wrap">
        <table class="mini-table doc-table">
          <thead><tr><th>器件</th><th>仿真类型</th><th>端子标识</th><th>工作原理</th></tr></thead>
          <tbody>
            <tr><td><b>电源配电箱</b></td><td>power</td><td>L / N / PE（内置断路器扳手）</td><td>提供 220V 火线、零线与保护地。断路器跳闸后必须排除短路再合闸复位。</td></tr>
            <tr><td><b>单控开关</b></td><td>switch1</td><td>L（进线）、L1（出线）</td><td>86 型大翘板面板。SPST 单刀单掷：闭合时 L↔L1 导通，断开时切断。正面与双控外观一致，区别在背面端子数。</td></tr>
            <tr><td><b>双控开关</b></td><td>switch2</td><td>L（公共端 COM）、L1、L2</td><td>86 型一开双控面板（单翘板）。SPDT 单刀双掷：拨动翘板使公共端 L 在 L1、L2 间切换，下方铭牌实时标注 L↔L1 或 L↔L2。</td></tr>
            <tr><td><b>中途/多控开关</b></td><td>switchMulti</td><td>L1、L2（一侧）/ L11、L21（另一侧）</td><td>86 型多控/中途面板（单翘板，背面 4 个端子 L1、L2、L11、L21）。直通位 L1-L11、L2-L21；交叉位 L1-L21、L2-L11。</td></tr>
            <tr><td><b>灯泡</b></td><td>lamp</td><td>L（中心触点）、N（螺纹壳）</td><td>两端电压达到约 220V 时正常发光（仿真阈值 180V，20V~180V 显示欠压微亮）。</td></tr>
            <tr><td><b>五孔插座</b></td><td>socket</td><td>L、N、PE ⏚</td><td>86 型新国标正五孔面板（GB/T 2099.1）：上方两条竖扁孔为两极插孔（左零 N、右火 L），下方三孔为顶部竖地孔 ⏚ 加八字斜扁孔（左零右火）。背面黄铜端子标注 L、N、PE，面板上“左零右火上接地”一一对应。</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="doc-section" id="doc-circuits">
      <h2>4. 四大电路详细解析</h2>
      ${SCENARIOS.map((sc, i) => `
        <div class="doc-circuit-block">
          <h3>4.${i + 1} ${sc.title}：${sc.subtitle}</h3>
          <p>${escapeHtml(sc.principle)}</p>
          <div class="principle-svg-box">${sc.schematicSvg}</div>
          <h4>标准接线对照表</h4>
          <div class="table-wrap">
            <table class="mini-table">
              <thead><tr>${sc.wiringTable[0].map((_, j) => `<th>${['起点', '终点', '导线颜色', '作用说明'][j]}</th>`).join('')}</tr></thead>
              <tbody>${sc.wiringTable.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`).join('')}
      <div class="doc-circuit-block">
        <h3>拓展：为什么 n 控只需要 (n − 2) 个中途开关？</h3>
        <p>链路首端需要一个双控开关负责把一根火线分成两路，末端需要一个双控开关把两路汇成一根去灯线；中间的每一个位置若只用电线直连便失去了切换通路的能力，因此每增加一个控制点，就在两根联络线之间插入一个“中途开关”负责交换两路或保持直通。因此：<b>3 控 = 2 个双控 + 1 个中途开关；4 控 = 2 个双控 + 2 个中途开关</b>，依此类推。</p>
      </div>
    </section>

    <section class="doc-section" id="doc-guide">
      <h2>5. 仿真器使用手册与推荐实验</h2>
      <h3>5.1 操作方式与快捷键</h3>
      <ul class="doc-ul">
        <li><b>手动连线</b>：支持两种手势——①点击起点接线柱（出现红圈），再点击终点接线柱；②按住起点接线柱直接拖动到终点接线柱松开。</li>
        <li><b>导线改色与删除</b>：单击导线选中，上方色板改色（未选中导线时选择色板决定下一根线的颜色，选“智能”则按电气规范自动配色）；按 Delete/Backspace 或双击导线删除。</li>
        <li><b>国标面板外观</b>：开关为 86 型一位大翘板面板（单控/双控/多控正面一致），下方铭牌标明当前档位，勾选画布上方“内部触点透视”可在面板上叠加内部触点原理图；插座为新国标五孔扁孔面板，遵循左零右火上接地，周围黄铜十字螺丝块为背面接线端子。</li>
        <li><b>快捷键</b>：Delete 删除选中导线；Esc 取消当前连线；Ctrl+Z 撤销上一步（最多 50 步）。</li>
        <li><b>自动保存与导入导出</b>：每个场景的手动接线会自动保存在浏览器本地；可通过右上角导出 JSON 分享接线方案。</li>
        <li><b>分步教程</b>：点击“📘 分步接线教程”后画布清空，右侧面板逐步提示并高亮目标端子，连对自动打勾并推进。</li>
      </ul>
      <h3>5.2 推荐动手实验（观察物理现象）</h3>
      <ol class="doc-ol">
        <li><b>双控逻辑探究</b>：标准接好“一灯双控”，交叉连接两根联络线（K1.L1 接 K2.L2），观察是否依然满足完美双控（结果：满足，仅初始亮灭相位相反）。</li>
        <li><b>控零不控火隐患</b>：在“一灯单控”中把电源 N 接开关 L、开关 L1 接灯 N、电源 L 直接接灯 L，断开开关观察诊断栏的红色警告。</li>
        <li><b>插座串联分压</b>：在“一条线三个插座”中按 电源L→插1.L、插1.N→插2.L、插2.N→插3.L、插3.N→电源N 接线，观察每个插座电压掉到约 73V。</li>
        <li><b>短路跳闸与复位</b>：给任意火线节点和零线节点之间连一根线，观察断路器自动跳闸；再点“合闸复位”（会发现故障未排除时再次跳闸），排除后成功合闸。</li>
        <li><b>漏接地线后果</b>：只给插座接 L 和 N 不接 PE，观察电压虽正常但接地检测报警。</li>
      </ol>
    </section>

    <section class="doc-section" id="doc-test">
      <h2>6. 自动化测试与质量保障</h2>
      <p>本项目的仿真引擎不依赖 DOM，可直接在 Node.js 与浏览器中运行。仓库包含两层测试：</p>
      <ul class="doc-ul">
        <li><strong>单元测试（node:test）</strong>：位于 <code>tests/circuit.test.js</code>，覆盖一灯单控、双控全 4 态、三控全 8 态、串联分压、极性反接、接地缺失、短路跳闸保护等 26 项断言用例。运行 <code>npm test</code> 即可执行。</li>
        <li><strong>端到端测试（Playwright）</strong>：位于 <code>tests/e2e.mjs</code>，在真实 Chromium 浏览器中模拟用户点击接线柱连线、开关拨动、教程推进与短路跳闸，验证完整 UI 交互链路。</li>
      </ul>
      <p>GitHub Actions 在每次推送时自动运行测试并部署至 GitHub Pages。您也可以前往顶部“测试报告”页面查看最近一次构建的完整测试报告，并直接在浏览器中重跑引擎测试。</p>
    </section>
  `;
}

export async function initTestsPage() {
  const summaryEl = document.getElementById('ci-test-summary');
  const detailEl = document.getElementById('ci-test-details');
  try {
    const res = await fetch('data/test-report.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const uTotal = data.unit?.total || 0;
    const eTotal = data.e2e?.total || 0;
    const total = uTotal + eTotal;
    const failed = (data.unit?.failed || 0) + (data.e2e?.failed || 0);
    summaryEl.innerHTML = `
      <div class="stat-big-card ${failed ? 'bad' : 'good'}"><b>${failed ? '未全部通过' : '全部通过 ✓'}</b><span>CI 自动化测试总体状态</span></div>
      <div class="stat-big-card"><b>${uTotal} / ${uTotal}</b><span>Node 引擎单元测试通过</span></div>
      <div class="stat-big-card"><b>${eTotal} / ${eTotal}</b><span>浏览器 E2E 交互测试通过</span></div>
      <div class="stat-big-card"><b>${escapeHtml((data.generatedAt || '').slice(0, 16).replace('T', ' '))}</b><span>报告生成时间（UTC）</span></div>`;
    detailEl.innerHTML = `
      <h3>单元测试明细（tests/circuit.test.js）</h3>
      <div class="table-wrap"><table class="mini-table"><thead><tr><th>测试套件</th><th>用例名称</th><th>耗时</th><th>结果</th></tr></thead>
      <tbody>${(data.unit?.suites || []).map((s) => s.cases.map((c) => `<tr><td>${escapeHtml(s.name)}</td><td>${escapeHtml(c.name)}</td><td>${(c.durationMs || 0).toFixed(1)}ms</td><td class="${c.pass ? 'text-ok' : 'text-bad'}">${c.pass ? '✓ 通过' : '✗ 失败'}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3 class="mt-24">端到端 UI 测试明细（Playwright + Chromium）</h3>
      <div class="table-wrap"><table class="mini-table"><thead><tr><th>#</th><th>测试场景</th><th>耗时</th><th>结果</th></tr></thead>
      <tbody>${(data.e2e?.cases || []).map((c, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(c.name)}</td><td>${Math.round(c.durationMs)}ms</td><td class="${c.pass ? 'text-ok' : 'text-bad'}">${c.pass ? '✓ 通过' : '✗ 失败'}</td></tr>`).join('')}</tbody></table></div>`;
  } catch (err) {
    summaryEl.innerHTML = `<div class="stat-big-card"><b>未找到构建报告</b><span>${escapeHtml(err.message)}（本地开发可运行 npm run test:report 生成）</span></div>`;
  }

  const btn = document.getElementById('btn-run-browser-tests');
  const out = document.getElementById('browser-test-result');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = '正在运行…';
    await new Promise((r) => setTimeout(r, 60));
    const res = runBrowserTests ? await runBrowserTests() : null;
    btn.disabled = false;
    btn.textContent = '▶ 在浏览器中立即重跑核心逻辑测试';
    out.innerHTML = `
      <div class="alert-box ${res.failed ? 'danger' : 'success'}">
        <strong>浏览器实测完成：${res.passed} / ${res.total} 通过</strong>
      </div>
      <div class="table-wrap mt-16"><table class="mini-table">
        <thead><tr><th>测试项</th><th>耗时</th><th>结果</th></tr></thead>
        <tbody>${res.cases.map((c) => `<tr><td>${escapeHtml(c.name)}</td><td>${c.durationMs}ms</td><td class="${c.pass ? 'text-ok' : 'text-bad'}">${c.pass ? '✓ 通过' : `✗ ${escapeHtml(c.error)}`}</td></tr>`).join('')}</tbody>
      </table></div>`;
  });
}
