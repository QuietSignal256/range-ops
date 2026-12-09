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

  const parse = value => {
    const match = String(value).trim().match(/^(\d{1,3}):(\d{2})$/);
    if (!match || Number(match[2]) > 59) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  };
  const format = value => {
    const total = Math.max(0, Math.ceil(value));
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  };

  let remaining = parse(input.value) ?? 60;
  let deadline = 0;
  let interval = null;
  let running = false;

  const render = () => { display.textContent = format(remaining); };
  const setStatus = value => { status.textContent = value; };
  const stop = () => {
    if (interval !== null) window.clearInterval(interval);
    interval = null;
    running = false;
    start.disabled = false;
    pause.disabled = true;
  };
  const tick = () => {
    remaining = Math.max(0, (deadline - Date.now()) / 1000);
    render();
    if (remaining <= 0) {
      stop();
      setStatus("COMPLETE");
    }
  };
  const resetTimer = () => {
    stop();
    const seconds = parse(input.value);
    if (seconds === null || seconds <= 0) {
      setStatus("USE MM:SS");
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
    deadline = Date.now() + remaining * 1000;
    running = true;
    start.disabled = true;
    pause.disabled = false;
    setStatus("RUNNING");
    interval = window.setInterval(tick, 100);
    tick();
  });
  pause.addEventListener("click", () => {
    if (!running) return;
    tick();
    if (running) {
      stop();
      setStatus("PAUSED");
    }
  });
  reset.addEventListener("click", resetTimer);
  render();
})();
