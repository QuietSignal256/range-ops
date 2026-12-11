const $ = id => document.getElementById(id);

let courses = [];
let activeCourse = null;
let activeCourseIndex = -1;
let activeStageIndex = 0;

// Remove legacy timer markup so the application starts without timer screens or controls.
['timer', 'timerConcept', 'timerView'].forEach(id => $(id)?.remove());
document.querySelectorAll('.stage-layout, [data-timer]').forEach(element => element.remove());
document.querySelectorAll('script[src*="par-time"], script[src*="stage-par"]').forEach(script => script.remove());
const footerLabel = document.querySelector('footer span');
if (footerLabel) footerLabel.textContent = 'Reference tools';

const sections = ['home', 'hitFactorScreen', 'shotTimerScreen', 'safetyView', 'medicalView', 'courseList', 'courseDetail', 'stageDetail', 'drillLibraryScreen', 'drillEditorScreen', 'drillDetailScreen'];

// Keep the browser's history in sync with the app's in-page navigation.
function navigationState(id) {
  return {
    rangeBuddy: true,
    section: id,
    courseIndex: activeCourseIndex,
    stageIndex: activeStageIndex
  };
}

function show(id, historyMode = 'push') {
  sections.forEach(section => $(section)?.classList.toggle('hidden', section !== id));
  const state = navigationState(id);
  if (historyMode === 'push') history.pushState(state, '', window.location.href);
  else if (historyMode === 'replace') history.replaceState(state, '', window.location.href);
  window.scrollTo(0, 0);
}

function restoreNavigationState(state) {
  const id = sections.includes(state?.section) ? state.section : 'home';

  if (Number.isInteger(state?.courseIndex) && state.courseIndex >= 0 && state.courseIndex < courses.length) {
    activeCourseIndex = state.courseIndex;
    activeCourse = courses[activeCourseIndex];
    activeStageIndex = Number.isInteger(state.stageIndex) ? state.stageIndex : 0;

    if (id === 'courseDetail') {
      if ($('courseTitle')) $('courseTitle').textContent = activeCourse.name;
      if ($('courseMeta')) $('courseMeta').textContent = activeCourse.rounds || '';
      if ($('courseStandard')) $('courseStandard').textContent = activeCourse.standard || '';
      renderStages();
    } else if (id === 'stageDetail') {
      const stage = activeCourse.stages?.[activeStageIndex];
      if (stage) {
        if ($('stageHeading')) $('stageHeading').textContent = stage.title || `Stage ${activeStageIndex + 1}`;
        if ($('stageDescriptionDisplay')) $('stageDescriptionDisplay').textContent = stage.description || 'Briefing details have not been added.';
        updateStageNavigation();
      } else {
        show('courseDetail', 'replace');
        return;
      }
    }
  }

  show(id, 'none');
}

history.replaceState(navigationState('home'), '', window.location.href);
window.addEventListener('popstate', event => restoreNavigationState(event.state));

// Navigation
$('courses')?.addEventListener('click', () => show('courseList'));
$('safety')?.addEventListener('click', () => show('safetyView'));
$('medical')?.addEventListener('click', () => show('medicalView'));
$('hitFactorLink')?.addEventListener('click', () => show('hitFactorScreen'));
$('shotTimerLink')?.addEventListener('click', () => show('shotTimerScreen'));

// Shared Hit Factor Calculator behavior for the home screen and drill detail pages.
window.initRangeBuddyHitFactorCalculator = function(root) {
  if (!root || root.dataset.hfInitialized === 'true') return;
  root.dataset.hfInitialized = 'true';
  const field = name => root.querySelector(`[data-hf="${name}"]`);
  const points = field('points');
  const time = field('time');
  const alpha = field('alpha');
  const charlie = field('charlie');
  const delta = field('delta');
  const misses = field('misses');
  const noShoots = field('noShoots');
  const result = field('result');
  const explanation = field('explanation');
  function calculate() {
    const rawPoints = points?.value ?? '';
    const rawTime = time?.value ?? '';
    const p = Number(rawPoints);
    const seconds = Number(rawTime);
    const missCount = misses?.value === '' || misses?.value == null ? 0 : Number(misses.value);
    const noShootCount = noShoots?.value === '' || noShoots?.value == null ? 0 : Number(noShoots.value);
    if ([missCount, noShootCount].some(count => !Number.isInteger(count) || count < 0)) {
      if (result) result.textContent = '—';
      if (explanation) explanation.textContent = 'Enter valid penalty counts.';
      return;
    }
    if (rawPoints === '' || rawTime === '' || !Number.isFinite(p) || !Number.isFinite(seconds) || seconds <= 0) {
      if (result) result.textContent = '—';
      if (explanation) explanation.textContent = rawTime !== '' && seconds <= 0 ? 'Time must be greater than zero.' : 'Enter valid points and a time greater than zero.';
      return;
    }
    const penalty = (missCount + noShootCount) * 10;
    const adjustedPoints = p - penalty;
    if (result) result.textContent = (adjustedPoints / seconds).toFixed(3);
    if (explanation) explanation.textContent = adjustedPoints + ' points (' + p + ' − ' + penalty + ' penalty points) ÷ ' + seconds + ' seconds';
  }
  function updatePointsFromHits() {
    const fields = [alpha, charlie, delta];
    if (!fields.some(input => input?.value !== '')) return;
    const counts = fields.map(input => input?.value === '' ? 0 : Number(input.value));
    if (counts.some(count => !Number.isInteger(count) || count < 0)) return;
    if (points) points.value = String(counts[0] * 5 + counts[1] * 3 + counts[2]);
    calculate();
  }
  [alpha, charlie, delta, misses, noShoots].forEach(input => input?.addEventListener('input', input => {
    if (input.target === misses || input.target === noShoots) calculate();
    else updatePointsFromHits();
  }));
  points?.addEventListener('input', calculate);
  time?.addEventListener('input', calculate);
  field('clear')?.addEventListener('click', () => {
    [points, time, alpha, charlie, delta, misses, noShoots].forEach(input => { if (input) input.value = ''; });
    calculate();
  });
};
window.initRangeBuddyHitFactorCalculator(document.getElementById('hitFactorScreen'));

$('backCourses')?.addEventListener('click', () => show('courseList', 'replace'));
$('backStage')?.addEventListener('click', () => show('courseDetail', 'replace'));
document.querySelectorAll('[data-home]').forEach(button => button.addEventListener('click', () => show('home', 'replace')));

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

// Medical briefing: automatically persist entered information on this device.
const medicalStorageKey = 'rangeUtilityMedicalBriefing';
const medicalFields = [...document.querySelectorAll('#medicalView input:not([type="checkbox"]), #medicalView textarea')];
function saveMedicalBriefing() {
  const values = {};
  medicalFields.forEach(field => { values[field.id] = field.value; });
  try { localStorage.setItem(medicalStorageKey, JSON.stringify(values)); }
  catch (error) { console.warn('Medical briefing could not be saved on this device.', error); }
}
function restoreMedicalBriefing() {
  try {
    const saved = JSON.parse(localStorage.getItem(medicalStorageKey) || '{}');
    medicalFields.forEach(field => {
      if (Object.prototype.hasOwnProperty.call(saved, field.id)) field.value = saved[field.id];
    });
  } catch (error) {
    console.warn('Saved medical briefing could not be restored.', error);
  }
}
medicalFields.forEach(field => {
  field.addEventListener('input', saveMedicalBriefing);
  field.addEventListener('change', saveMedicalBriefing);
});
restoreMedicalBriefing();
$('newMedicalBriefing')?.addEventListener('click', () => {
  if (!window.confirm('Start a new medical briefing? This clears all entered information saved on this device.')) return;
  medicalFields.forEach(field => { field.value = ''; });
  try { localStorage.removeItem(medicalStorageKey); }
  catch (error) { console.warn('Saved medical briefing could not be cleared.', error); }
});

// Course loading and navigation
function makeTileIcon(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'tile-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const paths = {
    course: ['M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3', 'M9 3h6v4H9z', 'M8 12h8', 'M8 16h8'],
    stage: ['M8 4H6a2 2 0 0 0-2 2v14h16V6a2 2 0 0 0-2-2h-2', 'M9 2h6v4H9z', 'M8 11h8', 'M8 15h8', 'M8 19h5']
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
  activeCourseIndex = courses.indexOf(course);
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
    small.textContent = 'Open stage briefing';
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
  else show('courseDetail', 'replace');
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

// Service worker
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(() => { if ($('status')) $('status').textContent = 'Offline ready'; })
      .catch(() => { if ($('status')) $('status').textContent = 'Offline unavailable'; });
  });
}
