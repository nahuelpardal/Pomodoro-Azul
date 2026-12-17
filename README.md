# Pomodoro con gatito

Un pomodoro web (funciona en PC y celular) con un gatito que **estudia** durante el foco y **duerme en la silla** durante los descansos. Se puede instalar en el iPhone como si fuera una app.

## Cómo reemplazar los dibujos de prueba

Los PNG de `assets/sprites/` son placeholders. Reemplazalos por los tuyos **con el mismo nombre** (o cambiá los nombres en `config.js`):

| Archivo | Tamaño | Notas |
|---|---|---|
| `fondo.png` | 320×240 | La escena completa |
| `gato-estudiando.png` | 8 frames de 128×128 en una fila (1024×128) | 7 FPS |
| `gato-durmiendo.png` | 6 frames de 128×128 en una fila (768×128) | 3 FPS |
| `gato-despierta.png` | 6 frames de 128×128 en una fila (768×128) | Opcional. Se reproduce una vez al terminar un descanso. 9 FPS |

Si tu tira tiene otra cantidad de frames o querés otra velocidad, cambialo en `config.js` (`frames` y `fps`). Si el personaje queda desubicado, ajustá `character.x` y `character.y`.

PNG con fondo transparente en los gatos, sin suavizado (antialiasing) al exportar.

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
