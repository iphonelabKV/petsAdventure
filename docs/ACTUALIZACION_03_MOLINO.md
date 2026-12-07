# Actualización 03: Mundo 1 · Nivel 3, "El molino abandonado"

Integra el paquete `PATARIA_LEVEL_03`. Cierra el Mundo 1.
- **Escenas narrativas** por datos (JSON).
- **Cambio de roles** entre Alma y Lilo.
- **Sistema de armas** modular.
- **Nivel 1-3** con 6 enemigos nuevos y el jefe Espantapájaros encantado.
- **Esmeralda de la Vida** y Mundo 1 completo.
- Arte del paquete 03.

Diseño del juego: [GDD.md](GDD.md). Arquitectura: [ARCHITECTURE.md](ARCHITECTURE.md).
El Mundo 2 **no** se desarrolló: sólo se desbloquea en el mapa al completar el Mundo 1.

---

## 1. Cómo probarlo

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 164 pruebas
```

- **Flujo normal:** Mapa del reino → 1-3 (se desbloquea al completar el 1-2).
- **Directo al nivel:** `http://localhost:5173/?level=molino-abandonado`.
- **Controles nuevos:**
  - **J**: atacar con el arma de la mascota activa
  - **K**: reservada (ataque secundario futuro)
  - **H** en el mapa: panel *Historia* para repetir escenas ya vistas
  - En una escena: ENTER, ESPACIO o clic para seguir; ESC para omitir.
- **Recorrido sugerido:**
  1. Campos dorados → checkpoint 1.
  2. Interior del molino: palanca (E) → ascensor. Pared débil → sala secreta (Alma o el martillo).
  3. Catacumbas: placa → checkpoint 2.
  4. Torre del viento: palanca del ventilador → corriente de aire → puente → **núcleo** (E, con los 4 engranajes) → checkpoint 3.
  5. Escena "El corazón del molino" → Espantapájaros → Esmeralda → puerta.
- **Capturas Full HD:** [`docs/capturas/nivel_1-3/`](capturas/nivel_1-3/), con las cinco zonas, el jefe, las tres escenas y dos armas.

---

## 2. Qué se agregó

### Escenas narrativas (P2)
- `src/data/cutscenes/world1.json` + `index.js`: escenas con ilustración, movimiento de cámara opcional y páginas de diálogo. El texto no va dentro de la imagen.
- `src/scenes/CutsceneScene.js` muestra la escena, y `src/systems/DialogueRunner.js` (lógica pura) maneja las páginas y el efecto de máquina de escribir.
- **Cuándo se ven:** `worlds.js` → `cutscenes: { after, beforeBoss }` de cada nivel.
  - La escena de antes del jefe la dispara `ArenaSystem` (estado `intro`). `GameScene` pausa el juego y el HUD, y los reanuda al terminar.
- El guardado registra las escenas vistas en `cutscenesSeen`. Desde el mapa se pueden repetir.

### Cambio de roles Alma ↔ Lilo (P3)
- `data/characters.js`:
  - **Alma:** Embestida + martillo, más lenta.
  - **Lilo:** Impulso + dagas, más rápida.
  - No cambiaron los ids, el arte ni las partidas guardadas.
- Se actualizaron los carteles de los niveles 1 y 2, los comentarios y las pruebas.
- **Jumper Wire Estanito** queda como el más fuerte: el mejor salto, doble salto y la espada.
  - Tiene `evolution: { id: 'jumperElectric', unlockWorld: 'world2', implemented: false }`.

### Armas (P4)
- **Datos:** `src/data/weapons.js`, con 7 armas (tabla en GDD §4). Cada una define:
  - daño y cadencia
  - fases: preparación, golpe activo y recuperación
  - hitbox o proyectil, y empuje
- **`WeaponSystem`** (lógica pura) maneja el ciclo de fases y el cooldown. Cada golpe daña a cada enemigo **una sola vez** (`Swing.tryHit`).
- **`WeaponController`** (Phaser):
  - hitbox cuerpo a cuerpo
  - proyectiles en un grupo de física con tope de 24, reciclados y con tiempo de vida
  - el martillo rompe paredes débiles
  - se interrumpe al recibir daño o al cambiar de mascota
- **HUD:** panel del arma con ícono, nombre y barra de recarga.
- **Balance:** la espada tiene ~25 % más DPS que la segunda mejor arma (prueba en `tests/weapons.test.js`). Ninguna ruta principal exige un arma.

### Nivel 1-3 (P5)
- `src/data/levels/molinoAbandonado.js` (324×40 tiles) y `decor/molinoAbandonadoDecor.js`.
- Misiones `world1-level3` en `data/missions/index.js`: principales y secundarias según el GDD §5.
- **Mecanismos nuevos en `MechanismSystem`:**
  - `fans`: corriente de aire ascendente que se enciende con una palanca
  - `cores`: el núcleo pide N objetos (`needs`) y abre un portón
  - los ascensores ya no aplastan a la mascota: invierten el sentido
- **Otros sistemas:**
  - `LevelSession.secrets`: zona que cumple la misión "sala secreta"
  - `CollectibleSystem`: `appearsOn: 'boss'` oculta un objeto (la Esmeralda) hasta vencer al jefe
  - `ParallaxBackground`: fondos por zona (`backdrops`) con fundido según la cámara
- Objeto nuevo: `emeraldOfLife` en `data/items`.

### Enemigos y jefe (P6)
- **Seis especies nuevas** en `enemyTypes.js` (`pack: 'l3'`):
  - armoredSlime, veteranCrow, armoredMole, strawPuppet, livingGear, millSpirit
  - Comportamientos nuevos en `ai/behaviors.js`: `swipe`, `roll`, `shoot` y picada encadenada.
  - En `Enemy`: blindaje frontal (`armor: 'front'`), `stompable: 'recover'` y `dazed()`.
- **Espantapájaros:**
  - `entities/enemies/ScarecrowBoss.js` con una `StateMachine`.
  - Los cálculos puros van en `ai/scarecrowPatterns.js`: fase, salto, abanico de hojas e invocaciones.
  - `EnemyManager` suma onda expansiva, viento e invocaciones (máx. 2).
  - La barra del jefe en el HUD toma de los datos las marcas y los títulos de fase.
- **Al vencerlo:** se revela la Esmeralda, que se entrega una sola vez.
  - Al completar los tres niveles se registra `worldsCompleted: ['world1']` y se desbloquea el Mundo 2.
  - Al terminar suena la escena "La Esmeralda de la Vida".

### Arte (P7)
- `scripts/art/prepare-level3.mjs` (`npm run art`) recorta y empaqueta el paquete 03 en `public/assets/world1/level3/`:
  - tiles, objetos, enemigos y el atlas del jefe
  - fondos de zona e ilustraciones de las escenas
- `scripts/art/sheet.mjs` tiene utilidades compartidas de recorte.

### Compañero IA (P8): sólo preparación
- `src/data/companionAi.js`: `implemented: false`, `unlockWorld: 'world3'`, con los pasos para implementarlo.
- `isCompanionAiEnabled()` devuelve `false` siempre. Ver GDD §7.

---

## 3. Lo que se conservó (P1)

- **Niveles 1-1 y 1-2:** se juegan igual. Sólo cambiaron los textos de los carteles por el cambio de roles.
- **Verificado en el navegador:**
  - el Impulso de Lilo cruza el foso del 1-1
  - Alma rompe la pared con la Embestida y con el martillo
  - el 1-2 carga
- **Guardado:** v2 → v3 suma `cutscenesSeen` y `worldsCompleted` sin tocar nada más, con prueba de migración.

---

## 4. Arte que todavía necesita ajustes

| Pieza | Problema | Qué haría falta |
|---|---|---|
| Cofre, puerta, ladrillo violeta, placa de engranaje, fondos de zona | Reescalados desde el paquete: cofre ×1.053, puerta ×1.215, ladrillo ×1.143, placa ×1.5. Se ven algo blandos | Redibujar a tamaño nativo |
| Espantapájaros | Usa el atlas del paquete 1 a escala 1.4 | Atlas propio a tamaño final |
| Esmeralda de la Vida | Es la gema del paquete 02 con el tono rotado a verde | Ícono propio |
| Banda media de los campos | La bruma la deja algo lavada | Ajustar el alfa o una versión pintada |
| Armas | No hay animación de ataque por mascota: se dibujan como ícono superpuesto + efecto `fx_slash`/`fx_burst` | Cuadros de ataque en los spritesheets de mascotas |
| Jefe aturdido | No hay pose "aturdido": usa la de daño | Pose dedicada |
| Animal rescatado | Sigue siendo el círculo placeholder | Sprite del animal |
| Virote y orbe | Texturas generadas (placeholder) | Arte de proyectiles |
| Ventilador | Sin animación (se alterna con `flipX`) | 2–4 cuadros de giro |

---

## 5. Límites conocidos

- La secundaria **"jefe sin daño"** queda fallida hasta salir del nivel, aunque se reinicie desde un checkpoint en el mismo intento.
- El **Mundo 1** cuenta como completado sólo si están terminados los tres niveles. Esto está cubierto por pruebas unitarias; en el navegador se verificó el cierre del 1-3 con una partida de desarrollo.
- La tecla **K** no hace nada todavía.
- La evolución eléctrica de Jumper y el compañero IA están sólo como datos.

---

## 6. Correcciones posteriores

- **Arena salteable por arriba / mascota encerrada afuera.**
  - **Causa:** el techo de la arena estaba a la altura del piso alto de la torre. Se podía caminar por encima, llegar a la bandera sin pelear o activar la arena desde arriba; al bajar, las rejas quedaban cerradas con la mascota afuera.
  - **Arreglo:**
    - La columna oeste de la arena sube hasta el borde del mapa.
    - `ArenaSystem` sólo se activa con la mascota dentro de `arena.bounds`.
- **La bandera exige las misiones principales** (`LevelSession.canFinish`). Si falta alguna, se muestra "Todavía falta: …".
- **Pruebas:** muro sellado y activación sólo desde adentro (`tests/levels.test.js`).
