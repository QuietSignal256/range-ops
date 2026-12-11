(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'rangeBuddyDrillLibrary';
  const categories = ['Foundational Skills', 'Movement & Transitions'];
  const fields = [
    ['setupTargets', 'Setup & Targets'],
    ['roundGear', 'Round Count & Gear'],
    ['startPosition', 'Start Position'],
    ['procedure', 'Procedure (Course of Fire)'],
    ['scoringPar', 'Scoring & Par Time']
  ];
  let drills = [];
  let codeDrills = [];
  const allDrills = () => [...codeDrills, ...drills];
  let activeCategory = 'All';
  let editingId = null;

  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(value) ? value.filter(item => item && typeof item.name === 'string') : [];
    } catch (_) { return []; }
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(drills)); }
    catch (_) { alert('Could not save drills on this device. Check available browser storage.'); }
  };
  const show = id => {
    ['home','hitFactorScreen','shotTimerScreen','safetyView','medicalView','courseList','courseDetail','stageDetail','drillLibraryScreen','drillEditorScreen','drillDetailScreen']
      .forEach(section => $(section)?.classList.toggle('hidden', section !== id));
    window.scrollTo(0, 0);
  };
  const makeButton = (label, className, action) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = className; button.textContent = label;
    button.addEventListener('click', action);
    return button;
  };
  function render() {
    const root = $('drillEntries');
    if (!root) return;
    root.replaceChildren();
    const query = ($('drillSearch')?.value || '').trim().toLocaleLowerCase();
    const available = allDrills();
    const matches = available.filter(drill =>
      (activeCategory === 'All' || drill.category === activeCategory) &&
      drill.name.toLocaleLowerCase().includes(query)
    );
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.className = 'muted drill-empty';
      empty.textContent = available.length ? 'No drills match your search.' : 'Your drill library is empty. Add entries to drills.js in the app code, or use Add Drill.';
      root.append(empty);
      return;
    }
    matches.sort((a,b) => a.name.localeCompare(b.name));
    matches.forEach(drill => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'tile drill-entry';
      const title = document.createElement('strong'); title.textContent = drill.name;
      const meta = document.createElement('small'); meta.textContent = drill.category;
      const wrap = document.createElement('span'); wrap.append(title, meta);
      button.append(wrap, document.createTextNode(' ›'));
      button.addEventListener('click', () => openDetail(drill.id));
      root.append(button);
    });
  }
  function setCategory(category) {
    activeCategory = category;
    document.querySelectorAll('[data-drill-category]').forEach(button =>
      button.classList.toggle('active', button.dataset.drillCategory === category));
    render();
  }
  function openEditor(drill) {
    editingId = drill?.id || null;
    $('drillEditorTitle').textContent = drill ? 'Edit Drill' : 'Add Drill';
    $('drillCategory').value = drill?.category || (activeCategory === 'All' ? categories[0] : activeCategory);
    $('drillName').value = drill?.name || '';
    $('drillSetupTargets').value = drill?.setupTargets || '';
    $('drillRoundGear').value = drill?.roundGear || '';
    $('drillStartPosition').value = drill?.startPosition || '';
    $('drillProcedure').value = drill?.procedure || '';
    $('drillScoringPar').value = drill?.scoringPar || '';
    $('drillDelete').hidden = !drill;
    show('drillEditorScreen');
  }
  function openDetail(id) {
    const drill = allDrills().find(item => item.id === id);
    if (!drill) return;
    $('drillDetailTitle').textContent = drill.name;
    $('drillDetailCategory').textContent = drill.category.toUpperCase();
    const root = $('drillDetailContent'); root.replaceChildren();
    fields.forEach(([key,label]) => {
      const section = document.createElement('section'); section.className = 'drill-detail-block';
      const heading = document.createElement('h3'); heading.textContent = label;
      const value = document.createElement('p'); value.textContent = drill[key] || 'Not entered.';
      section.append(heading,value); root.append(section);
    });
    if (drill.id === 'bill-drill' || drill.name.trim().toLocaleLowerCase() === 'bill drill') {
      addBillDrillPerformanceTools(root, drill);
    }
    $('drillEdit').hidden = drill.source === 'code';
    $('drillEdit').onclick = () => openEditor(drill);
    $('drillDetailBack').onclick = () => show('drillLibraryScreen');
    show('drillDetailScreen');
  }

  function addBillDrillPerformanceTools(root, drill) {
    const section = document.createElement('section');
    section.className = 'drill-performance';
    section.innerHTML = `
      <h3>HIT FACTOR CALCULATOR</h3>
      <p class="muted">Enter points and elapsed time, or use the hit breakdown. Save each result to the performance log below.</p>
      <div class="hit-factor-card" data-bill-hf>
        <fieldset class="hf-breakdown"><legend>Hit breakdown</legend>
          <div class="hf-hit-grid">
            <label>Alpha <span>5 points each</span><input data-hf="alpha" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
            <label>Charlie <span>3 points each</span><input data-hf="charlie" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
            <label>Delta <span>1 point each</span><input data-hf="delta" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
          </div>
          <div class="hf-hit-grid hf-penalty-grid">
            <label>Misses <span>−10 points each</span><input data-hf="misses" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
            <label>No-shoots <span>−10 points each</span><input data-hf="noShoots" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
          </div>
        </fieldset>
        <label>Total points</label><input data-hf="points" type="number" min="0" step="any" inputmode="decimal" placeholder="Enter total points">
        <label>Time (seconds)</label><input data-hf="time" type="number" min="0" step="any" inputmode="decimal" placeholder="Example: 2.35">
        <div class="hit-factor-result" aria-live="polite"><span>HIT FACTOR</span><strong data-hf="result">—</strong><small data-hf="explanation">Enter points and time to calculate.</small></div>
        <div class="drill-log-actions"><button class="secondary" type="button" data-hf="clear">Clear</button><button class="primary" type="button" data-save-bill-result>Save Result to Log</button></div>
      </div>
      <div class="drill-performance-log">
        <h3>PERFORMANCE LOG</h3>
        <div data-bill-log></div>
      </div>`;
    root.append(section);
    const calculator = section.querySelector('[data-bill-hf]');
    window.initRangeBuddyHitFactorCalculator?.(calculator);
    const logRoot = section.querySelector('[data-bill-log]');
    const storageKey = 'rangeBuddyPerformanceLog:' + drill.id;
    const readLog = () => {
      try {
        const entries = JSON.parse(localStorage.getItem(storageKey) || '[]');
        return Array.isArray(entries) ? entries : [];
      } catch (_) { return []; }
    };
    const renderLog = () => {
      const entries = readLog().sort((a,b) => b.createdAt - a.createdAt);
      logRoot.replaceChildren();
      if (!entries.length) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = 'No performances recorded yet.';
        logRoot.append(empty);
        return;
      }
      const table = document.createElement('table');
      table.className = 'drill-performance-table';
      const thead = document.createElement('thead');
      const header = document.createElement('tr');
      ['Date','Hit Factor'].forEach(label => {
        const th = document.createElement('th'); th.textContent = label; header.append(th);
      });
      thead.append(header); table.append(thead);
      const tbody = document.createElement('tbody');
      entries.forEach(entry => {
        const row = document.createElement('tr');
        const date = document.createElement('td'); date.textContent = entry.date;
        const factor = document.createElement('td'); factor.textContent = Number(entry.hitFactor).toFixed(3);
        row.append(date,factor); tbody.append(row);
      });
      table.append(tbody); logRoot.append(table);
    };
    section.querySelector('[data-save-bill-result]').addEventListener('click', () => {
      const value = calculator.querySelector('[data-hf="result"]')?.textContent || '';
      const hitFactor = Number(value);
      if (!value || value === '—' || !Number.isFinite(hitFactor)) {
        alert('Enter valid points and a time greater than zero before saving.');
        return;
      }
      const now = new Date();
      const date = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
      const entries = readLog();
      entries.push({date,hitFactor,createdAt:now.getTime()});
      try {
        localStorage.setItem(storageKey,JSON.stringify(entries));
        renderLog();
      } catch (_) {
        alert('Could not save the performance log on this device. Check available browser storage.');
      }
    });
    renderLog();
  }

  $('drillLibraryLink')?.addEventListener('click', () => { render(); show('drillLibraryScreen'); });
  $('drillBackHome')?.addEventListener('click', () => show('home'));
  $('drillCancel')?.addEventListener('click', () => { render(); show('drillLibraryScreen'); });
  $('drillAdd')?.addEventListener('click', () => openEditor(null));
  $('drillSearch')?.addEventListener('input', render);
  document.querySelectorAll('[data-drill-category]').forEach(button =>
    button.addEventListener('click', () => setCategory(button.dataset.drillCategory)));
  $('drillForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const name = $('drillName').value.trim();
    if (!name) { $('drillName').focus(); return; }
    const drill = {
      id: editingId || (window.crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
      name, category: $('drillCategory').value,
      setupTargets: $('drillSetupTargets').value.trim(),
      roundGear: $('drillRoundGear').value.trim(),
      startPosition: $('drillStartPosition').value.trim(),
      procedure: $('drillProcedure').value.trim(),
      scoringPar: $('drillScoringPar').value.trim()
    };
    if (editingId) drills = drills.map(item => item.id === editingId ? drill : item);
    else drills.push(drill);
    save(); setCategory(drill.category); show('drillLibraryScreen');
  });
  $('drillDelete')?.addEventListener('click', () => {
    if (!editingId || !confirm('Delete this drill? This cannot be undone.')) return;
    drills = drills.filter(item => item.id !== editingId);
    save(); render(); show('drillLibraryScreen');
  });
  codeDrills = (Array.isArray(window.RANGE_BUDDY_BUILTIN_DRILLS) ? window.RANGE_BUDDY_BUILTIN_DRILLS : [])
    .filter(item => item && typeof item.name === 'string')
    .map((item, index) => ({
      ...item,
      id: item.id || 'code-drill-' + index,
      category: categories.includes(item.category) ? item.category : categories[0],
      source: 'code'
    }));
  drills = read().map(item => ({ ...item, source: 'device' }));
  render();
})();