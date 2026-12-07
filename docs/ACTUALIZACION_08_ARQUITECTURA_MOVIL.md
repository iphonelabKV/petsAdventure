# Actualización 08 — Arquitectura, rendimiento, móvil y portal

Rama `feature/arquitectura-movil` (desde `main` 7e584ad). No se tocaron la estética,
la narrativa, las físicas, los niveles ni las partidas guardadas (`SAVE_VERSION` sigue en 3).

## 1. Portal y juego separados (commit 3889f84)

- **Una sola fuente**: `src/main.js` → `createGame(parent, options)`.
- **Tres entradas**: `/jugar/` (portal), `/juego/` (sólo el juego, pantalla completa) y
  `dist-app/` (`npm run build:app`, rutas relativas, base de Capacitor). Ver la tabla en
  `docs/ARCHITECTURE.md` §1.
- `app/index.html` y `site/juego/index.html` se generan con la misma función.
- `check-dist` valida `dist/` y `dist-app/`: sin archivos privados ni secretos y dentro de los
  límites de Cloudflare.

## 2. Controles táctiles y ciclo de vida (commit 3889f84)

- Capa nueva `src/platform/` (ver `ARCHITECTURE.md` §1.10).
- **Sin lógica duplicada**: cada botón envía la misma tecla que el teclado (`sendKey`), así
  `InputSystem`, los menús y las cinemáticas responden igual que con un teclado real.
- **Botones**:
  - palanca: mover, subir y bajar;
  - saltar, atacar, habilidad, usar y cambiar de mascota;
  - K, sólo si la mascota activa tiene el ataque secundario desbloqueado;
  - pausa (continuar, misiones, sonido, reiniciar, mapa) y pantalla completa.
- **Comportamiento**:
  - en los menús aparecen flechas, OK y volver;
  - aparecen al tocar la pantalla y se ocultan al usar un teclado real;
  - multitouch;
  - tamaños según el marco del juego, respetando las zonas seguras.
- **Pausa por motivos**: foco del portal, pestaña oculta o app minimizada, menú táctil y vertical.
  El juego sólo continúa cuando no queda ninguno. El audio se pausa y se reanuda con el juego.

## 3. Rendimiento

### Carga diferida (commit 248f157)
- **Arranque**: sólo el Mundo 1, la interfaz, los efectos y la música de los menús.
- **Por nivel**: cada nivel pide su arte y su audio al entrar, con la pantalla `LoadingScene`.
- **Ilustraciones**: las de las cinemáticas se cargan al verse y se liberan al cerrarse.
- **Precarga** del nivel probable desde el menú, el mapa y la victoria.

### Imágenes (commit e2dac62)
- `npm run art:optimize` recomprime los PNG sin pérdida: zlib 9, filtrado adaptativo y sin paleta.
- Sólo reemplaza un archivo si los píxeles RGBA decodificados son idénticos.
- Resultado: 34 PNG, de 12,65 a 10,69 MB.
- Se descartó la cuantización a paleta (3,2 MB) porque pierde color.

### Métricas

Medidas en el servidor de desarrollo, con Chrome y el panel visible.

| Métrica | Antes | Después |
|---|---|---|
| Descarga del arranque (arte + audio) | 25,1 MB · 129 archivos | **11,2 MB** · 117 archivos |
| Imágenes / audio en el arranque | 22,8 / 2,1 MB | 10,1 / 0,9 MB |
| Texturas al llegar al menú | 107 | 77 |
| Memoria de texturas estimada (RGBA) | ≈ 207 MB | **≈ 71 MB** |
| Claves de audio en el arranque | 79 | 61 |
| FPS en los niveles 1 a 6 | 60 (nivel 6: ≈ 2 ms de CPU por cuadro) | 58–60 en los seis |
| 5 reinicios del nivel 6 | sin fugas | sin fugas: 2 sonidos, ≈ 193 texturas, 266 animaciones y 25 escuchas, estables |
| `dist/` · `dist-app/` | 31,0 MiB · 25,7 MiB | 31,5 MiB (más capturas del portal) · 23,7 MiB |

La descarga total del juego completo no cambia: se reparte entre niveles. La memoria del
heap de JS (≈ 57–76 MB) varía con el servidor de desarrollo y no es comparable entre corridas.

Las partículas, los efectos y los proyectiles ya usaban `ObjectPool`. No se cambiaron porque
el perfil no mostraba problemas y la estabilidad era prioritaria.

## 4. Portal sincronizado (commit f5cd927)

- **Estado derivado de los datos**: `projectStatus()` reemplaza a `SITE.stage`, por ejemplo
  "En desarrollo · Mundos 1 y 2 jugables" y "Próximamente: Costa de las Mareas". Hay un estado
  nuevo, "Próximamente".
- **Mundos**:
  - relato, mecánicas, minijefes y fragmento con su imagen;
  - capturas reales y portada hecha sólo con arte del juego;
  - un marco con su estado cuando todavía no hay arte.
- **Bestiario**:
  - los 12 enemigos y 3 jefes del Mundo 2, recortados de sus atlas;
  - agrupado por mundo;
  - el script falla si un jefe no tiene su cuadro.
- **Galería**: agrupada por mundo, con 9 capturas nuevas del Mundo 2 en `docs/capturas/nivel_2-*`.
  Las miniaturas tienen carga diferida.
- **Manual**: controles táctiles, `/juego/`, rayo K, escudo y planeo de Paloma, pausa automática,
  carga por nivel, el Refugio (dice que todavía no existe) y las preguntas frecuentes.
- **Novedades y roadmap**: entrada de esta actualización; la adaptación móvil figura en prueba y
  el APK como planificado.
- **Diseño adaptable**: sin desborde horizontal de 320 a 1366 px.
- `tests/portal.test.js` verifica la sincronización.

## 5. Android (commit 0b0475d)

`capacitor.config.json` y `docs/ANDROID.md`. No se instalaron dependencias ni se generó un APK.

## 6. Pruebas

- `npm test`: **249 pruebas** en verde. Nuevas: `platform`, `assets` y `portal`.
- `npm run build` y `npm run build:app` pasan, con `check-dist` en verde.
- Navegador:
  - niveles 1–6 por `LoadingScene`, cada uno con su música y su ambiente;
  - 5 reinicios sin sonidos duplicados; el mapa vuelve a su música;
  - palanca, multitouch y K visible sólo para Jumper;
  - `/juego/` a pantalla completa;
  - portal en 320, 360, 390, 768 y 1366 px.

## 7. Pendientes

- **Sin probar todavía en un teléfono real**: pantalla completa en iOS Safari, que no la permite
  sobre elementos, y la vibración del navegador.
- En la web, si se corta la conexión antes de entrar a un nivel nuevo, los archivos que no
  bajan quedan marcados como fallidos y el nivel abre con los placeholders de respaldo, sin
  colgarse. No hay todavía un aviso al jugador ni un reintento. En la app Android todo es local.
- La versión del portal sigue en `0.1.0`, sin publicar.
