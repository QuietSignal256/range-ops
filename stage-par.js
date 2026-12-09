(() => {
  const presetSeconds = [60, 35, 25, 15, 10, 8, 6, 5, 4, 3];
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
  const audioContext = window.AudioContext || window.webkitAudioContext;

  const formatTime = seconds => {
    const total = Math.max(0, Math.ceil(seconds));
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  };

  function beep() {
    if (!audioContext) return;
    try {
      const context = new audioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 1500;
      gain.gain.value = 0.3;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
    } catch (_) {}
  }

  function render(left = remainingMs) {
    display.textContent = formatTime(left / 1000);
  }

  function setStatus(text) {
    status.textContent = text;
    status.dataset.state = text.toLowerCase();
  }

  function updatePresetSelection() {
    presets.querySelectorAll('button[data-seconds]').forEach(button => {
      const selected = Number(button.dataset.seconds) === selectedSeconds;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function selectTime(seconds) {
    cancelAnimationFrame(frame);
    running = false;
    selectedSeconds = Number(seconds);
    remainingMs = selectedSeconds * 1000;
    startedAt = 0;
    start.textContent = 'Start';
    setStatus('Ready');
    updatePresetSelection();
    render();
  }

  function draw(now) {
    const left = Math.max(0, remainingMs - (now - startedAt));
    render(left);
    if (left <= 0) {
      running = false;
      remainingMs = 0;
      start.textContent = 'Start';
      setStatus('Complete');
      beep();
      return;
    }
    if (running) frame = requestAnimationFrame(draw);
  }

  presets.replaceChildren();
  presetSeconds.forEach(seconds => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preset';
    button.dataset.seconds = String(seconds);
    button.textContent = formatTime(seconds);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectTime(seconds);
    }, true);
    presets.append(button);
  });

  start.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (running) {
      remainingMs = Math.max(0, remainingMs - (performance.now() - startedAt));
      running = false;
      cancelAnimationFrame(frame);
      start.textContent = 'Resume';
      setStatus('Paused');
      render();
      return;
    }
    if (remainingMs <= 0) remainingMs = selectedSeconds * 1000;
    startedAt = performance.now();
    running = true;
    start.textContent = 'Pause';
    setStatus('Running');
    frame = requestAnimationFrame(draw);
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
      selectTime(Number.isFinite(item?.parSeconds) ? item.parSeconds : 60);
    };
  }

  selectTime(60);
})();
