/* Independent general-purpose countdown timers.
   Each workspace owns its own state and controls. */
(() => {
  "use strict";
  const format = (seconds) => {
    const safe = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  };
  const parseDuration = (value) => {
    const match = String(value).trim().match(/^(\d{1,3}):(\d{2})$/);
    if (!match) return null;
    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    if (seconds > 59) return null;
    return minutes * 60 + seconds;
  };
  document.querySelectorAll("[data-general-timer]").forEach((root) => {
    const display = root.querySelector("[data-timer-display]");
    const input = root.querySelector("[data-timer-duration]");
    const status = root.querySelector("[data-timer-status]");
    const start = root.querySelector("[data-timer-start]");
    const pause = root.querySelector("[data-timer-pause]");
    const reset = root.querySelector("[data-timer-reset]");
    if (!display || !input || !status || !start || !pause || !reset) return;

    let remaining = parseDuration(input.value) ?? 60;
    let deadline = 0;
    let interval = null;
    let running = false;

    const render = () => { display.textContent = format(remaining); };
    const setStatus = (value) => { status.textContent = value; };
    const stopLoop = () => {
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
        stopLoop();
        setStatus("COMPLETE");
      }
    };
    const resetTimer = () => {
      stopLoop();
      const parsed = parseDuration(input.value);
      if (parsed === null) {
        setStatus("USE MM:SS");
        return;
      }
      remaining = parsed;
      render();
      setStatus("READY");
    };

    input.addEventListener("change", resetTimer);
    start.addEventListener("click", () => {
      if (running) return;
      if (remaining <= 0) {
        const parsed = parseDuration(input.value);
        if (parsed === null) { setStatus("USE MM:SS"); return; }
        remaining = parsed;
      }
      if (remaining <= 0) { setStatus("SET DURATION"); return; }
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
        stopLoop();
        setStatus("PAUSED");
      }
    });
    reset.addEventListener("click", resetTimer);
    render();
  });
})();