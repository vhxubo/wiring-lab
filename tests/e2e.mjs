import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createStaticServer } from '../scripts/serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function findBrowser() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    'C:/Users/92512/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe',
    'C:/Users/92512/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // 其他系统回退：playwright 默认查找逻辑
  return undefined;
}

export async function runE2E({ headless = true, artifactsDir = null } = {}) {
  const srv = await createStaticServer(0); // 端口 0 = 随机可用端口
  const addr = srv.address();
  const baseURL = `http://127.0.0.1:${addr.port}`;
  const executablePath = findBrowser();

  const browser = await chromium.launch({
    headless,
    ...(executablePath ? { executablePath } : {}),
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  await context.clearCookies();
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  const cases = [];
  const record = async (name, fn) => {
    const t0 = Date.now();
    try {
      await fn();
      cases.push({ name, pass: true, durationMs: Date.now() - t0 });
    } catch (e) {
      cases.push({ name, pass: false, durationMs: Date.now() - t0, error: String(e.message || e).slice(0, 400) });
    }
  };

  // 为每个测试用例隔离 localStorage（首次访问前清空）
  await page.goto(`${baseURL}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());

  const clickTerm = async (termId) => {
    const el = page.locator(`#canvas-host .terminal[data-term="${termId}"] .terminal-hit`).first();
    await el.click({ force: true });
  };

  const dragTerm = async (a, b) => {
    const boxA = await page.locator(`#canvas-host .terminal[data-term="${a}"] .terminal-hit`).first().boundingBox();
    const boxB = await page.locator(`#canvas-host .terminal[data-term="${b}"] .terminal-hit`).first().boundingBox();
    const ax = boxA.x + boxA.width / 2;
    const ay = boxA.y + boxA.height / 2;
    const bx = boxB.x + boxB.width / 2;
    const by = boxB.y + boxB.height / 2;
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    await page.mouse.move((ax + bx) / 2, (ay + by) / 2 + 30, { steps: 8 });
    await page.mouse.move(bx, by, { steps: 8 });
    await page.mouse.up();
  };

  await record('首页加载并展示 8 个电路场景卡片与实时预览图', async () => {
    await page.goto(`${baseURL}/#home`, { waitUntil: 'networkidle' });
    if ((await page.locator('.home-card').count()) !== 8) throw new Error('首页卡片数量不为 8');
    if ((await page.locator('#home-hero-preview svg').count()) !== 1) throw new Error('缺少首页预览 SVG');
  });

  await record('一灯单控：点击接线柱手动连线并拨动开关控制灯泡', async () => {
    await page.goto(`${baseURL}/#sim`, { waitUntil: 'networkidle' });
    await page.click('.sc-tab[data-scenario="single"]');
    await page.click('#btn-reset');
    await clickTerm('power:L');
    await clickTerm('s1:L');
    await clickTerm('s1:L1');
    await clickTerm('lamp:L');
    await clickTerm('power:N');
    await clickTerm('lamp:N');
    await page.waitForSelector('#lamp-status');
    const stateBefore = await page.locator('#lamp-status').textContent();
    // 切换开关 4 次，每次文本都应翻转
    let prev = stateBefore;
    for (let i = 0; i < 4; i++) {
      await page.locator('#canvas-host [data-action="toggle"][data-comp="s1"]').click({ force: true });
      await page.waitForTimeout(60);
      const now = await page.locator('#lamp-status').textContent();
      if (now === prev) throw new Error('点击开关后灯泡状态未变化');
      prev = now;
    }
    // 校验接线逻辑判定徽标
    const verdict = await page.locator('#logic-verdict').textContent();
    if (!verdict.includes('接线逻辑正确')) throw new Error(`真值表判定异常: ${verdict}`);
  });

  await record('一灯双控：拖拽连线方式完成 5 根导线并验证 4 态真值表', async () => {
    await page.click('.sc-tab[data-scenario="double"]');
    await page.click('#btn-reset');
    await dragTerm('power:L', 'k1:L');
    await dragTerm('k1:L1', 'k2:L1');
    await dragTerm('k1:L2', 'k2:L2');
    await dragTerm('k2:L', 'lamp:L');
    await dragTerm('power:N', 'lamp:N');
    const rows = await page.locator('#truth-body tr').count();
    if (rows !== 4) throw new Error(`真值表行数应为 4，实际 ${rows}`);
    const verdict = await page.locator('#logic-verdict').textContent();
    if (!verdict.includes('接线逻辑正确')) throw new Error(`拖拽接线后逻辑异常: ${verdict}`);
    if (artifactsDir) {
      fs.mkdirSync(artifactsDir, { recursive: true });
      await page.screenshot({ path: path.join(artifactsDir, 'double-switch.png'), fullPage: false });
    }
  });

  await record('一灯三控：8 态真值表高亮当前行且中途开关可翻转灯态', async () => {
    await page.click('.sc-tab[data-scenario="triple"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    if ((await page.locator('#truth-body tr').count()) !== 8) throw new Error('三控真值表不是 8 行');
    const lampBefore = await page.evaluate(() => window.__wiringLab.simulator.result.lamps.lamp.lit);
    await page.locator('#canvas-host [data-action="toggle"][data-comp="k3"]').click({ force: true });
    const lampAfter = await page.evaluate(() => window.__wiringLab.simulator.result.lamps.lamp.lit);
    if (lampBefore === lampAfter) throw new Error('点击中途开关 K3 后灯状态未翻转');
  });

  await record('一灯四控：16 态真值表与中途开关联动翻转灯态', async () => {
    await page.click('.sc-tab[data-scenario="fourWay"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    if ((await page.locator('#truth-body tr').count()) !== 16) throw new Error('四控真值表不是 16 行');
    const verdict = await page.locator('#logic-verdict').textContent();
    if (!verdict.includes('四控逻辑正确')) throw new Error(`四控逻辑判定异常: ${verdict}`);
    const lampBefore = await page.evaluate(() => window.__wiringLab.simulator.result.lamps.lamp.lit);
    await page.locator('#canvas-host [data-action="toggle"][data-comp="k4"]').click({ force: true });
    const lampAfter = await page.evaluate(() => window.__wiringLab.simulator.result.lamps.lamp.lit);
    if (lampBefore === lampAfter) throw new Error('点击第二个中途开关 K4 后灯状态未翻转');
  });

  await record('两开单控（双联）：左右翘板分别独立控制两盏灯', async () => {
    await page.click('.sc-tab[data-scenario="dualGang"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    if ((await page.locator('#truth-body tr').count()) !== 4) throw new Error('双联真值表不是 4 行');
    const verdict = await page.locator('#logic-verdict').textContent();
    if (!verdict.includes('双联逻辑正确')) throw new Error(`双联逻辑判定异常: ${verdict}`);
    const readLamps = () => page.evaluate(() => {
      const r = window.__wiringLab.simulator.result.lamps;
      return { l1: r.lamp1.lit, l2: r.lamp2.lit };
    });
    const before = await readLamps();
    if (!before.l1 || !before.l2) throw new Error('双联标准接线初始应两灯全亮');
    await page.locator('#canvas-host [data-action="toggle"][data-comp="s1"][data-gang="0"]').click({ force: true });
    const afterLeft = await readLamps();
    if (afterLeft.l1 !== false || afterLeft.l2 !== true) throw new Error(`左键应只关闭灯1: ${JSON.stringify(afterLeft)}`);
    await page.locator('#canvas-host [data-action="toggle"][data-comp="s1"][data-gang="1"]').click({ force: true });
    const afterRight = await readLamps();
    if (afterRight.l1 !== false || afterRight.l2 !== false) throw new Error(`右键应只关闭灯2: ${JSON.stringify(afterRight)}`);
  });

  await record('分步接线教程：目标端子高亮、手动连线自动打勾并推进步骤', async () => {
    await page.click('.sc-tab[data-scenario="double"]');
    await page.click('#btn-tutorial');
    await page.waitForSelector('#tutorial-step-info');
    if ((await page.locator('.tutorial-pulse').count()) !== 2) throw new Error('当前步骤应有 2 个脉冲提示端子');
    // 手动完成第 1 步：电源 L → K1 L
    await clickTerm('power:L');
    await clickTerm('k1:L');
    await page.waitForTimeout(80);
    const txt = await page.locator('.tutorial-progress').textContent();
    if (!txt.includes('1 / 5')) throw new Error(`教程进度未更新: ${txt}`);
    await page.click('#btn-hint-wire'); // 完成第 2 步
    await page.waitForTimeout(80);
    const txt2 = await page.locator('.tutorial-progress').textContent();
    if (!txt2.includes('2 / 5')) throw new Error(`教程第二步未完成: ${txt2}`);
    await page.click('#btn-exit-tutorial');
  });

  await record('一开五孔插座：开关控灯且插座保持常通 220V', async () => {
    await page.click('.sc-tab[data-scenario="switchSocket"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    const verdict = await page.locator('#logic-verdict').textContent();
    if (!verdict.includes('插座常通')) throw new Error(`一开五孔逻辑判定异常: ${verdict}`);
    await page.locator('#canvas-host [data-action="toggle"][data-comp="s1"]').click({ force: true });
    await page.waitForTimeout(60);
    const state = await page.evaluate(() => {
      const r = window.__wiringLab.simulator.result;
      return { lamp: r.lamps.lamp.lit, socket: r.sockets.c1.powered, voltage: Math.round(r.sockets.c1.voltage) };
    });
    if (state.lamp !== false) throw new Error('关闭开关后灯应熄灭');
    if (state.socket !== true || state.voltage !== 220) throw new Error(`灯灭时插座应保持 220V: ${JSON.stringify(state)}`);
  });

  await record('一条线三个插座：并联检测、短接自动跳闸、Delete 删线并合闸复位', async () => {
    await page.click('.sc-tab[data-scenario="sockets"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    if ((await page.locator('.socket-verify-card.good').count()) !== 3) throw new Error('初始应有 3 个正常插座');
    // 在插座 2 上短接 L 与 N
    await clickTerm('c2:L');
    await clickTerm('c2:N');
    await page.waitForSelector('#btn-reset-breaker');
    if ((await page.locator('.socket-verify-card.good').count()) !== 0) throw new Error('短路跳闸后插座不应正常供电');

    // 此时新添加的短路线处于选中状态，按 Delete 删除后手动合闸复位
    await page.keyboard.press('Delete');
    await page.click('#btn-reset-breaker');
    await page.waitForTimeout(80);
    if ((await page.locator('.socket-verify-card.good').count()) !== 3) throw new Error('排除短路后合闸未恢复 3 个插座');
  });

  await record('三个插座串联误接时电压分压约为 73V 并在界面告警', async () => {
    await page.click('#btn-clear-wires');
    await clickTerm('power:L'); await clickTerm('c1:L');
    await clickTerm('c1:N'); await clickTerm('c2:L');
    await clickTerm('c2:N'); await clickTerm('c3:L');
    await clickTerm('c3:N'); await clickTerm('power:N');
    const v1 = await page.locator('.socket-verify-card').first().locator('.big-v').textContent();
    if (!v1.includes('73') && !v1.includes('74')) throw new Error(`串联分压显示异常: ${v1}`);
    if (artifactsDir) {
      fs.mkdirSync(artifactsDir, { recursive: true });
      await page.screenshot({ path: path.join(artifactsDir, 'socket-series.png'), fullPage: false });
    }
  });

  await record('漏电保护插座回路：漏电跳闸、带故障复位失败、清除故障后复位与 T 测试', async () => {
    await page.click('.sc-tab[data-scenario="rcd"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    if ((await page.locator('.socket-verify-card.good').count()) !== 2) throw new Error('初始应有 2 个正常插座');
    // 模拟插座1 漏电 → 约 100mA 剩余电流使 30mA 漏保跳闸
    await page.locator('#canvas-host [data-action="leak"][data-comp="c1"]').click({ force: true });
    await page.waitForSelector('[data-rcd-alert="rcd"]');
    if ((await page.locator('.socket-verify-card.good').count()) !== 0) throw new Error('漏保跳闸后插座不应正常供电');
    const rcdState = await page.evaluate(() => window.__wiringLab.simulator.result.rcds.rcd);
    if (!rcdState.tripped || rcdState.tripCurrentMA < 90) throw new Error(`漏保跳闸状态异常: ${JSON.stringify(rcdState)}`);

    // 漏电故障未排除时复位 → 再次跳闸
    await page.click('#btn-reset-rcd');
    await page.waitForTimeout(80);
    if ((await page.locator('[data-rcd-alert="rcd"]').count()) !== 1) throw new Error('漏电故障未排除时复位应再次跳闸');

    // 清除漏电故障并复位 → 恢复 2 个正常插座
    await page.click('#btn-clear-leak');
    await page.waitForTimeout(80);
    if ((await page.locator('.socket-verify-card.good').count()) !== 2) throw new Error('清除故障后未恢复 2 个正常插座');
    if ((await page.locator('[data-rcd-alert="rcd"]').count()) !== 0) throw new Error('复位成功后仍显示跳闸告警');

    // T 测试按钮：模拟 30mA 剩余电流，应正常脱扣
    await page.locator('#canvas-host [data-action="rcd-test"][data-comp="rcd"]').click({ force: true });
    await page.waitForSelector('[data-rcd-alert="rcd"]');
    await page.click('#btn-reset-rcd');
    await page.waitForTimeout(80);
    if ((await page.locator('.socket-verify-card.good').count()) !== 2) throw new Error('T 测试后复位未恢复供电');
  });

  await record('标准难度：墙面线槽环境渲染，导线沿线槽正交敷设并保留原有线色', async () => {
    await page.click('#difficulty-bar [data-difficulty="normal"]');
    await page.click('.sc-tab[data-scenario="single"]');
    await page.click('#btn-reset');
    await page.click('#btn-auto-wire');
    if ((await page.locator('#canvas-host .layer-trunk .trunk-main').count()) !== 1) throw new Error('缺少主线槽渲染');
    if ((await page.locator('#canvas-host .trunk-branches rect').count()) < 3) throw new Error('缺少分支线槽渲染');
    const wires = await page.evaluate(() => [...document.querySelectorAll('#canvas-host .wire-line')].map((el) => ({ d: el.getAttribute('d'), stroke: el.getAttribute('stroke') })));
    if (wires.length !== 3) throw new Error(`单控应渲染 3 根导线，实际 ${wires.length}`);
    if (!wires.every((w) => w.d.includes('Q') && !w.d.includes('C'))) throw new Error('导线未沿线槽正交敷设');
    const strokes = wires.map((w) => w.stroke).sort().join(',');
    const expected = ['#1e88e5', '#e53935', '#fdd835'].sort().join(',');
    if (strokes !== expected) throw new Error(`导线原有线色异常: ${strokes}`);
  });

  await record('真实施工难度：底盒走线、手动选色、线色验收、安装面板后通电测试', async () => {
    await page.click('#difficulty-bar [data-difficulty="real"]');
    await page.click('.sc-tab[data-scenario="double"]');
    await page.click('#btn-reset');
    if ((await page.locator('#canvas-host .rough-box').count()) !== 3) throw new Error('真实施工走线阶段应显示 3 个底盒（K1/K2/灯头），配电箱保持安装');
    if (!(await page.locator('#phase-chip').textContent()).includes('走线阶段')) throw new Error('缺少走线阶段状态提示');
    if (!(await page.locator('#btn-install-panels').isVisible())) throw new Error('缺少安装面板按钮');
    // 未选线色时连线应被拦截
    await clickTerm('power:L');
    await clickTerm('k1:L');
    if ((await page.evaluate(() => window.__wiringLab.simulator.wires.length)) !== 0) throw new Error('未选线色不应成功连线');
    // 选红色火线连接第一根
    await page.click('#wire-color-bar [data-family="red"]');
    await clickTerm('power:L');
    await clickTerm('k1:L');
    // 故意用蓝色连联络线 → 应出现线色告警角标与诊断
    await page.click('#wire-color-bar [data-family="blue"]');
    await clickTerm('k1:L1');
    await clickTerm('k2:L1');
    await page.waitForTimeout(60);
    if ((await page.locator('#canvas-host .wire-color-badge').count()) !== 1) throw new Error('错色导线未显示告警角标');
    if (!(await page.locator('#color-check-chip').textContent()).includes('线色不符')) throw new Error('状态条未提示线色不符');
    // 安装面板 → 底盒变为面板并通电
    await page.click('#btn-install-panels');
    await page.waitForTimeout(80);
    if ((await page.locator('#canvas-host .rough-box').count()) !== 0) throw new Error('安装面板后仍显示底盒');
    if ((await page.locator('#canvas-host .layer-bodies [data-action="toggle"]').count()) < 2) throw new Error('安装面板后开关面板不可操作');
    // 拆下面板回到走线阶段
    await page.click('#btn-install-panels');
    await page.waitForTimeout(60);
    if ((await page.locator('#canvas-host .rough-box').count()) !== 3) throw new Error('拆下面板后未恢复底盒显示');
    // 一键标准走线 + 安装面板 → 逻辑验证通过且灯亮
    await page.click('#btn-auto-wire');
    await page.click('#btn-install-panels');
    await page.waitForTimeout(80);
    if (!(await page.locator('#logic-verdict').textContent()).includes('接线逻辑正确')) throw new Error('真实施工标准走线安装后逻辑判定异常');
    const lit = await page.evaluate(() => window.__wiringLab.simulator.result.lamps.lamp.lit);
    if (!lit) throw new Error('安装面板通电后灯泡应点亮');
    if ((await page.locator('#color-check-chip').count()) !== 0) throw new Error('标准走线不应存在线色告警');
  });

  await record('真实施工分步教程：走线完成后先安装面板，再自动验证逻辑', async () => {
    await page.click('.sc-tab[data-scenario="double"]');
    await page.click('#btn-tutorial');
    await page.waitForSelector('#tutorial-step-info');
    for (let i = 0; i < 5; i++) {
      await page.click('#btn-hint-wire');
      await page.waitForTimeout(50);
    }
    if ((await page.locator('#btn-tutorial-install').count()) !== 1) throw new Error('走线完成后应提示安装面板');
    if ((await page.locator('#btn-auto-verify').count()) !== 0) throw new Error('面板未安装时不应直接验证');
    await page.click('#btn-tutorial-install');
    await page.waitForTimeout(80);
    if ((await page.locator('#btn-auto-verify').count()) !== 1) throw new Error('安装面板后应出现自动验证按钮');
    await page.click('#btn-auto-verify');
    await page.waitForTimeout(60);
    const toast = await page.locator('#toast').textContent();
    if (!toast.includes('逻辑验证通过')) throw new Error(`自动验证提示异常: ${toast}`);
    await page.click('#btn-exit-tutorial');
    // 切回标准难度，避免影响后续用例
    await page.click('#difficulty-bar [data-difficulty="normal"]');
  });

  await record('图文教程与详细文档页完整渲染（原理图/实物接线图/表格）', async () => {
    await page.goto(`${baseURL}/#tutorials`, { waitUntil: 'networkidle' });
    if ((await page.locator('.tutorial-doc-card').count()) !== 8) throw new Error('教程卡片数量不为 8');
    if ((await page.locator('.physical-svg-box svg').count()) !== 8) throw new Error('实物接线图 SVG 缺失');
    await page.goto(`${baseURL}/#docs`, { waitUntil: 'networkidle' });
    if ((await page.locator('.doc-section').count()) !== 6) throw new Error('文档章节不完整');
  });

  await record('电工考证页：考证指南、14 章知识手册与章节切换', async () => {
    await page.goto(`${baseURL}/#exam`, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.removeItem('wiringlab.exam.v1'));
    await page.reload({ waitUntil: 'networkidle' });
    if ((await page.locator('#exam-tabs .exam-tab').count()) !== 5) throw new Error('考证页标签数量不为 5');
    if ((await page.locator('.exam-guide .exam-card').count()) < 8) throw new Error('考证指南内容不完整');
    await page.click('[data-exam-tab="knowledge"]');
    if ((await page.locator('.kb-nav-item').count()) !== 14) throw new Error('知识手册章节数不为 14');
    await page.click('[data-kb-chapter="practical"]');
    await page.waitForTimeout(80);
    const kbTitle = await page.locator('.kb-head h2').textContent();
    if (!kbTitle.includes('实操考核四大科目详解')) throw new Error(`章节切换异常: ${kbTitle}`);
    if ((await page.locator('.kb-section').count()) < 4) throw new Error('章节正文小节不完整');
    await page.click('[data-kb-chapter="temporary"]');
    await page.waitForTimeout(80);
    const kbText = await page.locator('.exam-kb-content').textContent();
    if (!kbText.includes('TN-S') || !kbText.includes('一机一闸一漏一箱')) throw new Error('临时用电章节正文缺失');
  });

  await record('章节练习：即时判分显示解析，答错自动进入错题本', async () => {
    await page.click('[data-exam-tab="practice"]');
    await page.click('[data-practice-chapter-pick="law"]');
    await page.click('[data-practice-type-pick="judge"]');
    await page.click('[data-practice-start]');
    await page.waitForSelector('.practice-card .q-option');
    const q1 = await page.evaluate(() => {
      const q = window.__wiringLab.exam.state.practice.questions[0];
      return { answer: q.answer[0] };
    });
    await page.click(`.practice-card [data-option="${q1.answer}"]`);
    await page.waitForSelector('.q-feedback');
    let fb = await page.locator('.q-feedback').textContent();
    if (!fb.includes('回答正确') || !fb.includes('解析')) throw new Error(`答对反馈异常: ${fb.slice(0, 60)}`);
    await page.click('[data-practice-next]');
    await page.waitForSelector('.practice-card .q-option');
    const q2 = await page.evaluate(() => {
      const q = window.__wiringLab.exam.state.practice.questions[1];
      return { answer: q.answer[0] };
    });
    await page.click(`.practice-card [data-option="${1 - q2.answer}"]`);
    await page.waitForSelector('.q-feedback.bad');
    fb = await page.locator('.q-feedback').textContent();
    if (!fb.includes('回答错误')) throw new Error('答错反馈异常');
    await page.click('[data-practice-quit]');
    await page.waitForSelector('.exam-result-grid');
    await page.click('[data-exam-tab="wrong"]');
    await page.waitForSelector('.review-item');
    if ((await page.locator('.review-item').count()) !== 1) throw new Error('错题本数量应为 1');
    const wrongText = await page.locator('.review-item').textContent();
    if (!wrongText.includes('解析')) throw new Error('错题本缺少解析');
  });

  await record('模拟考试：70+30 组卷、答题卡、二次确认交卷与 80 分合格判定', async () => {
    const wrongBefore = await page.evaluate(() => Object.keys(window.__wiringLab.exam.state.data.wrong).length);
    await page.click('[data-exam-tab="mock"]');
    await page.click('[data-mock-start]');
    await page.waitForSelector('.sheet-grid .sheet-cell');
    if ((await page.locator('.sheet-cell').count()) !== 100) throw new Error('答题卡应为 100 题');
    const timerText = await page.locator('#mock-timer').textContent();
    if (!/^1[12]\d:\d\d$/.test(timerText.trim())) throw new Error(`倒计时格式异常: ${timerText}`);
    const answers = await page.evaluate(() => window.__wiringLab.exam.state.mock.questions.map((q) => q.answer[0]));
    if (answers.length !== 100) throw new Error('模拟卷题目数不为 100');
    for (let i = 0; i < 80; i++) {
      await page.click(`.mock-question-card [data-mock-option="${answers[i]}"]`);
    }
    const progress = await page.locator('.mock-progress-info').textContent();
    if (!progress.includes('已答 80 / 100')) throw new Error(`已答进度异常: ${progress}`);
    await page.click('[data-mock-goto="0"]');
    await page.waitForTimeout(50);
    const stem = await page.locator('.mock-question-card .practice-progress-text').textContent();
    if (!stem.includes('第 1 题')) throw new Error('答题卡跳转失败');
    await page.click('[data-mock-submit]');
    const confirmText = await page.locator('[data-mock-submit]').textContent();
    if (!confirmText.includes('确认交卷')) throw new Error('首次交卷应进入二次确认');
    await page.click('[data-mock-submit]');
    await page.waitForSelector('.result-big');
    const scoreText = (await page.locator('.result-big').textContent()).replace(/\s+/g, ' ');
    if (!scoreText.includes('80') || !scoreText.includes('合格')) throw new Error(`成绩异常: ${scoreText}`);
    if ((await page.locator('.review-item').count()) !== 20) throw new Error('错题解析数量应为 20');
    await page.click('[data-exam-tab="wrong"]');
    await page.waitForSelector('.review-item');
    const wrongMin = Math.max(wrongBefore, 20);
    const wrongAfterMock = await page.locator('.review-item').count();
    if (wrongAfterMock < wrongMin) throw new Error(`模拟考试错题未进入错题本: ${wrongAfterMock} < ${wrongMin}`);
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('[data-exam-tab="wrong"]');
    await page.waitForSelector('.review-item');
    const wrongAfterReload = await page.locator('.review-item').count();
    if (wrongAfterReload < wrongMin) throw new Error(`刷新后错题本丢失: ${wrongAfterReload} < ${wrongMin}`);
  });

  await record('电工实操页：顶部导航、5 标签与考证专区交叉入口', async () => {
    await page.click('a[data-route="practical"]');
    await page.waitForSelector('#page-practical.active');
    await page.waitForSelector('.prac-veto-box');
    const tabCount = await page.locator('#practical-tabs .exam-tab').count();
    if (tabCount !== 5) throw new Error(`实操标签数应为 5，实际 ${tabCount}`);
    await page.goto(`${baseURL}/#exam`, { waitUntil: 'networkidle' });
    await page.click('[data-exam-tab="guide"]');
    await page.click('.prac-exam-link-card a[href="#practical/s3/motor"]');
    await page.waitForSelector('#page-practical.active .motor-svg');
    const sub = await page.evaluate(() => window.__wiringLab.practical.s3Sub);
    if (sub !== 'motor') throw new Error(`深链子页未生效: ${sub}`);
  });

  await record('实操科目一：万用表超量程与带电测电阻危险拦截、钳形表两根线抵消', async () => {
    await page.goto(`${baseURL}/#practical/s1`, { waitUntil: 'networkidle' });
    await page.click('[data-mm-mode="acV"]');
    await page.click('[data-mm-range="200"]');
    let mmText = await page.locator('[data-testid="mm-result"]').textContent();
    if (!mmText.includes('量程过小')) throw new Error(`超量程提示异常: ${mmText}`);
    await page.click('[data-mm-mode="ohm"]');
    mmText = await page.locator('[data-testid="mm-result"]').textContent();
    if (!mmText.includes('严禁带电测量电阻')) throw new Error(`带电测电阻未拦截: ${mmText}`);
    await page.click('[data-s1-sub="clamp"]');
    await page.click('[data-clamp-wires="2"]');
    const clampText = await page.locator('[data-testid="clamp-result"]').textContent();
    if (!clampText.includes('≈ 0.00 A') || !clampText.includes('相互抵消')) throw new Error(`钳两根线结果异常: ${clampText}`);
  });

  await record('实操科目二：看图找隐患点击计分、误报合规项与重置', async () => {
    await page.goto(`${baseURL}/#practical/s2`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.hazard-svg');
    await page.locator('[data-hz-item="b-copper"] .hz-hit').click({ force: true });
    let st = await page.evaluate(() => window.__wiringLab.practical.hzFound);
    if (st !== 1) throw new Error(`点击隐患后计数应为 1，实际 ${st}`);
    await page.locator('[data-hz-item="s-mcb"] .hz-hit').click({ force: true });
    const sideText = await page.locator('.prac-hz-counts').textContent();
    if (!sideText.includes('误报 1')) throw new Error(`误报计数异常: ${sideText}`);
    await page.click('[data-hz-reset]');
    st = await page.evaluate(() => window.__wiringLab.practical.hzFound);
    if (st !== 0) throw new Error('重置后隐患计数未清零');
  });

  await record('实操科目三电动机：启动自锁、停止、点动、正反转切换与缺互锁短路跳闸', async () => {
    await page.goto(`${baseURL}/#practical/s3/motor`, { waitUntil: 'networkidle' });
    await page.click('[data-motor-mode="jog"]');
    await page.click('[data-motor-press="start"]');
    let txt = await page.locator('[data-testid="motor-status"]').textContent();
    if (!txt.includes('正转运行中')) throw new Error(`SB2 启动未运行: ${txt}`);
    await page.click('[data-motor-press="stop"]');
    txt = await page.locator('[data-testid="motor-status"]').textContent();
    if (!txt.includes('停止')) throw new Error(`SB1 未停止: ${txt}`);
    await page.click('[data-motor-demo-jog]');
    await page.waitForTimeout(200);
    txt = await page.locator('[data-testid="motor-status"]').textContent();
    if (!txt.includes('正转运行中')) throw new Error(`点动期间未转: ${txt}`);
    await page.waitForTimeout(1500);
    txt = await page.locator('[data-testid="motor-status"]').textContent();
    if (!txt.includes('停止')) throw new Error(`点动松开未停: ${txt}`);
    // 切换正反转
    await page.click('[data-motor-mode="reverse"]');
    await page.click('[data-motor-press="start"]');
    await page.click('[data-motor-press="rev"]');
    const km2 = await page.locator('[data-testid="motor-km2"]').textContent();
    if (!km2.includes('吸合')) throw new Error(`反转未吸合: ${km2}`);
    // 注入双重互锁短接故障
    await page.selectOption('#motor-wiring-select', 'interlock-bypassed');
    await page.click('[data-motor-both-press]');
    await page.waitForSelector('[data-testid="motor-fault"]');
    const faultTxt = await page.locator('[data-testid="motor-fault"]').textContent();
    if (!faultTxt.includes('相间短路')) throw new Error(`未触发相间短路说明: ${faultTxt}`);
  });

  await record('实操停送电操作票、灭火器选择与灭火步骤、CPR 按压计数', async () => {
    await page.goto(`${baseURL}/#practical/s3/seq`, { waitUntil: 'networkidle' });
    await page.click('[data-ticket-action="load-qs"]');
    let fb = await page.locator('[data-testid="ticket-feedback"]').textContent();
    if (!fb.includes('否决项')) throw new Error(`带负荷拉刀闸未判否决: ${fb}`);
    for (const id of ['cb-off', 'load-qs', 'src-qs', 'verify', 'ground', 'sign']) {
      await page.click(`[data-ticket-action="${id}"]`);
    }
    const doneSteps = await page.locator('.prac-ticket-step.done').count();
    if (doneSteps !== 6) throw new Error(`操作票完成步数异常: ${doneSteps}`);

    await page.goto(`${baseURL}/#practical/s4/ext`, { waitUntil: 'networkidle' });
    await page.click('[data-ext-agent="water"]');
    const extFb = await page.locator('[data-testid="ext-result"]').textContent();
    if (!extFb.includes('危险选择')) throw new Error(`带电用水未告警: ${extFb}`);
    await page.click('[data-ext-agent="co2"]');
    for (const k of ['提', '拔', '握', '压']) {
      await page.click(`[data-ext-step="${k}"]`);
    }
    await page.waitForTimeout(100);
    const svgText = await page.locator('.prac-grid-2').first().textContent();
    if (!svgText.includes('火焰已扑灭')) throw new Error('完成提拔握压后未扑灭火焰');

    await page.goto(`${baseURL}/#practical/s4/cpr`, { waitUntil: 'networkidle' });
    for (let i = 0; i < 5; i++) {
      await page.click('[data-cpr-press]');
      await page.waitForTimeout(60);
    }
    const beat = await page.locator('[data-testid="cpr-beat"]').textContent();
    if (beat.trim() !== '5') throw new Error(`CPR 按压计数异常: ${beat}`);
  });

  await record('测试报告页浏览器实时自检全部通过', async () => {
    await page.goto(`${baseURL}/#tests`, { waitUntil: 'networkidle' });
    await page.click('#btn-run-browser-tests');
    await page.waitForFunction(() => document.querySelector('#browser-test-result')?.textContent.includes('17 / 17 通过'));
  });

  await record('全流程运行无未捕获 JS 异常', async () => {
    if (consoleErrors.length) throw new Error(`捕获到页面 JS 异常: ${consoleErrors.join('; ')}`);
  });

  await browser.close();
  await new Promise((r) => srv.close(r));

  return {
    total: cases.length,
    passed: cases.filter((c) => c.pass).length,
    failed: cases.filter((c) => !c.pass).length,
    cases,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = await runE2E({ artifactsDir: path.join(root, 'artifacts') });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.failed ? 1 : 0);
}
