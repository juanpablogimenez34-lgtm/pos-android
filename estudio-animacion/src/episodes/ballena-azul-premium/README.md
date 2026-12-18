# Dentro de la ballena azul · PREMIUM

Documental interactivo vertical de 1080×1920 que dura lo mismo que la narración (57,5 s). Funciona sobre el motor original: SVG con `engine/math` y la cámara `studio2/camera`, con `layerT` para el paralaje.

- **Voz:** `public/audio/ballena-premium/roque.mp3` es la voz de Roque, copia idéntica byte a byte del archivo entregado. No se ha modificado.
- **Tiempos de palabra:** `data/words.json` contiene 123 palabras con tiempos medidos con faster-whisper (modelo medium) sobre ese mismo MP3. El texto está alineado al guion original y ningún tiempo se ha inventado ni repartido.
- **Música y efectos:** `public/audio/ballena-premium/fx.m4a` es síntesis original generada con `tools/audio/score_ballena_premium.py`.
  - Agacha la música bajo la voz (ducking) usando los tiempos medidos.
  - Los latidos siguen el mismo calendario que el corazón animado (`heartPeriod` en `scenes/Film.tsx`).
- **Escenas:** `scenes/Film.tsx` contiene las 8 escenas, con sus límites tomados de la narración real. También incluye los subtítulos (2 líneas como máximo, palabras clave en amarillo) y `FilmFrame(t)`.
- **Personaje:** `character/BlueWhale.tsx` es el rig de la ballena, con modo de rayos X anatómico y `HeartShape`. `scenes/Ocean.tsx` dibuja el entorno.
- **Reproductor:** `artifact/main.tsx` usa `audio.currentTime` como reloj maestro e incluye:
  - controles de reproducción, búsqueda, volumen y pantalla completa;
  - importación de MP3 y JSON de tiempos, con ajuste manual y exportación;
  - grabación en WebM, sin MP4;
  - nivel de detalle adaptativo según los FPS medidos.
- **Compilación:** `node scripts/build-ballena-artifact.mjs` genera `out/ballena-premium-artifact/`. Hay una copia de la página en `entregas/ballena-azul-premium/index.html`.

## Datos verificados

| Dato | Valor mostrado | Fuente |
|---|---|---|
| Frecuencia cardíaca en inmersión | Típica de 4 a 8 latidos/min; mínimo registrado de 2 | Goldbogen et al., PNAS 2019, 116(50):25329, doi 10.1073/pnas.1914273116 |
| Peso del corazón | ≈319 kg, estimación alométrica para una ballena de 70 t | Mismo estudio |
| Longitud, alimentación con kril, pliegues ventrales y barbas | Hasta unos 33 m (110 ft) | NOAA Fisheries |
| Mioglobina | Su papel en el almacenamiento de oxígeno, como esquema conceptual. Su concentración en la ballena azul es baja (≈0,8 g/100 g) | Goldbogen et al. 2019 |

La cifra de 180 kg que aparecía en el prompt no se pudo verificar y no se muestra en pantalla.

La comparación con una motocicleta está en el audio, que no puede alterarse, así que en pantalla figura como «≈ MOTOCICLETA».
