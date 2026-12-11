(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const STORAGE_KEY = 'rangeBuddyDrillLibrary';
  const HIDDEN_BUILTINS_KEY = 'rangeBuddyHiddenBuiltinReferences';
  const CATEGORIES = ['Fundamentals', 'Movement & Transitions', 'Low-Light', 'Team Training', 'Other'];
  const LEGACY_PROCEDURE_FIELDS = [
    'drillSetupTargets', 'drillRoundGear', 'drillStartPosition',
    'drillProcedure', 'drillScoringPar'
  ];

  let entries = [];
  let editingId = null;
  let activeQuery = '';
  let activeFilter = 'All';

  function readArray(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      console.warn('A saved Drill Library list could not be read.', error);
      return [];
    }
  }

  function writeArray(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn('The Drill Library could not be saved on this device.', error);
      return false;
    }
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'ref-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function normalize(item) {
    const category = CATEGORIES.includes(item.category)
      ? item.category
      : (item.category === 'Foundationals' ? 'Fundamentals' : 'Other');

    return {
      ...item,
      id: String(item.id || item.sourceId || makeId()),
      name: String(item.name || '').trim(),
      category,
      focus: typeof item.focus === 'string' ? item.focus : (typeof item.summary === 'string' ? item.summary : ''),
      notes: typeof item.notes === 'string' ? item.notes : '',
      sourceUrl: typeof item.sourceUrl === 'string' ? item.sourceUrl : '',
      sourceLabel: typeof item.sourceLabel === 'string' ? item.sourceLabel : '',
      sourceId: typeof item.sourceId === 'string' ? item.sourceId : ''
    };
  }

  function getBuiltins() {
    return Array.isArray(window.RANGE_BUDDY_BUILTIN_DRILLS)
      ? window.RANGE_BUDDY_BUILTIN_DRILLS
          .filter(item => item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim())
          .map(normalize)
      : [];
  }

  function loadEntries() {
    const saved = readArray(STORAGE_KEY)
      .filter(item => item && typeof item === 'object' && !Array.isArray(item) && typeof item.name === 'string' && item.name.trim())
      .map(normalize);
    const builtins = getBuiltins();
    const hiddenBuiltins = new Set(readArray(HIDDEN_BUILTINS_KEY).map(String));

    const mergedBuiltins = builtins
      .filter(item => !hiddenBuiltins.has(item.id) && !(item.sourceId && hiddenBuiltins.has(item.sourceId)))
      .map(builtin => {
        const savedVersion = saved.find(item =>
          item.id === builtin.id || (builtin.sourceId && item.sourceId === builtin.sourceId)
        );
        return savedVersion
          ? normalize({ ...builtin, ...savedVersion, id: builtin.id, sourceId: builtin.sourceId || savedVersion.sourceId })
          : builtin;
      });

    const customEntries = saved.filter(item =>
      !builtins.some(builtin =>
        item.id === builtin.id || (builtin.sourceId && item.sourceId === builtin.sourceId)
      )
    );

    // Keep previously removed reference names out of both built-in and device-saved data.
    const retainedBuiltins = mergedBuiltins.filter(item => !/bill\\s*drill|blake\\s*drill/i.test(item.name));
    const retainedCustom = customEntries.filter(item => !/bill\\s*drill|blake\\s*drill/i.test(item.name));
    entries = [...retainedBuiltins, ...retainedCustom];
  }

  function showScreen(id) {
    if (typeof window.show === 'function') {
      window.show(id);
      return;
    }
    ['home', 'drillLibraryScreen', 'drillEditorScreen', 'drillDetailScreen']
      .forEach(section => $(section)?.classList.toggle('hidden', section !== id));
    window.scrollTo(0, 0);
  }

  function addField({ id, labelText, type = 'textarea', placeholder = '', maxLength = 1600 }) {
    const form = $('drillForm');
    if (!form || $(id)) return $(id);

    const label = document.createElement('label');
    label.append(document.createTextNode(labelText));
    let field;
    if (type === 'input' || type === 'url') {
      field = document.createElement('input');
      field.type = type === 'url' ? 'url' : 'text';
    } else {
      field = document.createElement('textarea');
      field.rows = 3;
    }
    field.id = id;
    field.maxLength = maxLength;
    field.placeholder = placeholder;
    label.append(field);

    const actions = form.querySelector('.drill-actions');
    form.insertBefore(label, actions || null);
    return field;
  }

  function setupEditor() {
    const form = $('drillForm');
    if (!form) return;

    LEGACY_PROCEDURE_FIELDS.forEach(id => {
      const field = $(id);
      const label = field?.closest('label');
      if (label) label.hidden = true;
      if (field) {
        field.disabled = true;
        field.value = '';
      }
    });

    const nameLabel = $('drillName')?.closest('label');
    if (nameLabel?.firstChild) nameLabel.firstChild.textContent = 'Reference Name';

    if (!$('drillCategory')) {
      const label = document.createElement('label');
      label.append(document.createTextNode('Category'));
      const select = document.createElement('select');
      select.id = 'drillCategory';
      select.name = 'category';
      CATEGORIES.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        select.append(option);
      });
      label.append(select);
      const nameField = $('drillName')?.closest('label');
      form.insertBefore(label, nameField?.nextSibling || form.firstChild);
    }

    addField({ id: 'drillFocus', labelText: 'Training Focus', placeholder: 'Describe the general skill area or learning objective.', maxLength: 1600 });
    addField({ id: 'drillNotes', labelText: 'Administrative Notes', placeholder: 'Add instructor notes, planning details, or recordkeeping information.', maxLength: 2000 });
    addField({ id: 'drillSourceLabel', labelText: 'Reference Link Label', type: 'input', placeholder: 'Example: Official reference' });
    addField({ id: 'drillSourceUrl', labelText: 'Reference URL', type: 'url', placeholder: 'https://example.com' });

    const note = form.nextElementSibling;
    if (note && note.classList.contains('tiny')) {
      note.textContent = 'Use this library for reference titles, general training focus, administrative notes, and source links.';
    }
  }

  function updateFilterOptions() {
    const select = $('drillFilter');
    if (!select) return;
    select.replaceChildren();
    ['All', ...CATEGORIES].forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category === 'All' ? 'All categories' : category;
      select.append(option);
    });
    select.value = CATEGORIES.includes(activeFilter) ? activeFilter : 'All';
  }

  function render() {
    const root = $('drillEntries');
    if (!root) return;
    root.replaceChildren();

    const term = activeQuery.trim().toLocaleLowerCase();
    const found = entries
      .filter(item => activeFilter === 'All' || item.category === activeFilter)
      .filter(item => [item.name, item.category, item.focus, item.notes, item.sourceLabel].join(' ').toLocaleLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (!found.length) {
      const message = document.createElement('p');
      message.className = 'muted';
      message.textContent = entries.length
        ? 'No matching references. Try another search or category.'
        : 'Your library is empty. Select Add Drill Reference to create your first entry.';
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
      subtitle.textContent = item.category + ' · ' + (item.focus || 'Reference entry');
      body.append(title, subtitle);
      button.append(icon, body);
      button.addEventListener('click', () => openDetail(item.id));
      root.append(button);
    });
  }

  function openLibrary() {
    updateFilterOptions();
    render();
    showScreen('drillLibraryScreen');
  }

  function openEditor(item) {
    editingId = item ? item.id : null;
    $('drillEditorTitle').textContent = item ? 'Edit Reference' : 'Add Drill Reference';
    $('drillName').value = item?.name || '';
    $('drillCategory').value = item?.category || 'Other';
    $('drillFocus').value = item?.focus || '';
    $('drillNotes').value = item?.notes || '';
    $('drillSourceLabel').value = item?.sourceLabel || '';
    $('drillSourceUrl').value = item?.sourceUrl || '';
    $('drillDelete').hidden = !item;
    showScreen('drillEditorScreen');
  }

  function addDetailBlock(root, heading, value) {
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
    addDetailBlock(root, 'Training Focus', item.focus);
    addDetailBlock(root, 'Administrative Notes', item.notes);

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
    showScreen('drillDetailScreen');
  }

  function persistEntries() {
    if (!writeArray(STORAGE_KEY, entries)) {
      window.alert('The reference could not be saved on this device. Check available storage and try again.');
      return false;
    }
    return true;
  }

  function init() {
    if (!$('drillLibraryScreen') || !$('drillForm')) return;
    setupEditor();
    loadEntries();
    updateFilterOptions();

    const builtinNote = $('builtinUnavailable');
    if (builtinNote) builtinNote.hidden = getBuiltins().length > 0;

    $('drillLibraryLink')?.addEventListener('click', openLibrary);
    $('drillBackHome')?.addEventListener('click', () => showScreen('home'));
    $('drillAdd')?.addEventListener('click', () => openEditor(null));
    $('drillSearch')?.addEventListener('input', event => {
      activeQuery = event.target.value || '';
      render();
    });
    $('drillFilter')?.addEventListener('change', event => {
      activeFilter = event.target.value || 'All';
      render();
    });
    $('drillCancel')?.addEventListener('click', openLibrary);
    $('drillDetailBack')?.addEventListener('click', openLibrary);

    $('drillForm')?.addEventListener('submit', event => {
      event.preventDefault();
      const name = $('drillName').value.trim();
      const category = CATEGORIES.includes($('drillCategory').value) ? $('drillCategory').value : 'Other';
      if (/bill\\s*drill|blake\\s*drill/i.test(name)) {
        window.alert('That reference was previously removed from this library and cannot be added here.');
        $('drillName').focus();
        return;
      }
      const sourceUrl = $('drillSourceUrl').value.trim();
      const sourceLabel = $('drillSourceLabel').value.trim();

      if (!name) {
        $('drillName').focus();
        return;
      }
      if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
        window.alert('Enter a complete reference link beginning with https:// or http://.');
        $('drillSourceUrl').focus();
        return;
      }

      const duplicate = entries.find(item =>
        item.id !== editingId && item.name.toLocaleLowerCase() === name.toLocaleLowerCase()
      );
      if (duplicate) {
        window.alert('A reference with that name already exists. Open the existing entry to edit it instead.');
        return;
      }

      const previous = entries.find(item => item.id === editingId);
      const item = normalize({
        ...(previous || {}),
        id: editingId || makeId(),
        name,
        category,
        focus: $('drillFocus').value.trim(),
        notes: $('drillNotes').value.trim(),
        sourceLabel,
        sourceUrl,
        updatedAt: new Date().toISOString()
      });

      if (editingId) entries = entries.map(entry => entry.id === editingId ? item : entry);
      else entries.push(item);

      if (!persistEntries()) return;
      openLibrary();
    });

    $('drillDelete')?.addEventListener('click', () => {
      if (!editingId) return;
      const item = entries.find(entry => entry.id === editingId);
      if (!item || !window.confirm('Delete this reference from this device?')) return;

      const builtin = getBuiltins().find(entry =>
        entry.id === item.id || (entry.sourceId && entry.sourceId === item.sourceId)
      );
      entries = entries.filter(entry => entry.id !== editingId);
      if (!persistEntries()) return;

      if (builtin) {
        const hidden = new Set(readArray(HIDDEN_BUILTINS_KEY).map(String));
        hidden.add(builtin.id);
        if (builtin.sourceId) hidden.add(builtin.sourceId);
        if (!writeArray(HIDDEN_BUILTINS_KEY, [...hidden])) {
          window.alert('The reference was removed from the current list, but the hidden-reference setting could not be saved.');
        }
      }
      openLibrary();
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();