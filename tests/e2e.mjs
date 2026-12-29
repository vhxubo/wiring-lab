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

  await record('首页加载并展示 4 个电路场景卡片与实时预览图', async () => {
    await page.goto(`${baseURL}/#home`, { waitUntil: 'networkidle' });
    if ((await page.locator('.home-card').count()) !== 4) throw new Error('首页卡片数量不为 4');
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

  await record('图文教程与详细文档页完整渲染（原理图/实物接线图/表格）', async () => {
    await page.goto(`${baseURL}/#tutorials`, { waitUntil: 'networkidle' });
    if ((await page.locator('.tutorial-doc-card').count()) !== 4) throw new Error('教程卡片数量不为 4');
    if ((await page.locator('.physical-svg-box svg').count()) !== 4) throw new Error('实物接线图 SVG 缺失');
    await page.goto(`${baseURL}/#docs`, { waitUntil: 'networkidle' });
    if ((await page.locator('.doc-section').count()) !== 6) throw new Error('文档章节不完整');
  });

  await record('测试报告页浏览器实时自检全部通过', async () => {
    await page.goto(`${baseURL}/#tests`, { waitUntil: 'networkidle' });
    await page.click('#btn-run-browser-tests');
    await page.waitForFunction(() => document.querySelector('#browser-test-result')?.textContent.includes('8 / 8 通过'));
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
