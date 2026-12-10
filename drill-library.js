
(() => {
  const $ = id => document.getElementById(id);
  const key = 'rangeBuddyDrillLibrary';
  const categories = ['Foundationals','Movement & Transitions','Low-Light','Team Training','Other'];
  let entries = [];
  let editingId = null;
  let query = '';
  let filter = 'All';
  const read = () => {
    try {
      entries = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(entries)) entries = [];
      entries = entries.filter(item => item.category !== 'Decision-Making');
      entries.forEach(item => { if (item.category === 'Fundamentals') item.category = 'Foundationals'; });
      entries = entries.filter(item => item.name !== 'Bill Drill' || item.sourceId === 'bill-drill' || item.id === 'builtin-bill-drill');
      const foundationalReferences = [
        {
          id: 'builtin-bill-drill',
          sourceId: 'bill-drill',
          name: 'Bill Drill',
          category: 'Foundationals',
          focus: 'Developing consistent visual confirmation, grip and connection, and trigger control.',
          logistics: 'One USPSA cardboard target.',
          safety: 'Obey all applicable range safety rules and commands.',
          notes: '',
          updatedAt: '2026-12-10T00:00:00.000Z'
        },
        {
          id: 'builtin-blake-drill',
          sourceId: 'blake-drill',
          name: 'Blake Drill',
          category: 'Foundationals',
          focus: 'Developing consistent visual confirmation and target-to-target transitions.',
          logistics: 'Three USPSA cardboard targets.',
          safety: 'Obey all applicable range safety rules and commands.',
          notes: '',
          updatedAt: '2026-12-10T00:00:00.000Z'
        }
      ];
      foundationalReferences.forEach(reference => {
        const index = entries.findIndex(item => item.sourceId === reference.sourceId);
        if (index === -1) entries.push(reference);
        else entries[index] = { ...entries[index], ...reference };
      });
      const billDrillReferences = [
        {
          id: 'builtin-pistol-bill-drill',
          sourceId: 'pistol-bill-drill',
          name: 'Pistol Bill Drill Rundown',
          category: 'Movement & Transitions',
          focus: 'Developing consistent visual confirmation, grip and connection, and trigger control.',
          logistics: 'One USPSA cardboard target.',
          safety: 'Obey all applicable range safety rules and commands.',
          notes: '',
          updatedAt: '2026-12-10T00:00:00.000Z'
        },
        {
          id: 'builtin-rifle-bill-drill',
          sourceId: 'rifle-bill-drill',
          name: 'Rifle Bill Drill Rundown',
          category: 'Movement & Transitions',
          focus: 'Developing consistent visual confirmation and stable rifle handling in a multi-distance training context.',
          logistics: 'One USPSA cardboard target.',
          safety: 'Obey all applicable range safety rules and commands.',
          notes: '',
          updatedAt: '2026-12-10T00:00:00.000Z'
        }
      ];
      billDrillReferences.forEach(reference => {
        const index = entries.findIndex(item => item.sourceId === reference.sourceId);
        if (index === -1) entries.push(reference);
        else entries[index] = { ...entries[index], ...reference };
      });
      const elPresidente = {
        id: 'builtin-uspsa-99-11',
        sourceId: 'uspsa-99-11',
        name: 'El Presidente — USPSA Classifier 99-11',
        category: 'Movement & Transitions',
        focus: 'Maintaining a consistent visual confirmation standard while moving through the drill. Weapons handling and reload mechanics.',
        logistics: 'Three USPSA cardboard targets; 12 rounds.',
        safety: 'Obey the 180-degree rule and all applicable range safety rules and commands.',
        notes: '',
        sourceUrl: 'https://uspsa.org/classifiers',
        sourceLabel: 'Official USPSA Classifier Library',
        updatedAt: '2026-12-09T00:00:00.000Z'
      };
      const elPresidenteIndex = entries.findIndex(item => item.sourceId === 'uspsa-99-11');
      if (elPresidenteIndex === -1) entries.push(elPresidente);
      else entries[elPresidenteIndex] = { ...entries[elPresidenteIndex], ...elPresidente };
      localStorage.setItem(key, JSON.stringify(entries));
    } catch (_) { entries = []; }
  };
  const save = () => localStorage.setItem(key, JSON.stringify(entries));
  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render() {
    const root = $('drillEntries');
    if (!root) return;
    root.replaceChildren();
    const found = entries.filter(item => (filter === 'All' || item.category === filter) &&
      [item.name,item.category,item.focus].join(' ').toLowerCase().includes(query.toLowerCase()));
    if (!found.length) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = entries.length ? 'No matching references. Try another search or category.' : 'Your library is empty. Add your first drill reference.';
      root.append(p);
      return;
    }
    found.sort((a,b) => a.name.localeCompare(b.name)).forEach(item => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'drill-entry';
      const icon = document.createElement('span'); icon.textContent = '▤'; icon.style.color = 'var(--gold)';
      const body = document.createElement('span'); body.style.flex = '1';
      const title = document.createElement('strong'); title.textContent = item.name;
      const sub = document.createElement('small'); sub.textContent = item.category + ' · ' + (item.focus || 'No focus summary');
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
    $('drillCategory').value = item?.category || categories[0];
    $('drillSetupTargets').value = item?.setupTargets || '';
    $('drillRoundGear').value = item?.roundGear || '';
    $('drillStartPosition').value = item?.startPosition || '';
    $('drillProcedure').value = item?.procedure || '';
    $('drillScoringPar').value = item?.scoringPar || '';
    $('drillDelete').classList.toggle('hidden', !item);
    show('drillEditorScreen');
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
    if (item.sourceUrl) {
      const source = document.createElement('section'); source.className = 'drill-detail-block';
      const heading = document.createElement('h3'); heading.textContent = 'Official Source';
      const link = document.createElement('a'); link.href = item.sourceUrl; link.textContent = item.sourceLabel || 'Open source'; link.target = '_blank'; link.rel = 'noopener noreferrer';
      source.append(heading, link); root.append(source);
    }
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
            <label>Misses <span>−10 points each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="misses"></label>
            <label>No-shoots <span>−10 points each</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-hf="noShoots"></label>
          </div>
        </fieldset>
        </fieldset>
        <label>Total points</label><input type="number" min="0" step="any" inputmode="decimal" placeholder="Example: 120" data-hf="points">
        <label>Time (seconds)</label><input type="number" min="0" step="any" inputmode="decimal" placeholder="Example: 18.45" data-hf="time">
        <div class="hit-factor-result" aria-live="polite"><span>HIT FACTOR</span><strong data-hf="result">—</strong><small data-hf="explanation">Enter points and time to calculate.</small></div>
        <button class="secondary" type="button" data-hf="clear">Clear</button>
      </div>
      <p class="tiny muted">Formula: total points ÷ elapsed time = hit factor (points per second).</p>`;
    root.append(calculator);
    window.initRangeBuddyHitFactorCalculator?.(calculator);
    $('drillEdit').onclick = () => editor(item);
    show('drillDetailScreen');
  }
  function init() {
    read();
    const category = $('drillFilter');
    categories.forEach(name => { const option = document.createElement('option'); option.value=name; option.textContent=name; category.append(option); });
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
      const item = {id:editingId || String(Date.now()),name:$('drillName').value.trim(),category:$('drillCategory').value,setupTargets:$('drillSetupTargets').value.trim(),roundGear:$('drillRoundGear').value.trim(),startPosition:$('drillStartPosition').value.trim(),procedure:$('drillProcedure').value.trim(),scoringPar:$('drillScoringPar').value.trim(),updatedAt:new Date().toISOString()};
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
