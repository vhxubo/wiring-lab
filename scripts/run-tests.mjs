import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runE2E } from '../tests/e2e.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function unescapeXml(s) {
  return String(s)
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseJunit(xml) {
  const suites = [];
  const suiteRe = /<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g;
  let sm;
  let total = 0;
  let failed = 0;
  while ((sm = suiteRe.exec(xml)) !== null) {
    const attrs = sm[1];
    const body = sm[2];
    const name = unescapeXml((attrs.match(/name="([^"]*)"/) || [])[1] || 'suite');
    const cases = [];
    const caseRe = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
    let cm;
    while ((cm = caseRe.exec(body)) !== null) {
      const cAttrs = cm[1];
      const cBody = cm[2] || '';
      const cName = unescapeXml((cAttrs.match(/name="([^"]*)"/) || [])[1] || '');
      const timeSec = Number((cAttrs.match(/time="([^"]*)"/) || [])[1] || 0);
      const hasFail = /<failure\b/.test(cBody);
      cases.push({
        name: cName,
        durationMs: timeSec * 1000,
        pass: !hasFail,
      });
      total++;
      if (hasFail) failed++;
    }
    suites.push({ name, cases });
  }
  return { total, passed: total - failed, failed, suites };
}

// 1. Node 单元测试
console.log('Running unit tests...');
const t0 = Date.now();
const unitProc = spawnSync(process.execPath, ['--test', '--test-reporter=junit', 'tests/*.test.js'], {
  cwd: root,
  encoding: 'utf-8',
  shell: true,
});
const unit = parseJunit(unitProc.stdout || '');
unit.durationMs = Date.now() - t0;
if (!unit.total) {
  console.error('Unit test parse failed. stdout:', unitProc.stdout, '\nstderr:', unitProc.stderr);
}

// 2. Playwright E2E 测试（可通过 RUN_E2E=0 跳过）
let e2e = { total: 0, passed: 0, failed: 0, cases: [] };
if (process.env.RUN_E2E !== '0') {
  console.log('Running Playwright E2E tests...');
  e2e = await runE2E({ headless: true });
}

const report = {
  generatedAt: new Date().toISOString(),
  unit,
  e2e,
};
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data/test-report.json'), JSON.stringify(report, null, 2), 'utf-8');

console.log(`Unit: ${unit.passed}/${unit.total} passed, failed=${unit.failed}`);
console.log(`E2E:  ${e2e.passed}/${e2e.total} passed, failed=${e2e.failed}`);
for (const c of e2e.cases) {
  console.log(`  ${c.pass ? '✓' : '✗'} ${c.name} (${c.durationMs}ms)${c.error ? ' — ' + c.error : ''}`);
}

process.exit(unit.failed + e2e.failed > 0 ? 1 : 0);
