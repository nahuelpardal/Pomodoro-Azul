/* ============================================================
   CONFIGURACIÓN DEL POMODORO
   Todo lo que quieras cambiar (sprites, sonidos, colores,
   textos, tiempos por defecto) está en este archivo.
   ============================================================ */
const CONFIG = {
  // Subí este número cada vez que cambies sprites o sonidos,
  // así el celular descarga la versión nueva en vez de usar la guardada.
  version: "2",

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
    focus: { src: "assets/sprites/estudiando.png", frames: 12, fps: 8 },
    short: { src: "assets/sprites/descanso-corto.png", frames: 14, fps: 6 },
    long: { src: "assets/sprites/descanso-largo.png", frames: 11, fps: 5 },
  },

  // ---------- Audio ----------
  // Usá MP3 o M4A (el OGG falla en algunos iPhone).
  // Si un archivo no existe, simplemente no suena (la alarma usa
  // un pitido de respaldo generado por código).
  audio: {
    alarm: "assets/audio/alarma.mp3",
    musicFocus: "assets/audio/musica-foco.mp3",
    musicRest: "assets/audio/musica-descanso.mp3",
    musicVolume: 0.4, // no aplica en iPhone: ahí manda el volumen del teléfono
    alarmVolume: 0.9,
  },

  // ---------- Tiempos por defecto (minutos) ----------
  defaults: {
    focus: 25,
    short: 5,
    long: 15,
    cycles: 4, // pomodoros antes del descanso largo
    autostart: false, // arrancar solo el siguiente tramo
    music: true,
    sound: true,
  },

  // ---------- Textos ----------
  texts: {
    focus: "A estudiar",
    short: "Descanso corto",
    long: "Descanso largo",
    start: "Iniciar",
    pause: "Pausar",
    reset: "Reiniciar",
    skip: "Saltar",
    today: "Hoy",
  },

  // ---------- Colores por modo ----------
  theme: {
    focus: { accent: "#7ed957", bg: "#1f3a2a" },
    short: { accent: "#e0b45a", bg: "#2b2a1b" },
    long: { accent: "#79aaff", bg: "#0b1a33" },
  },
};
