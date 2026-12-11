/* Stage page: independent general-purpose countdown timer. */
(() => {
  "use strict";
  const root = document.querySelector("[data-stage-countdown]");
  if (!root) return;

  const display = root.querySelector("[data-timer-display]");
  const input = root.querySelector("[data-timer-duration]");
  const status = root.querySelector("[data-timer-status]");
  const start = root.querySelector("[data-timer-start]");
  const reset = root.querySelector("[data-timer-reset]");
  if (![display, input, status, start, reset].every(Boolean)) return;

  // Accept whole seconds or seconds.hundredths.
  const parse = value => {
    const text = String(value).trim();
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text)) return null;
    const seconds = Number(text);
    return Number.isFinite(seconds) && seconds >= 0 && seconds <= 999.99
      ? seconds
      : null;
  };
  const format = value => {
    const hundredths = Math.max(0, Math.ceil(value * 100));
    const seconds = Math.floor(hundredths / 100);
    const fraction = hundredths % 100;
    return `${String(seconds).padStart(2, "0")}.${String(fraction).padStart(2, "0")}`;
  };

  let remaining = parse(input.value) ?? 0;
  let deadline = 0;
  let interval = null;
  let running = false;
  let audioContext = null;

  const render = () => { display.textContent = format(remaining); };
  const setStatus = value => { status.textContent = value; };
  const stop = () => {
    if (interval !== null) window.clearInterval(interval);
    interval = null;
    running = false;
    start.disabled = false;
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
      gain.gain.setValueAtTime(0.18, now + 0.98);
      gain.gain.linearRampToValueAtTime(0, now + 1);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 1);
    } catch (_) {
      // Timer operation must remain available if audio is unsupported or blocked.
    }
  };
  const vibrate = () => {
    try {
      if (window.RangeOpsNative?.isNative && typeof window.RangeOpsNative.vibrate === "function") {
        window.RangeOpsNative.vibrate(700).catch(() => {
          if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
            navigator.vibrate([300, 100, 300]);
          }
        });
        return;
      }
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate([300, 100, 300]);
      }
    } catch (_) {
      // Haptics are optional and may be unsupported by the device.
    }
  };

  const tick = () => {
    remaining = Math.max(0, (deadline - Date.now()) / 1000);
    render();
    if (remaining <= 0) {
      stop();
      setStatus("COMPLETE");
      tone();
      vibrate();
    }
  };
  const resetTimer = () => {
    stop();
    const seconds = parse(input.value);
    if (seconds === null) {
      setStatus("ENTER SECONDS");
      return;
    }
    remaining = seconds;
    render();
    setStatus("READY");
  };

  input.addEventListener("change", resetTimer);
  start.addEventListener("click", () => {
    if (running) return;
    if (remaining <= 0) {
      const seconds = parse(input.value);
      if (seconds === null || seconds <= 0) {
        setStatus("SET DURATION");
        return;
      }
      remaining = seconds;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioContext ||= new AudioContext();
        if (audioContext.state === "suspended") audioContext.resume();
      }
    } catch (_) { /* Audio is optional. */ }
    deadline = Date.now() + remaining * 1000;
    running = true;
    start.disabled = true;
    setStatus("RUNNING");
    interval = window.setInterval(tick, 10);
    tick();
  });
  reset.addEventListener("click", resetTimer);
  render();
})();
