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
    $('drillEdit').hidden = drill.source === 'code';
    $('drillEdit').onclick = () => openEditor(drill);
    $('drillDetailBack').onclick = () => show('drillLibraryScreen');
    show('drillDetailScreen');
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