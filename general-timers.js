/* Independent general-purpose countdown timers.
   Each workspace owns its own state and controls. */
(() => {
  "use strict";

  const format = (seconds) => {
    const centiseconds = Math.floor(Math.max(0, seconds) * 100);
    return `${Math.floor(centiseconds / 100)}.${String(centiseconds % 100).padStart(2, "0")}`;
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

    const parControls = document.createElement("div");
    parControls.className = "standalone-par-controls";
    const parToggleLabel = document.createElement("label");
    parToggleLabel.className = "standalone-par-toggle";
    const parToggle = document.createElement("input");
    parToggle.type = "checkbox";
    parToggle.setAttribute("data-par-toggle", "");
    const parToggleText = document.createElement("span");
    parToggleText.textContent = "Enable PAR time tones";
    parToggleLabel.append(parToggle, parToggleText);
    const parDurationLabel = document.createElement("label");
    parDurationLabel.className = "standalone-par-duration";
    parDurationLabel.textContent = "PAR time (seconds)";
    const parDuration = document.createElement("input");
    parDuration.type = "number";
    parDuration.min = "0.01";
    parDuration.max = "3599.99";
    parDuration.step = "0.01";
    parDuration.inputMode = "decimal";
    parDuration.placeholder = "e.g. 5.00";
    parDuration.setAttribute("aria-label", "PAR time in seconds");
    parDurationLabel.append(parDuration);
    parControls.append(parToggleLabel, parDurationLabel);
    input.insertAdjacentElement("afterend", parControls);

    let remaining = parseDuration(input.value) ?? 60;
    let deadline = 0;
    let interval = null;
    let running = false;
    let elapsedMs = 0;
    let activeParDurationMs = 0;
    let activeParEnabled = false;
    let parEndPlayed = false;
    let audioContext = null;

    const render = () => { display.textContent = format(remaining); };
    const setStatus = (value) => { status.textContent = value; };
    const playTone = () => {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioContext ||= new AudioContext();
        if (audioContext.state === "suspended") audioContext.resume();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const now = audioContext.currentTime;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(1900, now);
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.setValueAtTime(0.8, now + 0.27);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.3);
      } catch (_) {
        // Audio may be unavailable or blocked by the browser.
      }
    };

    const stopLoop = () => {
      if (interval !== null) window.clearInterval(interval);
      interval = null;
      running = false;
      start.disabled = false;
      pause.disabled = true;
    };

    const tick = () => {
      remaining = Math.max(0, (deadline - Date.now()) / 1000);
      elapsedMs = Math.max(0, (activeParEnabled ? activeParDurationMs : 0) - remaining * 1000);
      render();
      if (activeParEnabled && !parEndPlayed && elapsedMs >= activeParDurationMs) {
        parEndPlayed = true;
        playTone();
      }
      if (remaining <= 0) {
        stopLoop();
        setStatus("COMPLETE");
        playTone();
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
      elapsedMs = 0;
      parEndPlayed = false;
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
        elapsedMs = 0;
        parEndPlayed = false;
      }
      if (remaining <= 0) { setStatus("SET DURATION"); return; }

      const isFreshStart = elapsedMs === 0;
      if (isFreshStart) {
        activeParEnabled = parToggle.checked;
        activeParDurationMs = Number(parDuration.value) * 1000;
        parEndPlayed = false;
        if (activeParEnabled && (!Number.isFinite(activeParDurationMs) || activeParDurationMs <= 0)) {
          setStatus("SET PAR TIME");
          return;
        }
      }
      if (isFreshStart && activeParEnabled) playTone();
      deadline = Date.now() + remaining * 1000;
      running = true;
      start.disabled = true;
      pause.disabled = false;
      setStatus("RUNNING");
      interval = window.setInterval(tick, 10);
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
