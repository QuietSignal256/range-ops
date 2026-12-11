(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'rangeBuddyDrillLibrary';
  const categories = ['Foundational Skills', 'Movement & Transitions', 'Team'];
  const fields = [
    ['setupTargets', 'Setup & Targets'],
    ['roundGear', 'Round Count & Gear'],
    ['startPosition', 'Start Position'],
    ['procedure', 'Procedure (Course of Fire)'],
    ['scoringPar', 'Scoring & Par Time']
  ];
  let drills = [];
  let codeDrills = [];
  // Prefer a device-saved entry when its name matches a built-in reference.
  // This prevents older locally saved copies from appearing beside built-ins.
  const allDrills = () => {
    const byName = new Map();
    codeDrills.forEach(drill => {
      const key = drill.name.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
      if (key && !byName.has(key)) byName.set(key, drill);
    });
    drills.forEach(drill => {
      const key = drill.name.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
      if (!key) return;
      const builtin = byName.get(key);
      // Keep device-saved drill content, but preserve the built-in category.
      // This prevents older saved copies from moving Team drills out of Team.
      byName.set(key, builtin ? {...drill, category: builtin.category} : drill);
    });
    return [...byName.values()];
  };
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
  const show = (id, historyMode = 'push') => {
    ['home','hitFactorScreen','shotTimerScreen','safetyView','medicalView','courseList','courseDetail','stageDetail','drillLibraryScreen','drillEditorScreen','drillDetailScreen']
      .forEach(section => $(section)?.classList.toggle('hidden', section !== id));

    // Match the app-wide navigation state so the phone/browser Back button
    // can restore Drill Library screens through the shared popstate handler.
    const state = {
      rangeBuddy: true,
      section: id,
      courseIndex: -1,
      stageIndex: 0
    };
    if (historyMode === 'push') history.pushState(state, '', window.location.href);
    else if (historyMode === 'replace') history.replaceState(state, '', window.location.href);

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
    // Every drill gets the same calculator, performance log, and session notes.
    addBillDrillPerformanceTools(root, drill);
    addDrillSessionNotes(root, drill);
    $('drillEdit').hidden = drill.source === 'code';
    $('drillEdit').onclick = () => openEditor(drill);
    $('drillDetailBack').onclick = () => show('drillLibraryScreen', 'replace');
    show('drillDetailScreen');
  }

  function addDrillSessionNotes(root, drill) {
    const section = document.createElement('section');
    section.className = 'drill-session-notes';
    section.innerHTML = `
      <h3>SESSION NOTES</h3>
      <p class="muted">Record a date and notes from each training session. Entries are saved on this device.</p>
      <form class="drill-session-notes-form" data-session-form>
        <label>Date<input type="date" data-session-date required></label>
        <label>Notes<textarea data-session-text rows="3" placeholder="Add notes from this session..." required></textarea></label>
        <input type="hidden" data-session-edit-id>
        <div class="drill-log-actions">
          <button class="primary" type="submit" data-session-submit>Save Session</button>
          <button class="secondary" type="button" data-session-cancel hidden>Cancel Edit</button>
        </div>
      </form>
      <div data-session-list></div>`;
    root.append(section);

    const form = section.querySelector('[data-session-form]');
    const dateInput = section.querySelector('[data-session-date]');
    const notesInput = section.querySelector('[data-session-text]');
    const editInput = section.querySelector('[data-session-edit-id]');
    const submitButton = section.querySelector('[data-session-submit]');
    const cancelButton = section.querySelector('[data-session-cancel]');
    const list = section.querySelector('[data-session-list]');
    const storageKey = 'rangeBuddySessionNotes:' + drill.id;

    const readEntries = () => {
      try {
        const entries = JSON.parse(localStorage.getItem(storageKey) || '[]');
        return Array.isArray(entries) ? entries.filter(entry =>
          entry && typeof entry.id === 'string' &&
          typeof entry.date === 'string' && typeof entry.notes === 'string'
        ) : [];
      } catch (_) { return []; }
    };
    const writeEntries = entries => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(entries));
        return true;
      } catch (_) {
        alert('Could not save session notes on this device. Check available browser storage.');
        return false;
      }
    };
    const resetForm = () => {
      form.reset();
      editInput.value = '';
      submitButton.textContent = 'Save Session';
      cancelButton.hidden = true;
    };
    const renderEntries = () => {
      const entries = readEntries().sort((a,b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      list.replaceChildren();
      if (!entries.length) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = 'No session notes yet. Add your first session above.';
        list.append(empty);
        return;
      }
      entries.forEach(entry => {
        const card = document.createElement('article');
        card.className = 'drill-session-note-entry';
        const date = document.createElement('strong');
        date.textContent = entry.date;
        const notes = document.createElement('p');
        notes.textContent = entry.notes;
        const actions = document.createElement('div');
        actions.className = 'drill-log-actions';
        const edit = makeButton('Edit', 'secondary drill-row-action', () => {
          dateInput.value = entry.date;
          notesInput.value = entry.notes;
          editInput.value = entry.id;
          submitButton.textContent = 'Save Changes';
          cancelButton.hidden = false;
          dateInput.focus();
        });
        const remove = makeButton('Delete', 'secondary drill-row-action', () => {
          if (!confirm('Delete this session note?')) return;
          if (writeEntries(readEntries().filter(item => item.id !== entry.id))) {
            if (editInput.value === entry.id) resetForm();
            renderEntries();
          }
        });
        actions.append(edit, remove);
        card.append(date, notes, actions);
        list.append(card);
      });
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      const date = dateInput.value;
      const notes = notesInput.value.trim();
      if (!date || !notes) {
        alert('Enter a date and session notes.');
        return;
      }
      const entries = readEntries();
      const editing = editInput.value;
      const now = Date.now();
      let updated;
      if (editing) {
        if (!entries.some(entry => entry.id === editing)) {
          alert('That session note could not be found. Please add it again.');
          resetForm();
          renderEntries();
          return;
        }
        updated = entries.map(entry => entry.id === editing
          ? {...entry, date, notes, updatedAt: now} : entry);
      } else {
        updated = [...entries, {
          id: window.crypto?.randomUUID ? crypto.randomUUID() : String(now) + Math.random(),
          date, notes, createdAt: now
        }];
      }
      if (writeEntries(updated)) {
        resetForm();
        renderEntries();
      }
    });
    cancelButton.addEventListener('click', resetForm);
    renderEntries();
  }

  function addBillDrillPerformanceTools(root, drill) {
    const section = document.createElement('section');
    section.className = 'drill-performance';
    section.innerHTML = `
      <h3>HIT FACTOR CALCULATOR</h3>
      <p class="muted">Calculate a hit factor here. Calculator results are not added to your log automatically.</p>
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
        <div class="hf-time-strings" data-hf-time-strings>
          <div class="hf-time-row" data-hf-time-row>
            <label for="drillHfTime">String 1 time (seconds)</label><input id="drillHfTime" data-hf="time" type="number" min="0" step="any" inputmode="decimal" placeholder="Example: 2.35">
          </div>
        </div>
        <button class="secondary" type="button" data-hf="addTimeString">Add string</button>
        <div class="hit-factor-result" aria-live="polite"><span>HIT FACTOR</span><strong data-hf="result">—</strong><small data-hf="explanation">Enter points and a time greater than zero.</small></div>
        <div class="drill-log-actions"><button class="secondary" type="button" data-hf="clear">Clear Calculator</button></div>
      </div>
      <div class="drill-performance-log">
        <h3>PERFORMANCE LOG</h3>
        <p class="muted">Enter the date and hit factor manually. This log is separate from the calculator.</p>
        <form class="drill-manual-log-form" data-manual-log-form>
          <label>Date<input type="date" data-log-date required></label>
          <label>Hit Factor<input type="number" data-log-factor min="0" step="0.001" inputmode="decimal" placeholder="Example: 5.432" required></label>
          <input type="hidden" data-log-edit-id>
          <div class="drill-log-actions">
            <button class="primary" type="submit" data-log-submit>Add Entry</button>
            <button class="secondary" type="button" data-log-cancel hidden>Cancel Edit</button>
          </div>
        </form>
        <div data-bill-log></div>
      </div>`;
    root.append(section);
    const calculator = section.querySelector('[data-bill-hf]');
    window.initRangeBuddyHitFactorCalculator?.(calculator);
    const logRoot = section.querySelector('[data-bill-log]');
    const form = section.querySelector('[data-manual-log-form]');
    const dateInput = section.querySelector('[data-log-date]');
    const factorInput = section.querySelector('[data-log-factor]');
    const editInput = section.querySelector('[data-log-edit-id]');
    const submitButton = section.querySelector('[data-log-submit]');
    const cancelButton = section.querySelector('[data-log-cancel]');
    const storageKey = 'rangeBuddyPerformanceLog:' + drill.id;
    const readLog = () => {
      try {
        const entries = JSON.parse(localStorage.getItem(storageKey) || '[]');
        return Array.isArray(entries) ? entries.filter(entry =>
          entry && typeof entry.id === 'string' &&
          typeof entry.date === 'string' &&
          Number.isFinite(Number(entry.hitFactor)) && Number(entry.hitFactor) >= 0
        ) : [];
      } catch (_) { return []; }
    };
    const writeLog = entries => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(entries));
        return true;
      } catch (_) {
        alert('Could not save the performance log on this device. Check available browser storage.');
        return false;
      }
    };
    const resetForm = () => {
      form.reset();
      editInput.value = '';
      submitButton.textContent = 'Add Entry';
      cancelButton.hidden = true;
    };
    const renderLog = () => {
      const entries = readLog().sort((a,b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      logRoot.replaceChildren();
      if (!entries.length) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = 'No performances recorded yet. Add your first entry above.';
        logRoot.append(empty);
        return;
      }
      const table = document.createElement('table');
      table.className = 'drill-performance-table';
      const thead = document.createElement('thead');
      const header = document.createElement('tr');
      ['Date','Hit Factor','Actions'].forEach(label => {
        const th = document.createElement('th'); th.textContent = label; header.append(th);
      });
      thead.append(header); table.append(thead);
      const tbody = document.createElement('tbody');
      entries.forEach(entry => {
        const row = document.createElement('tr');
        const date = document.createElement('td'); date.textContent = entry.date;
        const factor = document.createElement('td'); factor.textContent = Number(entry.hitFactor).toFixed(3);
        const actions = document.createElement('td');
        const edit = makeButton('Edit','secondary drill-row-action',() => {
          dateInput.value = entry.date;
          factorInput.value = String(entry.hitFactor);
          editInput.value = entry.id;
          submitButton.textContent = 'Save Changes';
          cancelButton.hidden = false;
          dateInput.focus();
        });
        const remove = makeButton('Delete','secondary drill-row-action',() => {
          if (!confirm('Delete this performance entry?')) return;
          const remaining = readLog().filter(item => item.id !== entry.id);
          if (writeLog(remaining)) {
            if (editInput.value === entry.id) resetForm();
            renderLog();
          }
        });
        actions.append(edit,remove);
        row.append(date,factor,actions); tbody.append(row);
      });
      table.append(tbody); logRoot.append(table);
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      const date = dateInput.value;
      const hitFactor = Number(factorInput.value);
      if (!date || factorInput.value === '' || !Number.isFinite(hitFactor) || hitFactor < 0) {
        alert('Enter a valid date and a hit factor of zero or greater.');
        return;
      }
      const entries = readLog();
      const editing = editInput.value;
      const now = Date.now();
      let updated;
      if (editing) {
        updated = entries.map(entry => entry.id === editing
          ? {...entry,date,hitFactor,updatedAt:now} : entry);
        if (!entries.some(entry => entry.id === editing)) {
          alert('That log entry could not be found. Please add it again.');
          resetForm();
          renderLog();
          return;
        }
      } else {
        updated = [...entries,{id:window.crypto?.randomUUID ? crypto.randomUUID() : String(now)+Math.random(),date,hitFactor,createdAt:now}];
      }
      if (writeLog(updated)) {
        resetForm();
        renderLog();
      }
    });
    cancelButton.addEventListener('click', resetForm);
    renderLog();
  }

  $('drillLibraryLink')?.addEventListener('click', () => { render(); show('drillLibraryScreen'); });
  $('drillBackHome')?.addEventListener('click', () => show('home', 'replace'));
  $('drillCancel')?.addEventListener('click', () => { render(); show('drillLibraryScreen', 'replace'); });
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
    save(); setCategory(drill.category); show('drillLibraryScreen', 'replace');
  });
  $('drillDelete')?.addEventListener('click', () => {
    if (!editingId || !confirm('Delete this drill? This cannot be undone.')) return;
    drills = drills.filter(item => item.id !== editingId);
    save(); render(); show('drillLibraryScreen', 'replace');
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