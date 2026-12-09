// Stage timer: one implementation, stage PAR defaults, presets, pause, reset, and completion tone.
(() => {
  const display = document.getElementById('stageClockDisplay');
  const status = document.getElementById('stageTimerStatus');
  const presets = document.getElementById('stagePresets');
  const start = document.getElementById('stageTimerStart');
  const reset = document.getElementById('stageTimerReset');
  if (!display || !status || !presets || !start || !reset) return;

  let selectedSeconds = 60;
  let remainingMs = 60000;
  let startedAt = 0;
  let running = false;
  let frame = 0;

  function mmss(seconds) {
    const whole = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
  }

  function setStatus(text) {
    status.textContent = text;
    status.dataset.state = text.toLowerCase();
  }

  function render() {
    const left = running ? Math.max(0, remainingMs - (performance.now() - startedAt)) : remainingMs;
    display.textContent = mmss(left / 1000);
  }

  function playTone() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      if (context.state === 'suspended') context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1500, context.currentTime);
      gain.gain.setValueAtTime(0.3, context.currentTime);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
    } catch (_) {}
  }

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function selectTime(seconds) {
    stopFrame();
    running = false;
    selectedSeconds = Number(seconds);
    remainingMs = selectedSeconds * 1000;
    startedAt = 0;
    start.textContent = 'Start';
    setStatus('Ready');
    presets.querySelectorAll('button[data-seconds]').forEach(button => {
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
      button.textContent = mmss(Number(seconds));
      button.setAttribute('aria-pressed', 'false');
      presets.append(button);
    }
    return button;
  }

  function draw(now) {
    if (!running) return;
    const left = Math.max(0, remainingMs - (now - startedAt));
    render();
    if (left <= 0) {
      running = false;
      remainingMs = 0;
      start.textContent = 'Start';
      setStatus('Complete');
      render();
      playTone();
      return;
    }
    frame = requestAnimationFrame(draw);
  }

  presets.addEventListener('click', event => {
    const button = event.target.closest('button[data-seconds]');
    if (!button || !presets.contains(button)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    selectTime(Number(button.dataset.seconds));
  }, true);

  start.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (running) {
      remainingMs = Math.max(0, remainingMs - (performance.now() - startedAt));
      running = false;
      stopFrame();
      start.textContent = 'Resume';
      setStatus('Paused');
      render();
    } else {
      if (remainingMs <= 0) remainingMs = selectedSeconds * 1000;
      startedAt = performance.now();
      running = true;
      start.textContent = 'Pause';
      setStatus('Running');
      frame = requestAnimationFrame(draw);
    }
  }, true);

  reset.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    selectTime(selectedSeconds);
  }, true);

  const originalOpenStage = window.openStage;
  if (typeof originalOpenStage === 'function') {
    window.openStage = function(item, index) {
      originalOpenStage(item, index);
      const seconds = Number.isFinite(item?.parSeconds) ? item.parSeconds : 60;
      if (item?.parSeconds == null) {
        selectTime(60);
      } else {
        ensurePreset(seconds);
        selectTime(seconds);
      }
    };
  }

  selectTime(selectedSeconds);
})();
