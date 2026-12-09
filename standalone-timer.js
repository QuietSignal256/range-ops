/* Standalone workspace: independent general-purpose countdown timer. */
(() => {
  "use strict";
  const root = document.querySelector("[data-standalone-countdown]");
  if (!root) return;

  const display = root.querySelector("[data-timer-display]");
  const input = root.querySelector("[data-timer-duration]");
  const status = root.querySelector("[data-timer-status]");
  const start = root.querySelector("[data-timer-start]");
  const pause = root.querySelector("[data-timer-pause]");
  const reset = root.querySelector("[data-timer-reset]");
  if (![display, input, status, start, pause, reset].every(Boolean)) return;

  // Add options here so existing timer markup and layout remain intact.
  const options = document.createElement("div");
  options.className = "standalone-timer-options";
  options.innerHTML = `
    <label><input type="checkbox" data-timer-par> Par Time (start/end tone)</label>
    <label><input type="checkbox" data-timer-delayed-start> Delayed Start (3 seconds)</label>`;
  const durationLabel = input.closest("label");
  (durationLabel || input).insertAdjacentElement("afterend", options);

  const parToggle = options.querySelector("[data-timer-par]");
  const delayedToggle = options.querySelector("[data-timer-delayed-start]");
  const parse = value => {
    const text = String(value).trim();
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text)) return null;
    const seconds = Number(text);
    return Number.isFinite(seconds) && seconds > 0 && seconds <= 999.99
      ? seconds
      : null;
  };
  const format = value => {
    const hundredths = Math.max(0, Math.ceil(value * 100));
    const seconds = Math.floor(hundredths / 100);
    const fraction = hundredths % 100;
    return `${String(seconds).padStart(2, "0")}.${String(fraction).padStart(2, "0")}`;
  };

  let remaining = parse(input.value) ?? 60;
  let deadline = 0;
  let delayRemaining = 0;
  let interval = null;
  let phase = "ready";
  let parActive = false;
  let audioContext = null;

  const render = value => { display.textContent = format(value); };
  const setStatus = value => { status.textContent = value; };
  const stopClock = () => {
    if (interval !== null) window.clearInterval(interval);
    interval = null;
    start.disabled = false;
    pause.disabled = true;
  };
  const tone = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioContext ||= new AudioContext();
      if (audioContext.state === "suspended") audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(1400, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.setValueAtTime(0.18, now + 0.28);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
    } catch (_) {
      // Timer operation must remain available if audio is unsupported or blocked.
    }
  };
  const complete = () => {
    stopClock();
    phase = "complete";
    remaining = 0;
    render(0);
    setStatus("COMPLETE");
    if (parActive) tone();
  };
  const beginParTimer = () => {
    phase = "timer";
    deadline = Date.now() + remaining * 1000;
    setStatus("RUNNING");
    if (parActive) tone();
  };
  const tick = () => {
    if (phase === "delay") {
      delayRemaining = Math.max(0, (deadline - Date.now()) / 1000);
      render(delayRemaining);
      if (delayRemaining <= 0) {
        remaining = parse(input.value) ?? remaining;
        beginParTimer();
        render(remaining);
      }
      return;
    }
    if (phase === "timer") {
      remaining = Math.max(0, (deadline - Date.now()) / 1000);
      render(remaining);
      if (remaining <= 0) complete();
    }
  };
  const startClock = () => {
    start.disabled = true;
    pause.disabled = false;
    interval = window.setInterval(tick, 10);
    tick();
  };
  const resetTimer = () => {
    stopClock();
    const seconds = parse(input.value);
    if (seconds === null) {
      phase = "ready";
      setStatus("ENTER SECONDS");
      return;
    }
    remaining = seconds;
    delayRemaining = 0;
    phase = "ready";
    render(remaining);
    setStatus("READY");
  };

  input.addEventListener("change", resetTimer);
  start.addEventListener("click", () => {
    if (phase === "timer" || phase === "delay") return;
    if (phase === "paused-timer") {
      phase = "timer";
      deadline = Date.now() + remaining * 1000;
      setStatus("RUNNING");
      startClock();
      return;
    }
    if (phase === "paused-delay") {
      phase = "delay";
      deadline = Date.now() + delayRemaining * 1000;
      setStatus(`DELAY ${Math.ceil(delayRemaining)}`);
      startClock();
      return;
    }

    const seconds = parse(input.value);
    if (seconds === null) {
      setStatus("SET DURATION");
      return;
    }
    remaining = seconds;
    parActive = parToggle.checked;
    // Initialize/resume audio from the user gesture before an optional delay.
    if (parActive) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          audioContext ||= new AudioContext();
          if (audioContext.state === "suspended") audioContext.resume();
        }
      } catch (_) { /* Audio is optional. */ }
    }
    if (delayedToggle.checked) {
      phase = "delay";
      delayRemaining = 3;
      deadline = Date.now() + 3000;
      setStatus("DELAY 3");
      render(delayRemaining);
      startClock();
      return;
    }
    phase = "timer";
    beginParTimer();
    render(remaining);
    startClock();
  });
  pause.addEventListener("click", () => {
    if (phase !== "timer" && phase !== "delay") return;
    if (phase === "delay") {
      delayRemaining = Math.max(0, (deadline - Date.now()) / 1000);
      phase = "paused-delay";
      render(delayRemaining);
    } else {
      remaining = Math.max(0, (deadline - Date.now()) / 1000);
      phase = "paused-timer";
      render(remaining);
    }
    stopClock();
    setStatus("PAUSED");
  });
  reset.addEventListener("click", resetTimer);
  render(remaining);
})();
