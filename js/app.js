import { SCENARIOS, getScenario, presetWires } from '../src/engine/scenarios.js';
import { solveCircuit } from '../src/engine/circuit.js';
import { renderCircuitSVG, escapeHtml } from './renderer.js';
import { Simulator } from './simulator.js';
import { renderTutorialsPage, renderDocsPage, initTestsPage } from './pages.js';
import { initExamPage, getExamState } from './exam.js';
import { initPracticalPage, handlePracticalRoute, getPracticalState } from './practical.js';

const VALID_ROUTES = new Set(['home', 'sim', 'tutorials', 'practical', 'docs', 'exam', 'tests']);
let simulator = null;
let testsInitialized = false;
let examInitialized = false;
let practicalInitialized = false;

function currentRoute() {
  const h = (location.hash || '#home').slice(1).split(/[/?]/)[0];
  return VALID_ROUTES.has(h) ? h : 'home';
}

function applyRoute() {
  const route = currentRoute();
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  const page = document.getElementById(`page-${route}`);
  if (page) page.classList.add('active');
  document.querySelectorAll('#top-nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === route));

  if (route === 'tests' && !testsInitialized) {
    testsInitialized = true;
    initTestsPage();
  }
  if (route === 'exam' && !examInitialized) {
    examInitialized = true;
    initExamPage();
  }
  if (route === 'practical') {
    if (!practicalInitialized) {
      practicalInitialized = true;
      initPracticalPage();
    } else {
      handlePracticalRoute();
    }
  }
  // 从锚点滚动到具体教程块
  if (location.hash.startsWith('#tutorials') && pendingTutAnchor) {
    const el = document.getElementById(pendingTutAnchor);
    pendingTutAnchor = null;
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 50);
  } else if (!pendingTutAnchor) {
    window.scrollTo({ top: 0 });
  }
}

let pendingTutAnchor = null;

function renderHome() {
  const heroSc = getScenario('double');
  const heroComps = structuredClone(heroSc.components);
  heroComps.find((c) => c.id === 'k1').state = 0;
  heroComps.find((c) => c.id === 'k2').state = 0;
  const heroWires = presetWires(heroSc);
  const heroRes = solveCircuit(heroComps, heroWires);
  document.getElementById('home-hero-preview').innerHTML = renderCircuitSVG(heroComps, heroWires, heroRes, {
    interactive: false,
    trunking: true,
    caption: '示例：一灯双控标准接线（线槽走线 + 面板已安装，合闸即可点亮）',
  });

  document.getElementById('home-cards').innerHTML = SCENARIOS.map((s) => {
    const comps = structuredClone(s.components);
    const wires = presetWires(s);
    const res = solveCircuit(comps, wires);
    const miniSvg = renderCircuitSVG(comps, wires, res, { interactive: false, trunking: true, viewBox: '20 186 1080 344' });
    return `
      <article class="home-card">
        <div class="home-card-head"><h3>${s.title}</h3><span class="badge-soft">${s.badge}</span></div>
        <p class="home-card-sub">${s.subtitle}</p>
        <div class="home-card-svg">${miniSvg}</div>
        <div class="home-card-actions">
          <button class="btn btn-primary btn-sm" data-sim="${s.id}">自由接线模拟</button>
          <button class="btn btn-sm" data-tut="${s.id}">跟练教程</button>
          <button class="btn btn-link btn-sm" data-read="${s.id}">图文教程 →</button>
        </div>
      </article>`;
  }).join('');

  document.getElementById('home-cards').addEventListener('click', (e) => {
    const simBtn = e.target.closest('[data-sim]');
    const tutBtn = e.target.closest('[data-tut]');
    const readBtn = e.target.closest('[data-read]');
    if (simBtn) {
      simulator.loadScenario(simBtn.dataset.sim);
      location.hash = '#sim';
    } else if (tutBtn) {
      simulator.loadScenario(tutBtn.dataset.tut);
      simulator.startTutorial(true);
      location.hash = '#sim';
    } else if (readBtn) {
      pendingTutAnchor = `tut-${readBtn.dataset.read}`;
      location.hash = '#tutorials';
      applyRoute();
    }
  });
}

document.querySelectorAll('.tut-anchor-nav a').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const el = document.querySelector(a.getAttribute('href'));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

document.querySelectorAll('[data-doc-anchor]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const el = document.getElementById(a.dataset.docAnchor);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

renderDocsPage();
renderHome();
simulator = new Simulator();
renderTutorialsPage((scenarioId) => {
  simulator.loadScenario(scenarioId);
  simulator.startTutorial(true);
  location.hash = '#sim';
});

window.addEventListener('hashchange', applyRoute);
applyRoute();

// 暴露给自动化测试调试用（只读入口）
window.__wiringLab = {
  get simulator() { return simulator; },
  getScenario,
  escapeHtml,
  get exam() { return { state: getExamState() }; },
  get practical() { return getPracticalState(); },
};
