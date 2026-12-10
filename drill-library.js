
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
      if (!entries.some(item => item.sourceId === 'uspsa-99-11')) {
        entries.push({
          id: 'builtin-uspsa-99-11',
          sourceId: 'uspsa-99-11',
          name: 'El Presidente — USPSA Classifier 99-11',
          category: 'Movement & Transitions',
          focus: 'A standardized USPSA classifier reference. Use this entry to identify the classifier and document a training session at a high level. Consult the official USPSA source for the current course specifications and scoring requirements.',
          logistics: 'Approved range facility; qualified range officer and appropriate supervision; verify all target, equipment, and range requirements directly against the current official classifier and local range procedures before scheduling.',
          safety: 'Follow current USPSA rules, range commands, and local range SOP. The designated range officer controls the session. Confirm range boundaries, emergency communications, and the facility medical plan before training.',
          notes: 'Instructor reference: review the official classifier document before the session. Use the journal or local training records for attendance, date, and post-session observations. This card intentionally does not reproduce course-of-fire procedures.',
          sourceUrl: 'https://uspsa.org/classifiers',
          sourceLabel: 'Official USPSA Classifier Library',
          updatedAt: '2026-12-09T00:00:00.000Z'
        });
      }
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
    $('drillFocus').value = item?.focus || '';
    $('drillLogistics').value = item?.logistics || '';
    $('drillSafety').value = item?.safety || '';
    $('drillInstructorNotes').value = item?.notes || '';
    $('drillDelete').classList.toggle('hidden', !item);
    show('drillEditorScreen');
  }
  function detail(id) {
    const item = entries.find(entry => entry.id === id);
    if (!item) return;
    $('drillDetailTitle').textContent = item.name;
    $('drillDetailCategory').textContent = item.category;
    const root = $('drillDetailContent'); root.replaceChildren();
    [['Training Focus',item.focus],['Logistical Requirements',item.logistics],['Safety & Administrative Notes',item.safety],['Instructor Notes',item.notes]].forEach(([heading,value]) => {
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
      const item = {id:editingId || String(Date.now()),name:$('drillName').value.trim(),category:$('drillCategory').value,focus:$('drillFocus').value.trim(),logistics:$('drillLogistics').value.trim(),safety:$('drillSafety').value.trim(),notes:$('drillInstructorNotes').value.trim(),updatedAt:new Date().toISOString()};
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
