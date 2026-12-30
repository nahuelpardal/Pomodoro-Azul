# Pomodoro con gatito

Un pomodoro web (funciona en PC y celular) con un gatito que tiene una escena animada distinta para el foco, el descanso corto y el descanso largo. Se puede instalar en el iPhone como si fuera una app.

## Animaciones

Cada modo tiene su escena completa, en una tira horizontal de frames de **320×240 px** (ancho total = frames × 320, alto = 240), en `assets/sprites/`:

| Archivo | Modo | Frames | FPS |
|---|---|---|---|
| `estudiando.png` | Foco | 12 | 10 |
| `descanso-corto.png` | Descanso corto | 14 | 10 |
| `descanso-largo.png` | Descanso largo | 11 | 10 |

Si cambiás una tira, actualizá `frames` (y `fps` si querés otra velocidad) en `config.js`. El ancho de cada frame se calcula solo. Mientras el timer está en pausa, la escena queda congelada.

## Música y sonidos

Los temas están en `assets/music/` y la lista de cada modo en `audio.music`, en `config.js`. Se eligen al azar, sin repetir hasta que hayan sonado todos.

- **Desde la página:** en Ajustes, "Tu música de estudio" guarda audios solo en ese dispositivo y reemplaza a los de estudio.
- **Agregar un tema:** copiá el archivo (MP3 o M4A) a `assets/music/` y sumalo a la lista de su modo.
- **Reemplazar un tema con el mismo nombre:** subí también `musicVersion`.
- **Volumen y fundidos:** `musicVolume` y la sección `fade`, en `config.js`.
- **Efectos:** están en `assets/sfx/` y cada uno se asigna en `audio.sfx`, en `config.js`.
- **Tictac:** suena en los últimos `tickSeconds` segundos. El archivo tiene que traer un golpe por segundo.

## Publicarlo en GitHub Pages

1. Creá un repositorio nuevo en GitHub y subí **todo el contenido de esta carpeta** (que `index.html` quede en la raíz del repo).
2. En el repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. Esperá un minuto. El link queda `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Instalarlo en el iPhone

Abrir el link **en Safari** → botón Compartir → **Añadir a pantalla de inicio**.

## Para actualizar algo después

Cambiás los archivos, hacés commit y push. **Si cambiaste sprites o sonidos, subí el número de `version` en `config.js`** (por ejemplo de `"1"` a `"2"`); si no, el celular puede seguir mostrando los archivos viejos que guardó. Si aun así no ves el cambio, cerrá y volvé a abrir la app una o dos veces.

## Probarlo en tu compu

Abrir `index.html` con doble clic anda para ver la interfaz y las animaciones. Para probar también la instalación y el modo sin internet hace falta un servidor local, por ejemplo con Python: `python -m http.server 8000` dentro de esta carpeta y abrir `http://localhost:8000`.

## Limitaciones conocidas en iPhone

- Con la pantalla bloqueada, el navegador puede pausar el sonido. La app mantiene la pantalla encendida mientras corre el timer.
- La vibración no existe en iOS.
- El sonido y la música solo arrancan después del primer toque en **Iniciar**.

## Atajos en PC

`Espacio`: iniciar o pausar.

## Ajustes, notificaciones y tareas

- Los ajustes se guardan al instante. Los valores iniciales están en `defaults`, en `config.js`.
- **Notificaciones:** se activan desde Ajustes y avisan cuando la página no está a la vista. En PC la pestaña tiene que seguir abierta. En iPhone hace falta instalar la app (iOS 16.4 o más) y no llegan con la pantalla bloqueada: para eso haría falta un servidor de push.
- **Tareas:** la tarea elegida suma los pomodoros terminados. Se guardan en cada dispositivo, no se sincronizan entre PC y celular.

## Trucos para probar

- `1`: estudio, `2`: descanso corto, `3`: descanso largo.
- `9`: que queden 5 segundos.
- `0`: último pomodoro del ciclo.
- `D`: muestra u oculta los botones de prueba.

En el celular: 5 toques seguidos en "Pomodoros de hoy", o abrir el link con `?debug` al final.

## Tema visual

`skin` en `config.js`: `"sprout"`, `"jardin"` o `"pixel"`. Para comparar sin cambiar nada, abrí el link con `?skin=pixel` al final.

## Créditos

Interfaz del tema sprout: [Sprout Lands UI Pack](https://cupnooble.itch.io), de Cup Nooble, versión gratuita. Solo para uso no comercial; los archivos del pack no se pueden redistribuir.

UI Sound Effects by [lolurio](https://lolurio.itch.io/), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (convertidos a MP3).

Tictac: "Slow cinematic clock ticking", de dragon-studio.

Interfaz del tema jardín: Garden cozy kit, de [mandinhart](https://linktr.ee/mandinhart), con licencia para uso personal y comercial.

Tipografía: [BoldPixels](https://yukipixels.itch.io/boldpixels), de YukiPixels, con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en). Convertida de TTF a WOFF2.
