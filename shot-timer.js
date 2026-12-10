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
  const startBtn   = root.querySelector("[data-shot-start]");
  const stopBtn    = root.querySelector("[data-shot-stop]");
  const clearBtn   = root.querySelector("[data-shot-clear]");
  const delayedCb  = root.querySelector("[data-shot-delayed]");
  const parCb      = root.querySelector("[data-shot-par]");
  const parInput   = root.querySelector("[data-shot-par-time]");
  const sensSlider = root.querySelector("[data-shot-sensitivity]");

  if (!display || !startBtn) return;

  let audioCtx = null;
  let mediaStream = null;
  let analyser = null;
  let dataArray = null;
  let rafId = null;
  let running = false;
  let startTime = 0;
  let shots = [];
  let lastShotTime = 0;
  let sensitivity = 4;
  let noiseFloor = 0.02;
  let ignoreUntil = 0;
  let parActive = false;
  let parMs = 0;
  let parFired = false;

  // Detection tuning (conservative to reduce false positives)
  const REFRACTORY_MS = 220;
  const ARM_DELAY_MS = 450;       // ignore mic after start tone
  const MIN_PEAK = 0.42;          // absolute floor even at max sensitivity
  const RATIO_ABOVE_NOISE = 4.5;  // peak must exceed noise floor by this factor

  const format = (sec) => {
    if (sec == null || !Number.isFinite(sec)) return "\u2014";
    const cs = Math.max(0, Math.round(sec * 100));
    const s = Math.floor(cs / 100);
    const f = cs % 100;
    return `${String(s).padStart(2, "0")}.${String(f).padStart(2, "0")}`;
  };

  const setStatus = (t) => { statusEl.textContent = t; };

  const playTone = (freq = 2000, dur = 0.28, gainLevel = 0.22) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx ||= new Ctx();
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
      // Keep mic deaf while tone plays so we don't self-trigger
      ignoreUntil = performance.now() + dur * 1000 + 80;
    } catch (_) {}
  };

  const updateStats = () => {
    countEl.textContent = String(shots.length);
    if (shots.length === 0) {
      firstEl.textContent = "\u2014";
      totalEl.textContent = "\u2014";
      avgEl.textContent = "\u2014";
      if (!running) display.textContent = "00.00";
      listEl.replaceChildren();
      return;
    }
    const first = shots[0];
    const total = shots[shots.length - 1];
    firstEl.textContent = format(first);
    totalEl.textContent = format(total);
    if (!running) display.textContent = format(total);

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

  // Map sensitivity 1-10 -> threshold (higher sensitivity = lower threshold)
  const getPeakThreshold = () => {
    // sens 1 => ~0.72, sens 10 => ~0.42
    return Math.max(MIN_PEAK, 0.75 - (sensitivity - 1) * 0.033);
  };

  const detectLoop = () => {
    if (!running || !analyser) return;
    analyser.getByteTimeDomainData(dataArray);

    // Peak + RMS of this frame
    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = (dataArray[i] - 128) / 128;
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / dataArray.length);

    // Slowly track ambient noise (only when not in a loud event)
    if (peak < noiseFloor * 2.2) {
      noiseFloor = noiseFloor * 0.98 + rms * 0.02;
      noiseFloor = Math.max(0.008, Math.min(noiseFloor, 0.12));
    }

    const now = performance.now();
    const elapsed = (now - startTime) / 1000;

    // Par time end tone
    if (parActive && !parFired && elapsed * 1000 >= parMs) {
      parFired = true;
      playTone(1600, 0.35, 0.25);
    }

    // Live running clock
    display.textContent = format(elapsed);

    // Shot detection gates
    if (now < ignoreUntil) {
      rafId = requestAnimationFrame(detectLoop);
      return;
    }

    const threshold = getPeakThreshold();
    const aboveNoise = peak > noiseFloor * RATIO_ABOVE_NOISE;
    const loudEnough = peak >= threshold;

    if (loudEnough && aboveNoise && (now - lastShotTime) > REFRACTORY_MS) {
      lastShotTime = now;
      ignoreUntil = now + 60; // short mute after accept
      const t = elapsed;
      shots.push(t);
      updateStats();
      // No confirmation beep on shot — avoids feedback loops with the mic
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
    audioCtx ||= new Ctx();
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

  const beginTiming = async () => {
    try {
      await startMic();
    } catch (err) {
      setStatus("MIC DENIED");
      startBtn.disabled = false;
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
    startBtn.disabled = true;
    setStatus(parActive ? `PAR ${format(parSec)}` : "LISTENING");
    startTime = performance.now();
    ignoreUntil = startTime + ARM_DELAY_MS;

    playTone(2000, 0.32, 0.24); // start beep
    detectLoop();
  };

  startBtn.addEventListener("click", async () => {
    if (running) return;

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
        audioCtx ||= new Ctx();
        if (audioCtx.state === "suspended") await audioCtx.resume();
      }
    } catch (_) {}

    if (delayedCb?.checked) {
      const delay = 1.5 + Math.random() * 2;
      setStatus(`DELAY ${delay.toFixed(1)}`);
      startBtn.disabled = true;
      setTimeout(() => beginTiming(), delay * 1000);
    } else {
      beginTiming();
    }
  });

  stopBtn.addEventListener("click", () => {
    if (!running) return;
    running = false;
    stopMic();
    startBtn.disabled = false;
    setStatus(shots.length ? "STOPPED" : "READY");
    updateStats();
  });

  clearBtn.addEventListener("click", () => {
    running = false;
    stopMic();
    shots = [];
    parFired = false;
    startBtn.disabled = false;
    setStatus("READY");
    updateStats();
  });

  sensSlider?.addEventListener("input", () => {
    sensitivity = Number(sensSlider.value) || 4;
  });

  updateStats();
  setStatus("READY");
})();
