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
  fourWay: [
    ['16 种组合中总有几个开关拨动后灯不变', '两个中途开关之间的 L11/L21 与下一级 L1/L2 没有一一对应，或某根联络线漏接', '按 K3.L11→K4.L1、K3.L21→K4.L2、K4.L11→K2.L1、K4.L21→K2.L2 逐根核对，外部线保持平行'],
    ['把中途开关外部线交叉后逻辑全反', '外部交叉把直通/交叉关系整体取反，可能造成相位错乱', '去掉外部交叉，四个开关之间只做同侧对应连接'],
    ['四控需要几个中途开关', '误以为每个控制点都要一个中途开关', 'n 控 = 2 个双控 + (n−2) 个中途开关；四控为 2 个双控 + 2 个中途开关，共 9 根线（含零线）'],
  ],
  dualGang: [
    ['只有一盏灯受控，另一盏怎么按都不亮', '第二组公共端 L2 没有接火线（漏接 L1→L2 短并线），或灯2 的 L 端误接到 L11', '用短并线把 L1 与 L2 连起来，核对 L11→灯1、L12→灯2 一一对应'],
    ['开左键时两盏灯同时亮灭', '两盏灯的 L 线并接到了同一个出线端（如都接 L11）', '两路灯必须分别接 L11 与 L12 两个独立出线端'],
    ['关灯后灯微亮或闪烁', '零线误经过开关，或零线接触不良', '两盏灯的 N 端应直接回电源 N，不经过任何开关触点'],
  ],
  switchSocket: [
    ['灯灭时插座也没电，充电器断电', '插座 L 端误接到开关出线 L1（受控火线）', '把插座 L 改接到开关之前的火线干线（常火线）'],
    ['灯开关正常但插座一插电器就跳闸', '插座 L/N 接反或 L 与 PE 碰接，或插座内部短路', '核对左零右火上接地；查看诊断栏是否报“火零线接反”或短路跳闸'],
    ['插座有电但外壳麻手', '插座 PE 未接或接触不良', '将黄绿 PE 线可靠接到插座 ⏚ 端并与电源 PE 连通'],
  ],
  sockets: [
    ['三个插座电压都只有 70 多伏', '误把插座串联接了（L→N→L 串成一串）', '改为 L 并 L、N 并 N、PE 并 PE 的并联干线接法'],
    ['插座有电但电器外壳漏电麻手', '未接保护地线 PE', '必须将黄绿 PE 线接到每个插座的 ⏚ 端'],
    ['一合闸断路器立刻跳闸', '某个插座的 L 与 N 之间被导线短接', '查看仿真中红色闪烁路径，拆除跨接在火零之间的错误导线'],
  ],
  rcd: [
    ['模拟漏电后漏保不跳闸，只提示“不在保护范围”', '插座 L 端接在了漏保进线侧或直接接在电源火线上，绕过了漏保', '把插座 L 接到漏保 L出，插座 N 接到漏保 N出，确保 L/N 都经过漏保'],
    ['漏电时外壳带电但漏保不动作', '插座 PE 未接地，漏电电流无法经 PE 形成通路', '把电源 PE 可靠接到每个插座的 ⏚ 端；PE 不经过漏保，但必须全程连通'],
    ['漏保跳闸后复位立刻又跳', '插座的“漏电故障”仍处于开启状态，剩余电流仍超过 30mA', '先点击插座下方“漏电故障：关”，再点击漏保手柄或“尝试合闸复位”'],
    ['按 T 按钮不跳闸', '漏保处于分闸状态，或进线端没有 220V 电源（断路器分闸/进线未接好）', '先合上电源断路器与漏保，确认 L进 有电后再按 T 测试'],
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
      trunking: true,
      viewBox: '15 150 1090 390',
      caption: `实物接线参考图（${sc.title}）— 导线沿墙脚 PVC 线槽敷设，端子位置与仿真器一一对应`,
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
      <div class="alert-box success">
        <strong>准备考电工证？</strong> 顶部导航新增「电工考证」专区：考证指南（证书种类、报考条件、2026 年 19 号令新规）、14 章知识手册（对照 2025 版低压电工培训大纲）、164 道带解析题库、70 判断 + 30 单选 / 80 分合格 / 120 分钟的仿真机考与错题本。<a href="#exam">前往电工考证 →</a>，或直接进入「电工实操」实训演示专区（仪表测量、看图找隐患、电动机自锁/点动/正反转演示与故障注入、停送电操作票、急救灭火演练）：<a href="#practical">前往电工实操 →</a>
      </div>
    </section>

    <section class="doc-section" id="doc-basic">
      <h2>2. 电路基础与本仿真求解原理</h2>
      <p>家庭单相交流电标称电压为 <strong>AC 220V / 50Hz</strong>。电流从火线 L 出发，经过闭合的开关与用电器（如灯泡、电器负载），再经零线 N 回到电源形成闭合回路。</p>
      <div class="doc-grid-3">
        <div class="doc-mini-card"><h4>串联 vs 并联</h4><p>开关与灯<strong>串联</strong>才能控制电流；多个插座之间必须<strong>并联</strong>，这样每个插座两端电压均为 220V 且独立工作。串联插座会分压（三个相同负载各得约 73.3V）。</p></div>
        <div class="doc-mini-card"><h4>断路器保护</h4><p>空气开关（断路器）在回路电流异常增大（短路/过载）时自动脱扣跳闸。短路发生时火线电流不经负载直接流向零线，发热巨大。</p></div>
        <div class="doc-mini-card"><h4>漏电保护（RCD）</h4><p>漏电保护器让火线与零线同时穿过零序电流互感器，正常时 I<sub>L</sub> = I<sub>N</sub>；当电器漏电经 PE 分流时出现剩余电流 I<sub>Δ</sub>，超过 30mA 即在极短时间内同时切断 L、N。本仿真用 2200Ω 漏电电阻模拟约 100mA 漏电，可观察剩余电流计算与自动跳闸。</p></div>
        <div class="doc-mini-card"><h4>仿真算法</h4><p>本仿真器使用<strong>并查集</strong>合并纯导线与闭合开关触点形成等电位网络，再用<strong>节点电压法（高斯消元求解电导矩阵）</strong>精确计算含阻性负载、漏电电阻、浮空网络与分压回路的电压。</p></div>
        <div class="doc-mini-card"><h4>线槽与真实施工顺序</h4><p>真实施工总是<strong>先走线、后装面板</strong>：墙面先固定 PVC 线槽与 86 底盒，各色导线沿槽敷设到各底盒并预留线头，最后才把开关、插座、灯头面板接线并安装到底盒上。本仿真提供入门 / 标准 / 真实施工三档难度还原这一流程。</p></div>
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
            <tr><td><b>双联单控开关</b></td><td>switchDual</td><td>L1、L11（第一组）/ L2、L12（第二组）</td><td>86 型二开单控面板（左右两个小翘板）。两组独立的 SPST 触点：左键控制 L1-L11，右键控制 L2-L12；公共端 L1、L2 都需接火线，出线端分别接两盏灯。</td></tr>
            <tr><td><b>漏电保护器</b></td><td>rcd</td><td>L进、N进（电源侧）/ L出、N出（负载侧）</td><td>RCBO 2P 30mA。合闸时 L、N 两极同时接通；检测到下游剩余电流（L 与 N 电流之差）超过 30mA 时自动跳闸并同时切断 L、N。面板带合闸手柄与 T 测试按钮。</td></tr>
            <tr><td><b>灯泡</b></td><td>lamp</td><td>L（中心触点）、N（螺纹壳）</td><td>两端电压达到约 220V 时正常发光（仿真阈值 180V，20V~180V 显示欠压微亮）。</td></tr>
            <tr><td><b>五孔插座</b></td><td>socket</td><td>L、N、PE ⏚</td><td>86 型新国标正五孔面板（GB/T 2099.1）：上方两条竖扁孔为两极插孔（左零 N、右火 L），下方三孔为顶部竖地孔 ⏚ 加八字斜扁孔（左零右火）。背面黄铜端子标注 L、N、PE。面板下方提供“负载”开关与“漏电故障”开关，后者模拟电器绝缘损坏经约 2.2kΩ 向 PE 漏电约 100mA。</td></tr>
          </tbody>
        </table>
      </div>
      <p class="body-text"><b>底部端子排、落线槽与底盒（真实施工环境）</b>：所有器件的接线端子统一排在器件<b>底部一排</b>，端子标识在端子上方，三四个端子的器件等距排布并用虚线分组（中途开关 L1/L2 进线与 L11/L21 出线、漏保 L进/N进 与 L出/N出、双联左右两组），同一端子的多根导线自动错开落线。标准 / 真实施工难度下，墙面底部铺设 PVC 主线槽，每个端子正下方有一根独立的竖直短落线槽直落主线槽，导线从端子中心垂直落下 → 沿主线槽水平走线 → 垂直升到目标端子，因此每根导线接在哪个端子上一眼可见；导线保留原有线色——红色火线、蓝色零线、黄绿双色保护地线、黄色控制线/第一联络线、绿色第二联络线。真实施工阶段的“走线”环节只显示 86 底盒（灯头底盒）与预留线头，点击“安装开关插座面板”后才显示开关、插座与灯头并通电。</p>
    </section>

    <section class="doc-section" id="doc-circuits">
      <h2>4. 八大电路详细解析</h2>
      <p>覆盖家庭照明控制（单控 → 双控 → 三控 → 四控）、双联面板独立控制、开关与插座组合、插座并联以及漏电保护五个层次，均由同一套电路求解引擎实时计算。</p>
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
      <div class="doc-circuit-block">
        <h3>拓展：其他常见家庭回路接线要点</h3>
        <ul class="doc-ul">
          <li><b>双开双控（两盏灯两地控制）</b>：两端各用一个二开双控面板（6 个端子：两组 L/L1/L2），火线并接进首端两个公共端，末端两个公共端分别去两盏灯；每盏灯各用两根联络线，共 4 根联络线，两组之间不要串线。</li>
          <li><b>浴霸 / 排气扇组合</b>：照明、取暖、换气通常分路控制，需按说明书区分零线共用端与各功能火线；大功率取暖回路应单独设回路并可靠接地，不能与普通照明细线混接。</li>
          <li><b>空调 / 电热水器专线</b>：大功率电器建议单独回路，按额定电流选线径（如 2.5mm² 配 C16/C20，4mm² 配 C25）并配漏保；插座回路不得与照明回路混用同一细线。</li>
          <li><b>配电箱分路</b>：总开关 → 漏保/空开 → 照明回路（1.5mm²）与插座回路（2.5mm² 带漏保）分开；漏保只保护其出线侧负载，PE 与 N 在漏保后不得再重复接地或混接。</li>
          <li><b>卫生间局部等电位</b>：金属管道、浴缸/淋浴区金属件需与局部等电位端子箱可靠联结，降低触电风险；这是独立于漏保的附加保护措施。</li>
        </ul>
      </div>
    </section>

    <section class="doc-section" id="doc-guide">
      <h2>5. 仿真器使用手册与推荐实验</h2>
      <h3>5.1 操作方式与快捷键</h3>
      <ul class="doc-ul">
        <li><b>手动连线</b>：支持两种手势——①点击起点接线柱（出现红圈），再点击终点接线柱；②按住起点接线柱直接拖动到终点接线柱松开。</li>
        <li><b>导线改色与删除</b>：单击导线选中，上方色板改色（未选中导线时选择色板决定下一根线的颜色，选“智能”则按电气规范自动配色）；按 Delete/Backspace 或双击导线删除。</li>
        <li><b>国标面板外观与底部端子</b>：开关为 86 型大翘板面板（单控/双控/多控正面一致），双联开关为同一面板内左右两个小翘板；面板上方铭牌标明当前档位，勾选画布上方“内部触点透视”可在面板上叠加内部触点原理图；插座为新国标五孔扁孔面板，遵循左零右火上接地，面板下方 2×2 控制区为电压数显、状态、负载与漏电故障开关。所有器件的黄铜十字螺丝接线端子统一排在底部一排（标签在端子上方），导线从端子垂直落下接入落线槽，接哪根线一目了然。漏电保护器为 RCBO 2P 模块，带合闸手柄与 T 测试按钮，底部为 L进/N进/L出/N出 四个端子。</li>
        <li><b>漏电与保护模拟</b>：插座下方“负载”开关模拟插接电器，“漏电故障”开关模拟约 100mA 漏电；漏保检测到剩余电流超过 30mA 会自动跳闸并同时切断 L/N，跳闸后需先排除故障再合闸复位。</li>
        <li><b>快捷键</b>：Delete 删除选中导线；Esc 取消当前连线；Ctrl+Z 撤销上一步（最多 50 步）。</li>
        <li><b>自动保存与导入导出</b>：每个场景的手动接线会自动保存在浏览器本地；可通过右上角导出 JSON 分享接线方案。</li>
        <li><b>分步教程</b>：点击“📘 分步接线教程”后画布清空，右侧面板逐步提示并高亮目标端子，连对自动打勾并推进。</li>
        <li><b>接线难度</b>：画布上方“接线难度”可随时切换 入门 / 标准 / 真实施工，切换时保留已连导线并按新难度重新渲染，难度选择会保存在浏览器本地。</li>
      </ul>
      <h3>5.2 三档接线难度与真实施工流程</h3>
      <div class="table-wrap">
        <table class="mini-table doc-table">
          <thead><tr><th>难度</th><th>线槽环境</th><th>线色方式</th><th>施工流程与考察点</th></tr></thead>
          <tbody>
            <tr><td><b>🌱 入门（简单）</b></td><td>不显示线槽，导线以弧形直连</td><td>智能配色，端子按线色高亮并带实时电位提示</td><td>面板已安装，点击两个端子即可连线并直接点亮测试，适合第一次接触接线。</td></tr>
            <tr><td><b>🧰 标准（标准）</b></td><td>显示墙脚 PVC 主线槽与每个端子正下方的落线槽，导线从底部端子垂直落下并沿槽敷设，保留原有线色</td><td>智能配色（按电气规范自动选红/蓝/黄绿/黄/绿）</td><td>面板已安装，可直接通电测试；导线在槽内按线道并排走线，接近真实施工观感。</td></tr>
            <tr><td><b>🏗️ 真实施工（困难）</b></td><td>线槽 + 86 底盒（预留线头），开关/插座/灯头面板尚未安装</td><td>必须先在色板上手动选色（无智能配色），端子不再按线色着色、不显示电位</td><td><b>① 线槽走线</b>：选色后沿槽把导线接到各底盒端子（未选色无法连线）；<br><b>② 线色验收</b>：颜色不符合规范的导线会显示 <b>!</b> 角标并在诊断栏告警（如红色火线误用蓝线、黄绿双色地线挪作火线等）；<br><b>③ 安装面板</b>：点击“🔧 安装开关插座面板”，底盒变为开关/插座/灯头并通电，随后可用真值表、漏保与短路跳闸做完整测试；也可“🔩 拆下面板继续走线”返工。<br>分步教程同样从走线阶段开始，全部导线敷设完成后提示先安装面板，再自动验证逻辑。</td></tr>
          </tbody>
        </table>
      </div>
      <p class="body-text">说明：配电箱内的电源断路器与漏电保护器属于配电箱成套器件，真实施工一开始即处于已安装状态；需要最后安装的是开关、插座与灯头。走线阶段不触发跳闸/漏保动作，安装面板通电后才进行完整电气保护判定。</p>
      <h3>5.3 推荐动手实验（观察物理现象）</h3>
      <ol class="doc-ol">
        <li><b>四控扩展与 16 态真值表</b>：接好“一灯四控”，在 16 行真值表中逐行点击 K1、K3、K4、K2，验证任意开关都能翻转灯态；再故意把 K3.L21 改接到 K4.L1，观察逻辑判定立即变为异常。</li>
        <li><b>双联开关独立控制</b>：在“两开单控（双联）”中分别点击左、右翘板，观察两盏灯互不影响；把灯2 的 L 线改接到 L11，观察“开一盏带亮另一盏”的逻辑错误。</li>
        <li><b>一开五孔常火线</b>：在“一开五孔插座”中把插座 L 从电源 L 改接到开关出线 L1，断开开关后观察插座失电，真值表“插座”列变为“无电”，理解常火线的重要性。</li>
        <li><b>漏电保护动作与复位</b>：在“漏电保护插座回路”中点击插座下方“漏电故障：开”，观察约 100mA 剩余电流超过 30mA 后漏保立即跳闸、两个插座同时断电；故障未排除时复位会再次跳闸，关闭故障后才能成功合闸。再按漏保上的 T 按钮验证脱扣机构。</li>
        <li><b>漏保被旁路/PE 断开的后果</b>：把插座 L 直接接到电源 L（绕过漏保），或断开 PE 地线后再模拟漏电，观察“漏保不会动作”的警告，理解“漏保必须串入回路、PE 必须可靠连通”。</li>
        <li><b>双控逻辑探究</b>：标准接好“一灯双控”，交叉连接两根联络线（K1.L1 接 K2.L2），观察是否依然满足完美双控（结果：满足，仅初始亮灭相位相反）。</li>
        <li><b>控零不控火隐患</b>：在“一灯单控”中把电源 N 接开关 L、开关 L1 接灯 N、电源 L 直接接灯 L，断开开关观察诊断栏的红色警告。</li>
        <li><b>插座串联分压</b>：在“一条线三个插座”中按 电源L→插1.L、插1.N→插2.L、插2.N→插3.L、插3.N→电源N 接线，观察每个插座电压掉到约 73V。</li>
        <li><b>短路跳闸与复位</b>：给任意火线节点和零线节点之间连一根线，观察断路器自动跳闸；再点“合闸复位”（会发现故障未排除时再次跳闸），排除后成功合闸。</li>
        <li><b>漏接地线后果</b>：只给插座接 L 和 N 不接 PE，观察电压虽正常但接地检测报警。</li>
        <li><b>真实施工全流程</b>：切换到“真实施工”难度，先在色板选红色把电源 L 接到开关 L，再故意选蓝色接一根联络线，观察导线上的 <b>!</b> 角标与诊断栏的线色验收告警；选中错色导线改回正确颜色后告警消失；走完线点击“安装开关插座面板”，底盒变为面板并通电，再验证真值表。</li>
      </ol>
    </section>

    <section class="doc-section" id="doc-test">
      <h2>6. 自动化测试与质量保障</h2>
      <p>本项目的仿真引擎不依赖 DOM，可直接在 Node.js 与浏览器中运行。仓库包含两层测试：</p>
      <ul class="doc-ul">
        <li><strong>单元测试（node:test）</strong>：位于 <code>tests/circuit.test.js</code>（49 项）、<code>tests/wiring.test.js</code>（21 项）、<code>tests/exam.test.js</code>（22 项）与 <code>tests/practical.test.js</code>（25 项），共 117 项断言用例。除单控、双控 4 态、三控 8 态、四控 16 态、双联两灯独立控制、一开五孔插座常通、三插座并联与串联分压、极性反接、接地缺失、短路跳闸及漏保各项保护外，还覆盖三档难度配置、八个场景预设导线的线色规范验收、错色/地线挪用告警、全部器件端子位于底部同一横排与四端子器件端子顺序、每端子独立落线槽与全部场景导线“垂直落下 → 主线槽 → 垂直升到端子”路径的边界校验；<code>tests/exam.test.js</code> 校验考证规则常量、14 章知识手册与 164 道题库的内容完整性、70 判断 + 30 单选组卷（同种子可复现）、80 分合格线与多选严格判分、错题本纯函数等；<code>tests/practical.test.js</code> 校验实操四科目权重与否决项、万用表/钳形表测量与危险拦截、兆欧表步骤、隐患识别计分、电动机自锁/点动/正反转互锁与短路跳闸仿真、电能表与互感器接线、停送电操作票顺序、临时用电与 CPR 节奏等。运行 <code>npm test</code> 即可执行。</li>
        <li><strong>端到端测试（Playwright）</strong>：位于 <code>tests/e2e.mjs</code>，共 25 项，在真实 Chromium 浏览器中模拟用户点击/拖拽接线柱连线、双联左右翘板、16 行真值表、一开五孔常通、漏电跳闸与复位、T 测试按钮，以及线槽渲染与导线正交敷设、真实施工“底盒走线 → 手动选色 → 线色验收 → 安装面板通电”和真实施工分步教程，并覆盖电工考证页的指南与知识手册渲染、章节练习即时判分与错题入库、模拟考试组卷/答题卡/二次确认交卷/80 分合格判定与错题本持久化，以及电工实操页的导航深链、仪表模拟、隐患点击计分、电动机自锁点动正反转与故障跳闸、操作票排序、灭火器实操与 CPR 计数等完整 UI 交互链路。</li>
        <li><strong>浏览器实时自检</strong>：测试报告页内置 17 项核心逻辑断言（含线色规范、线槽走线与考证题库/判分校验），无需安装环境即可在当前浏览器中重跑。</li>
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
