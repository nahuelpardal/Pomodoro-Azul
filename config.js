/* ============================================================
   CONFIGURACIÓN DEL POMODORO
   Todo lo que quieras cambiar (sprites, sonidos, colores,
   textos, tiempos por defecto) está en este archivo.
   ============================================================ */
const CONFIG = {
  // Subí este número cada vez que cambies sprites o sonidos,
  // así el celular descarga la versión nueva en vez de usar la guardada.
  version: "1",

  // ---------- Escena (fondo) ----------
  scene: {
    width: 320,
    height: 240,
    background: "assets/sprites/fondo.png",
  },

  // ---------- Personaje ----------
  // Todos los frames miden lo mismo. (x, y) es la esquina superior
  // izquierda del frame dentro de la escena de 320x240.
  character: {
    frameWidth: 128,
    frameHeight: 128,
    x: 96,
    y: 96,
  },

  // ---------- Sprites ----------
  // Cada uno es una tira horizontal: frames x frameWidth de ancho.
  //   focus: gato estudiando (durante el foco)
  //   rest:  gato durmiendo en la silla (durante los descansos)
  //   wake:  (opcional) se despierta al terminar un descanso y
  //          se pasa a "focus". Se reproduce una sola vez.
  //          Si no querés esta animación, borrá el bloque "wake".
  sprites: {
    focus: { src: "assets/sprites/gato-estudiando.png", frames: 8, fps: 7 },
    rest: { src: "assets/sprites/gato-durmiendo.png", frames: 6, fps: 3 },
    wake: { src: "assets/sprites/gato-despierta.png", frames: 6, fps: 9 },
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
    focus: { accent: "#ff7a59", bg: "#241f3a" },
    short: { accent: "#5ed3b0", bg: "#1b2f3a" },
    long: { accent: "#79aaff", bg: "#1b2548" },
  },
};
