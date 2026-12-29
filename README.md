# Pomodoro con gatito

Un pomodoro web (funciona en PC y celular) con un gatito que tiene una escena animada distinta para el foco, el descanso corto y el descanso largo. Se puede instalar en el iPhone como si fuera una app.

## Animaciones

Cada modo tiene su escena completa, en una tira horizontal de frames de **320×240 px** (ancho total = frames × 320, alto = 240), en `assets/sprites/`:

| Archivo | Modo | Frames | FPS |
|---|---|---|---|
| `estudiando.png` | Foco | 12 | 8 |
| `descanso-corto.png` | Descanso corto | 14 | 6 |
| `descanso-largo.png` | Descanso largo | 11 | 5 |

Si cambiás una tira, actualizá `frames` (y `fps` si querés otra velocidad) en `config.js`. El ancho de cada frame se calcula solo. Mientras el timer está en pausa, la escena queda quieta en el primer frame.

## Sonidos

Ponelos en `assets/audio/` con estos nombres (o cambialos en `config.js`):

- `alarma.mp3`: suena al terminar cada tramo. Si no existe, suena un pitido generado por código.
- `musica-foco.mp3`: música de fondo mientras estudia (en loop).
- `musica-descanso.mp3`: música de fondo en los descansos (en loop).

Usá MP3 o M4A (el OGG falla en algunos iPhone). Si no ponés un archivo, simplemente no suena.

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
- El volumen de la música lo controla el volumen del teléfono (el control por código no aplica en iPhone).
- El sonido y la música solo arrancan después del primer toque en **Iniciar**.

## Atajos en PC

`Espacio`: iniciar o pausar.
