/* ============================================================
   CONFIGURACIÓN DEL POMODORO
   Todo lo que quieras cambiar (sprites, sonidos, colores,
   textos, tiempos por defecto) está en este archivo.
   ============================================================ */
const CONFIG = {
  // Subí este número cada vez que cambies sprites o sonidos,
  // así el celular descarga la versión nueva en vez de usar la guardada.
  version: "15",

  // ---------- Escena ----------
  // Tamaño de la escena y de cada frame de las animaciones.
  scene: {
    width: 320,
    height: 240,
  },

  // ---------- Animaciones (una escena completa por modo) ----------
  // Cada PNG es una tira horizontal con todos los frames, uno al lado
  // del otro: ancho total = frames x 320, alto = 240.
  //   focus: mientras estudia
  //   short: descanso corto
  //   long:  descanso largo
  // El ancho de cada frame se calcula solo (ancho del PNG / frames),
  // así que si cambiás la tira solo tenés que actualizar "frames".
  sprites: {
    focus: { src: "assets/sprites/estudiando.png", frames: 12, fps: 10 },
    short: { src: "assets/sprites/descanso-corto.png", frames: 14, fps: 10 },
    long: { src: "assets/sprites/descanso-largo.png", frames: 11, fps: 10 },
  },

  // ---------- Audio ----------
  // Usá MP3 o M4A (el OGG falla en algunos iPhone).
  audio: {
    // Temas de cada modo. Se eligen al azar, sin repetir hasta que
    // hayan sonado todos. Podés agregar o sacar los que quieras.
    music: {
      focus: [
        "assets/music/estudio-1.m4a",
        "assets/music/estudio-2.m4a",
        "assets/music/estudio-3.m4a",
        "assets/music/estudio-4.m4a",
      ],
      short: ["assets/music/descanso-corto-1.m4a"],
      long: [
        "assets/music/descanso-largo-1.m4a",
        "assets/music/descanso-largo-2.m4a",
        "assets/music/descanso-largo-3.m4a",
      ],
    },
    // Los temas ya escuchados quedan guardados en el dispositivo. Subí este
    // número solo si reemplazás un tema por otro con el MISMO nombre.
    musicVersion: "1",
    musicVolume: 0.6, // de 0 a 1

    // Efectos cortos. Para cambiar uno, apuntalo a otro archivo; para
    // sacarlo, borrá su línea.
    sfx: {
      start: "assets/sfx/iniciar.mp3",
      pause: "assets/sfx/pausar.mp3",
      reset: "assets/sfx/reiniciar.mp3",
      change: "assets/sfx/cambiar.mp3", // saltar o cambiar de pestaña
      // Menú y tareas: todos usan el mismo clic
      open: "assets/sfx/clic.mp3",
      close: "assets/sfx/clic.mp3",
      step: "assets/sfx/clic.mp3",
      tap: "assets/sfx/clic.mp3", // interruptores y elegir tarea
      taskAdd: "assets/sfx/clic.mp3",
      taskDone: "assets/sfx/clic.mp3",
      taskDelete: "assets/sfx/clic.mp3",
      endFocus: "assets/sfx/fin-estudio.mp3", // alarma al terminar de estudiar
      endBreak: "assets/sfx/fin-descanso-marimba.mp3", // alarma al terminar un descanso
      ticking: "assets/sfx/tictac.mp3", // un golpe por segundo
    },
    sfxVolume: 0.5, // botones
    alarmVolume: 1, // alarmas
    tickVolume: 0.25, // tictac: arranca suave y llega a este valor
    tickSeconds: 10, // cuántos segundos antes del final empieza (0 = nunca)
  },

  // ---------- Fundidos (segundos) ----------
  fade: {
    screen: 1.5, // escena y colores al cambiar de modo
    music: 4, // cruce entre temas y entre modos
    pause: 0.8, // música al pausar y al volver
  },

  // ---------- Tiempos por defecto (minutos) ----------
  defaults: {
    focus: 25,
    short: 5,
    long: 15,
    cycles: 4, // pomodoros antes del descanso largo
    autostart: true, // arrancar solo el siguiente tramo
    music: true,
    sound: true, // alarma y tictac
    sfx: true, // sonidos de los botones
    notify: false, // se activa desde Ajustes: el navegador exige pedir permiso
    dark: false, // modo oscuro
  },

  // ---------- Textos ----------
  texts: {
    focus: "Estudio",
    short: "Descanso corto",
    long: "Descanso largo",
    start: "Iniciar",
    pause: "Pausar",
    reset: "Reiniciar",
    skip: "Saltar",
    today: "Pomodoros de hoy",
    // Título y texto de la notificación, según el modo que EMPIEZA
    notify: {
      focus: ["A estudiar", "Terminó el descanso."],
      short: ["Descanso corto", "Terminaste un pomodoro."],
      long: ["Descanso largo", "Completaste el ciclo de pomodoros."],
    },
  },

  // ---------- Tema visual ----------
  // "jardin": Garden cozy kit (assets/jardin/ y jardin.css)
  // "sprout": Sprout Lands UI (assets/sprout/ y sprout.css)
  // "pixel":  el estilo anterior, plano
  skin: "sprout",

  // ---------- Colores por modo (oscuro y claro) ----------
  themes: {
    jardin: {
      focus: {
        dark: { accent: "#6cc75f", bg: "#22362f" },
        light: { accent: "#62bd56", bg: "#b0f9d0" },
      },
      short: {
        dark: { accent: "#dba070", bg: "#3a2d33" },
        light: { accent: "#dc9c68", bg: "#fff7e4" },
      },
      long: {
        dark: { accent: "#5f9fd6", bg: "#232b47" },
        light: { accent: "#5a9ad2", bg: "#c9edff" },
      },
    },
    sprout: {
      focus: {
        dark: { accent: "#8ccb62", bg: "#2c3a30" },
        light: { accent: "#8ccb62", bg: "#cfe3a8" },
      },
      short: {
        dark: { accent: "#dd9a63", bg: "#3b2b28" },
        light: { accent: "#dd9a63", bg: "#f4e6c4" },
      },
      long: {
        dark: { accent: "#79b3d9", bg: "#232f47" },
        light: { accent: "#79b3d9", bg: "#b5dbe6" },
      },
    },
    pixel: {
      focus: {
        dark: { accent: "#7ed957", bg: "#1f3a2a" },
        light: { accent: "#2f7d32", bg: "#cfeac4" },
      },
      short: {
        dark: { accent: "#e0b45a", bg: "#2b2a1b" },
        light: { accent: "#8f5f0c", bg: "#f3e3bd" },
      },
      long: {
        dark: { accent: "#79aaff", bg: "#0b1a33" },
        light: { accent: "#2b63c4", bg: "#c9dcf7" },
      },
    },
  },
};
