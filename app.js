const $ = id => document.getElementById(id);

let courses = [];
let activeCourse = null;
let activeStageIndex = 0;

// Remove legacy timer markup so the application starts without timer screens or controls.
['timer', 'timerConcept', 'timerView'].forEach(id => $(id)?.remove());
document.querySelectorAll('.stage-layout, [data-timer]').forEach(element => element.remove());
document.querySelectorAll('script[src*="par-time"], script[src*="stage-par"]').forEach(script => script.remove());
const footerLabel = document.querySelector('footer span');
if (footerLabel) footerLabel.textContent = 'Reference tools';

const sections = ['home', 'hitFactorScreen', 'standaloneTimerScreen', 'safetyView', 'medicalView', 'courseList', 'courseDetail', 'stageDetail', 'drillLibraryScreen', 'drillEditorScreen', 'drillDetailScreen'];

function show(id) {
  sections.forEach(section => $(section)?.classList.toggle('hidden', section !== id));
  window.scrollTo(0, 0);
}

// Navigation
$('courses')?.addEventListener('click', () => show('courseList'));
$('safety')?.addEventListener('click', () => show('safetyView'));
$('medical')?.addEventListener('click', () => show('medicalView'));
$('standaloneTimerLink')?.addEventListener('click', event => { event.preventDefault(); show('standaloneTimerScreen'); });
$('hitFactorLink')?.addEventListener('click', () => show('hitFactorScreen'));

// Hit factor calculator: total points divided by elapsed time in seconds.
const hfPoints = $('hfPoints');
const hfTime = $('hfTime');
const hfAlpha = $('hfAlpha');
const hfCharlie = $('hfCharlie');
const hfDelta = $('hfDelta');
function updatePointsFromHits() {
  const fields = [hfAlpha, hfCharlie, hfDelta];
  const hasHitCounts = fields.some(field => field?.value !== '');
  if (!hasHitCounts) return;
  const counts = fields.map(field => field?.value === '' ? 0 : Number(field.value));
  if (counts.some(count => !Number.isInteger(count) || count < 0)) return;
  if (hfPoints) hfPoints.value = String(counts[0] * 5 + counts[1] * 3 + counts[2]);
  calculateHitFactor();
}
[hfAlpha, hfCharlie, hfDelta].forEach(field => field?.addEventListener('input', updatePointsFromHits));
function calculateHitFactor() {
  const points = Number(hfPoints?.value);
  const seconds = Number(hfTime?.value);
  const result = $('hfResult');
  const explanation = $('hfExplanation');
  if (!hfPoints?.value || !hfTime?.value || !Number.isFinite(points) || !Number.isFinite(seconds) || points < 0 || seconds <= 0) {
    if (result) result.textContent = '—';
    if (explanation) explanation.textContent = seconds === 0 ? 'Time must be greater than zero.' : 'Enter valid points and a time greater than zero.';
    return;
  }
  const factor = points / seconds;
  if (result) result.textContent = factor.toFixed(3);
  if (explanation) explanation.textContent = points + ' points ÷ ' + seconds + ' seconds';
}
hfPoints?.addEventListener('input', calculateHitFactor);
hfTime?.addEventListener('input', calculateHitFactor);
$('hfClear')?.addEventListener('click', () => {
  if (hfPoints) hfPoints.value = '';
  if (hfTime) hfTime.value = '';
  [hfAlpha, hfCharlie, hfDelta].forEach(field => { if (field) field.value = ''; });
  calculateHitFactor();
});

$('backCourses')?.addEventListener('click', () => show('courseList'));
$('backStage')?.addEventListener('click', () => show('courseDetail'));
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

// Service worker
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(() => { if ($('status')) $('status').textContent = 'Offline ready'; })
      .catch(() => { if ($('status')) $('status').textContent = 'Offline unavailable'; });
  });
}
