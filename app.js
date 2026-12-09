const $ = id => document.getElementById(id);

let courses = [];
let activeCourse = null;
let activeStageIndex = 0;
let returnTo = 'home';

const sections = ['home', 'safetyView', 'medicalView', 'courseList', 'courseDetail', 'stageDetail', 'timerView'];

function show(id) {
  sections.forEach(section => $(section)?.classList.toggle('hidden', section !== id));
  window.scrollTo(0, 0);
}

// Navigation
$('courses')?.addEventListener('click', () => show('courseList'));
$('safety')?.addEventListener('click', () => show('safetyView'));
$('medical')?.addEventListener('click', () => show('medicalView'));
$('timer')?.addEventListener('click', () => { returnTo = 'home'; show('timerView'); });
$('backCourses')?.addEventListener('click', () => show('courseList'));
$('backFromTimer')?.addEventListener('click', () => show(returnTo));
$('backStage')?.addEventListener('click', () => show('courseDetail'));
$('openTimer')?.addEventListener('click', () => { returnTo = 'courseDetail'; show('timerView'); });
document.querySelectorAll('[data-home]').forEach(button => button.addEventListener('click', () => show('home')));

// Easter egg
let logoTapCount = 0;
let logoTapReset = null;
function triggerEasterEgg() {
  logoTapCount++;
  clearTimeout(logoTapReset);
  logoTapReset = setTimeout(() => { logoTapCount = 0; }, 3000);
  if (logoTapCount >= 3) {
    logoTapCount = 0;
    const message = $('easterEggMessage');
    if (!message) return;
    message.hidden = false;
    message.classList.add('show');
    setTimeout(() => { message.classList.remove('show'); message.hidden = true; }, 2200);
  }
}
$('easterEggTrigger')?.addEventListener('click', triggerEasterEgg);
$('easterEggTrigger')?.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    triggerEasterEgg();
  }
});

// Medical checklist
const medicalChecks = [...document.querySelectorAll('[data-med-check]')];
function updateMedicalProgress() {
  const done = medicalChecks.filter(check => check.checked).length;
  const total = medicalChecks.length;
  if ($('medicalProgress')) $('medicalProgress').textContent = `${done} of ${total} items verified`;
  if ($('medicalStatus')) $('medicalStatus').textContent = done === total && total > 0 ? 'Complete' : 'Not complete';
  if ($('medicalProgressBar')) $('medicalProgressBar').style.width = `${total ? (done / total * 100) : 0}%`;
}
medicalChecks.forEach(check => check.addEventListener('change', updateMedicalProgress));
$('newMedicalBriefing')?.addEventListener('click', () => {
  if (!window.confirm('Start a new medical briefing? This clears all entered information and checklist marks.')) return;
  document.querySelectorAll('#medicalView input, #medicalView textarea').forEach(field => {
    if (field.type === 'checkbox') field.checked = false;
    else field.value = '';
  });
  updateMedicalProgress();
});
updateMedicalProgress();

// Course loading and navigation
function makeTileIcon(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'tile-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const paths = {
    course: ['M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3', 'M9 3h6v4H9z', 'M8 12h8', 'M8 16h8'],
    stage: ['M9 3h6v4H9z', 'M7 7v14h10V7', 'm9 14 2 2 4-4']
  };
  (paths[kind] || paths.course).forEach(d => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
  });
  return svg;
}

function renderCourses() {
  const root = $('courseButtons');
  if (!root) return;
  root.replaceChildren();
  courses.forEach(course => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    const span = document.createElement('span');
    const name = document.createElement('b');
    name.textContent = course.name;
    const small = document.createElement('small');
    small.textContent = course.rounds || 'Qualification course';
    span.append(name, small);
    button.append(makeTileIcon('course'), span);
    button.append(document.createTextNode(' ›'));
    button.addEventListener('click', () => openCourse(course));
    root.append(button);
  });
}

function openCourse(course) {
  activeCourse = course;
  activeStageIndex = 0;
  if ($('courseTitle')) $('courseTitle').textContent = course.name;
  if ($('courseMeta')) $('courseMeta').textContent = course.rounds || '';
  if ($('courseStandard')) $('courseStandard').textContent = course.standard || '';
  renderStages();
  show('courseDetail');
}

function renderStages() {
  const root = $('stages');
  if (!root || !activeCourse) return;
  root.replaceChildren();
  (activeCourse.stages || []).forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    const span = document.createElement('span');
    const title = document.createElement('b');
    title.textContent = item.title || `Stage ${index + 1}`;
    const small = document.createElement('small');
    small.textContent = Number.isFinite(item.parSeconds) ? `PAR: ${item.parSeconds} seconds` : 'No PAR time';
    span.append(title, small);
    button.append(makeTileIcon('stage'), span);
    button.append(document.createTextNode(' ›'));
    button.addEventListener('click', () => openStage(item, index));
    root.append(button);
  });
}

function openStage(item, index) {
  activeStageIndex = index;
  if ($('stageHeading')) $('stageHeading').textContent = item.title || `Stage ${index + 1}`;
  if ($('stageDescriptionDisplay')) $('stageDescriptionDisplay').textContent = item.description || 'Briefing details have not been added.';

  const round = $('stageRoundSelect');
  const target = $('stageTargetSelect');
  const par = $('stageParInput');
  if (round) round.value = '1';
  if (target) target.value = '1';
  if (par) par.value = Number.isFinite(item.parSeconds) ? String(item.parSeconds) : '';

  if (window.__stageTimerSet) window.__stageTimerSet(Number.isFinite(item.parSeconds) ? item.parSeconds : 60);
  updateStageNavigation();
  show('stageDetail');
}

function updateStageNavigation() {
  const list = activeCourse?.stages || [];
  const previous = $('previousStage');
  const next = $('nextStage');
  if (previous) previous.disabled = activeStageIndex <= 0;
  if (next) next.textContent = activeStageIndex >= list.length - 1 ? 'Back to Course ›' : 'Continue to Next Stage ›';
}
$('previousStage')?.addEventListener('click', () => {
  if (activeStageIndex > 0) openStage(activeCourse.stages[activeStageIndex - 1], activeStageIndex - 1);
});
$('nextStage')?.addEventListener('click', () => {
  const list = activeCourse?.stages || [];
  if (activeStageIndex < list.length - 1) openStage(list[activeStageIndex + 1], activeStageIndex + 1);
  else show('courseDetail');
});

async function loadCourseData() {
  try {
    const response = await fetch('./stages.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Unable to load stage data');
    courses = await response.json();
    renderCourses();
  } catch (error) {
    console.warn(error);
  }
}
loadCourseData();

// Shared timer utilities
window.formatTime = function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
};

let sharedAudioContext = null;
function playTone(duration = 0.3, frequency = 1500) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    sharedAudioContext ||= new AudioContext();
    if (sharedAudioContext.state === 'suspended') sharedAudioContext.resume();
    const now = sharedAudioContext.currentTime;
    const oscillator = sharedAudioContext.createOscillator();
    const gain = sharedAudioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.3, now);
    oscillator.connect(gain);
    gain.connect(sharedAudioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch (_) {}
}

function setupTimer(config) {
  let display = config.display;
  let status = config.status;
  let presets = config.presets;
  let start = config.start;
  let reset = config.reset;

  if (!display) display = $(config.displayId);
  if (!status) status = $(config.statusId);
  if (!presets) presets = $(config.presetsId);
  if (!start) start = $(config.startId);
  if (!reset) reset = $(config.resetId);
  if (!display || !presets || !start || !reset) return null;
  if (!status) {
    status = document.createElement('p');
    status.id = config.statusId || `${config.key}Status`;
    status.className = 'timer-status';
    display.insertAdjacentElement('afterend', status);
  }

  const presetValues = config.presetValues || [60, 35, 25, 15, 10, 8, 6, 5, 4, 3];
  presetValues.forEach(seconds => {
    if (!presets.querySelector(`button[data-seconds="${seconds}"]`)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset';
      button.dataset.seconds = String(seconds);
      button.textContent = window.formatTime(seconds);
      button.setAttribute('aria-pressed', 'false');
      presets.append(button);
    }
  });

  let selectedSeconds = config.initialSeconds || 60;
  let remainingMs = selectedSeconds * 1000;
  let startedAt = 0;
  let frame = 0;
  let phase = 'ready';
  let pausedPhase = null;
  let parEnabled = false;
  let delayedEnabled = false;

  function setStatus(text) {
    status.textContent = text;
    status.dataset.state = text.toLowerCase();
  }

  function render(left = remainingMs) {
    const safeLeft = Math.max(0, left);
    if (phase === 'prestart') {
      display.textContent = `${Math.ceil(safeLeft / 1000)}s`;
    } else if (!Number.isInteger(selectedSeconds) || selectedSeconds % 1 !== 0) {
      const hundredths = Math.ceil(safeLeft / 10);
      const seconds = Math.floor(hundredths / 100);
      display.textContent = `${window.formatTime(seconds)}.${String(hundredths % 100).padStart(2, '0')}`;
    } else if (config.allowPar && parEnabled) {
      display.textContent = `${(Math.ceil(safeLeft / 100) / 10).toFixed(1)}s`;
    } else {
      display.textContent = window.formatTime(safeLeft / 1000);
    }
  }

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function select(seconds) {
    stopFrame();
    selectedSeconds = Math.round(Number(seconds) * 100) / 100;
    remainingMs = selectedSeconds * 1000;
    startedAt = 0;
    phase = 'ready';
    pausedPhase = null;
    start.textContent = 'Start';
    setStatus('Ready');
    presets.querySelectorAll('[data-seconds]').forEach(button => {
      const selected = Number(button.dataset.seconds) === selectedSeconds;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    render();
  }

  function ensurePreset(seconds) {
    let button = presets.querySelector(`button[data-seconds="${Number(seconds)}"]`);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset';
      button.dataset.seconds = String(Number(seconds));
      button.textContent = window.formatTime(seconds);
      button.setAttribute('aria-pressed', 'false');
      presets.append(button);
    }
    return button;
  }

  function beginTimed(now) {
    phase = 'running';
    remainingMs = selectedSeconds * 1000;
    startedAt = now;
    setStatus(config.allowPar && parEnabled ? 'PAR Time running' : 'Running');
    if (config.allowPar && parEnabled) playTone();
  }

  function draw(now) {
    const left = Math.max(0, remainingMs - (now - startedAt));
    render(left);

    if (left <= 0) {
      if (phase === 'prestart') {
        beginTimed(now);
        frame = requestAnimationFrame(draw);
        return;
      }
      if (phase === 'running') {
        phase = 'complete';
        remainingMs = 0;
        start.textContent = 'Start';
        setStatus('Complete');
        render(0);
        playTone();
        return;
      }
    }

    if (phase === 'running' || phase === 'prestart') frame = requestAnimationFrame(draw);
  }

  presets.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !presets.contains(button)) return;

    if (button.dataset.seconds) {
      event.preventDefault();
      event.stopImmediatePropagation();
      select(Number(button.dataset.seconds));
      return;
    }

    if (config.allowPar) {
      const label = (button.getAttribute('aria-label') || button.textContent || '').toLowerCase();
      if (label.includes('par time')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        parEnabled = !parEnabled;
        button.textContent = `PAR Time: ${parEnabled ? 'On' : 'Off'}`;
        button.classList.toggle('selected', parEnabled);
        button.setAttribute('aria-pressed', String(parEnabled));
        select(selectedSeconds);
        return;
      }
    }

    if (config.allowDelayed) {
      const label = (button.getAttribute('aria-label') || button.textContent || '').toLowerCase();
      if (label.includes('delayed')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        delayedEnabled = !delayedEnabled;
        button.textContent = `Delayed Start: ${delayedEnabled ? 'On' : 'Off'}`;
        button.classList.toggle('selected', delayedEnabled);
        button.setAttribute('aria-pressed', String(delayedEnabled));
        select(selectedSeconds);
      }
    }
  }, true);

  if (config.allowPar && !presets.querySelector('[aria-label*="PAR Time" i]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preset';
    button.setAttribute('aria-label', 'PAR Time');
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'PAR Time: Off';
    presets.append(button);
  }

  if (config.allowDelayed && !presets.querySelector('[aria-label="Delayed Start"]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preset';
    button.setAttribute('aria-label', 'Delayed Start');
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'Delayed Start: Off';
    presets.append(button);
  }

  if (config.allowCustom) {
    let form = presets.nextElementSibling;
    if (!form || form.tagName !== 'FORM') {
      form = document.createElement('form');
      form.setAttribute('aria-label', 'Enter a custom timer duration');
      form.style.cssText = 'display:flex;flex-wrap:wrap;align-items:end;justify-content:center;gap:8px;margin:12px 0';
      const field = document.createElement('div');
      field.style.cssText = 'display:grid;gap:5px;min-width:180px;text-align:left';
      const label = document.createElement('label');
      label.textContent = 'Custom time (seconds)';
      label.htmlFor = `${display.id}-custom-time`;
      const input = document.createElement('input');
      input.id = `${display.id}-custom-time`;
      input.type = 'text';
      input.inputMode = 'decimal';
      input.placeholder = '0.00';
      const setButton = document.createElement('button');
      setButton.type = 'submit';
      setButton.className = 'secondary';
      setButton.textContent = 'Set time';
      field.append(label, input);
      form.append(field, setButton);
      presets.insertAdjacentElement('afterend', form);
    }
    const input = form.querySelector('input');
    if (input) {
      form.addEventListener('submit', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const value = input.value.trim();
        if (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0) {
          input.setCustomValidity('Enter a positive time in seconds, with no more than two decimal places.');
          input.reportValidity();
          return;
        }
        input.setCustomValidity('');
        select(Math.round(Number(value) * 100) / 100);
      }, true);
      input.addEventListener('input', () => input.setCustomValidity(''));
    }
  }

  start.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (phase === 'running' || phase === 'prestart') {
      remainingMs = Math.max(0, remainingMs - (performance.now() - startedAt));
      pausedPhase = phase;
      phase = 'paused';
      stopFrame();
      start.textContent = 'Resume';
      setStatus('Paused');
      render();
      return;
    }

    if (phase === 'paused') {
      phase = pausedPhase;
      pausedPhase = null;
      startedAt = performance.now();
      start.textContent = 'Pause';
      setStatus(phase === 'prestart' ? 'Get ready' : (config.allowPar && parEnabled ? 'PAR Time running' : 'Running'));
      frame = requestAnimationFrame(draw);
      return;
    }

    stopFrame();
    if (config.allowDelayed && delayedEnabled) {
      phase = 'prestart';
      remainingMs = 3000;
      startedAt = performance.now();
      setStatus('Get ready');
    } else {
      beginTimed(performance.now());
    }
    pausedPhase = null;
    start.textContent = 'Pause';
    render();
    frame = requestAnimationFrame(draw);
  }, true);

  reset.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    select(selectedSeconds);
  }, true);

  select(selectedSeconds);

  return {
    select,
    ensurePreset,
    reset: () => select(selectedSeconds)
  };
}

// Standalone timer
const standalone = setupTimer({
  key: 'standalone',
  displayId: 'standaloneDisplay',
  statusId: 'standaloneTimerStatus',
  presetsId: 'standalonePresets',
  startId: 'standaloneTimerStart',
  resetId: 'standaloneTimerReset',
  allowPar: true,
  allowDelayed: true,
  allowCustom: true,
  initialSeconds: 60
});

// Stage timer
const stage = setupTimer({
  key: 'stage',
  displayId: 'stageClockDisplay',
  statusId: 'stageTimerStatus',
  presetsId: 'stagePresets',
  startId: 'stageTimerStart',
  resetId: 'stageTimerReset',
  allowPar: false,
  allowDelayed: false,
  allowCustom: false,
  initialSeconds: 60
});

if (stage) {
  window.__stageTimerSet = seconds => {
    stage.ensurePreset(seconds);
    stage.select(seconds);
  };
}

// Service worker
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(() => { if ($('status')) $('status').textContent = 'Offline ready'; })
      .catch(() => { if ($('status')) $('status').textContent = 'Offline unavailable'; });
  });
}
