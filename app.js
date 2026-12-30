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
  // El reloj de la animación avanza solo mientras corre el timer: al pausar
  // la escena se congela donde está y al volver sigue desde ahí.
  let animTime = 0;
  let lastDraw = performance.now();

  // Al cambiar de modo se guarda lo que había en pantalla y se funde con lo nuevo.
  const oldScene = document.createElement("canvas");
  oldScene.width = W;
  oldScene.height = H;
  let fadeStart = -Infinity;
  function startSceneFade() {
    oldScene.getContext("2d").drawImage(canvas, 0, 0);
    fadeStart = performance.now();
    if (timeEl.animate) timeEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: C.fade.screen * 1000, easing: "ease-out" });
  }

  function draw(now) {
    if (running) animTime += Math.max(0, now - lastDraw);
    lastDraw = now;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    const s = C.sprites[mode];
    const rec = imgs[mode];
    if (s && rec && rec.ok) {
      // El ancho de cada frame sale del PNG: ancho total / cantidad de frames.
      const fw = rec.img.naturalWidth / s.frames;
      const fh = rec.img.naturalHeight;
      const frame = Math.floor((animTime / 1000) * s.fps) % s.frames;
      ctx.drawImage(rec.img, Math.floor(frame * fw), 0, Math.floor(fw), fh, 0, 0, W, H);
    }
    const k = (now - fadeStart) / (C.fade.screen * 1000);
    if (k < 1) {
      ctx.globalAlpha = 1 - Math.max(0, k);
      ctx.drawImage(oldScene, 0, 0);
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
  }

  // Misma condición que la de dos columnas en style.css.
  const WIDE = window.matchMedia("(min-width: 1000px), (min-width: 560px) and (orientation: landscape)");
  // La escena acompaña al desplazar la columna de la derecha.
  function placeScene() {
    const timer = document.querySelector(".timer");
    timer.style.top = Math.max(12, (window.innerHeight - $("footer").offsetHeight - timer.offsetHeight) / 2) + "px";
  }
  // Agranda la escena todo lo que permite el lugar libre, medido en el momento.
  function fit() {
    const app = document.querySelector(".app");
    const css = getComputedStyle(app);
    const px = (v) => parseFloat(v) || 0;
    const size = (sel) => document.querySelector(sel).getBoundingClientRect();
    const stage = canvas.parentElement;
    const frame = stage.offsetWidth - stage.clientWidth; // ancho del marco
    const safe = getComputedStyle(document.body);
    const gap = px(getComputedStyle(document.querySelector(".timer")).rowGap);

    let availW = app.clientWidth - px(css.paddingLeft) - px(css.paddingRight) - frame;
    let availH = window.innerHeight - px(safe.paddingTop) - px(safe.paddingBottom) - px(css.paddingTop) - frame - size(".top").height - gap - 6;
    if (WIDE.matches) {
      availW -= size(".side").width + px(css.columnGap);
      availH -= px(css.paddingBottom) + size(".footer").height;
    } else {
      // En una columna tienen que entrar también el reloj y los botones.
      const clock = size(".clock");
      availH -= size(".controls").bottom - clock.top + px(css.rowGap) + 12;
      availH = Math.max(availH, 170);
    }
    let s = Math.max(0.5, Math.min(availW / W, availH / H));
    // Cada píxel del dibujo ocupa un número entero de píxeles de la pantalla.
    const dpr = window.devicePixelRatio || 1;
    if (s >= 2) s = Math.floor(s * dpr) / dpr;
    canvas.style.width = Math.floor(W * s) + "px";
    canvas.style.height = Math.floor(H * s) + "px";
    placeScene();
  }

  // ---------- Audio ----------
  let audioCtx = null;
  let unlocked = false;

  // Los navegadores móviles solo dejan sonar después de un toque del usuario.
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    } catch (e) { /* sin WebAudio */ }
    if (audioCtx && audioCtx.state !== "running") audioCtx.resume().catch(() => {});
    decks.forEach(primeDeck);
    decodeSfx();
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

  // ---------- Efectos ----------
  // Se bajan al abrir y se decodifican con el primer toque, así suenan al instante.
  const isFile = location.protocol === "file:"; // abierto con doble clic: sin fetch
  const sfxData = {};
  const sfxReady = {};
  if (!isFile) {
    Object.keys(C.audio.sfx).forEach((k) => {
      sfxData[k] = fetch(C.audio.sfx[k]).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    });
  }
  function decodeSfx() {
    if (!audioCtx) return;
    Object.keys(sfxData).forEach((k) => {
      sfxReady[k] = sfxData[k]
        .then((d) => (d ? new Promise((ok, no) => audioCtx.decodeAudioData(d, ok, no)) : null))
        .catch(() => null);
    });
  }

  // Devuelve una promesa con true si pudo sonar.
  function playSound(name, volume) {
    const src = C.audio.sfx[name];
    if (!src) return Promise.resolve(false);
    if (isFile) {
      const a = new Audio(src);
      a.volume = volume;
      return a.play().then(() => true).catch(() => false);
    }
    if (!audioCtx || !sfxReady[name]) return Promise.resolve(false);
    if (audioCtx.state !== "running") audioCtx.resume().catch(() => {});
    const asked = Date.now();
    return sfxReady[name].then((buf) => {
      if (!buf) return false;
      if (Date.now() - asked > 600) return true; // llegó tarde: mejor no sonar
      startBuffer(buf, volume, 0);
      return true;
    });
  }
  function startBuffer(buf, volume, when, offset, length) {
    const node = audioCtx.createBufferSource();
    const g = audioCtx.createGain();
    node.buffer = buf;
    g.gain.value = volume;
    node.connect(g);
    g.connect(audioCtx.destination);
    if (length) node.start(when, offset, length);
    else node.start(when);
    return node;
  }

  function sfx(name) {
    if (!settings.sfx) return;
    unlockAudio();
    playSound(name, C.audio.sfxVolume);
  }

  function playAlarm(name) {
    if (!settings.sound) return;
    playSound(name, C.audio.alarmVolume).then((ok) => { if (!ok) beep(); });
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }

  // ---------- Tictac del final ----------
  // Se programa de una vez sobre el reloj del audio, un golpe por cada segundo
  // que falta, para que coincida con los números de la pantalla.
  let ticks = null;
  function stopTicking() {
    if (!ticks) return;
    const t = ticks;
    ticks = null;
    t.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* ya terminó */ } });
    if (t.el) t.el.pause();
  }
  function checkTicking() {
    const max = C.audio.tickSeconds;
    const left = (endTime - Date.now()) / 1000;
    const on = running && settings.sound && unlocked && max > 0 && C.audio.sfx.ticking && left > 0.5 && left <= max + 0.4;
    if (!on || (ticks && ticks.end !== endTime)) stopTicking();
    if (!on || ticks) return;
    if (isFile) {
      if (left > 8) return; // el archivo dura 8 segundos
      ticks = { end: endTime, nodes: [], el: new Audio(C.audio.sfx.ticking) };
      ticks.el.volume = C.audio.tickVolume;
      ticks.el.play().catch(() => {});
      return;
    }
    if (!sfxReady.ticking) return;
    const mine = (ticks = { end: endTime, nodes: [] });
    sfxReady.ticking.then((buf) => {
      if (!buf || ticks !== mine) return;
      const now = (mine.end - Date.now()) / 1000;
      const count = Math.max(1, Math.floor(buf.duration));
      for (let s = Math.min(max, Math.floor(now)); s >= 1; s--) {
        const volume = C.audio.tickVolume * (0.35 + 0.65 * (1 - (s - 1) / max));
        mine.nodes.push(startBuffer(buf, volume, audioCtx.currentTime + (now - s), (max - s) % count, 0.97));
      }
    });
  }

  // ---------- Música ----------
  // Dos reproductores ("decks"): mientras uno baja, el otro sube.
  // El volumen pasa por Web Audio porque iPhone ignora audio.volume.
  // Una décima de segundo de silencio, en WAV.
  const SILENCE = "data:audio/wav;base64,UklGRkYDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSIDAACA" + "gICA".repeat(267);
  const decks = [0, 1].map(() => {
    const el = new Audio();
    el.preload = "auto";
    return { el, gain: null, mode: null, level: 0, ramp: 0, stop: 0 };
  });
  let deck = decks[0]; // el que está sonando
  let failures = 0;

  function primeDeck(d) {
    // Reproducir algo durante el toque habilita a este reproductor para siempre.
    d.el.src = SILENCE;
    const p = d.el.play();
    if (p && p.catch) p.catch(() => {});
    // Al abrir el archivo con doble clic (file://) Web Audio queda mudo: ahí se usa volume.
    if (audioCtx && !d.gain && location.protocol !== "file:") {
      try {
        d.gain = audioCtx.createGain();
        d.gain.gain.value = 0;
        audioCtx.createMediaElementSource(d.el).connect(d.gain);
        d.gain.connect(audioCtx.destination);
      } catch (e) { d.gain = null; }
    }
  }

  function fadeTo(d, target, seconds) {
    clearInterval(d.ramp);
    clearTimeout(d.stop);
    if (d.gain) {
      const g = d.gain.gain;
      const t = audioCtx.currentTime;
      const from = g.value;
      g.cancelScheduledValues(t);
      g.setValueAtTime(from, t);
      g.linearRampToValueAtTime(target, t + seconds);
    } else {
      const from = d.el.volume;
      const t0 = Date.now();
      d.ramp = setInterval(() => {
        const k = Math.min(1, (Date.now() - t0) / (seconds * 1000));
        d.el.volume = clamp(from + (target - from) * k, 0, 1);
        if (k === 1) clearInterval(d.ramp);
      }, 40);
    }
    d.level = target;
    if (target === 0) d.stop = setTimeout(() => d.el.pause(), seconds * 1000 + 60);
  }

  // Si hay música propia, reemplaza a la de estudio de config.js.
  let own = []; // { id, name, url }
  function trackList(m) {
    return m === "focus" && own.length ? own.map((t) => t.url) : C.audio.music[m] || [];
  }

  // Bolsa mezclada por modo: suenan todos antes de repetir alguno.
  const bags = {};
  const lastTrack = {};
  function nextTrack(m) {
    const list = trackList(m);
    if (!bags[m] || !bags[m].length) {
      const bag = list.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // El último de la tanda anterior no puede abrir la nueva.
      if (bag.length > 1 && bag[bag.length - 1] === lastTrack[m]) bag.unshift(bag.pop());
      bags[m] = bag;
    }
    lastTrack[m] = bags[m].pop();
    return lastTrack[m];
  }

  // Los temas de más de 10 minutos siguen desde donde quedaron.
  const resumeAt = {};
  function playNext(seconds) {
    const old = deck;
    if (old.mode && old.el.duration > 600) resumeAt[old.el.src] = old.el.currentTime;
    deck = decks[0] === old ? decks[1] : decks[0];
    if (old.level > 0) fadeTo(old, 0, seconds);
    clearTimeout(deck.stop);
    deck.mode = mode;
    deck.el.src = nextTrack(mode);
    if (!deck.gain) deck.el.volume = 0;
    fadeTo(deck, C.audio.musicVolume, seconds);
    const p = deck.el.play();
    if (p && p.catch) p.catch(() => {});
  }

  decks.forEach((d) => {
    const advance = () => {
      if (d !== deck || !running || !settings.music || d.mode !== mode) return;
      playNext(C.fade.music);
    };
    d.el.addEventListener("timeupdate", () => {
      if (d.el.currentTime > 1) failures = 0;
      const left = d.el.duration - d.el.currentTime;
      if (d.el.duration > C.fade.music * 3 && left < C.fade.music) advance();
    });
    d.el.addEventListener("loadedmetadata", () => {
      const at = resumeAt[d.el.src];
      if (at && d.el.duration > 600 && at < d.el.duration - 60) d.el.currentTime = at;
    });
    d.el.addEventListener("ended", () => { if (d.el.src !== SILENCE) advance(); });
    // Si un tema no carga prueba con otro, sin insistir para siempre.
    d.el.addEventListener("error", () => { if (d.mode && ++failures <= 4) advance(); });
  });

  function updateMusic() {
    const on = running && settings.music && trackList(mode).length > 0;
    try {
      // En iPhone: que la música suene aunque esté el interruptor de silencio.
      if (navigator.audioSession) navigator.audioSession.type = settings.music ? "playback" : "auto";
    } catch (e) { /* no soportado */ }
    if (!on || !unlocked) {
      // También el que venía bajando, por si se pausa en medio de un cruce.
      const seconds = deck.mode === mode ? C.fade.pause : C.fade.music;
      decks.forEach((d) => { if (d.mode && !d.el.paused) fadeTo(d, 0, seconds); });
      return;
    }
    if (audioCtx && audioCtx.state !== "running") audioCtx.resume().catch(() => {});
    if (deck.mode !== mode) { playNext(C.fade.music); return; }
    if (deck.level > 0 && !deck.el.paused) return; // ya está sonando
    fadeTo(deck, C.audio.musicVolume, C.fade.pause);
    const p = deck.el.play();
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

  // Un cuadrado o un palito, del color de su modo.
  function cycleMark(kind, state) {
    const themes = C.themes[document.documentElement.dataset.skin] || C.themes.pixel;
    const d = document.createElement("span");
    d.className = kind + (kind === "focus" ? "" : " stick") + (state ? " " + state : "");
    d.style.setProperty("--c", themes[kind][settings.dark ? "dark" : "light"].accent);
    return d;
  }

  // Ayuda: cada fila es un dibujo real de la app y una frase corta.
  function renderHelp() {
    const s = settings;
    const key = [s.focus, s.short, s.long, s.cycles, s.dark].join();
    const root = $("helpText");
    if (root.dataset.key === key) return;
    root.dataset.key = key;

    const row = (art, title, text) => {
      const li = make("li");
      const pic = make("span", "art");
      pic.setAttribute("aria-hidden", "true");
      pic.append(...art);
      const p = make("p");
      p.append(make("strong", "", title), " " + text);
      li.append(pic, p);
      return li;
    };
    const mark = (kind) => {
      const box = make("span", "dots");
      box.append(cycleMark(kind, "done"));
      return [box];
    };
    const list = (rows) => { const ul = make("ul"); ul.append(...rows); return ul; };

    const chosen = make("span", "task active");
    const name = make("span", "name");
    name.append(make("span", "badge", "Ahora"), "Leer");
    chosen.append(name);
    const ticked = make("span", "task done");
    const box = make("span", "box");
    box.append(makeIcon("check"));
    ticked.append(box);
    const count = make("span", "task");
    const n = make("span", "count");
    n.append(tomato(""), "2");
    count.append(n);

    root.replaceChildren(
      make("h3", "", "El reloj"),
      list([
        row(mark("focus"), s.focus + " min", "de estudio."),
        row(mark("short"), s.short + " min", "de descanso."),
        row(mark("long"), s.long + " min", s.cycles > 1 ? "de descanso largo, cada " + s.cycles + " estudios." : "de descanso largo."),
        row([makeIcon("gear")], "Ajustes:", "tiempos, música y sonidos."),
      ]),
      make("h3", "", "Las tareas"),
      list([
        row([chosen], "En esta estás.", "Tocá su nombre para elegirla o soltarla."),
        row([ticked], "Terminada.", "Tildala cuando la completes."),
        row([count], "Estudios completos", "que le dedicaste."),
        row([makeIcon("close")], "Borrar", "la tarea."),
      ])
    );
  }
  function tomato(alt) {
    const img = make("img", "tomato");
    img.src = "assets/sprites/pomodoro.png";
    img.width = img.height = 18;
    img.alt = alt;
    return img;
  }

  // Cuadrado = pomodoro de estudio, palito = el descanso que le sigue.
  function renderDots() {
    dotsEl.innerHTML = "";
    const add = (kind, done, now) => dotsEl.appendChild(cycleMark(kind, done ? "done" : now ? "now" : ""));
    const study = mode === "focus";
    for (let i = 0; i < settings.cycles; i++) {
      add("focus", i < cycleIndex, study && i === cycleIndex);
      add(i === settings.cycles - 1 ? "long" : "short", i < cycleIndex - (study ? 0 : 1), !study && i === cycleIndex - 1);
    }
  }

  function renderAll() {
    const themeName = settings.dark ? "dark" : "light";
    const theme = (C.themes[document.documentElement.dataset.skin] || C.themes.pixel)[mode][themeName];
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
    renderHelp();
    renderTime();
  }

  // ---------- Lógica del timer ----------
  function setMode(next) {
    if (next !== mode) startSceneFade();
    mode = next;
    remainingMs = dur(mode);
    animTime = 0;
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
    stopTicking();
    playAlarm(mode === "focus" ? "endFocus" : "endBreak");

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
    checkTicking();
  }

  // ---------- Eventos ----------
  function toggleRun() {
    sfx(running ? "pause" : "start");
    if (running) pause();
    else start();
    checkTicking();
  }
  startBtn.addEventListener("click", toggleRun);
  resetBtn.addEventListener("click", () => { sfx("reset"); reset(); checkTicking(); });
  skipBtn.addEventListener("click", () => { sfx("change"); skip(); checkTicking(); });

  document.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    const tag = e.target && e.target.tagName;
    if (e.code === "Space" && tag !== "BUTTON" && tag !== "INPUT") {
      e.preventDefault();
      toggleRun();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      tick();
      if (running) { lockScreen(); if (unlocked) updateMusic(); }
    }
  });
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);
  // También cuando cambia el alto de la interfaz (tarea larga, fuente que termina de cargar).
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(fit);
    [".top", ".clock", ".side"].forEach((sel) => ro.observe(document.querySelector(sel)));
  }

  // ---------- Iconos pixel ----------
  const ICONS = {
    gear: ["....##....", ".#.####.#.", ".########.", "..##..##..", "###....###", "###....###", "..##..##..", ".########.", ".#.####.#.", "....##...."],
    help: ["..######..", ".########.", ".###..###.", "......###.", "....####..", "....###...", "....##....", "..........", "....##....", "....##...."],
    list: ["..........", "##.#######", "##.#######", "..........", "##.#######", "##.#######", "..........", "##.#######", "##.#######", ".........."],
    close: ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"],
    check: ["........", ".......#", "......##", "#....##.", "##..##..", ".####...", "..##....", "........"],
    left: ["....##", "..####", "######", "######", "..####", "....##"],
    right: ["##....", "####..", "######", "######", "####..", "##...."],
    play: [".##.......", ".####.....", ".######...", ".########.", ".#########", ".#########", ".########.", ".######...", ".####.....", ".##......."],
    alarm: ["##......##", "#..####..#", "..#....#..", ".#..#...#.", ".#..#...#.", ".#..###.#.", ".#......#.", "..#....#..", "...####...", "..#....#.."],
    button: ["...#......", "..##...#..", "####..#.#.", "####.#..#.", "####.#..#.", "####.#..#.", "####.#..#.", "####..#.#.", "..##...#..", "...#......"],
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
    sfx("change");
    unlockAudio();
    jumpTo(target);
    checkTicking();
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
    { key: "sound", label: "Alarma y tictac", icon: "alarm" },
    { key: "sfx", label: "Sonido de botones", icon: "button" },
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
    sfx("step");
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
    sfx("tap");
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
    checkTicking();
    renderSettings();
    renderAll();
    persist();
  }

  $("settingsBtn").addEventListener("click", () => { sfx("open"); hint(""); renderSettings(); dlg.showModal(); });
  $("closeSettings").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => sfx("close"));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // toque afuera

  // ---------- Tareas ----------
  function renderTasks() {
    const current = tasks.find((t) => t.id === activeTask);
    const pending = tasks.some((t) => !t.done);
    $("nowTask").textContent = current ? "Ahora: " + current.text : "Ninguna tarea elegida";
    $("nowTask").classList.toggle("none", !current);
    $("nowTask").hidden = !current && !pending;
    $("clearDone").hidden = !tasks.some((t) => t.done);
    $("taskHint").textContent = !tasks.length ? "Anotá qué querés estudiar hoy."
      : current ? "Tildala cuando la termines, o tocá otra para cambiar."
      : pending ? "Tocá la tarea que vas a hacer ahora."
      : "¡Terminaste todo!";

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
        sfx(t.done ? "taskDone" : "tap");
        if (t.done && t.id === activeTask) pickNext();
        else if (!t.done && !activeTask) activeTask = t.id;
        saveTasks();
      });

      const name = make("button", "name");
      if (t.id === activeTask) name.append(make("span", "badge", "Ahora"));
      name.append(t.text);
      name.setAttribute("aria-pressed", String(t.id === activeTask));
      name.addEventListener("click", () => {
        if (t.done) return;
        sfx("tap");
        activeTask = t.id === activeTask ? null : t.id;
        saveTasks();
      });

      const del = make("button", "del");
      del.setAttribute("aria-label", "Borrar: " + t.text);
      del.append(makeIcon("close"));
      del.addEventListener("click", () => {
        sfx("taskDelete");
        tasks = tasks.filter((x) => x !== t);
        if (t.id === activeTask) pickNext();
        saveTasks();
      });

      li.append(check, name);
      if (t.count) {
        const c = make("span", "count");
        c.title = "Tramos de estudio completados con esta tarea";
        c.append(tomato("Tramos completados:"), String(t.count));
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
    sfx("taskAdd");
    tasks.push(t);
    if (!activeTask) activeTask = t.id;
    input.value = "";
    saveTasks();
  });
  $("clearDone").addEventListener("click", () => {
    sfx("taskDelete");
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
    if (document.querySelector("dialog[open]")) return;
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

  // ---------- Música propia ----------
  // Los archivos se guardan en este dispositivo (IndexedDB). No se suben a ningún lado.
  const ownStore = {
    open() {
      return new Promise((ok, no) => {
        const r = indexedDB.open("pomodoro-musica-propia", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("temas", { keyPath: "id" });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
    },
    async run(write, action) {
      const db = await this.open();
      try {
        return await new Promise((ok, no) => {
          const tx = db.transaction("temas", write ? "readwrite" : "readonly");
          const req = action(tx.objectStore("temas"));
          tx.oncomplete = () => ok(req.result);
          tx.onerror = tx.onabort = () => no(tx.error);
        });
      } finally { db.close(); }
    },
  };
  const ownHint = (text) => { $("ownHint").textContent = text; };
  const OWN_HELP = "Elegí audios de este dispositivo. Quedan guardados solo acá.";

  function renderOwn() {
    $("ownAdd").textContent = own.length ? "Sumar" : "Elegir";
    $("ownList").replaceChildren(...own.map((t) => {
      const li = make("li");
      const del = make("button", "del");
      del.type = "button";
      del.setAttribute("aria-label", "Quitar: " + t.name);
      del.append(makeIcon("close"));
      del.addEventListener("click", () => removeOwn(t));
      li.append(make("span", "name", t.name), del);
      return li;
    }));
  }
  // Rearma la lista y, si está sonando el modo estudio, pasa a la nueva.
  function ownChanged() {
    delete bags.focus;
    if (deck.mode === "focus") {
      if (mode === "focus" && running && trackList("focus").length) deck.mode = "cambio";
      else fadeTo(deck, 0, C.fade.pause);
    }
    renderOwn();
    updateMusic();
  }
  function canPlay(url) {
    return new Promise((ok) => {
      const a = new Audio();
      const end = (v) => { clearTimeout(timer); a.removeAttribute("src"); ok(v); };
      const timer = setTimeout(() => end(true), 8000); // archivo pesado: le damos el beneficio de la duda
      a.preload = "metadata";
      a.onloadedmetadata = () => end(true);
      a.onerror = () => end(false);
      a.src = url;
    });
  }
  async function addOwn(files) {
    const bad = [];
    let full = false;
    ownHint("Guardando...");
    for (const f of files) {
      const type = f.type || (/\.m4a$/i.test(f.name) ? "audio/mp4" : /\.wav$/i.test(f.name) ? "audio/wav" : "audio/mpeg");
      const blob = new Blob([f], { type });
      const url = URL.createObjectURL(blob);
      if (!(await canPlay(url))) { bad.push(f.name); URL.revokeObjectURL(url); continue; }
      const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, "") };
      try {
        await ownStore.run(true, (s) => s.put({ id: t.id, name: t.name, blob }));
      } catch (e) { full = true; }
      own.push(Object.assign(t, { url })); // si no se pudo guardar, igual suena en esta sesión
    }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* nada */ }
    ownChanged();
    ownHint(bad.length ? "No se pudo leer: " + bad.join(", ") + "."
      : full ? "No hay lugar para guardarla: va a sonar hasta que cierres la página."
      : OWN_HELP);
  }
  async function removeOwn(t) {
    sfx("taskDelete");
    own = own.filter((x) => x !== t);
    ownChanged();
    setTimeout(() => URL.revokeObjectURL(t.url), 10000); // después del fundido
    try { await ownStore.run(true, (s) => s.delete(t.id)); } catch (e) { /* nada */ }
  }
  $("ownAdd").addEventListener("click", () => { sfx("tap"); $("ownFile").click(); });
  $("ownFile").addEventListener("change", (e) => {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (files.length) addOwn(files);
  });
  ownHint(OWN_HELP);
  renderOwn();
  ownStore.run(false, (s) => s.getAll()).then((list) => {
    if (!list.length) return;
    own = list.map((t) => ({ id: t.id, name: t.name, url: URL.createObjectURL(t.blob) }));
    ownChanged();
  }).catch(() => {});

  // ---------- Marco de foco solo con teclado ----------
  const rootEl = document.documentElement;
  document.addEventListener("keydown", (e) => { if (e.key === "Tab") rootEl.dataset.keys = ""; }, true);
  document.addEventListener("pointerdown", () => { delete rootEl.dataset.keys; }, true);

  // ---------- Ayuda y pie ----------
  $("footer").textContent = T.footer;
  const helpDlg = $("help");
  $("helpBtn").addEventListener("click", () => { sfx("open"); helpDlg.showModal(); });
  $("closeHelp").addEventListener("click", () => helpDlg.close());
  helpDlg.addEventListener("close", () => sfx("close"));
  helpDlg.addEventListener("click", (e) => { if (e.target === helpDlg) helpDlg.close(); }); // toque afuera

  // ---------- Arranque ----------
  fit();
  renderAll();
  renderTasks();
  if (running) lockScreen();
  setInterval(tick, 250);
  try { new Worker("ticker.js").onmessage = tick; } catch (e) { /* al abrir el archivo directo no hay workers */ }
  requestAnimationFrame(draw);
  document.documentElement.style.setProperty("--fade", C.fade.screen + "s");
  // Recién después del primer dibujo, para que al abrir no haya un fundido.
  setTimeout(() => document.documentElement.classList.add("ready"), 100);
  // Si se recargó con el timer corriendo, la música vuelve con el primer toque.
  document.addEventListener("click", () => { unlockAudio(); updateMusic(); }, { once: true });

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
