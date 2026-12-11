/* Microphone-based Shot Timer for Range Buddy */
(() => {
  "use strict";

  const root = document.querySelector("[data-shot-timer]");
  if (!root) return;

  const display    = root.querySelector("[data-shot-display]");
  const statusEl   = root.querySelector("[data-shot-status]");
  const firstEl    = root.querySelector("[data-shot-first]");
  const totalEl    = root.querySelector("[data-shot-total]");
  const avgEl      = root.querySelector("[data-shot-avg]");
  const countEl    = root.querySelector("[data-shot-count]");
  const listEl     = root.querySelector("[data-shot-list]");
  const mainBtn    = root.querySelector("[data-shot-start]");
  const delayedCb  = root.querySelector("[data-shot-delayed]");
  const parCb      = root.querySelector("[data-shot-par]");
  const parInput   = root.querySelector("[data-shot-par-time]");
  const sensSlider = root.querySelector("[data-shot-sensitivity]");

  // Optional legacy buttons (hidden if present)
  root.querySelector("[data-shot-stop]")?.remove();
  root.querySelector("[data-shot-clear]")?.remove();

  if (!display || !mainBtn) return;

  // Small running clock under the big shot display
  const runClock = document.createElement("div");
  runClock.className = "shot-running-clock";
  runClock.textContent = "00.00";
  display.parentNode.insertBefore(runClock, display.nextSibling);

  let audioCtx = null;
  let mediaStream = null;
  let analyser = null;
  let dataArray = null;
  let rafId = null;
  let delayTimer = null;
  let delayTick = null;
  let running = false;
  let standingBy = false;
  let mode = "ready"; // ready | active | stopped
  let startTime = 0;
  let shots = [];
  let lastShotTime = 0;
  let sensitivity = 4;
  let noiseFloor = 0.02;
  let ignoreUntil = 0;
  let parActive = false;
  let parMs = 0;
  let parFired = false;

  const REFRACTORY_MS = 220;
  const ARM_DELAY_MS = 450;
  const MIN_PEAK = 0.42;
  const RATIO_ABOVE_NOISE = 4.5;

  const format = (sec) => {
    if (sec == null || !Number.isFinite(sec)) return "\u2014";
    const cs = Math.max(0, Math.round(sec * 100));
    const s = Math.floor(cs / 100);
    const f = cs % 100;
    return `${String(s).padStart(2, "0")}.${String(f).padStart(2, "0")}`;
  };

  const setStatus = (t) => { statusEl.textContent = t; };

  const setMainButton = (label) => {
    mainBtn.textContent = label;
    mainBtn.disabled = false;
    mainBtn.classList.toggle("is-stop", label === "STOP");
    mainBtn.classList.toggle("is-reset", label === "RESET");
  };

  const setStandby = (on) => {
    standingBy = on;
    root.classList.toggle("is-standby", on);
    if (on) {
      display.textContent = "STANDBY";
      display.classList.add("shot-standby-text");
      runClock.textContent = "";
    } else {
      display.classList.remove("shot-standby-text");
    }
  };

  const playTone = (freq = 2000, dur = 0.28, gainLevel = 0.22) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.setValueAtTime(gainLevel, now + Math.max(0.02, dur - 0.03));
      gain.gain.linearRampToValueAtTime(0, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
      ignoreUntil = performance.now() + dur * 1000 + 80;
    } catch (_) {
    }
  };

  const playStandbyCue = () => {
    playTone(880, 0.12, 0.16);
    setTimeout(() => playTone(880, 0.12, 0.16), 160);
  };

  const clearDelay = () => {
    if (delayTimer) {
      clearTimeout(delayTimer);
      delayTimer = null;
    }
    if (delayTick) {
      clearInterval(delayTick);
      delayTick = null;
    }
    setStandby(false);
  };

  const updateStats = () => {
    countEl.textContent = String(shots.length);
    if (shots.length === 0) {
      firstEl.textContent = "\u2014";
      totalEl.textContent = "\u2014";
      avgEl.textContent = "\u2014";
      if (!running && !standingBy) {
        display.textContent = "00.00";
        runClock.textContent = "00.00";
      }
      listEl.replaceChildren();
      return;
    }
    const first = shots[0];
    const total = shots[shots.length - 1];
    firstEl.textContent = format(first);
    totalEl.textContent = format(total);
    // Big display freezes on the last detected shot
    if (!running && !standingBy) display.textContent = format(total);

    if (shots.length >= 2) {
      const splits = [];
      for (let i = 1; i < shots.length; i++) splits.push(shots[i] - shots[i - 1]);
      const avg = splits.reduce((a, b) => a + b, 0) / splits.length;
      avgEl.textContent = format(avg);
    } else {
      avgEl.textContent = "\u2014";
    }

    listEl.replaceChildren();
    for (let i = shots.length - 1; i >= 0; i--) {
      const li = document.createElement("li");
      const split = i === 0 ? shots[0] : shots[i] - shots[i - 1];
      const left = document.createElement("span");
      left.textContent = `Shot ${i + 1}`;
      const right = document.createElement("span");
      right.textContent = i === 0 ? format(shots[0]) : `+${format(split)}  (${format(shots[i])})`;
      li.append(left, right);
      listEl.append(li);
    }
  };

  const getPeakThreshold = () => Math.max(MIN_PEAK, 0.75 - (sensitivity - 1) * 0.033);

  const detectLoop = () => {
    if (!running || !analyser) return;
    analyser.getByteTimeDomainData(dataArray);

    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = (dataArray[i] - 128) / 128;
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / dataArray.length);

    if (peak < noiseFloor * 2.2) {
      noiseFloor = noiseFloor * 0.98 + rms * 0.02;
      noiseFloor = Math.max(0.008, Math.min(noiseFloor, 0.12));
    }

    const now = performance.now();
    const elapsed = (now - startTime) / 1000;

    // Small running clock updates continuously
    runClock.textContent = format(elapsed);

    if (parActive && !parFired && elapsed * 1000 >= parMs) {
      parFired = true;
      playTone(1600, 0.35, 0.25);
    }

    if (now < ignoreUntil) {
      rafId = requestAnimationFrame(detectLoop);
      return;
    }

    const threshold = getPeakThreshold();
    const aboveNoise = peak > noiseFloor * RATIO_ABOVE_NOISE;
    const loudEnough = peak >= threshold;

    if (loudEnough && aboveNoise && (now - lastShotTime) > REFRACTORY_MS) {
      lastShotTime = now;
      ignoreUntil = now + 60;
      shots.push(elapsed);
      // Big display snaps to the newly detected shot
      display.textContent = format(elapsed);
      updateStats();
    }

    rafId = requestAnimationFrame(detectLoop);
  };

  const startMic = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });
    mediaStream = stream;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === "suspended") await audioCtx.resume();

    const source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0;
    source.connect(analyser);
    dataArray = new Uint8Array(analyser.fftSize);
  };

  const stopMic = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    analyser = null;
  };

  const parsePar = () => {
    if (!parCb || !parCb.checked) return null;
    const raw = String(parInput?.value ?? "").trim();
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || n > 999) return null;
    return n;
  };

  const doStop = () => {
    if (standingBy) {
      clearDelay();
      mode = "ready";
      setMainButton("START");
      setStatus("READY");
      display.textContent = "00.00";
      runClock.textContent = "00.00";
      return;
    }
    if (!running) return;
    running = false;
    stopMic();
    mode = shots.length ? "stopped" : "ready";
    setMainButton(mode === "stopped" ? "RESET" : "START");
    setStatus(shots.length ? "STOPPED" : "READY");
    updateStats();
  };

  const doReset = () => {
    clearDelay();
    running = false;
    stopMic();
    shots = [];
    parFired = false;
    mode = "ready";
    setMainButton("START");
    setStatus("READY");
    updateStats();
    runClock.textContent = "00.00";
  };

  const beginTiming = async () => {
    clearDelay();

    try {
      await startMic();
    } catch (err) {
      setStatus("MIC DENIED");
      mode = "ready";
      setMainButton("START");
      console.warn(err);
      return;
    }

    shots = [];
    lastShotTime = 0;
    noiseFloor = 0.02;
    parFired = false;
    updateStats();

    const parSec = parsePar();
    parActive = parSec != null;
    parMs = parActive ? parSec * 1000 : 0;

    running = true;
    mode = "active";
    setMainButton("STOP");
    setStatus(parActive ? `PAR ${format(parSec)}` : "LISTENING");
    startTime = performance.now();
    ignoreUntil = startTime + ARM_DELAY_MS;
    runClock.textContent = "00.00";
    display.textContent = "00.00";

    playTone(2000, 0.32, 0.24);
    detectLoop();
  };

  const doStart = async () => {
    sensitivity = Number(sensSlider?.value) || 4;

    if (parCb?.checked) {
      const p = parsePar();
      if (p == null) {
        setStatus("SET PAR TIME");
        return;
      }
    }

    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = audioCtx || new Ctx();
        if (audioCtx.state === "suspended") await audioCtx.resume();
      }
    } catch (_) {
    }

    if (delayedCb?.checked) {
      const delay = 1.5 + Math.random() * 2;
      const endsAt = performance.now() + delay * 1000;

      mode = "active";
      setMainButton("STOP");
      setStandby(true);
      setStatus("STANDBY");
      playStandbyCue();

      delayTick = setInterval(() => {
        const left = Math.max(0, (endsAt - performance.now()) / 1000);
        setStatus(`STANDBY ${left.toFixed(1)}`)
      }, 100);

      delayTimer = setTimeout(() => beginTiming(), delay * 1000);
    } else {
      beginTiming();
    }
  };

  mainBtn.addEventListener("click", async () => {
    if (mode === "ready") {
      await doStart();
      return;
    }
    if (mode === "active") {
      doStop();
      return;
    }
    if (mode === "stopped") {
      doReset();
    }
  });

  sensSlider?.addEventListener("input", () => {
    sensitivity = Number(sensSlider.value) || 4;
  });

  updateStats();
  setStatus("READY");
  setMainButton("START");
})();