import {
  COMPONENT_DEFS,
  WIRE_PALETTE,
  evaluateWithProtection,
  analyzeSwitchLogic,
  getSwitchBit,
} from '../src/engine/circuit.js';
import { SCENARIOS, getScenario, presetWires, makeWire } from '../src/engine/scenarios.js';
import { renderCircuitSVG, wirePathD, escapeHtml } from './renderer.js';

function stateCellLabel(type, st) {
  if (type === 'switch1') return st ? '闭合 ON' : '断开 OFF';
  if (type === 'switchDual') return st ? '闭合 ON' : '断开 OFF';
  if (type === 'switch2') return st ? 'L↔L2' : 'L↔L1';
  return st ? '交叉位' : '直通位';
}

function allDoneCheck(arr) {
  return arr.every(Boolean);
}

const LS_PREFIX = 'wiringlab-v1-';

export class Simulator {
  constructor() {
    this.host = document.getElementById('canvas-host');
    this.scenarioId = 'single';
    this.selectedWireId = null;
    this.selectedColor = null; // null = 智能配色
    this.pendingTerm = null;
    this.dragState = null;
    this.history = [];
    this.tutorial = null; // { active, focusStep }
    this.logicCache = null;
    this.xray = false;
    this.bindGlobalEvents();
    this.loadScenario('single');
  }

  storageKey(id) {
    return `${LS_PREFIX}${id}`;
  }

  loadScenario(id, { usePreset = false, clearStorage = false } = {}) {
    const sc = getScenario(id);
    this.scenarioId = sc.id;
    this.selectedWireId = null;
    this.pendingTerm = null;
    this.tutorial = null;
    this.history = [];
    this.logicCache = null;

    let loaded = null;
    if (!usePreset && !clearStorage) {
      try {
        const raw = localStorage.getItem(this.storageKey(id));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.components) && Array.isArray(parsed.wires)) loaded = parsed;
        }
      } catch {
        loaded = null;
      }
    }

    if (loaded) {
      this.components = loaded.components;
      this.wires = loaded.wires;
    } else {
      this.components = structuredClone(sc.components);
      this.wires = usePreset ? presetWires(sc) : [];
    }
    this.evaluate();
    this.renderAll();
  }

  save() {
    try {
      localStorage.setItem(this.storageKey(this.scenarioId), JSON.stringify({
        components: this.components,
        wires: this.wires,
      }));
    } catch {
      /* ignore quota errors */
    }
  }

  pushHistory() {
    this.history.push(JSON.stringify({ components: this.components, wires: this.wires }));
    if (this.history.length > 50) this.history.shift();
  }

  undo() {
    if (!this.history.length) {
      this.toast('没有可撤销的操作');
      return;
    }
    const prev = JSON.parse(this.history.pop());
    this.components = prev.components;
    this.wires = prev.wires;
    this.selectedWireId = null;
    this.pendingTerm = null;
    this.evaluate();
    this.save();
    this.renderAll();
  }

  evaluate() {
    const { components, result } = evaluateWithProtection(this.components, this.wires);
    this.components = components;
    this.result = result;
    if (result.trippedNow) {
      this.toast('⚡ 短路跳闸！断路器已自动断开，请检查闪烁红线');
    } else if (result.rcdTrippedNow) {
      this.toast('⚡ 漏电保护器跳闸！剩余电流超过 30mA，已切断下游供电，请先排除漏电故障');
    }
    // 如果断路器已跳闸（短路仍存在），保留短路端子以便闪烁提示
    if (this.result.tripped) {
      // 用闭合态副本探测短路位置
      const testComps = this.components.map((c) => (c.type === 'power' ? { ...c, breaker: true, tripped: false } : { ...c }));
      const testRes = evaluateWithProtection(testComps, this.wires);
      if (testRes.result.shortedTerminals) {
        this.result.shortedTerminals = testRes.result.shortedTerminals;
      }
    }
  }

  toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  clientToSvg(clientX, clientY) {
    const svg = this.host.querySelector('svg');
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * 1120,
      y: ((clientY - r.top) / r.height) * 560,
    };
  }

  hasWireBetween(a, b) {
    return this.wires.find((w) => (w.from === a && w.to === b) || (w.from === b && w.to === a));
  }

  autoColor(fromId, toId) {
    if (this.selectedColor) return this.selectedColor;
    const kindOf = (id) => {
      const [cid, tk] = id.split(':');
      const c = this.components.find((x) => x.id === cid);
      if (!c) return '';
      const t = COMPONENT_DEFS[c.type].terminals.find((x) => x.key === tk);
      if (!t) return '';
      if (t.kind === 'PE') return 'PE';
      if (c.type === 'rcd') return tk.startsWith('L') ? 'L' : 'N';
      if ((c.type === 'power' || c.type === 'socket') && tk === 'N') return 'N';
      if (c.type === 'lamp' && tk === 'N') return 'N';
      if ((c.type === 'power' || c.type === 'socket') && tk === 'L') return 'L';
      if (c.type === 'switchDual') {
        // L1/L2 为两组公共端（火线色），L11/L12 为出线触点
        return tk === 'L1' || tk === 'L2' ? 'switchL' : 'contact';
      }
      if (c.type.startsWith('switch') && (tk === 'L' || tk === 'L1' || tk === 'L2')) {
        // 公共端 L 保持火线色，触点端连线用黄色系
        return tk === 'L' ? 'switchL' : 'contact';
      }
      return 'other';
    };
    const a = kindOf(fromId);
    const b = kindOf(toId);
    if (a === 'PE' || b === 'PE') return '#8bc34a';
    if (a === 'N' || b === 'N') return '#1e88e5';
    if (a === 'L' && b === 'L') return '#e53935';
    if ((a === 'L' && b === 'switchL') || (b === 'L' && a === 'switchL')) return '#e53935';
    return '#fbc02d';
  }

  addWire(from, to, colorOverride = null) {
    if (from === to) {
      this.toast('不能将同一个端子连接到自己');
      return false;
    }
    const existing = this.hasWireBetween(from, to);
    if (existing) {
      this.selectedWireId = existing.id;
      this.toast('这两个接线柱之间已有导线，已为您选中（可在下方改色或删除）');
      return false;
    }
    this.pushHistory();
    const color = colorOverride || this.autoColor(from, to);
    const wire = {
      id: `w-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      from,
      to,
      color,
      note: `${from} ↔ ${to}`,
    };
    this.wires.push(wire);
    this.selectedWireId = wire.id;
    if (this.tutorial && this.tutorial.active) {
      const { completed } = this.tutorialStatus();
      const nextUn = completed.findIndex((v) => !v);
      if (nextUn !== -1) this.tutorial.focusStep = nextUn;
      else this.tutorial.focusStep = this.tutorial.focusStep; // 全部完成
    }
    this.afterTopologyChange();
    return true;
  }

  deleteWire(id) {
    this.pushHistory();
    this.wires = this.wires.filter((w) => w.id !== id);
    if (this.selectedWireId === id) this.selectedWireId = null;
    this.afterTopologyChange();
  }

  clearWires() {
    if (!this.wires.length) return;
    this.pushHistory();
    this.wires = [];
    this.selectedWireId = null;
    this.pendingTerm = null;
    this.afterTopologyChange();
    this.toast('已清空所有导线，可以开始手动接线了');
  }

  autoWire() {
    this.pushHistory();
    const sc = getScenario(this.scenarioId);
    this.wires = presetWires(sc);
    // 恢复标准初始状态：断路器合闸、漏保合闸、无漏电故障
    this.components = structuredClone(sc.components);
    this.selectedWireId = null;
    this.pendingTerm = null;
    this.afterTopologyChange();
    this.toast('已加载标准接线方案，点击开关或查看真值表验证');
  }

  resetBreaker() {
    this.pushHistory();
    this.components = this.components.map((c) => (c.type === 'power' ? { ...c, breaker: true, tripped: false } : c));
    this.evaluate();
    if (this.result.trippedNow) {
      this.toast('复位失败：短路导线仍在！请删除红色闪烁的短路导线后再合闸');
    } else {
      this.toast('断路器已合闸供电');
    }
    this.save();
    this.renderAll();
  }

  afterTopologyChange() {
    this.evaluate();
    this.logicCache = null;
    this.save();
    this.renderAll();
  }

  toggleComponent(id, gang = null) {
    const c = this.components.find((x) => x.id === id);
    if (!c) return;
    if (c.type === 'rcd') {
      if (c.tripped) {
        this.resetRcd(id);
        return;
      }
      this.pushHistory();
      c.state = c.state ? 0 : 1;
      this.evaluate();
      this.save();
      this.renderAll();
      return;
    }
    this.pushHistory();
    if (c.type === 'power') {
      if (c.tripped) {
        this.resetBreaker();
        return;
      }
      c.breaker = !c.breaker;
    } else if (c.type === 'socket') {
      c.loadOn = !c.loadOn;
    } else if (c.type === 'switchDual') {
      // 双联开关：gang=0 切换左键（bit0），gang=1 切换右键（bit1）
      if (gang === null || gang === undefined) c.state = (~c.state) & 3;
      else c.state ^= 1 << gang;
    } else if (c.type.startsWith('switch')) {
      c.state = c.state ^ 1;
    }
    this.evaluate();
    this.save();
    this.renderAll();
  }

  toggleSocketLeak(id) {
    const c = this.components.find((x) => x.id === id);
    if (!c || c.type !== 'socket') return;
    this.pushHistory();
    c.leakOn = !c.leakOn;
    this.evaluate();
    if (c.leakOn && !this.result.rcdTrippedNow) {
      const rcds = Object.values(this.result.rcds || {});
      if (!rcds.length) this.toast('已模拟电器漏电故障：当前回路没有漏电保护器，外壳将带危险电压！');
      else if (rcds.every((r) => !r.closed)) this.toast('已模拟电器漏电故障：漏电保护器处于分闸状态，不会动作，请立即断电排查！');
    }
    this.save();
    this.renderAll();
  }

  resetRcd(id) {
    const c = this.components.find((x) => x.id === id && x.type === 'rcd');
    if (!c) return;
    this.pushHistory();
    this.components = this.components.map((x) =>
      x.id === id ? { ...x, state: 1, tripped: false, tripCurrentMA: null, testTripped: false } : x
    );
    this.evaluate();
    if (this.result.rcdTrippedNow) {
      this.toast('复位失败：漏电故障仍在！请先关闭插座上的“漏电故障”开关再合闸');
    } else {
      this.toast('漏电保护器已合闸供电');
    }
    this.save();
    this.renderAll();
  }

  clearLeaksAndReset() {
    this.pushHistory();
    this.components = this.components.map((c) => {
      if (c.type === 'socket') return { ...c, leakOn: false };
      if (c.type === 'rcd') return { ...c, state: 1, tripped: false, tripCurrentMA: null, testTripped: false };
      return c;
    });
    this.evaluate();
    this.toast('已清除漏电故障，漏电保护器重新合闸供电');
    this.save();
    this.renderAll();
  }

  testRcd(id) {
    const c = this.components.find((x) => x.id === id && x.type === 'rcd');
    if (!c) return;
    if (c.tripped) {
      this.toast('漏保已处于跳闸状态，请先合闸复位后再做 T 测试');
      return;
    }
    if (c.state !== 1) {
      this.toast('漏保处于分闸状态，请先合上漏保手柄再按 T 测试');
      return;
    }
    const live = (this.result.voltages?.[`${id}:Lin`] || 0) > 180;
    if (!live) {
      this.toast('漏保进线端无电（断路器分闸或进线未接好），T 测试无效');
      return;
    }
    this.pushHistory();
    this.components = this.components.map((x) =>
      x.id === id ? { ...x, state: 0, tripped: true, tripCurrentMA: null, testTripped: true } : x
    );
    this.evaluate();
    this.toast('T 测试成功：模拟 30mA 剩余电流，漏电保护器正常跳闸');
    this.save();
    this.renderAll();
  }

  bindGlobalEvents() {
    // 场景切换
    document.getElementById('scenario-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scenario]');
      if (btn) this.loadScenario(btn.dataset.scenario);
    });

    document.getElementById('chk-xray').addEventListener('change', (e) => {
      this.xray = e.target.checked;
      this.renderCanvas();
    });
    document.getElementById('btn-tutorial').addEventListener('click', () => this.startTutorial());
    document.getElementById('btn-auto-wire').addEventListener('click', () => this.autoWire());
    document.getElementById('btn-clear-wires').addEventListener('click', () => this.clearWires());
    document.getElementById('btn-undo').addEventListener('click', () => this.undo());
    document.getElementById('btn-reset').addEventListener('click', () => {
      localStorage.removeItem(this.storageKey(this.scenarioId));
      this.loadScenario(this.scenarioId, { clearStorage: true });
      this.toast('已重置当前场景（未接线状态）');
    });
    document.getElementById('btn-export').addEventListener('click', () => this.exportJSON());
    document.getElementById('file-import').addEventListener('change', (e) => this.importJSON(e));

    // 线色选择
    const colorBar = document.getElementById('wire-color-bar');
    colorBar.innerHTML = `<span class="palette-label">导线颜色</span>` +
      `<button class="wire-color-btn auto ${this.selectedColor === null ? 'active' : ''}" data-color="auto" title="根据端子自动推荐颜色">智能</button>` +
      WIRE_PALETTE.map((c) => `<button class="wire-color-btn" data-color="${c.value}" style="--sw:${c.value}" title="${c.name}"><i style="background:${c.value}"></i></button>`).join('');
    colorBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.wire-color-btn');
      if (!btn) return;
      this.selectedColor = btn.dataset.color === 'auto' ? null : btn.dataset.color;
      if (this.selectedWireId && this.selectedColor) {
        const w = this.wires.find((x) => x.id === this.selectedWireId);
        if (w) {
          this.pushHistory();
          w.color = this.selectedColor;
          this.save();
          this.renderAll();
          return;
        }
      }
      this.renderColorBar();
    });

    // 画布交互：支持“点击-点击”和“拖拽”两种方式连线
    this.host.addEventListener('pointerdown', (e) => {
      const termEl = e.target.closest('.terminal');
      if (termEl) {
        e.preventDefault();
        const tid = termEl.dataset.term;
        const p = this.clientToSvg(e.clientX, e.clientY);
        this.dragState = { from: tid, startX: p.x, startY: p.y, x: p.x, y: p.y, moved: false };
        this.selectedWireId = null;
        return;
      }
      const wireEl = e.target.closest('.wire-hit');
      if (wireEl) {
        this.selectedWireId = wireEl.dataset.wireId;
        this.pendingTerm = null;
        this.renderAll();
        return;
      }
      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        e.preventDefault();
        const action = actionEl.dataset.action;
        if (action === 'leak') {
          this.toggleSocketLeak(actionEl.dataset.comp);
          return;
        }
        if (action === 'rcd-test') {
          this.testRcd(actionEl.dataset.comp);
          return;
        }
        const gang = actionEl.dataset.gang;
        this.toggleComponent(actionEl.dataset.comp, gang === undefined ? null : Number(gang));
        return;
      }
      // 点击空白取消选中与待连状态
      this.selectedWireId = null;
      this.pendingTerm = null;
      this.renderSelectionOnly();
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.dragState) return;
      const p = this.clientToSvg(e.clientX, e.clientY);
      this.dragState.x = p.x;
      this.dragState.y = p.y;
      if (Math.hypot(p.x - this.dragState.startX, p.y - this.dragState.startY) > 6) {
        this.dragState.moved = true;
      }
      const layer = this.host.querySelector('.layer-drag');
      const svg = this.host.querySelector('svg');
      if (this.dragState.moved && layer && svg) {
        if (!layer.firstElementChild) {
          layer.innerHTML = `<path class="live-drag-line" fill="none" stroke="#ef5350" stroke-width="3.5" stroke-dasharray="8 5" stroke-linecap="round" pointer-events="none"/>`;
        }
        // 计算起点
        const [cid, tk] = this.dragState.from.split(':');
        const c = this.components.find((x) => x.id === cid);
        const t = c && COMPONENT_DEFS[c.type].terminals.find((x) => x.key === tk);
        if (t) {
          layer.firstElementChild.setAttribute('d', wirePathD(c.x + t.dx, c.y + t.dy, p.x, p.y, -8));
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.dragState) return;
      const ds = this.dragState;
      this.dragState = null;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const termEl = el ? el.closest('.terminal') : null;
      const endTerm = termEl ? termEl.dataset.term : null;

      if (ds.moved) {
        this.pendingTerm = null;
        if (endTerm && endTerm !== ds.from) {
          this.addWire(ds.from, endTerm);
        } else {
          this.renderAll();
        }
      } else {
        // 点击模式
        if (!this.pendingTerm) {
          this.pendingTerm = ds.from;
        } else if (this.pendingTerm === ds.from) {
          this.pendingTerm = null;
        } else {
          const a = this.pendingTerm;
          this.pendingTerm = null;
          this.addWire(a, ds.from);
          return;
        }
        this.renderAll();
      }
    });

    // 双击导线也可直接删除
    this.host.addEventListener('dblclick', (e) => {
      const wireEl = e.target.closest('.wire-hit');
      if (wireEl) {
        this.deleteWire(wireEl.dataset.wireId);
        this.toast('导线已删除');
      }
    });

    // 键盘快捷键：Delete 删除选中导线，Esc 取消连线，Ctrl+Z 撤销
    window.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea')) return;
      const simPage = document.getElementById('page-sim');
      if (!simPage || !simPage.classList.contains('active')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (this.selectedWireId) {
          this.deleteWire(this.selectedWireId);
          this.toast('已删除选中导线');
        }
      } else if (e.key === 'Escape') {
        this.pendingTerm = null;
        this.selectedWireId = null;
        this.renderAll();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        this.undo();
      }
    });

    // 底部面板事件委托
    document.getElementById('wire-toolbar').addEventListener('click', (e) => {
      if (e.target.closest('#btn-del-wire')) {
        if (this.selectedWireId) this.deleteWire(this.selectedWireId);
      }
    });

    document.getElementById('diag-panel').addEventListener('click', (e) => {
      if (e.target.closest('#btn-reset-breaker')) this.resetBreaker();
      if (e.target.closest('#btn-del-short')) this.removeShortWires();
      const rcdBtn = e.target.closest('#btn-reset-rcd');
      if (rcdBtn) this.resetRcd(rcdBtn.dataset.rcd);
      if (e.target.closest('#btn-clear-leak')) this.clearLeaksAndReset();
    });

    document.getElementById('side-panel').addEventListener('click', (e) => {
      if (e.target.closest('#btn-start-tutorial')) this.startTutorial();
      if (e.target.closest('#btn-exit-tutorial')) {
        this.tutorial = null;
        this.renderAll();
      }
      if (e.target.closest('#btn-next-step')) {
        this.moveTutorialStep(1);
      }
      if (e.target.closest('#btn-prev-step')) {
        this.moveTutorialStep(-1);
      }
      const stepItem = e.target.closest('[data-step-idx]');
      if (stepItem) {
        this.tutorial.focusStep = Number(stepItem.dataset.stepIdx);
        this.renderAll();
      }
      if (e.target.closest('#btn-hint-wire')) this.completeCurrentTutorialStep();
      if (e.target.closest('#btn-tutorial-autowire')) {
        this.autoWire();
        this.startTutorial(false);
      }
      if (e.target.closest('#btn-show-ref')) {
        const box = document.getElementById('ref-wiring-table');
        if (box) box.classList.toggle('hidden');
      }
      if (e.target.closest('#btn-auto-verify')) this.autoVerifyLoop();
    });
  }

  removeShortWires() {
    // 移除造成短路的带电连通支路：优先删除被标记的红色异常导线或 L-N 直连导线
    const shortSet = new Set(this.result.shortedTerminals || []);
    const before = this.wires.length;
    this.pushHistory();
    this.wires = this.wires.filter((w) => !(shortSet.has(w.from) && shortSet.has(w.to) && this.isShortBridgeWire(w)));
    if (this.wires.length === before) {
      // 回退：删除选中导线或最后一根导线
      if (this.selectedWireId) {
        this.wires = this.wires.filter((w) => w.id !== this.selectedWireId);
      } else if (this.wires.length) {
        this.wires.pop();
      }
    }
    this.selectedWireId = null;
    this.components = this.components.map((c) => (c.type === 'power' ? { ...c, breaker: true, tripped: false } : c));
    this.afterTopologyChange();
    this.toast('已尝试移除短路导线并重新合闸（如仍跳闸请手动检查接线）');
  }

  isShortBridgeWire(w) {
    // 两端一端接火线来源端、另一端接零线来源端的可疑跨接
    return (w.from.startsWith('power:') || w.to.startsWith('power:')) &&
      ((w.from.endsWith(':L') && w.to.endsWith(':N')) || (w.from.endsWith(':N') && w.to.endsWith(':L')));
  }

  exportJSON() {
    const data = JSON.stringify({ scenarioId: this.scenarioId, components: this.components, wires: this.wires }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `wiring-${this.scenarioId}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    this.toast('接线方案已导出为 JSON');
  }

  importJSON(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) throw new Error('bad format');
        this.pushHistory();
        this.components = parsed.components;
        this.wires = parsed.wires;
        this.afterTopologyChange();
        this.toast('导入成功');
      } catch {
        this.toast('导入失败：文件格式不正确');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  }

  /* ---------------- 教程模式 ---------------- */
  startTutorial(resetConnections = true) {
    const sc = getScenario(this.scenarioId);
    if (resetConnections) {
      this.pushHistory();
      this.wires = [];
      this.selectedWireId = null;
      this.pendingTerm = null;
      // 回到场景标准初始状态（断路器/漏保合闸、无漏电故障、开关处于初始档位）
      this.components = structuredClone(sc.components);
    }
    this.tutorial = { active: true, focusStep: 0 };
    this.evaluate();
    this.save();
    this.renderAll();
    document.getElementById('side-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  tutorialStatus() {
    const sc = getScenario(this.scenarioId);
    const completed = sc.preset.map((p) => Boolean(this.hasWireBetween(p.from, p.to)));
    return { sc, completed, allDone: completed.every(Boolean) };
  }

  currentStepIndex() {
    const { sc } = this.tutorialStatus();
    if (!this.tutorial) return 0;
    return Math.max(0, Math.min(sc.preset.length - 1, this.tutorial.focusStep));
  }

  moveTutorialStep(delta) {
    if (!this.tutorial) return;
    const sc = getScenario(this.scenarioId);
    this.tutorial.focusStep = Math.max(0, Math.min(sc.preset.length - 1, this.tutorial.focusStep + delta));
    this.renderAll();
  }

  completeCurrentTutorialStep() {
    const sc = getScenario(this.scenarioId);
    const idx = this.tutorial ? this.tutorial.focusStep : 0;
    const step = sc.preset[idx];
    if (!this.hasWireBetween(step.from, step.to)) {
      this.addWire(step.from, step.to, step.color);
      this.toast(`已为您接好第 ${idx + 1} 根线（${step.colorName}）`);
    }
  }

  autoVerifyLoop() {
    const sc = getScenario(this.scenarioId);
    const logic = analyzeSwitchLogic(this.components, this.wires, sc.logic || {});
    if (logic) {
      const lampSummary = logic.lamps.map((l) => `${l.label}：${logic.rows.filter((r) => r.lamps[l.id]).length}/${logic.rows.length} 行亮`).join('，');
      const modeSummary = sc.logic?.socketsAlwaysOn?.length
        ? '，插座保持常通 220V'
        : sc.logic?.mode === 'independent'
          ? '，各路灯独立受控'
          : '，任意开关均可翻转灯态';
      this.toast(logic.perfectControl
        ? `逻辑验证通过：${lampSummary}${modeSummary}`
        : `逻辑验证未通过：${lampSummary}，请检查公共端、联络线或插座常火线`);
      return;
    }
    // 无灯场景（插座/漏保）：逐项检查插座供电、极性、接地与漏保状态
    const socks = Object.values(this.result.sockets || {});
    const rcds = Object.entries(this.result.rcds || {});
    const sockOk = socks.length > 0 && socks.every((s) => s.powered && s.grounded && s.polarityOk && !s.leakOn);
    const rcdOk = rcds.every(([, r]) => r.closed && r.residualMA <= r.ratingMA);
    if (sockOk && rcdOk) {
      this.toast(`验证通过：${socks.length} 个插座均为 220V、极性正确且可靠接地${rcds.length ? '，漏保合闸正常' : ''}`);
    } else {
      const issues = [];
      socks.forEach((s) => {
        if (!s.powered) issues.push(`${s.label}未正常供电`);
        if (!s.grounded) issues.push(`${s.label}未接地`);
        if (!s.polarityOk) issues.push(`${s.label}火零接反`);
        if (s.leakOn) issues.push(`${s.label}存在漏电故障`);
      });
      rcds.forEach(([, r]) => {
        if (r.tripped) issues.push(`${r.label}已跳闸`);
        else if (!r.closed) issues.push(`${r.label}已分闸`);
      });
      this.toast(`验证未通过：${issues.join('；') || '请检查接线'}`);
    }
  }

  /* ---------------- 渲染 ---------------- */
  renderAll() {
    this.renderScenarioTabs();
    this.renderColorBar();
    this.renderCanvas();
    this.renderStatusAndPanels();
    this.renderSidePanel();
  }

  renderScenarioTabs() {
    const tabs = document.getElementById('scenario-tabs');
    tabs.innerHTML = SCENARIOS.map((s) => `
      <button class="sc-tab ${s.id === this.scenarioId ? 'active' : ''}" data-scenario="${s.id}">
        <span class="sc-badge">${s.badge}</span>${s.title}
      </button>`).join('');
  }

  renderColorBar() {
    const bar = document.getElementById('wire-color-bar');
    bar.querySelectorAll('.wire-color-btn').forEach((b) => {
      b.classList.toggle('active', this.selectedColor === null ? b.dataset.color === 'auto' : b.dataset.color === this.selectedColor);
    });
  }

  renderCanvas() {
    const sc = getScenario(this.scenarioId);
    let highlightTerms = [];
    let capText = `当前场景：${sc.title} — 点击开关本体切换状态，点击接线柱连线`;
    if (this.tutorial && this.tutorial.active) {
      const idx = this.currentStepIndex();
      this.tutorial.focusStep = idx;
      const p = sc.preset[idx];
      const { completed } = this.tutorialStatus();
      if (!completed[idx]) {
        highlightTerms = [p.from, p.to];
        capText = `教程第 ${idx + 1}/${sc.preset.length} 步：连接 ${p.desc}（闪烁端子为当前目标）`;
      } else if (allDoneCheck(completed)) {
        capText = `🎉 所有 ${sc.preset.length} 根教程导线均已连接完成！请测试开关功能`;
      } else {
        highlightTerms = [p.from, p.to];
        capText = `查看第 ${idx + 1} 步（已完成）：${p.desc}，可点击其他未完成步骤继续`;
      }
    } else if (this.pendingTerm) {
      capText = `已选中起点 ${this.pendingTerm}，请点击目标接线柱完成连线（Esc 取消）`;
    }
    this.host.innerHTML = renderCircuitSVG(this.components, this.wires, this.result, {
      interactive: true,
      selectedWireId: this.selectedWireId,
      pendingTerm: this.pendingTerm,
      highlightTerms,
      shortTerms: this.result.shortedTerminals || [],
      xray: this.xray,
      caption: capText,
    });
  }

  renderSelectionOnly() {
    this.renderCanvas();
    this.renderWireToolbar();
  }

  renderWireToolbar() {
    const bar = document.getElementById('wire-toolbar');
    const w = this.wires.find((x) => x.id === this.selectedWireId);
    if (!w) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = `<span>已选中导线：<code>${escapeHtml(w.from)}</code> ↔ <code>${escapeHtml(w.to)}</code></span>
      <span class="hint-text">（点击上方色板可改色）</span>
      <button class="btn btn-danger btn-sm" id="btn-del-wire">删除导线 (Delete)</button>`;
  }

  renderStatusAndPanels() {
    this.renderWireToolbar();
    const sc = getScenario(this.scenarioId);

    // 顶部状态条
    const strip = document.getElementById('status-strip');
    const totalPower = Object.values(this.result.lamps).reduce((s, l) => s + (l.powerW || 0), 0) +
      Object.values(this.result.sockets).reduce((s, x) => s + (x.powerW || 0), 0);
    const lampText = Object.entries(this.result.lamps).map(([id, l]) => {
      return `<span class="stat-chip ${l.lit ? 'ok' : l.dim ? 'warn' : ''}" id="lamp-status">${l.lit ? '💡 灯泡：亮' : '○ 灯泡：灭'} (${Math.round(l.voltage)}V)</span>`;
    }).join('');
    const socketText = Object.entries(this.result.sockets).map(([id, s]) => `
      <span class="stat-chip ${s.leakOn ? 'danger' : s.polarityOk && s.grounded && s.powered ? 'ok' : s.powered ? 'warn' : ''}" data-socket-stat="${id}">
        ${s.label}：${Math.round(s.voltage)}V ${s.grounded ? '已接地' : '⚠未接地'}${!s.polarityOk ? ' ⚠火零反' : ''}${s.leakOn ? ' ⚡漏电' : ''}
      </span>`).join('');
    const rcdText = Object.entries(this.result.rcds || {}).map(([id, r]) => {
      const cls = r.tripped ? 'danger' : r.closed ? (r.residualMA > 0 ? 'warn' : 'ok') : 'warn';
      let text;
      if (r.tripped) {
        text = `⚡ 漏保已跳闸${r.tripCurrentMA ? ` · 跳闸前 IΔ ${r.tripCurrentMA}mA` : r.testTripped ? ' · T 测试脱扣' : ''}`;
      } else {
        text = `${r.closed ? '● 漏保合闸' : '○ 漏保已分闸'} · IΔ ${Math.round(r.residualMA || 0)}mA`;
      }
      return `<span class="stat-chip ${cls}" data-rcd-stat="${id}">${text}</span>`;
    }).join('');
    strip.innerHTML = `
      ${this.result.tripped ? `<span class="stat-chip danger" id="breaker-state">⚡ 断路器跳闸断电</span>` : this.result.breakerClosed ? `<span class="stat-chip ok">● 电源合闸正常</span>` : `<span class="stat-chip warn">○ 断路器已分闸</span>`}
      ${rcdText}${lampText}${socketText}
      <span class="stat-chip">导线 ${this.wires.length} 根</span>
      <span class="stat-chip">总负载功率 ${totalPower}W</span>
    `;

    // 左下面板：真值表 / 插座回路验证
    const logicPanel = document.getElementById('logic-panel');
    if (Object.keys(this.result.lamps).length > 0) {
      const logicOpts = sc.logic || {};
      if (!this.logicCache) this.logicCache = analyzeSwitchLogic(this.components, this.wires, logicOpts);
      const logic = this.logicCache;
      // 当前开关位组合（双联开关按左右两位展开）
      let curMask = 0;
      logic.columns.forEach((col, i) => {
        const comp = this.components.find((c) => c.id === col.switchId);
        if (comp && getSwitchBit(comp, col.bit)) curMask |= 1 << i;
      });
      const verdictText = logic.perfectControl
        ? (logicOpts.passText || '✓ 接线逻辑正确（任意开关可翻转灯态）')
        : (logicOpts.failText || (logic.anyLit ? '✗ 多控逻辑异常（存在不能控制灯的组合）' : '✗ 灯泡在所有开关状态下均不亮'));
      const noteText = logicOpts.note || '说明：蓝色高亮行为当前开关组合。点击面板翘板即可切换开关；勾选上方“内部触点透视”可在国标面板正面叠加查看内部触点。';
      logicPanel.innerHTML = `
        <div class="panel-head">
          <h3>控制逻辑与真值表</h3>
          <span class="badge-pill ${logic.perfectControl ? 'pass' : 'fail'}" id="logic-verdict">${escapeHtml(verdictText)}</span>
        </div>
        <div class="table-wrap truth-scroll">
          <table class="truth-table">
            <thead><tr>
              ${logic.columns.map((col) => `<th>${escapeHtml(col.label)}</th>`).join('')}
              ${logic.lamps.map((l) => `<th>${escapeHtml(l.label)}</th>`).join('')}
              ${logic.sockets.map((s) => `<th>${escapeHtml(s.label)}</th>`).join('')}
            </tr></thead>
            <tbody id="truth-body">
              ${logic.rows.map((r) => `
                <tr class="${r.mask === curMask ? 'current-row' : ''}" data-mask="${r.mask}">
                  ${r.bitStates.map((st, i) => `<td>${stateCellLabel(logic.columns[i].type, st)}</td>`).join('')}
                  ${logic.lamps.map((l) => {
                    const lit = r.lamps[l.id];
                    const color = r.anyShort ? '#b91c1c' : lit ? '#e65100' : '#78909c';
                    const txt = r.anyShort ? '短路跳闸' : lit ? '💡 亮' : '○ 灭';
                    return `<td><strong style="color:${color}">${txt}</strong></td>`;
                  }).join('')}
                  ${logic.sockets.map((s) => {
                    const st = r.sockets[s.id];
                    if (r.anyShort) return `<td><strong style="color:#b91c1c">短路跳闸</strong></td>`;
                    return `<td><strong style="color:${st?.powered ? '#15803d' : '#b45309'}">${st?.powered ? `⚡ 有电 ${Math.round(st.voltage)}V` : '○ 无电'}</strong></td>`;
                  }).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <p class="mini-note">${escapeHtml(noteText)}</p>
      `;
    } else {
      const sockEntries = Object.entries(this.result.sockets);
      const allGood = sockEntries.length > 0 && sockEntries.every(([, s]) => s.powered && s.grounded && s.polarityOk && !s.leakOn);
      const cards = sockEntries.map(([id, s]) => `
        <div class="socket-verify-card ${s.powered && s.grounded && s.polarityOk && !s.leakOn ? 'good' : 'bad'}" data-socket-card="${id}">
          <h4>${s.label}</h4>
          <div class="big-v">${Math.round(s.voltage)}<small>V</small></div>
          <ul>
            <li>供电状态：${s.powered ? '✅ 正常 220V' : '❌ 未正常供电'}</li>
            <li>接线极性：${s.polarityOk ? '✅ 正确' : '❌ 火零接反'}</li>
            <li>保护接地：${s.grounded ? '✅ PE 已连接' : '❌ PE 未接地'}</li>
            <li>负载开关：${s.loadOn ? '开' : '关'}</li>
            <li>漏电故障：${s.leakOn ? (s.leakCurrentMA > 1 ? `⚡ 开（约 ${s.leakCurrentMA}mA）` : '⚡ 开（回路已断电）') : '✅ 关'}</li>
          </ul>
        </div>`).join('');
      const panelTitle = sc.socketPanelTitle || '插座回路状态检测';
      const passText = sc.socketPassText || '✓ 插座供电与接地正常';
      const noteText = sc.socketNote || '提示：点击插座上的“负载开关”模拟插接电器，互不影响；点击“漏电故障”可模拟电器漏电。';
      logicPanel.innerHTML = `
        <div class="panel-head"><h3>${escapeHtml(panelTitle)}</h3><span class="badge-pill ${allGood ? 'pass' : 'fail'}" id="logic-verdict">${allGood ? escapeHtml(passText) : '存在接线或保护问题'}</span></div>
        <div class="socket-verify-grid">${cards}</div>
        <p class="mini-note">${escapeHtml(noteText)}</p>
      `;
    }

    // 右下：安全诊断与故障排除
    const diag = document.getElementById('diag-panel');
    let html = `<div class="panel-head"><h3>实时安全与故障诊断</h3></div>`;
    if (this.result.tripped) {
      html += `<div class="alert-box danger">
        <strong>⚡ 断路器已跳闸保护</strong>
        <p>检测到火线与零线/地线短路。闪烁红线标示了短路相关路径。</p>
        <div class="btn-row">
          <button class="btn btn-danger" id="btn-reset-breaker">尝试合闸复位</button>
          <button class="btn" id="btn-del-short">移除短路故障线并合闸</button>
        </div>
      </div>`;
    }
    const rcdEntries = Object.entries(this.result.rcds || {});
    for (const [id, r] of rcdEntries) {
      if (!r.tripped) continue;
      const reason = r.tripCurrentMA
        ? `剩余电流约 ${r.tripCurrentMA}mA，超过 ${r.ratingMA}mA 动作阈值`
        : r.testTripped
          ? '由 T 测试按钮触发脱扣（模拟 30mA 剩余电流）'
          : '保护器处于跳闸状态';
      html += `<div class="alert-box danger" data-rcd-alert="${id}">
        <strong>⚡ ${escapeHtml(r.label)} 已跳闸</strong>
        <p>${reason}，下游火线与零线已同时切断。请先关闭插座上的“漏电故障”开关，再尝试合闸复位。</p>
        <div class="btn-row">
          <button class="btn btn-danger" id="btn-reset-rcd" data-rcd="${id}">尝试合闸复位</button>
          <button class="btn" id="btn-clear-leak">清除漏电故障并复位</button>
        </div>
      </div>`;
    }
    for (const [id, r] of rcdEntries) {
      if (!r.tripped && !r.closed) {
        html += `<p class="diag-ok muted" data-rcd-off="${id}">○ ${escapeHtml(r.label)} 处于分闸状态，下游插座未供电；合上漏保手柄即可恢复。</p>`;
      }
    }
    const warns = this.result.warnings.filter((w) => !w.startsWith('⚡'));
    if (warns.length) {
      html += `<ul class="warn-list">${warns.map((w) => `<li>⚠ ${escapeHtml(w)}</li>`).join('')}</ul>`;
    }
    const anyTripped = this.result.tripped || rcdEntries.some(([, r]) => r.tripped);
    if (!anyTripped && !warns.length) {
      if (this.wires.length === 0) {
        html += `<p class="diag-ok muted">画布尚未接线。点击任一接线柱再点击另一接线柱即可连线，或点击右上角“分步接线教程”。</p>`;
      } else if (rcdEntries.length) {
        const maxResidual = Math.max(0, ...rcdEntries.map(([, r]) => r.residualMA || 0));
        html += `<p class="diag-ok">✅ 漏电保护器合闸正常，当前剩余电流约 ${maxResidual}mA（动作阈值 30mA），未发现漏电或短路隐患。</p>`;
      } else {
        html += `<p class="diag-ok">✅ 未发现短路或明显电气安全隐患。建议对照真值表测试开关组合。</p>`;
      }
    }
    diag.innerHTML = html;
  }

  renderSidePanel() {
    const side = document.getElementById('side-panel');
    const sc = getScenario(this.scenarioId);
    const tutorialBtnText = this.tutorial ? '退出教程，回到自由练习' : '📘 开始分步接线教程';
    document.getElementById('btn-tutorial').textContent = tutorialBtnText;

    if (this.tutorial) {
      const { completed, allDone } = this.tutorialStatus();
      const idx = this.currentStepIndex();
      const step = sc.preset[idx];
      side.innerHTML = `
        <div class="side-card tutorial-card">
          <div class="panel-head">
            <h3>📘 ${sc.title} · 接线实训教程</h3>
            <button class="btn-link" id="btn-exit-tutorial">退出</button>
          </div>
          <p class="tutorial-progress">已完成 ${completed.filter(Boolean).length} / ${sc.preset.length} 根导线</p>
          <div class="progress-track"><div class="progress-fill" style="width:${(completed.filter(Boolean).length / sc.preset.length) * 100}%"></div></div>

          ${allDone ? `
            <div class="alert-box success">
              <strong>🎉 接线全部完成！</strong>
              <p>${escapeHtml(sc.doneText || '现在请自由点击画布上的开关测试效果。若为多控场景，验证任意一个开关是否都能控制灯。')}</p>
              <div class="btn-row">
                <button class="btn btn-primary" id="btn-auto-verify">自动验证接线逻辑</button>
              </div>
            </div>` : `
            <div class="step-focus-box" id="tutorial-step-info">
              <div class="step-tag">当前步骤 ${idx + 1} / ${sc.preset.length}</div>
              <h4>${escapeHtml(step.desc)}</h4>
              <div class="wire-chip-row">
                <span class="wire-swatch" style="background:${step.color}"></span>
                <span>建议使用：<strong>${escapeHtml(step.colorName)}</strong></span>
              </div>
              <p>${escapeHtml(step.why)}</p>
              <p class="hint-text">操作：点击闪烁的 ${step.from} 接线柱，再点击 ${step.to} 接线柱（或按住直接拖过去）。接错可点导线删除。</p>
            </div>
            <div class="btn-row step-nav">
              <button class="btn" id="btn-prev-step" ${idx === 0 ? 'disabled' : ''}>← 上一步</button>
              <button class="btn btn-primary" id="btn-hint-wire">帮我接这根线</button>
              <button class="btn" id="btn-next-step" ${idx === sc.preset.length - 1 ? 'disabled' : ''}>下一步 →</button>
            </div>`}

          <h4 class="steps-heading">全部步骤清单</h4>
          <ol class="step-list">
            ${sc.preset.map((p, i) => `
              <li class="step-item ${completed[i] ? 'done' : i === idx ? 'current' : ''}" data-step-idx="${i}">
                <span class="step-check">${completed[i] ? '✓' : i + 1}</span>
                <span class="step-text">${escapeHtml(p.desc)}</span>
                <i class="step-dot" style="background:${p.color}"></i>
              </li>`).join('')}
          </ol>
          <div class="tutorial-extra">
            <button class="btn btn-sm" id="btn-tutorial-autowire">看完整示范接线</button>
          </div>
        </div>`;
      return;
    }

    side.innerHTML = `
      <div class="side-card">
        <div class="panel-head">
          <h3>${sc.title}</h3>
          <span class="badge-soft">${sc.badge}</span>
        </div>
        <p class="side-sub">${sc.subtitle}</p>
        <div class="principle-box">
          <strong>工作原理</strong>
          <p>${escapeHtml(sc.principle)}</p>
        </div>
        <ul class="keypoint-list">${sc.keyPoints.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>

        <h4>快速上手</h4>
        <ul class="howto-list">
          <li><b>手动连线</b>：点击起点端子 → 点击终点端子；或按住端子拖拽到目标端子。</li>
          <li><b>操作开关</b>：点击 86 型面板大翘板切换通断（下方铭牌实时显示档位）；勾选“内部触点透视”可查看内部触点原理；点击断路器 C16 扳手可分/合闸。</li>
          <li><b>修改/删除导线</b>：点击导线选中后换色，或按 Delete / 双击导线删除。Ctrl+Z 撤销。</li>
          <li><b>安全试验</b>：故意把火线和零线短接，观察断路器自动跳闸与复位流程。</li>
        </ul>
        <div class="btn-row">
          <button class="btn btn-primary btn-block" id="btn-start-tutorial">📘 进入分步接线教程</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-block" id="btn-show-ref">查看/隐藏标准接线参考表</button>
        </div>
        <div id="ref-wiring-table" class="hidden ref-table-box">
          <table class="mini-table">
            <thead><tr><th>起点</th><th>终点</th><th>线色</th></tr></thead>
            <tbody>${sc.wiringTable.map((r) => `<tr><td>${escapeHtml(r[0])}</td><td>${escapeHtml(r[1])}</td><td>${escapeHtml(r[2])}</td></tr>`).join('')}</tbody>
          </table>
          <div class="principle-svg-box">${sc.schematicSvg}</div>
        </div>
      </div>`;
  }
}
