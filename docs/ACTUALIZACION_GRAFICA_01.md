# Actualización gráfica 01 — Villa Patitas

Integración del pack `PATARIA_ART_PACK/` siguiendo `PATARIA_ART_PACK/ART_INTEGRATION.md`.
**No se rediseñaron niveles** ni se tocaron mecánicas, físicas, hitboxes, stats,
habilidades, colisiones ni progresión. Los originales del pack quedan intactos:
todo lo que usa el juego es un **derivado generado** en `public/assets/art/`.

## 1. Cómo regenerar el arte

```bash
npm run art      # lee PATARIA_ART_PACK/art_originals → escribe public/assets/art/
npm run dev      # http://localhost:5173  (G en el menú: galería de arte)
npm test         # incluye tests/art.test.js (integridad de atlas y animaciones)
npm run build
```

El pipeline (`scripts/art/`, Node + `sharp` como devDependency) es determinista.
`public/assets/art/art-manifest.json` guarda el sha256 de cada original, tamaños
y metadatos por mascota (origen, escala, rectángulos de origen) para auditar.

| Archivo | Qué hace |
|---|---|
| `scripts/art/prepare-art.mjs` | Script principal (`npm run art`) |
| `scripts/art/lib.mjs` | Utilidades RGBA: umbral de alfa, despeckle, componentes, bandas, resize lanczos, espejo, empaquetado de atlas (JSON Hash de Phaser) |
| `scripts/art/pets.mjs` | Hojas de mascotas → atlas de 16 cuadros + retrato + cuadros grandes |
| `scripts/art/world.mjs` | Fondo, terreno, props, ítems, enemigos y jefe |
| `scripts/art/ui.mjs` | Atlas de UI medieval |
| `scripts/art/find-components.mjs` | Herramienta de medición: imagen con cajas numeradas |

Las coordenadas de recorte **no se inventaron**: las mascotas, enemigos y jefe se
cortan por detección automática de bandas/componentes sobre el alfa real; props,
ítems, terreno y UI usan rectángulos medidos con `find-components.mjs` y anotados
en el código.

## 2. Presentación Full HD

- Canvas **1920×1080** (`DISPLAY` en `src/config/constants.js`); el mundo lógico
  sigue siendo **640×360** con tiles de 16 px. Todas las cámaras usan zoom 3.
- El arte se prepara en px de pantalla y se dibuja con `ART_SCALE = 1/3`, así se
  ve 1:1 en pantalla (sin pixelado doble). Texto con `resolution: 3`.
- Las escenas de UI usan `src/ui/screenCamera.js` (`setupScreenCamera`).
- Con zoom ≠ 1, los objetos con `scrollFactor` < 1 necesitan un desplazamiento
  (`scrollFactorOffset` en `ParallaxBackground.js`).
- Texturas `art-*` y `pet-*` con filtro LINEAR (el arte es pintado en alta, no pixel 1:1).

## 3. Derivados generados (`public/assets/art/`)

| Derivado | Origen | Uso |
|---|---|---|
| `pets/<id>.png/.json` ×7 | `characters/*.png` | Atlas de 16 cuadros uniformes por mascota |
| `pets/pets_hi.png/.json` | idem | Retratos (120 px) y poses grandes (idle/victory) para menú, selección y HUD |
| `world1/bg-villa-patitas.webp` | `villa_patitas_open.png` | Fondo de nivel (parallax), mitad inferior con desenfoque + bruma para que no parezca plataforma |
| `world1/bg-villa-patitas-menu.webp` | `villa_patitas.png` | Fondo del menú y selección |
| `world1/terrain/*.png` | `tilesets/terrain.png` | grass, dirt, stone, stone_cracked, plank, ladder, vines (tiras sin costura por espejado) |
| `world1/props.*` | `props/medieval_props.png` | ~100 props medievales con nombre |
| `world1/items.*` | `collectibles/items.png` | 13 ítems + `bell_off` derivado |
| `world1/enemies.*` | `enemies/enemies.png` | crow, slime, mole, bee × idle/move/attack × 4 (48 cuadros) |
| `world1/boss.*` | `boss/scarecrow.png` | Espantapájaros × 6 estados × 6 (36 cuadros) |
| `ui/ui.*` | `ui/medieval_ui.png` | Corazones, slots, marco de retrato, botones (normal/hover/down), paneles, divisores, íconos |

Limpieza aplicada: umbral de alfa en 128 (quita halos y el fondo semitransparente
del jefe), despeckle de píxeles sueltos, eliminación del fondo claro del tileset.

## 4. Mascotas y animaciones

Grilla de poses (4×4) por hoja:
`idle_0..2, idle_blink · walk_0..3 · jump_prep, jump_up, jump_fall, land · ability_a, ability_b, hurt, victory`.

Cuadros uniformes por mascota, anclados en la mediana X y la línea de patas
(`PET_FRAME_ORIGIN` en `src/data/art/petArt.js`).

| Estado | Cuadros | fps / duración |
|---|---|---|
| idle | 0,1,2,1,0,blink | 5 fps, loop |
| walk | walk_0..3 | 10 fps, loop |
| jump / fall | jump_up / jump_fall | — |
| land | land | 90 ms al aterrizar |
| special / ability | pose de habilidad de cada mascota (`ABILITY_POSE`) | 450 ms (doble salto: 320 ms) |
| climb (Poli) | ability_a, ability_b | 6 fps |
| hurt | hurt | 380 ms al recibir daño |
| victory | victory, idle_blink | al completar nivel |

**Hitbox intacta**: el cuerpo físico (`Pet`) conserva su textura placeholder
(invisible) y por lo tanto su tamaño; un sprite `view` separado
(`src/entities/PetAnimator.js`) copia posición, alfa, escala, ángulo, flip y
profundidad en cada POST_UPDATE. Verificado: salchichas 24×15, Paloma 21×20,
gatos 20×19 — iguales a antes.

## 5. Mundo

- **Fondo**: `src/systems/ParallaxBackground.js`, una imagen pintada algo mayor que
  la pantalla con `scrollFactor` calculado por tamaño de mundo.
- **Terreno**: `LevelBuilder` usa la textura de arte con `setTileScale(ART_SCALE)`
  cuando existe (`TILE_ART` en `src/data/art/artAssets.js`). Los cuerpos de
  colisión no cambian.
- **Objetos**: meta = bandera; receptor apagado/encendido = `bell_off` / `bell`;
  checkpoint = estandarte de la UI (apagado por tinte); cartel = `signpost` con
  texto dinámico sobre pergamino.
- **Decorado**: `src/data/levels/decor/trainingDecor.js`, ~35 props sin física,
  detrás del juego (`DEPTH.DECOR_BACK`), sólo en suelo seguro. No altera la geometría.

## 6. UI medieval

- **HUD** (`HUDScene`): tablón con marco de retrato, nombre, corazones del pack,
  habilidad con barra de cooldown/usos, barra del equipo con retratos y tecla.
- **Menú** (`MenuScene`): paisaje, título, las 7 mascotas grandes, botón jugar.
- **Selección** (`CharacterSelectScene`): tarjetas con marco y retrato, panel de
  detalle con pose grande, descripción, habilidad y barras de stats.
- Todo texto y número es dinámico (nada horneado en imágenes).
- No se usan los retratos genéricos de la hoja de UI (corgi, conejo, pájaro):
  el marco de retrato se vacía (`clearPortraitInterior`) y se usa el retrato real.
- Helpers en `src/ui/medievalUi.js`, cada uno con respaldo si falta el atlas.

## 7. Galería aislada (enemigos y jefe)

`ArtGalleryScene` (tecla **G** en el menú). Páginas: enemigos animados, jefe,
ítems, props. ← → cambia página, ESC vuelve. Enemigos y jefe **no se agregaron a
los niveles** porque el juego todavía no tiene esas entidades.

## 8. Integrado vs. sólo referencia

| Integrado | Sólo referencia / no usado |
|---|---|
| 7 mascotas, fondos de Villa Patitas, terreno, props, ítems, UI | `concepts/pataria_landscape.png`, `concepts/pet_roster.png` |
| Enemigos y jefe → sólo en la galería | Retratos genéricos de la UI (corgi, conejo, pájaro) |

## 9. Respaldos (fallbacks)

- Si un atlas o imagen no carga, `PreloadScene` lo registra en consola y cada
  sistema usa el placeholder anterior (formas generadas por código).
- **Espinas**: siguen con el placeholder (el pack no trae espinas).
- **Checkpoint apagado**: mismo estandarte con tinte `0x6f6a80` (no hay variante apagada).
- **Plataformas ocultas** (Zulu): tablón con alfa bajo hasta revelarse.
- **Receptor apagado**: `bell_off` derivado (campana desaturada), no viene en el pack.

## 10. Verificaciones

- `npm test`: 49/49 (incluye 10 nuevas en `tests/art.test.js`: atlas por mascota,
  todos los cuadros de animación existen, cuadros uniformes, origen = manifiesto,
  retratos, imágenes/terreno, objetos de nivel, decorado, UI sin retratos
  genéricos, 48 cuadros de enemigos y 36 del jefe).
- `npm run build`: sin errores.
- Simulación por pasos en el navegador (no juego manual con teclado): las 7
  mascotas animan idle/walk/jump/fall/land; impulso de Alma, embestida de Lilo,
  campana de Paloma + puerta, trepar de Poli, túnel con Zulu, victoria.
- Capturas en `docs/capturas/` (menú, selección, HUD, caminata, victoria, túnel,
  nivel de prueba, galería).

## 11. Pendientes conocidos

- La tira de tierra se nota repetida en paredes altas.
- Revisar a ojo los túneles de 1 tile: el decorado del borde podría tapar la entrada.
- Prueba manual con teclado y en otras resoluciones (se escala con `FIT`).
- Peso del arte: ~9 MB en `public/assets/art` (sin optimizar todavía con atlas comprimidos).
- **Conflictos con CLAUDE.md, sin resolver** (CLAUDE.md no se modificó en esas partes):
  - Poli: el pack la describe atigrada y pide no asumir personalidad agria; CLAUDE.md la define agria.
  - Manchis: el pack la describe como gata gris, blanca y crema; CLAUDE.md no fija colores.

## 12. Propuesta para una futura actualización de niveles (NO implementada)

1. Pasar los niveles a Tiled con capas: colisión, terreno visual, decorado frente/fondo, objetos.
2. Tileset con esquinas, bordes y pendientes propios a partir de `terrain.png` (hoy sólo tiras).
3. Entidades `Enemy` para crow/slime/mole/bee con los atlas ya generados.
4. Jefe Espantapájaros al final del Mundo 1 con sus 6 estados.
5. Decorado delante del jugador (capa de profundidad) y props interactivos (barriles rompibles por Lilo).
6. Coleccionables del atlas de ítems (monedas, huellas doradas, cofres).
