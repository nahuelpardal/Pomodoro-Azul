/* ============================================================
   Pomodoro con gatito — lógica principal.
   Lo que normalmente querés tocar está en config.js.
   ============================================================ */
(() => {
  "use strict";

  const C = CONFIG;
  const T = C.texts;
  const $ = (id) => document.getElementById(id);

  const W = C.scene.width;
  const H = C.scene.height;
  const FW = C.character.frameWidth;
  const FH = C.character.frameHeight;
  const STORE_KEY = "pomodoro-gato-v1";
  const MODES = ["focus", "short", "long"];

  // ---------- Elementos ----------
  const canvas = $("scene");
  const ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  const timeEl = $("time");
  const modeEl = $("modeLabel");
  const startBtn = $("startBtn");
  const resetBtn = $("resetBtn");
  const skipBtn = $("skipBtn");
  const dotsEl = $("dots");
  const todayEl = $("todayCount");
  const dlg = $("settings");

  // ---------- Utilidades ----------
  const pad = (n) => String(n).padStart(2, "0");
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const todayStr = () => {
    const d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  };

  // ---------- Estado guardado ----------
  function readStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; }
  }
  const saved = readStore();

  let settings = Object.assign({}, C.defaults, saved.settings || {});
  let todayDate = todayStr();
  let doneToday = saved.today && saved.today.date === todayDate ? saved.today.count | 0 : 0;

  let mode = "focus";
  let running = false;
  let endTime = 0;
  let cycleIndex = 0;

  const dur = (m) => {
    const min = m === "focus" ? settings.focus : m === "short" ? settings.short : settings.long;
    return min * 60000;
  };
  let remainingMs = dur(mode);

  const st = saved.timer;
  if (st && MODES.indexOf(st.mode) >= 0) {
    mode = st.mode;
    cycleIndex = clamp(st.cycleIndex | 0, 0, settings.cycles);
    remainingMs = st.remainingMs > 0 ? Math.min(st.remainingMs, dur(mode)) : dur(mode);
    if (st.running && st.endTime > Date.now()) {
      running = true;
      endTime = st.endTime;
    } else if (st.running) {
      remainingMs = dur(mode); // se venció mientras la app estaba cerrada
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        settings,
        today: { date: todayDate, count: doneToday },
        timer: { mode, running, endTime, remainingMs, cycleIndex },
      }));
    } catch (e) { /* sin almacenamiento: no pasa nada */ }
  }

  // ---------- Imágenes y animación ----------
  const imgs = {};
  function loadImg(key, src) {
    const rec = { img: new Image(), ok: false };
    rec.img.onload = () => { rec.ok = true; };
    rec.img.onerror = () => { rec.ok = false; };
    rec.img.src = src;
    imgs[key] = rec;
  }
  loadImg("bg", C.scene.background);
  Object.keys(C.sprites).forEach((k) => loadImg(k, C.sprites[k].src));

  const baseKey = () => (mode === "focus" ? "focus" : "rest");
  let anim = { key: baseKey(), t0: performance.now(), once: false };

  function playAnim(key, once) {
    anim = { key, t0: performance.now(), once: !!once };
  }

  function draw(now) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    if (imgs.bg.ok) ctx.drawImage(imgs.bg.img, 0, 0, W, H);
    else { ctx.fillStyle = "#3b3560"; ctx.fillRect(0, 0, W, H); }

    const s = C.sprites[anim.key];
    const rec = imgs[anim.key];
    if (s && rec && rec.ok) {
      let frame = Math.floor(((now - anim.t0) / 1000) * s.fps);
      if (anim.once) {
        if (frame >= s.frames) {
          frame = s.frames - 1;
          playAnim(baseKey(), false);
        }
      } else if (!running) {
        frame = 0; // en pausa el gato queda quieto
      } else {
        frame = frame % s.frames;
      }
      ctx.drawImage(rec.img, frame * FW, 0, FW, FH, C.character.x, C.character.y, FW, FH);
    }
    requestAnimationFrame(draw);
  }

  function fit() {
    const availW = Math.min(window.innerWidth - 38, 960);
    const availH = Math.max(160, window.innerHeight - 330);
    let s = Math.min(availW / W, availH / H);
    if (s >= 2) s = Math.floor(s); // píxeles perfectos cuando hay espacio
    canvas.style.width = Math.floor(W * s) + "px";
    canvas.style.height = Math.floor(H * s) + "px";
  }

  // ---------- Audio ----------
  let audioCtx = null;
  let unlocked = false;
  const alarm = C.audio.alarm ? new Audio() : null;
  const music = C.audio.musicFocus || C.audio.musicRest ? new Audio() : null;
  if (alarm) { alarm.preload = "auto"; alarm.src = C.audio.alarm; }
  if (music) { music.loop = true; music.preload = "auto"; }

  // Los navegadores móviles solo dejan sonar después de un toque del usuario.
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    } catch (e) { /* sin WebAudio */ }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    if (alarm) {
      alarm.muted = true;
      const p = alarm.play();
      const restore = () => { alarm.pause(); alarm.currentTime = 0; alarm.muted = false; };
      if (p && p.then) p.then(restore).catch(() => { alarm.muted = false; });
    }
  }

  function beep() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      [0, 0.3, 0.6].forEach((o) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0 + o);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + o + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + o + 0.22);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(t0 + o);
        osc.stop(t0 + o + 0.25);
      });
    } catch (e) { /* nada */ }
  }

  function playAlarm() {
    if (!settings.sound) return;
    if (alarm && !alarm.error) {
      alarm.currentTime = 0;
      alarm.volume = C.audio.alarmVolume;
      const p = alarm.play();
      if (p && p.catch) p.catch(beep);
    } else {
      beep();
    }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }

  function updateMusic() {
    if (!music) return;
    const track = mode === "focus" ? C.audio.musicFocus : C.audio.musicRest;
    if (!running || !settings.music || !track) { music.pause(); return; }
    if (music.dataset.track !== track) {
      music.dataset.track = track;
      music.src = track;
    }
    music.volume = C.audio.musicVolume;
    const p = music.play();
    if (p && p.catch) p.catch(() => {});
  }

  // ---------- Pantalla siempre encendida ----------
  let wakeLock = null;
  async function lockScreen() {
    try {
      if ("wakeLock" in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener("release", () => { wakeLock = null; });
      }
    } catch (e) { /* no soportado o denegado */ }
  }
  function unlockScreen() {
    try { if (wakeLock) wakeLock.release(); } catch (e) { /* nada */ }
    wakeLock = null;
  }

  // ---------- Dibujo de la interfaz ----------
  function renderTime() {
    const ms = running ? Math.max(0, endTime - Date.now()) : remainingMs;
    const secs = Math.ceil(ms / 1000);
    const txt = pad(Math.floor(secs / 60)) + ":" + pad(secs % 60);
    if (timeEl.textContent !== txt) {
      timeEl.textContent = txt;
      document.title = txt + " · " + T[mode];
    }
  }

  function renderDots() {
    dotsEl.innerHTML = "";
    for (let i = 0; i < settings.cycles; i++) {
      const d = document.createElement("span");
      if (i < cycleIndex) d.className = "done";
      else if (i === cycleIndex && mode === "focus") d.className = "now";
      dotsEl.appendChild(d);
    }
  }

  function renderAll() {
    const theme = C.theme[mode];
    document.body.dataset.mode = mode;
    if (theme) {
      document.body.style.setProperty("--bg", theme.bg);
      document.body.style.setProperty("--accent", theme.accent);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", theme.bg);
    }
    modeEl.textContent = T[mode];
    startBtn.textContent = running ? T.pause : T.start;
    resetBtn.textContent = T.reset;
    skipBtn.textContent = T.skip;
    $("todayLabel").textContent = T.today;
    todayEl.textContent = String(doneToday);
    renderDots();
    renderTime();
  }

  // ---------- Lógica del timer ----------
  function setMode(next) {
    const prev = mode;
    mode = next;
    remainingMs = dur(mode);
    const wakeOk = C.sprites.wake && imgs.wake && imgs.wake.ok;
    if (prev !== "focus" && next === "focus" && wakeOk) playAnim("wake", true);
    else playAnim(baseKey(), false);
    renderAll();
  }

  function start() {
    unlockAudio();
    if (running) return;
    running = true;
    endTime = Date.now() + remainingMs;
    lockScreen();
    updateMusic();
    renderAll();
    persist();
  }

  function pause() {
    if (!running) return;
    remainingMs = Math.max(0, endTime - Date.now());
    running = false;
    unlockScreen();
    updateMusic();
    renderAll();
    persist();
  }

  function reset() {
    running = false;
    remainingMs = dur(mode);
    unlockScreen();
    updateMusic();
    renderAll();
    persist();
  }

  function skip() {
    unlockAudio();
    const wasRunning = running;
    running = false;
    unlockScreen();
    if (mode === "focus") {
      setMode("short");
    } else {
      if (mode === "long") cycleIndex = 0;
      setMode("focus");
    }
    if (wasRunning) start();
    else { updateMusic(); persist(); }
  }

  function complete() {
    running = false;
    unlockScreen();
    playAlarm();

    let next;
    if (mode === "focus") {
      if (todayStr() !== todayDate) { todayDate = todayStr(); doneToday = 0; }
      doneToday++;
      cycleIndex++;
      next = cycleIndex >= settings.cycles ? "long" : "short";
    } else {
      if (mode === "long") cycleIndex = 0;
      next = "focus";
    }
    setMode(next);

    if (settings.autostart) start();
    else { updateMusic(); persist(); }
  }

  function tick() {
    if (running && Date.now() >= endTime) complete();
    else renderTime();
  }

  // ---------- Eventos ----------
  startBtn.addEventListener("click", () => (running ? pause() : start()));
  resetBtn.addEventListener("click", reset);
  skipBtn.addEventListener("click", skip);

  document.addEventListener("keydown", (e) => {
    if (dlg.open) return;
    const tag = e.target && e.target.tagName;
    if (e.code === "Space" && tag !== "BUTTON" && tag !== "INPUT") {
      e.preventDefault();
      running ? pause() : start();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      tick();
      if (running) lockScreen();
    }
  });
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);

  // ---------- Ajustes ----------
  $("settingsBtn").addEventListener("click", () => {
    $("setFocus").value = settings.focus;
    $("setShort").value = settings.short;
    $("setLong").value = settings.long;
    $("setCycles").value = settings.cycles;
    $("setAutostart").checked = !!settings.autostart;
    $("setSound").checked = !!settings.sound;
    $("setMusic").checked = !!settings.music;
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute("open", "");
  });

  $("cancelSettings").addEventListener("click", () => {
    if (dlg.close) dlg.close();
    else dlg.removeAttribute("open");
  });

  const readNum = (id, lo, hi, fallback) => {
    const n = parseInt($(id).value, 10);
    return clamp(Number.isFinite(n) ? n : fallback, lo, hi);
  };

  $("settingsForm").addEventListener("submit", () => {
    settings.focus = readNum("setFocus", 1, 180, C.defaults.focus);
    settings.short = readNum("setShort", 1, 60, C.defaults.short);
    settings.long = readNum("setLong", 1, 90, C.defaults.long);
    settings.cycles = readNum("setCycles", 1, 12, C.defaults.cycles);
    settings.autostart = $("setAutostart").checked;
    settings.sound = $("setSound").checked;
    settings.music = $("setMusic").checked;
    cycleIndex = Math.min(cycleIndex, settings.cycles);
    if (!running) remainingMs = dur(mode);
    unlockAudio();
    updateMusic();
    renderAll();
    persist();
  });

  // ---------- Arranque ----------
  fit();
  renderAll();
  if (running) lockScreen();
  setInterval(tick, 250);
  requestAnimationFrame(draw);

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
