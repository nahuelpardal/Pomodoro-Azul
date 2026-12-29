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
  const STORE_KEY = "pomodoro-gato-v1";
  const MODES = ["focus", "short", "long"];

  // ---------- Elementos ----------
  const canvas = $("scene");
  const ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  const timeEl = $("time");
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

  const STORE_VERSION = 2;
  // Antes "arrancar solo" venía apagado y quedaba guardado así: se pasa al nuevo valor.
  if (saved.settings && saved.v !== STORE_VERSION) delete saved.settings.autostart;

  let settings = Object.assign({}, C.defaults, saved.settings || {});
  let tasks = Array.isArray(saved.tasks) ? saved.tasks : [];
  let activeTask = saved.activeTask || null;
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
        v: STORE_VERSION,
        settings,
        tasks,
        activeTask,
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
  Object.keys(C.sprites).forEach((k) => loadImg(k, C.sprites[k].src));

  // Cada modo (focus, short, long) tiene su propia animación de escena completa.
  let animStart = performance.now();

  function draw(now) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    const s = C.sprites[mode];
    const rec = imgs[mode];
    if (s && rec && rec.ok) {
      // El ancho de cada frame sale del PNG: ancho total / cantidad de frames.
      const fw = rec.img.naturalWidth / s.frames;
      const fh = rec.img.naturalHeight;
      // En pausa la escena queda quieta en el primer frame.
      const frame = running
        ? Math.floor(((now - animStart) / 1000) * s.fps) % s.frames
        : 0;
      ctx.drawImage(rec.img, Math.floor(frame * fw), 0, Math.floor(fw), fh, 0, 0, W, H);
    }
    if (dlg.open) drawSettingsScene(now);
    requestAnimationFrame(draw);
  }

  // Tira decorativa al pie de los ajustes: recorte del descanso corto.
  const sctx = $("settingsScene").getContext("2d");
  function drawSettingsScene(now) {
    const s = C.sprites.short;
    const rec = imgs.short;
    if (!rec || !rec.ok) return;
    const frame = Math.floor((now / 1000) * s.fps) % s.frames;
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(rec.img, frame * W + 37, 112, 240, 66, 0, 0, 240, 66);
  }

  function fit() {
    const wide = window.innerWidth >= 1000; // las tareas van al costado
    const availW = Math.min(window.innerWidth - (wide ? 440 : 38), 960);
    const availH = Math.max(160, window.innerHeight - 370);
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

  // ---------- Notificaciones ----------
  const canNotify = "Notification" in window;
  const notifyOn = () => settings.notify && canNotify && Notification.permission === "granted";

  async function notify(next) {
    // Si está mirando la página alcanza con la alarma.
    if (!notifyOn() || (document.visibilityState === "visible" && document.hasFocus())) return;
    const [title, body] = T.notify[next];
    const opts = { body, icon: "icons/icon-192.png", tag: "pomodoro", renotify: true };
    try {
      const reg = "serviceWorker" in navigator && (await navigator.serviceWorker.getRegistration());
      if (reg) await reg.showNotification(title, opts);
      else new Notification(title, opts);
    } catch (e) { /* el navegador no la permitió */ }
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
      timeEl.replaceChildren(...Array.from(txt, (ch) => {
        const d = document.createElement("span");
        d.textContent = ch;
        if (ch === ":") d.className = "colon";
        return d;
      }));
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
    const themeName = settings.dark ? "dark" : "light";
    const theme = C.theme[mode][themeName];
    document.body.dataset.mode = mode;
    document.body.dataset.theme = themeName;
    if (theme) {
      document.documentElement.style.setProperty("--bg", theme.bg);
      document.documentElement.style.setProperty("--accent", theme.accent);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", theme.bg);
    }
    document.querySelectorAll(".tab").forEach((b) => {
      b.textContent = T[b.dataset.mode];
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    });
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
    mode = next;
    remainingMs = dur(mode);
    animStart = performance.now();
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
      const task = tasks.find((t) => t.id === activeTask);
      if (task) { task.count = (task.count || 0) + 1; renderTasks(); }
      cycleIndex++;
      next = cycleIndex >= settings.cycles ? "long" : "short";
    } else {
      if (mode === "long") cycleIndex = 0;
      next = "focus";
    }
    setMode(next);
    notify(next);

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

  // ---------- Iconos pixel ----------
  const ICONS = {
    gear: ["....##....", ".#.####.#.", ".########.", "..##..##..", "###....###", "###....###", "..##..##..", ".########.", ".#.####.#.", "....##...."],
    list: ["..........", "##.#######", "##.#######", "..........", "##.#######", "##.#######", "..........", "##.#######", "##.#######", ".........."],
    close: ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"],
    check: ["........", ".......#", "......##", "#....##.", "##..##..", ".####...", "..##....", "........"],
    left: ["....##", "..####", "######", "######", "..####", "....##"],
    right: ["##....", "####..", "######", "######", "####..", "##...."],
    play: [".##.......", ".####.....", ".######...", ".########.", ".#########", ".#########", ".########.", ".######...", ".####.....", ".##......."],
    alarm: ["##......##", "#..####..#", "..#....#..", ".#..#...#.", ".#..#...#.", ".#..###.#.", ".#......#.", "..#....#..", "...####...", "..#....#.."],
    note: ["...#######", "...#######", "...#.....#", "...#.....#", "...#.....#", "...#.....#", ".###...###", "####..####", "####..####", ".##....##."],
    bell: ["....##....", "...####...", "..######..", "..######..", "..######..", "..######..", ".########.", "##########", "..........", "....##...."],
    moon: ["...####...", "..###.....", ".###......", "####......", "####......", "####.....#", "#####...##", ".########.", "..######..", "...####..."],
  };
  function icon(el) {
    const rows = ICONS[el.dataset.icon];
    let d = "";
    rows.forEach((r, y) => Array.from(r).forEach((c, x) => { if (c === "#") d += "M" + x + " " + y + "h1v1h-1z"; }));
    el.innerHTML = '<svg viewBox="0 0 ' + rows[0].length + " " + rows.length + '" shape-rendering="crispEdges" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function makeIcon(name) {
    const el = document.createElement("i");
    el.dataset.icon = name;
    icon(el);
    return el;
  }
  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  document.querySelectorAll("i[data-icon]").forEach(icon);

  // ---------- Pestañas de modo ----------
  $("tabs").addEventListener("click", (e) => {
    const target = e.target.dataset.mode;
    if (!target || target === mode) return;
    // Un toque sin querer no debería tirar un pomodoro por la mitad.
    const spent = dur(mode) - (running ? endTime - Date.now() : remainingMs);
    if (spent > 60000 && !window.confirm("¿Cambiar de modo? Se pierde el tiempo de este tramo.")) return;
    unlockAudio();
    jumpTo(target);
  });

  // ---------- Ajustes (se aplican y guardan al instante) ----------
  const STEPPERS = [
    { key: "focus", label: "Estudio", unit: " min", min: 5, max: 120, step: 5 },
    { key: "short", label: "Descanso corto", unit: " min", min: 1, max: 60, step: 1 },
    { key: "long", label: "Descanso largo", unit: " min", min: 5, max: 90, step: 5 },
    { key: "cycles", label: "Pomodoros por ciclo", unit: "", min: 1, max: 12, step: 1 },
  ];
  const TOGGLES = [
    { key: "autostart", label: "Arrancar solo el siguiente", icon: "play" },
    { key: "sound", label: "Alarma", icon: "alarm" },
    { key: "music", label: "Música", icon: "note" },
    { key: "notify", label: "Notificaciones", icon: "bell" },
    { key: "dark", label: "Modo oscuro", icon: "moon" },
  ];

  STEPPERS.forEach((o) => {
    const row = make("div", "row");
    const box = make("div", "stepper");
    const btn = (dir, name, verb) => {
      const b = make("button");
      b.type = "button";
      b.setAttribute("aria-label", verb + " " + o.label.toLowerCase());
      b.append(makeIcon(name));
      b.addEventListener("click", () => step(o, dir));
      return b;
    };
    o.out = make("output");
    box.append(btn(-1, "left", "Bajar"), o.out, btn(1, "right", "Subir"));
    row.append(make("span", "label", o.label), box);
    $("steppers").append(row);
  });

  TOGGLES.forEach((o) => {
    const b = make("button", "row toggle");
    b.type = "button";
    b.setAttribute("role", "switch");
    b.dataset.key = o.key;
    b.append(makeIcon(o.icon), make("span", "label", o.label), make("span", "switch"));
    b.addEventListener("click", () => toggle(o.key));
    o.el = b;
    $("toggles").append(b);
  });

  function renderSettings() {
    STEPPERS.forEach((o) => { o.out.textContent = settings[o.key] + o.unit; });
    TOGGLES.forEach((o) => {
      const on = o.key === "notify" ? notifyOn() : settings[o.key];
      o.el.setAttribute("aria-checked", String(!!on));
    });
  }

  function step(o, dir) {
    // Va al múltiplo siguiente, así un valor suelto (por ejemplo 7) se acomoda solo.
    const cur = settings[o.key] / o.step;
    const n = (dir > 0 ? Math.floor(cur) + 1 : Math.ceil(cur) - 1) * o.step;
    const untouched = !running && remainingMs === dur(mode);
    settings[o.key] = clamp(n, o.min, o.max);
    // Un tramo empezado conserva su tiempo; el cambio vale desde el próximo.
    if (untouched) remainingMs = dur(mode);
    cycleIndex = Math.min(cycleIndex, mode === "focus" ? settings.cycles - 1 : settings.cycles);
    renderSettings();
    renderAll();
    persist();
  }

  function hint(text) {
    $("notifyHint").textContent = text;
    $("notifyHint").hidden = !text;
  }

  async function toggle(key) {
    unlockAudio();
    hint("");
    if (key === "notify" && !notifyOn()) {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      if (!canNotify) {
        hint(ios
          ? "En iPhone primero hay que instalarla: Compartir, Añadir a pantalla de inicio. Después abrila desde el ícono y activá esto."
          : "Este navegador no permite notificaciones.");
        return;
      }
      const perm = await Notification.requestPermission();
      settings.notify = perm === "granted";
      if (perm === "denied") hint("Las notificaciones están bloqueadas. Se habilitan desde los permisos del navegador o del teléfono.");
      else if (settings.notify && ios) hint("En iPhone solo llegan mientras la app sigue activa, no con la pantalla bloqueada.");
    } else {
      settings[key] = !settings[key];
    }
    updateMusic();
    renderSettings();
    renderAll();
    persist();
  }

  $("settingsBtn").addEventListener("click", () => { hint(""); renderSettings(); dlg.showModal(); });
  $("closeSettings").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // toque afuera

  // ---------- Tareas ----------
  function renderTasks() {
    const current = tasks.find((t) => t.id === activeTask);
    $("nowTask").textContent = current ? current.text : "";
    $("nowTask").hidden = !current;
    $("clearDone").hidden = !tasks.some((t) => t.done);
    $("taskHint").textContent = tasks.length
      ? "Tocá una tarea para elegirla: los pomodoros que termines se le suman."
      : "Anotá qué querés estudiar hoy.";

    $("taskList").replaceChildren(...tasks.map((t) => {
      const li = make("li", "task" + (t.done ? " done" : "") + (t.id === activeTask ? " active" : ""));

      const check = make("button", "check");
      check.setAttribute("role", "checkbox");
      check.setAttribute("aria-checked", String(!!t.done));
      check.setAttribute("aria-label", "Hecha: " + t.text);
      const box = make("span", "box");
      if (t.done) box.append(makeIcon("check"));
      check.append(box);
      check.addEventListener("click", () => {
        t.done = !t.done;
        if (t.done && t.id === activeTask) pickNext();
        else if (!t.done && !activeTask) activeTask = t.id;
        saveTasks();
      });

      const name = make("button", "name", t.text);
      name.setAttribute("aria-pressed", String(t.id === activeTask));
      name.addEventListener("click", () => {
        if (t.done) return;
        activeTask = t.id === activeTask ? null : t.id;
        saveTasks();
      });

      const del = make("button", "del");
      del.setAttribute("aria-label", "Borrar: " + t.text);
      del.append(makeIcon("close"));
      del.addEventListener("click", () => {
        tasks = tasks.filter((x) => x !== t);
        if (t.id === activeTask) pickNext();
        saveTasks();
      });

      li.append(check, name);
      if (t.count) {
        const c = make("span", "count", "×" + t.count);
        c.title = "Pomodoros dedicados";
        li.append(c);
      }
      li.append(del);
      return li;
    }));
  }
  function pickNext() {
    const next = tasks.find((t) => !t.done);
    activeTask = next ? next.id : null;
  }
  function saveTasks() { renderTasks(); persist(); }

  $("taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("taskInput");
    const text = input.value.trim();
    if (!text) return;
    const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, done: false, count: 0 };
    tasks.push(t);
    if (!activeTask) activeTask = t.id;
    input.value = "";
    saveTasks();
  });
  $("clearDone").addEventListener("click", () => {
    tasks = tasks.filter((t) => !t.done);
    saveTasks();
  });

  // ---------- Trucos para probar ----------
  // Teclado (PC): 1 = foco, 2 = descanso corto, 3 = descanso largo,
  //               9 = que queden 5 segundos, 0 = último pomodoro del ciclo,
  //               D = mostrar u ocultar la barra de trucos.
  // Celular: tocá 5 veces seguidas el contador de pomodoros de hoy
  //          o abrí la página con ?debug al final del link.
  const debugEl = $("debug");

  function jumpTo(target) {
    const wasRunning = running;
    running = false;
    unlockScreen();
    if (target === "long") cycleIndex = settings.cycles;
    else if (cycleIndex >= settings.cycles) cycleIndex = 0;
    setMode(target);
    if (wasRunning) start();
    else { updateMusic(); persist(); }
  }

  function setSecondsLeft(sec) {
    if (running) endTime = Date.now() + sec * 1000;
    else remainingMs = sec * 1000;
    renderAll();
    persist();
  }

  function lastCycle() {
    cycleIndex = Math.max(0, settings.cycles - 1);
    if (mode !== "focus") jumpTo("focus");
    else { renderAll(); persist(); }
  }

  function runCheat(name) {
    unlockAudio();
    if (name === "focus" || name === "short" || name === "long") jumpTo(name);
    else if (name === "5s") setSecondsLeft(5);
    else if (name === "lastcycle") lastCycle();
  }

  const toggleDebug = () => { debugEl.hidden = !debugEl.hidden; };
  debugEl.addEventListener("click", (e) => {
    const name = e.target && e.target.dataset && e.target.dataset.cheat;
    if (name) runCheat(name);
  });

  let titleTaps = [];
  $("today").addEventListener("click", () => {
    const now = Date.now();
    titleTaps = titleTaps.filter((t) => now - t < 2000).concat(now);
    if (titleTaps.length >= 5) { titleTaps = []; toggleDebug(); }
  });

  document.addEventListener("keydown", (e) => {
    if (dlg.open) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT") return;
    if (e.key === "1") runCheat("focus");
    else if (e.key === "2") runCheat("short");
    else if (e.key === "3") runCheat("long");
    else if (e.key === "9") runCheat("5s");
    else if (e.key === "0") runCheat("lastcycle");
    else if (e.key === "d" || e.key === "D") toggleDebug();
  });

  if (/[?&]debug\b/.test(location.search)) debugEl.hidden = false;

  // ---------- Arranque ----------
  fit();
  renderAll();
  renderTasks();
  if (running) lockScreen();
  setInterval(tick, 250);
  try { new Worker("ticker.js").onmessage = tick; } catch (e) { /* al abrir el archivo directo no hay workers */ }
  requestAnimationFrame(draw);

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
