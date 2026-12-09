// The standalone timer has its own PAR flow: a fixed three-second ready countdown
// followed by the programmed interval, with an audible signal at both endpoints.
(() => {
  const display = document.getElementById('standaloneDisplay');
  const status = document.getElementById('standaloneTimerStatus');
  const presets = document.getElementById('standalonePresets');
  const start = document.getElementById('standaloneTimerStart');
  const reset = document.getElementById('standaloneTimerReset');
  if (!display || !status || !presets || !start || !reset) return;

  const READY_COUNTDOWN_MS = 3000;
  let selectedSeconds = 60;
  let remainingMs = selectedSeconds * 1000;
  let phase = 'ready';
  let pausedPhase = null;
  let startedAt = 0;
  let frame = 0;
  let parEnabled = false;

  function setStatus(text) {
    status.textContent = text;
    status.dataset.state = text.toLowerCase();
  }

  function playTone() {
    if (typeof window.playCompletionBeep === 'function') window.playCompletionBeep();
  }

  function render(left = remainingMs) {
    const seconds = Math.ceil(Math.max(0, left) / 1000);
    display.textContent = parEnabled ? `${seconds}s` : window.formatTime(seconds);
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

  function finishReadyCountdown(now) {
    phase = 'running';
    remainingMs = selectedSeconds * 1000;
    startedAt = now;
    setStatus('PAR Time running');
    playTone();
  }

  function draw(now) {
    const left = Math.max(0, remainingMs - (now - startedAt));
    render(left);

    if (left <= 0 && phase === 'prestart') {
      finishReadyCountdown(now);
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
    if (parEnabled) {
      phase = 'prestart';
      remainingMs = READY_COUNTDOWN_MS;
      startedAt = performance.now();
      setStatus('Get ready');
    } else {
      phase = 'running';
      remainingMs = selectedSeconds * 1000;
      startedAt = performance.now();
      setStatus('Running');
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

  // Capture these events before app.js's generic timer handlers so the standalone
  // PAR mode and its custom durations are controlled as one consistent timer.
  presets.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !presets.contains(button)) return;

    if (button.hasAttribute('aria-label') && button.getAttribute('aria-label').includes('PAR Time')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      parEnabled = !parEnabled;
      button.textContent = `PAR Time: ${parEnabled ? 'On' : 'Off'}`;
      button.classList.toggle('selected', parEnabled);
      button.setAttribute('aria-pressed', String(parEnabled));
      selectTime(selectedSeconds);
      return;
    }

    if (button.dataset.seconds) {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectTime(Number(button.dataset.seconds));
    }
  }, true);

  presets.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const input = form.querySelector('input');
    const value = input.value.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0) {
      input.setCustomValidity('Enter a positive time in seconds, with no more than two decimal places.');
      input.reportValidity();
      return;
    }
    input.setCustomValidity('');
    selectTime(Math.round(Number(value) * 1000) / 1000);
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
