// Standalone timer enhancements: optional PAR endpoint tones and delayed start.
(() => {
  const display = document.getElementById('standaloneDisplay');
  const status = document.getElementById('standaloneTimerStatus');
  const presets = document.getElementById('standalonePresets');
  const start = document.getElementById('standaloneTimerStart');
  const reset = document.getElementById('standaloneTimerReset');
  if (!display || !status || !presets || !start || !reset) return;

  const DELAYED_START_SECONDS = 3;
  let selectedSeconds = 60;
  let activeDurationSeconds = selectedSeconds;
  let remainingMs = selectedSeconds * 1000;
  let phase = 'ready';
  let pausedPhase = null;
  let startedAt = 0;
  let frame = 0;
  let parEnabled = false;
  let delayedStartEnabled = false;

  function setStatus(text) {
    status.textContent = text;
    status.dataset.state = text.toLowerCase();
  }

  function playTone() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      if (context.state === 'suspended') context.resume();
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1500, now);
      gain.gain.setValueAtTime(0.3, now);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
    } catch (error) {
      console.warn('PAR Time beep could not play', error);
    }
  }

  function render(left = remainingMs) {
    const safeLeft = Math.max(0, left);
    if (phase === 'prestart') {
      display.textContent = `${Math.ceil(safeLeft / 1000)}s`;
    } else if (Math.round(selectedSeconds * 100) % 100 !== 0) {
      // Custom durations with fractional seconds count down and display to hundredths.
      const totalHundredths = Math.ceil(safeLeft / 10);
      const totalSeconds = Math.floor(totalHundredths / 100);
      const hundredths = totalHundredths % 100;
      display.textContent = `${window.formatTime(totalSeconds)}.${String(hundredths).padStart(2, '0')}`;
    } else if (parEnabled) {
      // Keep fractional PAR durations visible to tenths while retaining exact millisecond timing.
      display.textContent = `${(Math.ceil(safeLeft / 100) / 10).toFixed(1)}s`;
    } else {
      display.textContent = window.formatTime(Math.ceil(safeLeft / 1000));
    }
  }

  function updatePresetSelection(seconds) {
    presets.querySelectorAll('button[data-seconds]').forEach(button => {
      const selected = Number(button.dataset.seconds) === seconds;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function stopAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function selectTime(seconds) {
    stopAnimation();
    selectedSeconds = seconds;
    remainingMs = seconds * 1000;
    phase = 'ready';
    pausedPhase = null;
    start.textContent = 'Start';
    setStatus('Ready');
    updatePresetSelection(seconds);
    render(remainingMs);
  }

  function beginTimedInterval(now, durationSeconds = activeDurationSeconds) {
    phase = 'running';
    activeDurationSeconds = durationSeconds;
    remainingMs = durationSeconds * 1000;
    startedAt = now;
    setStatus(parEnabled ? 'PAR Time running' : 'Running');
    if (parEnabled) playTone();
  }

  function draw(now) {
    const left = Math.max(0, remainingMs - (now - startedAt));
    render(left);

    if (left <= 0 && phase === 'prestart') {
      // The fixed 3-second delayed-start countdown is silent; begin the selected timer now.
      beginTimedInterval(now, activeDurationSeconds);
    } else if (left <= 0 && phase === 'running') {
      phase = 'complete';
      remainingMs = 0;
      start.textContent = 'Start';
      setStatus('Complete');
      playTone();
      render(0);
      return;
    }

    if (phase === 'prestart' || phase === 'running') frame = requestAnimationFrame(draw);
  }

  function begin() {
    stopAnimation();
    activeDurationSeconds = selectedSeconds;
    if (delayedStartEnabled) {
      phase = 'prestart';
      remainingMs = DELAYED_START_SECONDS * 1000;
      startedAt = performance.now();
      setStatus('Get ready');
    } else {
      beginTimedInterval(performance.now(), activeDurationSeconds);
    }
    pausedPhase = null;
    start.textContent = 'Pause';
    render(remainingMs);
    frame = requestAnimationFrame(draw);
  }

  function pause() {
    remainingMs = Math.max(0, remainingMs - (performance.now() - startedAt));
    pausedPhase = phase;
    phase = 'paused';
    stopAnimation();
    start.textContent = 'Resume';
    setStatus('Paused');
    render(remainingMs);
  }

  function resume() {
    phase = pausedPhase;
    pausedPhase = null;
    startedAt = performance.now();
    start.textContent = 'Pause';
    setStatus(phase === 'prestart' ? 'Get ready' : (parEnabled ? 'PAR Time running' : 'Running'));
    frame = requestAnimationFrame(draw);
  }

  const parButton = presets.querySelector('button[aria-label*="PAR Time"]');
  if (parButton) {
    parButton.addEventListener('click', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      parEnabled = !parEnabled;
      parButton.textContent = `PAR Time: ${parEnabled ? 'On' : 'Off'}`;
      parButton.classList.toggle('selected', parEnabled);
      parButton.setAttribute('aria-pressed', String(parEnabled));
      selectTime(selectedSeconds);
    }, true);
  }

  const delayedButton = document.createElement('button');
  delayedButton.type = 'button';
  delayedButton.className = 'preset';
  delayedButton.textContent = 'Delayed Start: Off';
  delayedButton.setAttribute('aria-label', 'Delayed Start');
  delayedButton.setAttribute('aria-pressed', 'false');
  presets.append(delayedButton);
  delayedButton.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    delayedStartEnabled = !delayedStartEnabled;
    delayedButton.textContent = `Delayed Start: ${delayedStartEnabled ? 'On' : 'Off'}`;
    delayedButton.classList.toggle('selected', delayedStartEnabled);
    delayedButton.setAttribute('aria-pressed', String(delayedStartEnabled));
    selectTime(selectedSeconds);
  }, true);

  // Handle preset selection before the generic timer listeners.
  presets.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !presets.contains(button)) return;
    if (button === parButton || button === delayedButton) return;
    if (button.dataset.seconds) {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectTime(Number(button.dataset.seconds));
    }
  }, true);

  // The custom-time form is a sibling of the presets container, so listen on the form itself.
  // Capture the submit before app.js's generic handler so this timer's selected duration stays in sync.
  const customInput = document.getElementById(`${display.id}-custom-time`);
  const customForm = customInput?.closest('form');
  customForm?.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const input = customForm.querySelector('input');
    const value = input.value.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0) {
      input.setCustomValidity('Enter a positive time in seconds, with no more than two decimal places.');
      input.reportValidity();
      return;
    }
    input.setCustomValidity('');
    selectTime(Math.round(Number(value) * 100) / 100);
  }, true);

  start.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (phase === 'prestart' || phase === 'running') pause();
    else if (phase === 'paused') resume();
    else begin();
  }, true);

  reset.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    selectTime(selectedSeconds);
  }, true);

  selectTime(selectedSeconds);
})();
