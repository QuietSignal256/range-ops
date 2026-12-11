(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const storageKey = 'rangeBuddyDrillLibrary';
  const categories = ['Fundamentals', 'Movement & Transitions', 'Low-Light', 'Team Training', 'Other'];
  let entries = [];
  let editingId = null;
  let query = '';
  let filter = 'All';

  const safeRead = () => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (_) {
      return [];
    }
  };

  const safeWrite = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      return true;
    } catch (_) {
      return false;
    }
  };

  const normalize = item => ({
    ...item,
    id: String(item.id || item.sourceId || item.name),
    name: String(item.name || '').trim(),
    category: categories.includes(item.category) ? item.category :
      (item.category === 'Foundationals' ? 'Fundamentals' :
      (typeof item.category === 'string' && item.category.trim() ? item.category : 'Other')),
    focus: typeof item.focus === 'string' ? item.focus :
      (typeof item.summary === 'string' ? item.summary : ''),
    notes: typeof item.notes === 'string' ? item.notes : ''
  });

  function loadEntries() {
    const saved = safeRead()
      .filter(item => item && typeof item === 'object' && !Array.isArray(item) &&
        typeof item.name === 'string' && item.name.trim())
      .map(normalize);

    const builtins = Array.isArray(window.RANGE_BUDDY_BUILTIN_DRILLS)
      ? window.RANGE_BUDDY_BUILTIN_DRILLS
          .filter(item => item && typeof item === 'object' && typeof item.name === 'string')
          .map(normalize)
      : [];

    // Merge built-ins with device-saved edits without duplicating their source records.
    const mergedBuiltins = builtins.map(builtin => {
      const existing = saved.find(item =>
        (builtin.sourceId && item.sourceId === builtin.sourceId) || item.id === builtin.id
      );
      return existing
        ? { ...builtin, ...existing, sourceId: builtin.sourceId || existing.sourceId }
        : builtin;
    });
    const customEntries = saved.filter(item =>
      !builtins.some(builtin =>
        (builtin.sourceId && item.sourceId === builtin.sourceId) || item.id === builtin.id
      )
    );

    // Keep the previously requested Bill Drill and Blake Drill removals in effect.
    entries = [...mergedBuiltins, ...customEntries]
      .filter(item => !/bill\\s*drill|blake\\s*drill/i.test(item.name));

    // Persist the merged list and purge any legacy removed entries from this device.
    safeWrite();
  }

  function show(id) {
    if (typeof window.show === 'function') window.show(id);
    else {
      ['home', 'drillLibraryScreen', 'drillEditorScreen', 'drillDetailScreen']
        .forEach(section => $(section)?.classList.toggle('hidden', section !== id));
      window.scrollTo(0, 0);
    }
  }

  function ensureCategoryControl() {
    const form = $('drillForm');
    if (!form || $('drillCategory')) return;
    const label = document.createElement('label');
    label.textContent = 'Category';
    const select = document.createElement('select');
    select.id = 'drillCategory';
    select.name = 'category';
    categories.forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      select.append(option);
    });
    label.append(select);
    const nameField = $('drillName')?.closest('label');
    if (nameField?.parentNode) nameField.parentNode.insertBefore(label, nameField.nextSibling);
    else form.insertBefore(label, form.firstChild);
  }

  function disableProcedureFields() {
    ['drillSetupTargets', 'drillRoundGear', 'drillStartPosition', 'drillProcedure', 'drillScoringPar']
      .forEach(id => {
        const field = $(id);
        const label = field?.closest('label');
        if (label) label.hidden = true;
        if (field) {
          field.disabled = true;
          field.value = '';
        }
      });
  }

  function render() {
    const root = $('drillEntries');
    if (!root) return;
    root.replaceChildren();

    const term = query.toLowerCase();
    const found = entries.filter(item =>
      (filter === 'All' || item.category === filter) &&
      [item.name, item.category, item.focus, item.notes].join(' ').toLowerCase().includes(term)
    ).sort((a, b) => a.name.localeCompare(b.name));

    if (!found.length) {
      const message = document.createElement('p');
      message.className = 'muted';
      message.textContent = entries.length
        ? 'No matching references. Try another search or category.'
        : 'Your library is empty. Add a reference to get started.';
      root.append(message);
      return;
    }

    found.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'drill-entry';
      const icon = document.createElement('span');
      icon.textContent = '\u25a4';
      icon.style.color = 'var(--gold)';
      const body = document.createElement('span');
      body.style.flex = '1';
      const title = document.createElement('strong');
      title.textContent = item.name;
      const subtitle = document.createElement('small');
      subtitle.textContent = item.category + ' \u00b7 ' + (item.focus || 'Reference');
      body.append(title, subtitle);
      button.append(icon, body);
      button.addEventListener('click', () => openDetail(item.id));
      root.append(button);
    });
  }

  function openLibrary() {
    render();
    show('drillLibraryScreen');
  }

  function openEditor(item) {
    editingId = item ? item.id : null;
    ensureCategoryControl();
    disableProcedureFields();
    $('drillEditorTitle').textContent = item ? 'Edit Reference' : 'Add Reference';
    $('drillName').value = item?.name || '';
    $('drillCategory').value = item?.category || 'Other';
    $('drillDelete').hidden = !item;
    show('drillEditorScreen');
  }

  function addTextBlock(root, heading, value) {
    if (!value) return;
    const section = document.createElement('section');
    section.className = 'drill-detail-block';
    const title = document.createElement('h3');
    title.textContent = heading;
    const text = document.createElement('p');
    text.textContent = value;
    section.append(title, text);
    root.append(section);
  }

  function openDetail(id) {
    const item = entries.find(entry => entry.id === id);
    if (!item) return;
    $('drillDetailTitle').textContent = item.name;
    $('drillDetailCategory').textContent = item.category;
    const root = $('drillDetailContent');
    root.replaceChildren();
    addTextBlock(root, 'Training Focus', item.focus);
    addTextBlock(root, 'Administrative Notes', item.notes);
    if (item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl)) {
      const section = document.createElement('section');
      section.className = 'drill-detail-block';
      const title = document.createElement('h3');
      title.textContent = 'Reference Link';
      const link = document.createElement('a');
      link.href = item.sourceUrl;
      link.textContent = item.sourceLabel || 'Open source';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      section.append(title, link);
      root.append(section);
    }
    $('drillEdit').onclick = () => openEditor(item);
    show('drillDetailScreen');
  }

  function init() {
    if (!$('drillLibraryScreen') || !$('drillForm')) return;
    ensureCategoryControl();
    disableProcedureFields();
    loadEntries();

    const category = $('drillFilter');
    if (category && category.options.length <= 1) {
      categories.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        category.append(option);
      });
    }

    const builtinNote = $('builtinUnavailable');
    if (builtinNote) builtinNote.hidden = Array.isArray(window.RANGE_BUDDY_BUILTIN_DRILLS) && window.RANGE_BUDDY_BUILTIN_DRILLS.length > 0;

    $('drillLibraryLink')?.addEventListener('click', openLibrary);
    $('drillBackHome')?.addEventListener('click', () => show('home'));
    $('drillAdd')?.addEventListener('click', () => openEditor(null));
    $('drillSearch')?.addEventListener('input', event => {
      query = event.target.value || '';
      render();
    });
    category?.addEventListener('change', event => {
      filter = event.target.value || 'All';
      render();
    });
    $('drillCancel')?.addEventListener('click', openLibrary);
    $('drillBackList')?.addEventListener('click', openLibrary);
    $('drillDetailBack')?.addEventListener('click', openLibrary);

    $('drillForm')?.addEventListener('submit', event => {
      event.preventDefault();
      const name = $('drillName').value.trim();
      if (!name) return;
      const categoryValue = $('drillCategory')?.value || 'Other';
      const previous = entries.find(item => item.id === editingId);
      const item = normalize({
        ...(previous || {}),
        id: editingId || String(Date.now()),
        name,
        category: categoryValue,
        focus: previous?.focus || '',
        notes: previous?.notes || '',
        updatedAt: new Date().toISOString()
      });
      if (editingId) entries = entries.map(old => old.id === editingId ? item : old);
      else entries.push(item);
      if (!safeWrite()) {
        window.alert('The reference could not be saved on this device. Check available storage.');
        return;
      }
      openLibrary();
    });

    $('drillDelete')?.addEventListener('click', () => {
      if (!editingId || !window.confirm('Delete this reference from this device?')) return;
      entries = entries.filter(item => item.id !== editingId);
      safeWrite();
      openLibrary();
    });

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();