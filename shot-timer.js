/* Microphone-based Shot Timer for Range Buddy */
(() => {
  "use strict";

  const root = document.querySelector("[data-shot-timer]");
  if (!root) return;

  const display   = root.querySelector("[data-shot-display]");
  const statusEl  = root.querySelector("[data-shot-status]");
  const firstEl   = root.querySelector("[data-shot-first]");
  const totalEl   = root.querySelector("[data-shot-total]");
  const avgEl     = root.querySelector("[data-shot-avg]");
  const countEl   = root.querySelector("[data-shot-count]");
  const listEl    = root.querySelector("[data-shot-list]");
  const startBtn  = root.querySelector("[data-shot-start]");
  const stopBtn   = root.querySelector("[data-shot-stop]");
  const clearBtn  = root.querySelector("[data-shot-clear]");
  const delayedCb = root.querySelector("[data-shot-delayed]");
  const sensSlider= root.querySelector("[data-shot-sensitivity]");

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
  let refractoryMs = 120;
  let sensitivity = 6;

  const format = (sec) => {
    if (sec == null || !Number.isFinite(sec)) return "—";
    const cs = Math.max(0, Math.round(sec * 100));
    const s = Math.floor(cs / 100);
    const f = cs % 100;
    return `${String(s).padStart(2, "0")}.${String(f).padStart(2, "0")}`;
  };

  const setStatus = (t) => { statusEl.textContent = t; };

  const playTone = (freq = 2000, dur = 0.28) => {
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
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.setValueAtTime(0.2, now + dur - 0.02);
      gain.gain.linearRampToValueAtTime(0, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch (_) {}
  };

  const updateStats = () => {
    countEl.textContent = String(shots.length);
    if (shots.length === 0) {
      firstEl.textContent = "—";
      totalEl.textContent = "—";
      avgEl.textContent = "—";
      display.textContent = "00.00";
      listEl.replaceChildren();
      return;
    }
    const first = shots[0];
    const total = shots[shots.length - 1];
    firstEl.textContent = format(first);
    totalEl.textContent = format(total);
    display.textContent = format(total);

    if (shots.length >= 2) {
      const splits = [];
      for (let i = 1; i < shots.length; i++) splits.push(shots[i] - shots[i - 1]);
      const avg = splits.reduce((a, b) => a + b, 0) / splits.length;
      avgEl.textContent = format(avg);
    } else {
      avgEl.textContent = "—";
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

  const getThreshold = () => {
    const base = 0.18;
    return base - (sensitivity - 1) * 0.015;
  };

  const detectLoop = () => {
    if (!running || !analyser) return;
    analyser.getByteTimeDomainData(dataArray);

    let peak = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = Math.abs(dataArray[i] - 128) / 128;
      if (v > peak) peak = v;
    }

    const now = performance.now();
    const threshold = getThreshold();

    if (peak > threshold && (now - lastShotTime) > refractoryMs) {
      lastShotTime = now;
      const t = (now - startTime) / 1000;
      shots.push(t);
      playTone(1400, 0.08);
      updateStats();
    }

    if (running) {
      display.textContent = format((now - startTime) / 1000);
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
    analyser.fftSize = 2048;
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

  const beginTiming = async () => {
    try {
      await startMic();
    } catch (err) {
      setStatus("MIC DENIED");
      console.warn(err);
      return;
    }

    shots = [];
    lastShotTime = 0;
    updateStats();
    running = true;
    startBtn.disabled = true;
    setStatus("LISTENING");
    startTime = performance.now();
    playTone(2000, 0.3);
    detectLoop();
  };

  startBtn.addEventListener("click", async () => {
    if (running) return;

    sensitivity = Number(sensSlider.value) || 6;

    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx ||= new Ctx();
        if (audioCtx.state === "suspended") await audioCtx.resume();
      }
    } catch (_) {}

    if (delayedCb.checked) {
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
    startBtn.disabled = false;
    setStatus("READY");
    updateStats();
  });

  sensSlider.addEventListener("input", () => {
    sensitivity = Number(sensSlider.value) || 6;
  });

  updateStats();
  setStatus("READY");
})();
