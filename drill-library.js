
(() => {
  const $ = id => document.getElementById(id);
  const key = 'rangeBuddyDrillLibrary';
  const logKey = 'rangeBuddyDrillResultLogs';
  const categories = ['Foundationals','Movement & Transitions','Low-Light','Team Training','Other'];
  let entries = [];
  let editingId = null;
  let query = '';
  let filter = 'All';

  const readLogs = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(logKey) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (_) {
      return {};
    }
  };

  const writeLogs = (logs) => {
    try { localStorage.setItem(logKey, JSON.stringify(logs)); }
    catch (_) {}
  };

  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const read = () => {
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(key) || '[]');
    } catch (_) {
      saved = [];
    }

    // Ignore invalid saved rows instead of allowing one bad record to break the library.
    entries = Array.isArray(saved)
      ? saved.filter(item => item && typeof item === 'object' && !Array.isArray(item) &&
          typeof item.name === 'string' && item.name.trim())
          .map(item => ({
            ...item,
            id: String(item.id || item.sourceId || item.name),
            category: typeof item.category === 'string' && item.category ? item.category : categories[0],
            focus: typeof item.focus === 'string' ? item.focus : ''
          }))
      : [];

    entries = entries.filter(item => item.category !== 'Decision-Making');
    entries.forEach(item => { if (item.category === 'Fundamentals') item.category = 'Foundationals'; });
    // Remove every Bill Drill variant from the library, regardless of who created it.
    const isBillDrill = item => /bill\s*drill/i.test(String(item?.name || ''));
    entries = entries.filter(item => !isBillDrill(item));
    // Remove every Blake Drill variant from saved and built-in library entries.
    const isBlakeDrill = item => /blake\s*drill/i.test(String(item?.name || ''));
    entries = entries.filter(item => !isBlakeDrill(item));

    // A missing or invalid built-in collection should not prevent saved references from loading.
    const builtins = Array.isArray(window.RANGE_BUDDY_BUILTIN_DRILLS)
      ? window.RANGE_BUDDY_BUILTIN_DRILLS.filter(item =>
          item && typeof item === 'object' && !Array.isArray(item) &&
          typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim() &&
          !isBillDrill(item) && !isBlakeDrill(item))
      : [];

    builtins.forEach(reference => {
      const index = entries.findIndex(item => item.sourceId === reference.sourceId || item.id === reference.id);
      if (index === -1) entries.push({ ...reference, updatedAt: new Date().toISOString() });
      else entries[index] = { ...entries[index], ...reference, updatedAt: entries[index].updatedAt || new Date().toISOString() };
    });

    try { localStorage.setItem(key, JSON.stringify(entries)); } catch (_) {}
  };
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(entries)); } catch (_) {}
  };

  function render() {
    const root = $('drillEntries');
    if (!root) return;
    root.replaceChildren();
    const found = entries.filter(item => item && (filter === 'All' || item.category === filter) &&
      [item.name || '', item.category || '', item.focus || ''].join(' ').toLowerCase().includes(query.toLowerCase()));
    if (!found.length) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = entries.length ? 'No matching references. Try another search or category.' : 'Your library is empty. Add your first drill reference.';
      root.append(p);
      return;
    }
    found.sort((a,b) => String(a.name || '').localeCompare(String(b.name || ''))).forEach(item => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'drill-entry';
      const icon = document.createElement('span'); icon.textContent = '\u25a4'; icon.style.color = 'var(--gold)';
      const body = document.createElement('span'); body.style.flex = '1';
      const title = document.createElement('strong'); title.textContent = item.name;
      const sub = document.createElement('small'); sub.textContent = item.category + ' \u00b7 ' + (item.focus || 'No focus summary');
      body.append(title,sub); button.append(icon,body);
      button.addEventListener('click', () => detail(item.id));
      root.append(button);
    });
  }

  function openLibrary() { show('drillLibraryScreen'); render(); }

  function editor(item) {
    editingId = item ? item.id : null;
    $('drillEditorTitle').textContent = item ? 'Edit Reference' : 'Add Drill Reference';
    $('drillName').value = item?.name || '';
    if ($('drillCategory')) $('drillCategory').value = item?.category || categories[0];
    $('drillSetupTargets').value = item?.setupTargets || '';
    $('drillRoundGear').value = item?.roundGear || '';
    $('drillStartPosition').value = item?.startPosition || '';
    $('drillProcedure').value = item?.procedure || '';
    $('drillScoringPar').value = item?.scoringPar || '';
    $('drillDelete').classList.toggle('hidden', !item);
    show('drillEditorScreen');
  }

  function normalizeLogType(item) {
    if (item.resultLog === 'hf' || item.resultLog === 'go' || item.resultLog === 'time') return item.resultLog;
    if (item.resultLog === true) return 'go';
    return null;
  }

  function emptyRow(type) {
    if (type === 'hf') return { date: todayISO(), hf: '' };
    if (type === 'time') return { date: todayISO(), time: '' };
    return { name: '', result: '' };
  }

  function buildResultLog(item) {
    const type = normalizeLogType(item);
    if (!type) return null;

    const section = document.createElement('section');
    section.className = 'drill-detail-block drill-result-log';

    const heading = document.createElement('h3');
    heading.textContent = type === 'time' ? 'Timer Log' : 'Results Log';
    section.append(heading);

    const note = document.createElement('p');
    note.className = 'tiny muted';
    if (type === 'hf') note.textContent = 'Record date and hit factor. Data stays on this device only.';
    else if (type === 'time') note.textContent = 'Record date and time (seconds). Data stays on this device only.';
    else note.textContent = 'Record each shooter. Data stays on this device only.';
    section.append(note);

    const table = document.createElement('table');
    table.className = 'drill-go-table';
    if (type === 'hf') table.innerHTML = '<thead><tr><th>Date</th><th>HF Score</th><th></th></tr></thead>';
    else if (type === 'time') table.innerHTML = '<thead><tr><th>Date</th><th>Time (s)</th><th></th></tr></thead>';
    else table.innerHTML = '<thead><tr><th>Name</th><th>Result</th><th></th></tr></thead>';
    const tbody = document.createElement('tbody');
    table.append(tbody);
    section.append(table);

    const actions = document.createElement('div');
    actions.className = 'drill-log-actions';
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'secondary';
    addBtn.textContent = '+ Add row';
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'secondary';
    clearBtn.textContent = 'Clear log';
    actions.append(addBtn, clearBtn);
    section.append(actions);

    const logs = readLogs();
    let rows = Array.isArray(logs[item.id]) ? logs[item.id] : [];
    if (!rows.length) rows = [emptyRow(type)];

    const persist = () => {
      const all = readLogs();
      if (type === 'hf') all[item.id] = rows.map(r => ({ date: r.date || '', hf: r.hf || '' }));
      else if (type === 'time') all[item.id] = rows.map(r => ({ date: r.date || '', time: r.time || '' }));
      else all[item.id] = rows.map(r => ({ name: r.name || '', result: r.result || '' }));
      writeLogs(all);
    };

    const renderRows = () => {
      tbody.replaceChildren();
      rows.forEach((row, index) => {
        const tr = document.createElement('tr');

        if (type === 'hf' || type === 'time') {
          const dateTd = document.createElement('td');
          const dateInput = document.createElement('input');
          dateInput.type = 'date';
          dateInput.value = row.date || todayISO();
          dateInput.setAttribute('aria-label', 'Date');
          dateInput.addEventListener('input', () => {
            rows[index].date = dateInput.value;
            persist();
          });
          dateTd.append(dateInput);

          const valueTd = document.createElement('td');
          const valueInput = document.createElement('input');
          valueInput.type = 'number';
          valueInput.step = 'any';
          valueInput.inputMode = 'decimal';
          if (type === 'hf') {
            valueInput.placeholder = 'e.g. 12.450';
            valueInput.value = row.hf || '';
            valueInput.setAttribute('aria-label', 'Hit factor score');
            valueInput.addEventListener('input', () => {
              rows[index].hf = valueInput.value;
              persist();
            });
          } else {
            valueInput.placeholder = 'e.g. 2.45';
            valueInput.value = row.time || '';
            valueInput.setAttribute('aria-label', 'Time in seconds');
            valueInput.addEventListener('input', () => {
              rows[index].time = valueInput.value;
              persist();
            });
          }
          valueTd.append(valueInput);

          const removeTd = document.createElement('td');
          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'drill-row-remove';
          removeBtn.setAttribute('aria-label', 'Remove row');
          removeBtn.textContent = '\u00d7';
          removeBtn.addEventListener('click', () => {
            rows.splice(index, 1);
            if (!rows.length) rows.push(emptyRow(type));
            persist();
            renderRows();
          });
          removeTd.append(removeBtn);

          tr.append(dateTd, valueTd, removeTd);
        } else {
          const nameTd = document.createElement('td');
          const nameInput = document.createElement('input');
          nameInput.type = 'text';
          nameInput.placeholder = 'Shooter name';
          nameInput.value = row.name || '';
          nameInput.setAttribute('aria-label', 'Shooter name');
          nameInput.addEventListener('input', () => {
            rows[index].name = nameInput.value;
            persist();
          });
          nameTd.append(nameInput);

          const resultTd = document.createElement('td');
          const select = document.createElement('select');
          select.setAttribute('aria-label', 'Go or No-Go');
          [['', '\u2014'], ['go', 'Go'], ['no-go', 'No-Go']].forEach(([value, label]) => {
            const opt = document.createElement('option');
            opt.value = value;
            opt.textContent = label;
            select.append(opt);
          });
          select.value = row.result || '';
          select.addEventListener('change', () => {
            rows[index].result = select.value;
            persist();
          });
          resultTd.append(select);

          const removeTd = document.createElement('td');
          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'drill-row-remove';
          removeBtn.setAttribute('aria-label', 'Remove row');
          removeBtn.textContent = '\u00d7';
          removeBtn.addEventListener('click', () => {
            rows.splice(index, 1);
            if (!rows.length) rows.push(emptyRow(type));
            persist();
            renderRows();
          });
          removeTd.append(removeBtn);

          tr.append(nameTd, resultTd, removeTd);
        }

        tbody.append(tr);
      });
    };

    addBtn.addEventListener('click', () => {
      rows.push(emptyRow(type));
      persist();
      renderRows();
    });

    clearBtn.addEventListener('click', () => {
      if (!confirm('Clear this results log on this device?')) return;
      rows = [emptyRow(type)];
      persist();
      renderRows();
    });

    renderRows();
    return section;
  }

  function detail(id) {
    const item = entries.find(entry => entry.id === id);
    if (!item) return;
    $('drillDetailTitle').textContent = item.name;
    $('drillDetailCategory').textContent = item.category;
    const root = $('drillDetailContent'); root.replaceChildren();
    [['Setup & Targets',item.setupTargets],['Round Count & Gear',item.roundGear],['Start Position',item.startPosition],['Procedure (Course of Fire)',item.procedure],['Scoring & Par Time',item.scoringPar]].forEach(([heading,value]) => {
      const section = document.createElement('section'); section.className = 'drill-detail-block';
      const h = document.createElement('h3'); h.textContent = heading;
      const p = document.createElement('p'); p.textContent = value || 'Not provided.';
      section.append(h,p); root.append(section);
    });
    if (item.notes) {
      const notes = document.createElement('section');
      notes.className = 'drill-detail-block';
      const h = document.createElement('h3');
      h.textContent = 'Notes';
      const p = document.createElement('p');
      p.textContent = item.notes;
      notes.append(h, p);
      root.append(notes);
    }
    if (item.sourceUrl) {
      const source = document.createElement('section'); source.className = 'drill-detail-block';
      const heading = document.createElement('h3'); heading.textContent = 'Official Source';
      const link = document.createElement('a'); link.href = item.sourceUrl; link.textContent = item.sourceLabel || 'Open source'; link.target = '_blank'; link.rel = 'noopener noreferrer';
      source.append(heading, link); root.append(source);
    }

    if (!item.hideHitFactor) {
      const calculator = document.createElement('section');
      calculator.className = 'drill-detail-block drill-hit-factor';
      calculator.innerHTML = `
      <h3>Hit Factor Calculator</h3>
      <p class="tiny muted">Enter total points and elapsed time in seconds. Hit factor is points divided by time.</p>
      <div class="hit-factor-card" data-hit-factor-calculator>
        <fieldset class="hf-breakdown">
          <legend>Optional hit breakdown</legend>
          <p class="tiny muted">Enter hit counts to calculate points automatically, or skip this section and enter total points below.</p>
          <div class="hf-hit-grid">
            <label>Alpha <span>5 points each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="alpha"></label>
            <label>Charlie <span>3 points each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="charlie"></label>
            <label>Delta <span>1 point each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="delta"></label>
          </div>
        <fieldset class="hf-breakdown">
          <legend>Penalties</legend>
          <div class="hf-hit-grid">
            <label>Misses <span>\u221210 points each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="misses"></label>
            <label>No-shoots <span>\u221210 points each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="noShoots"></label>
          </div>
        </fieldset>
        </fieldset>
        <label>Total points</label><input type="number" min="0" step="any" inputmode="decimal" placeholder="Example: 120" data-hf="points">
        <label>Time (seconds)</label><input type="number" min="0" step="any" inputmode="decimal" placeholder="Example: 18.45" data-hf="time">
        <div class="hit-factor-result" aria-live="polite"><span>HIT FACTOR</span><strong data-hf="result">\u2014</strong><small data-hf="explanation">Enter points and time to calculate.</small></div>
        <button class="secondary" type="button" data-hf="clear">Clear</button>
      </div>
      <p class="tiny muted">Formula: total points \u00f7 elapsed time = hit factor (points per second).</p>`;
      root.append(calculator);
      window.initRangeBuddyHitFactorCalculator?.(calculator);
    }

    const log = buildResultLog(item);
    if (log) root.append(log);

    $('drillEdit').onclick = () => editor(item);
    show('drillDetailScreen');
  }

  function init() {
    const builtinNote = $('builtinUnavailable');
    if (builtinNote) {
      const hasBuiltins = Array.isArray(window.RANGE_BUDDY_BUILTIN_DRILLS) && window.RANGE_BUDDY_BUILTIN_DRILLS.some(item => item && typeof item.name === 'string' && item.name.trim());
      builtinNote.hidden = hasBuiltins;
    }
    read();
    const category = $('drillFilter');
    if (category) categories.forEach(name => { const option = document.createElement('option'); option.value=name; option.textContent=name; category.append(option); });
    $('drillLibraryLink')?.addEventListener('click', openLibrary);
    $('drillBackHome')?.addEventListener('click', () => show('home'));
    $('drillAdd')?.addEventListener('click', () => editor(null));
    $('drillSearch')?.addEventListener('input', event => { query=event.target.value; render(); });
    category?.addEventListener('change', event => { filter=event.target.value; render(); });
    $('drillCancel')?.addEventListener('click', openLibrary);
    $('drillBackList')?.addEventListener('click', openLibrary);
    $('drillDetailBack')?.addEventListener('click', openLibrary);
    $('drillForm')?.addEventListener('submit', event => {
      event.preventDefault();
      const item = {id:editingId || String(Date.now()),name:$('drillName').value.trim(),category:$('drillCategory')?.value || categories[0],setupTargets:$('drillSetupTargets').value.trim(),roundGear:$('drillRoundGear').value.trim(),startPosition:$('drillStartPosition').value.trim(),procedure:$('drillProcedure').value.trim(),scoringPar:$('drillScoringPar').value.trim(),updatedAt:new Date().toISOString()};
      if (!item.name) return;
      if (editingId) entries=entries.map(old => old.id===editingId ? item : old); else entries.push(item);
      save(); openLibrary();
    });
    $('drillDelete')?.addEventListener('click', () => {
      if (!editingId || !confirm('Delete this drill reference from this device?')) return;
      entries=entries.filter(item => item.id!==editingId); save(); openLibrary();
    });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
