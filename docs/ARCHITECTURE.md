# Arquitectura de Salchilandia

Este documento describe la arquitectura **real** del código, tal como está hoy, para seguir
construyendo los 15 niveles sin duplicar lógica. Las reglas permanentes para contribuir están
resumidas en [CLAUDE.md](../CLAUDE.md) (§20).

- Stack: Phaser 3.90 (Arcade Physics), JavaScript ES modules, Vite 8, Vitest, LocalStorage.
- Presentación: canvas Full HD (1920×1080) escalado con `Scale.FIT`. Las escenas trabajan en un
  mundo lógico de 640×360 (tiles de 16 px) y las cámaras usan zoom 3 (`ui/screenCamera.js`).
  El arte pintado se dibuja 1:1 en Full HD (`ART_SCALE = 1/3`, filtrado LINEAR). Los placeholders
  y efectos generados por código usan NEAREST.

---

## 1. Capas

```
src/
  core/        configuración y piezas transversales sin reglas de juego
  scenes/      escenas de Phaser: orquestan, no contienen reglas
  entities/    objetos del juego con cuerpo físico (Pet, Enemy, FlowerBoss)
  components/  piezas que se componen dentro de una entidad
  systems/     reglas de juego reutilizables por cualquier nivel
  abilities/   habilidades de mascota (Strategy)
  ai/          inteligencia artificial: máquina de estados, comportamientos, patrones
  data/        todo lo configurable: personajes, niveles, enemigos, misiones, arte…
  factories/   creación de entidades y efectos (Factory + Object Pool)
  ui/          piezas de interfaz medieval reutilizables
  utils/       utilidades genéricas (ObjectPool, texturas placeholder)
  platform/    integración con el dispositivo: pausa por motivos, controles
               táctiles, teclas virtuales, pantalla completa, orientación
  dev/         herramientas sólo de desarrollo (simulador)
```

Entradas (una sola fuente del juego, `src/main.js` → `createGame()`):

| Entrada | Compilación | Uso |
|---|---|---|
| `portal/pages/play.js` | `npm run build` → `dist/` | Página Jugar del portal (`/jugar/`), Phaser en chunk propio. |
| `app/boot.js` (+ `site/juego/index.html`) | `npm run build` → `dist/juego/` | El juego sin portal, a pantalla completa (`/juego/`). |
| `app/boot.js` (`app/index.html`) | `npm run build:app` → `dist-app/` | Juego independiente con rutas relativas: base de la app Android (docs/ANDROID.md). |

`app/index.html` y `site/juego/index.html` los genera `scripts/portal/generate-pages.mjs`
(`renderGamePage`). `check-dist` valida ambas salidas.

Dependencias permitidas (de arriba hacia abajo; nunca al revés):

```
scenes ─► systems ─► factories ─► entities ─► components / ai / abilities
   │          │           │            │
   └──────────┴───────────┴────────────┴──► data, core, ui, utils
```

- `data/` no importa nada de Phaser ni de las escenas: son objetos planos más funciones puras.
- `core/` no conoce niveles ni entidades. La excepción es `core/AnimationRegistry.js`, que lee datos de `data/`.
- Toda la lógica pura (sin Phaser) tiene pruebas en `tests/`:
  - sistemas: Missions, Save, Progression, Inventory, Reward, Team, Health, Checkpoint, LevelRunState
  - IA: `ai/StateMachine.js`, `ai/flowerPatterns.js`
  - datos: `data/progression/difficulty.js`
  - utilidades: `utils/ObjectPool.js`

### 1.1 `core/`
| Archivo | Responsabilidad |
|---|---|
| `constants.js` | Configuración centralizada: resolución, física, profundidades, claves de escena (`SCENES`) y de eventos (`EVENTS`). |
| `gameConfig.js` | Arma la configuración de Phaser. Las escenas se inyectan desde `main.js`. |
| `Emitter.js` | Emisor de eventos mínimo y puro. Lo usan Team, Health y Ability (se prueban en Node). |
| `EventBus.js` | Instancia global de `Emitter`: el **Event Bus** del juego. |
| `audioCue.js` | `audioCue(id)`: pide un efecto de sonido por `EVENTS.AUDIO_CUE` sin conocer al `AudioManager`. |
| `AnimationRegistry.js` | **Registro central de animaciones.** Crea `pet-<id>-<estado>` y `enemy-<especie>-<estado>` desde los datos, una sola vez, al terminar la carga. |

### 1.2 `scenes/`
Flujo: `Boot → Preload → Menu → CharacterSelect → WorldMap → Game (+ HUD) → Victory → [Cutscene] → WorldMap`.

| Escena | Qué hace |
|---|---|
| `BootScene` | Arranque mínimo. |
| `PreloadScene` | Carga sólo el **arranque** (`bootAssets()`: interfaz, efectos, Mundo 1, música de menús y escenas). Genera los placeholders, aplica los filtros, registra las animaciones y lanza `AssetLoaderScene`. |
| `AssetLoaderScene` | Invisible y siempre activa: aloja el cargador único de `AssetStreamer` (cola de promesas). |
| `LoadingScene` | `{ levelId \| all, next }`: muestra el progreso mientras `AssetStreamer` trae lo que falta y sigue a `next`. Si ya está todo, pasa de largo. |
| `MenuScene`, `ArtGalleryScene` | Menú principal y galería de arte (tecla G). |
| `CharacterSelectScene` | Elige la mascota. Muestra stats, habilidad y nivel de experiencia. |
| `WorldMapScene` | Mapa del reino: 5 mundos × 3 niveles, con estados bloqueado, disponible, completado y próximamente. Permite continuar desde un checkpoint y repetir escenas vistas (panel *Historia*, tecla H). |
| `CutsceneScene` | Escena narrativa por datos (`{ id, next?, resume? }`). Con `resume` se superpone a `GameScene` pausada (antes del jefe) y emite `CUTSCENE_FINISHED`. Marca la escena como vista. |
| `GameScene` | **Escena de juego única y reutilizable.** Recibe `{ levelId, characterId, checkpointIndex, runState }` y arma cualquier nivel desde sus datos. Si faltan recursos del nivel, se redirige a `LoadingScene` con los mismos datos. |
| `HUDScene` | Vida, mascota activa, equipo, cooldown, arma (J) con recarga, misiones (compacto o expandido con M), barra de jefe y avisos. Sólo escucha eventos. |
| `VictoryScene` | Resultado: misiones, botín, objetos, tiempo, XP por mascota y desbloqueos. |

Escenas previstas por CLAUDE.md que **todavía no existen**: `HubScene` (Refugio de Pataria) y `PauseScene`.

### 1.3 `entities/` y `components/`
- `Pet` es un sprite físico que **compone** sus componentes:
  - `MovementComponent`: movimiento, salto variable, coyote time y estados de movimiento.
  - `PetAnimator`: elige la animación del atlas o el placeholder.
  - La mascota no conoce sus habilidades: las administra `AbilityController`.
- `Enemy` es un enemigo común configurado **sólo por datos**:
  - lo definen tipo, rango y dificultad;
  - el movimiento y el ataque salen de `ai/behaviors.js`;
  - el arte puede ser el atlas de un paquete de nivel (`pack: 'l2' | 'l3'`, ver `ENEMY_PACKS`), el del paquete 1 o una figura dibujada (respaldo).
- `FlowerBoss` y `ScarecrowBoss` extienden `Enemy`. Su IA es una `StateMachine`. `ScarecrowBoss` está
  parametrizado por datos (`art`, `summonType`, `projectile`, `handsY`) y lo reutiliza el
  Guardián Ciervo Místico (`mysticStag`) y Liria (`liria`) vía `BOSS_CLASSES` en `EnemyFactory`.
  Desde el nivel 9 también: efectos y tinte por fase (`phase.fx`, `phaseTints`), coral múltiple
  (`count`, `spacing`), rayo horizontal (`beam` → `EnemyManager.spawnBeam`), proyectil por fase y
  `stun(ms)` público. La arena puede transformarse por fase (`arena.phaseGates`, abiertas por
  `LevelSession` → `MechanismSystem.openGates`) y un grupo de palancas con `bossStun` aturde al jefe.
- `Enemy` soporta además blindaje frontal (`blocks(fromX)`), pisotón sólo en recuperación (`stompable: 'recover'`), aturdimiento (`dazed`) y daño con gracia por golpe (`hit(dmg, { grace, fromX })`).
  - Los jefes son la única entidad con clase propia: cada jefe tiene mecánicas únicas.
  - Para sumar uno: `registerBoss(tipo, Clase)` en `factories/EnemyFactory.js`.

### 1.4 `systems/`
| Sistema | Pura | Responsabilidad |
|---|---|---|
| `LevelSession` | — | **Orquesta un nivel**: crea y conecta misiones, coleccionables, mecanismos, enemigos y arena. Traduce sus hechos a misiones y eventos. `GameScene` sólo le pasa la mascota y el input. |
| `LevelBuilder` | — | Construye la geometría desde `data/levels` y su decoración: sólidos con estilo, túneles, rompibles, ocultos, trepables, portones y puertas. |
| `ParallaxBackground` | — | Fondo por capas según el tema de arte del nivel. |
| `MechanismSystem` / `LevelMechanics` | — | Palancas, placas, plataformas móviles (no aplastan: invierten), ventiladores (`fans`), núcleos (`cores`, piden N objetos), puertas y efectos de habilidad sobre el nivel. |
| `CollectibleSystem` | — | Monedas, huellas, llaves, engranajes, corazones, cofres, rescates y botín del jefe (`appearsOn: 'boss'`). |
| `EnemyManager` | — | Actualiza enemigos y jefes y resuelve el combate (pisotón, embestida, daño). Maneja los peligros temporales (raíces, ondas expansivas), el viento y las invocaciones del jefe. Crea las entidades a través de las factories. |
| `ArenaSystem` | — | Cierra y abre la arena del jefe. Estado `intro` opcional para mostrar una escena narrativa antes de pelear. |
| `WeaponSystem` | sí | Ciclo de ataque por arma: preparación → activo → recuperación, cooldown y un golpe por objetivo (`Swing.tryHit`). |
| `WeaponController` | — | Conecta `WeaponSystem` con la escena: hitbox cuerpo a cuerpo, proyectiles reciclados con tiempo de vida, rotura de paredes, ícono y efectos. |
| `DialogueRunner` | sí | Páginas y máquina de escribir de las escenas narrativas. |
| `CheckpointSystem` | sí | Último checkpoint alcanzado. |
| `MissionSystem` | sí | Objetivos principales y secundarios por datos: progreso, compuertas y fallo (`failOn`). |
| `LevelRunState` | sí | Estado de la partida en curso (llaves, mecanismos, enemigos vencidos…) que sobrevive a un reinicio desde checkpoint. |
| `TeamSystem` | sí | Mascota activa, cambio con cooldown y equipo. |
| `HealthSystem` | sí | Vida compartida del equipo (3 corazones). |
| `AbilitySystem` / `AbilityController` | sí / — | Cooldowns y usos por mascota, y su conexión con la escena. |
| `InputSystem` | — | Teclado abstracto: las acciones no conocen teclas. |
| `SaveSystem` | sí | Guardado versionado en LocalStorage con migraciones (v3). |
| `ProgressionSystem` | sí | Desbloqueos, partida en curso, cierre de nivel (misiones, monedas, XP, objetos), escenas vistas y mundos completados. |
| `InventorySystem` | sí | Inventario persistente (`save.inventory`) con tope por objeto. |
| `AudioManager` | — | **Audio único por juego** (`AudioManager.of(game)`): música y ambiente con fundidos y sin duplicados, efectos por cue con limitador, volúmenes y silencio guardados (`audio/audioSettings.js`, puro). |
| `AudioDirector` | — | Audio de un nivel: música/ambiente de `LEVEL_AUDIO`, música de jefe, efectos de eventos, aterrizaje y pasos. |
| `TideModel` / `TideSystem` | sí / — | Mareas por datos (`level.tides`): ciclo baja → subida (con aviso) → alta → bajada, nivel del agua por cuenca, inmersión (seco, vadeando, sumergido). `TideSystem` dibuja el agua, frena a la mascota (`MovementComponent.speedFactor`) y, tras 2,5 s sumergida, quita un corazón y la lleva al último punto seco. Se reinicia con la caída y el reinicio. |
| `SeaModel` / `SeaSystem` | sí / — | Mar profundo por datos (`level.sea`): zonas de agua con gravedad reducida (sin nado; se decide por posición cada cuadro) y corrientes con ciclo calma → aviso → activa y tope de arrastre (`MovementComponent.drift`, que no se acumula). Afecta a la mascota y al compañero (`addBody`). Se reinicia con la caída. |
| `StormModel` / `StormSystem` | sí / — | Tormenta por datos (`level.storm.strikes`): rayos y olas bajas con el mismo ciclo calma → aviso → golpe de `SeaModel.currentState`; el efecto se ajusta al peligro con `FX_ANIMATIONS[id].box`. Se reinicia con la caída. Nivel 9. |
| `CompanionSystem` | — | Compañero autónomo opcional (Mundo 3+): reutiliza `Pet` con vida propia; seguir, alcanzar, atacar y recuperarse; reagrupa si queda lejos o trabado. Decide con `ai/companionBrain.js` (puro: `decide`, `pickTarget`, `supportAction`) y los valores de `data/companionAi.js`. V2: modos ofensivo/defensivo/seguir (`modeConfig`, tecla V, `save.settings.companionMode`) y apoyo con enfriamiento (Manchis cura, Paloma cubre). Tecla C (nivel) y A (mapa). |
| `RewardSystem` | sí | Formato único de recompensa `{ coins, xp, items }`: se combina con `mergeRewards` y se cobra con `applyReward`. |

### 1.5 `abilities/` — Strategy
- `Ability` es la interfaz común: `canActivate`, `activate`, `update` y `cancel`, más el flag pasivo.
- Cada mascota tiene una estrategia en `data/abilities.js`, resuelta por `abilities/index.js`:
  - `BurstAbility`, con `DashAbility` (Lilo) y `ChargeAbility` (Alma)
  - `ScentAbility` (Zulu), `CommandAbility` (Paloma), `DoubleJumpAbility` (Jumper Wire Estanito), `PurrAbility` (Manchis), `ClimbAbility` (Poli)
- Las habilidades actúan sobre el nivel sólo a través de `LevelMechanics`.
- `liloCombat.js` (puro): combo triple de las dagas (`comboHit`, ventana 400 ms), esquiva (`SECONDARY_WEAPONS.liloDodge`, 180 ms de invulnerabilidad) y contraataque tras una esquiva perfecta. Lo aplica `WeaponController`; `GameScene` desvía al `perfectDodge` el golpe recibido durante la esquiva.
- `manchisSupport.js` (puro) + `ManchisAura.js`: aura guardiana de Manchis (K, `SECONDARY_WEAPONS.manchisAura` con `support: true`): revitalizar al compañero → curar/purificar → barrera de un golpe, con enfriamientos y cargas. `GameScene` consulta `aura.absorb()` antes de aplicar daño y `aura.poison()` si el golpe trae `poison`. Estados negativos en `data/statusEffects.js` (veneno: `MovementComponent.statusFactor`).
- `tracker.js` (puro) + `GrappleController.js`: gancho de Zulu a las anclas del nivel (`level.anchors`) como override de movimiento, y la marca de la flecha rastreadora (`markFactor`, que aplican `Enemy.hit` y los jefes). La flecha (`SECONDARY_WEAPONS.trackerArrow`) es un arma secundaria más: K intenta primero el gancho y, si no hay ancla, dispara; `pulls: true` activa poleas vía `MechanismSystem.energize(x, y, 'pulley')`.

### 1.6 `ai/`
- `StateMachine.js`: máquina de estados finita y pura. Cada estado tiene `enter`, `update`, `exit` y `duration` + `next`/`done`. La usa `FlowerBoss` con los estados `dormant`, `idle`, `windup`, `attack`, `combo`, `recover`, `hurt` y `defeat`.
- `behaviors.js`: catálogo de **movimientos** y **ataques** de los enemigos comunes, elegidos por nombre desde los datos.
  - movimientos: patrol, hover, burrow…
  - ataques: hop, leap, dart, dive (con `chain`), swipe, roll, shoot…
  - Cada ataque sigue un ciclo corto aviso → acción → recuperación con sus propios temporizadores. Todavía no usa `StateMachine`: migrarlo es opcional y no cambia el comportamiento.
- `scarecrowPatterns.js`: cálculos puros del Espantapájaros (fase según vida, salto hacia la mascota, abanico de hojas, límite y posición de invocaciones).
- `flowerPatterns.js`: cálculos puros de los ataques de la Flor. Calcula las zonas de raíces dejando siempre suelo libre, y las trayectorias de semillas que caen donde las marca el aviso.

### 1.7 `factories/` — Factory + Object Pool
| Archivo | Patrón |
|---|---|
| `EnemyFactory` | `createEnemy(scene, spec, ctx)` y `createBoss(…)`: convierten una entrada de nivel (en tiles) en una entidad. Registro de jefes con `registerBoss`. |
| `ProjectileFactory` | Proyectiles **reciclados**: `group.get()` + `disableBody` en lugar de crear y destruir. En toda la pelea con la Flor se crean sólo ~4 sprites de semilla. |
| `EffectFactory` | `burst()`: chispas recicladas en un `ObjectPool` por escena, que se limpia en `shutdown`. `LevelMechanics` la re-exporta por compatibilidad. |

`utils/ObjectPool.js` es el pool genérico y puro, con pruebas. Lo usa `EffectFactory` y se puede usar para cualquier otro efecto o partícula.

### 1.8 `data/` — Data-Driven
| Carpeta / archivo | Contenido |
|---|---|
| `characters.js`, `abilities.js` | Las 7 mascotas: stats, hitbox, colores placeholder, habilidad, arma (`weaponId`) y evolución prevista. |
| `weapons.js` | Las 7 armas: daño, fases, hitbox o proyectil. `weaponDps()` para balance. |
| `cutscenes/*.json` + `index.js` | Escenas narrativas (ilustración, cámara y diálogo). Se asignan a niveles en `worlds.js` (`cutscenes: { after, beforeBoss }`). |
| `companionAi.js` | Compañero IA del Mundo 3: **sólo configuración** (`implemented: false`). |
| `art/artAssets.js` | **Centralización de texturas**: atlas, imágenes y JSON, temas de nivel (`LEVEL_THEMES`: tiles, objetos y fondos) y `objectArt()`. |
| `art/petArt.js` | Cuadros y animaciones de cada mascota. |
| `levels/*.js` + `levels/decor/*.js` | Geometría y contenido jugable de cada nivel, separados de su decoración visual. |
| `levels/index.js` | Registro de niveles (`getLevel`). |
| `enemies/enemyTypes.js`, `enemyRanks.js` | Especies (patrones por rango, animaciones, ataques), jefes (fases) y proyectiles. |
| `missions/index.js` | Misiones principales y secundarias por nivel, con recompensas. |
| `progression/worlds.js` | 5 mundos × 3 niveles, requisitos y perfil de dificultad. |
| `progression/difficulty.js` | Dificultad progresiva por mundo (`WORLD_SCALING`) y por nivel (`LEVEL_DIFFICULTY`). `resolveDifficulty()` la combina una sola vez. |
| `progression/experience.js` | Curva de XP y XP por acción. |
| `items/index.js` | Catálogo de objetos de inventario. |
| `audio/index.js` + `audioManifest.json` | Catálogo de audio, cues de efectos, audio por nivel (`LEVEL_AUDIO`), por escena y por cinemática. |

### 1.9 `ui/`
- `medievalUi.js`: interfaz medieval modular.
  - piezas: `panel()` (nine-slice), `textButton()` (foco, habilitado, `press`), `uiImage()` y `petPortrait()`
  - recursos: íconos y separadores del atlas de UI
- `textStyles.js`: estilos de texto centralizados.
- `screenCamera.js`: cámara de pantalla con zoom 3.
- `fitImage.js`: ajusta una imagen a una caja.

---

### 1.10 `platform/` — dispositivo, táctil y ciclo de vida
| Archivo | Responsabilidad |
|---|---|
| `pauseState.js` | Pausa **por motivos** (pura, con pruebas): el juego sigue pausado mientras quede algún motivo (`focus`, `hidden`, `touch-menu`, `portrait`). |
| `pause.js` | `gamePause(game)`: aplica la pausa (duerme el bucle, pausa el audio, suelta teclas) sólo tras `READY`. `pauseWhenHidden` pausa al ocultar la pestaña o minimizar la app. |
| `keys.js` | `sendKey`/`tapKey`: teclas **virtuales** sobre el objetivo de teclado del juego. Los controles táctiles y el simulador las usan: la lógica de personajes y menús no se duplica. |
| `stick.js`, `touchModel.js` | Reglas puras de la palanca, el contexto (juego / menú) y los botones. |
| `TouchControls.js` + `touchControls.css` | Interfaz DOM sobre el canvas. Aparece al tocar (`pointerType === 'touch'`) y se oculta con un teclado real. Multitouch con captura de puntero; tamaños según el marco (`cqmin`). |
| `display.js` | Pantalla completa (con bloqueo horizontal si se puede), orientación, detección táctil. |

`createGame(parent, { touch, fullscreenTarget, pauseOnHide })` los conecta; `destroyGame` los limpia.
El portal pausa por `focus` con `gamePauseOf(game)`.

### 1.11 Carga diferida de recursos
- `data/art/assetGroups.js` (puro, con pruebas): el **paquete** de cada recurso sale de su ruta
  (`assets/worldN/levelM/` → M; el resto → 0). `bootAssets()` = paquetes ≤ 3 (todo el Mundo 1) sin
  ilustraciones de escenas; `levelAssets(id)` = paquetes ≤ nivel + su `LEVEL_AUDIO`.
- `systems/AssetStreamer.js`: `missing`, `isReady`, `load` (en cola), `prefetch`, `release`. Al
  terminar aplica filtros de textura y registra animaciones nuevas.
- Ilustraciones de escenas: `CutsceneScene.preload` las pide y las libera al cerrarse.
- Precarga: menú (nivel sugerido), mapa (nivel elegido, 500 ms) y victoria (siguiente nivel).
- Un nivel nuevo **no** necesita registrarse en ningún cargador: basta con poner sus archivos en
  `assets/world<N>/level<M>/` y declararlos en `artAssets.js`.

## 2. Patrones aplicados

| Patrón | Dónde |
|---|---|
| Event Bus | `core/EventBus.js` + `EVENTS`. `LevelSession` y `GameScene` emiten; `HUDScene` escucha. Así el HUD no conoce los sistemas. |
| Observer local | `Emitter` en Team, Health y Ability, para comunicación dentro de la escena. |
| Factory | `factories/EnemyFactory.js`, `factories/ProjectileFactory.js`, `abilities/index.js` (`createAbility`). |
| Strategy | Habilidades (`abilities/`) y comportamientos de enemigos (`ai/behaviors.js`, elegidos por nombre desde los datos). |
| State Machine | `ai/StateMachine.js` (jefes). La mascota tiene estados de movimiento simples en `MovementComponent`. |
| Object Pool | `utils/ObjectPool.js` (chispas) y `ProjectileFactory` (pool del grupo de física). |
| Composición | `Pet` = sprite + `MovementComponent` + `PetAnimator`; `LevelSession` = sistemas independientes. |
| Data-Driven | Todo nivel, enemigo, misión, mundo, dificultad, objeto y animación es un dato. |
| Migraciones | `SaveSystem.MIGRATIONS[n]` lleva la versión n a la n+1. Nunca se borra una partida (si está corrupta, se respalda). |

---

## 3. Flujo de datos de un nivel

```
WorldMapScene ──start(GAME, {levelId, characterId, runState?})──► GameScene
GameScene.create
  ├─ getLevelEntry(levelId) → levelDataFor → data/levels/<nivel>.js (+ decor)
  ├─ LevelBuilder  → sólidos, portones, puertas (theme = levelData.artTheme)
  ├─ ParallaxBackground(theme)
  ├─ Pet + TeamSystem + HealthSystem + AbilityController
  └─ LevelSession(scene, {level, levelData, runState, health})
        ├─ resolveDifficulty(world.difficulty, entry.difficulty)
        ├─ MissionSystem(getMissions(entry.missionsId))
        ├─ CollectibleSystem / MechanismSystem / ArenaSystem
        └─ EnemyManager ─► EnemyFactory / ProjectileFactory / EffectFactory
              hechos ─► LevelSession ─► MissionSystem + EventBus ─► HUDScene
Meta alcanzada
  └─ session.finish() ─► ProgressionSystem.completeLevel()
        ├─ RewardSystem.mergeRewards / applyReward (monedas, objetos)
        ├─ XP por mascota usada
        └─ SaveSystem.save() ─► VictoryScene ─► WorldMapScene
```

El checkpoint guarda `{ levelId, checkpointIndex, characterId, state: LevelRunState }` en `save.run`.
"Continuar" en el mapa reabre `GameScene` con ese estado.

---

## 4. Cómo agregar contenido (sin tocar sistemas)

### Un nivel nuevo
1. `src/data/levels/<nombre>.js`:
   - `id`, `name`, `artTheme`, `widthTiles`/`heightTiles`, `spawn`, `goal`
   - geometría: `solids`, `platforms`, `hiddenPlatforms`, `breakables`, `climbables`
   - `gates`, `doors`, `levers`, `movers`, `plates`
   - `collectibles`, `enemies`, `boss` + `arena`
   - `checkpoints`, `signs`, `mainRoute`
   - Tomar como ejemplo `jardinesPerdidos.js`.
2. `src/data/levels/decor/<nombre>Decor.js`: sólo decoración visual.
3. Registrar ambos en `src/data/levels/index.js`.
4. Poner el `levelDataId` en `data/progression/worlds.js` (y su `missionsId` y `difficulty`).
5. Agregar las misiones en `data/missions/index.js`.
6. Si el nivel tiene un tema de arte nuevo, cargar sus assets en `data/art/artAssets.js` y agregar el tema a `LEVEL_THEMES`.
7. Agregar pruebas en `tests/levels.test.js`: alcanzabilidad de la ruta principal, monedas y llaves sin habilidades.
8. **Sonido (obligatorio):** su entrada en `LEVEL_AUDIO` (`data/audio/index.js`) y cues para lo nuevo (ver CLAUDE.md §20).

### Un enemigo común nuevo
Agregar una entrada en `ENEMY_TYPES` con `anims`, `patterns` por rango y movimiento/ataque de
`ai/behaviors.js`. Si necesita un comportamiento que no existe, agregarlo **una vez** a
`behaviors.js` (`MOVEMENTS` o `ATTACKS`), no dentro del enemigo.

### Un jefe nuevo
1. Datos en `BOSS_TYPES` (vida, fases y tiempos).
2. Clase en `src/entities/enemies/<Nombre>Boss.js` que extienda `Enemy` y use `StateMachine`. Si tiene cálculos, ponerlos en `src/ai/<nombre>Patterns.js` con pruebas.
3. `registerBoss('<tipo>', Clase)` en `factories/EnemyFactory.js`.
4. Agregar en el nivel `boss: { id, type, x, y, arena }` y `arena: { triggerX, gates }`.

### Una escena narrativa
Agregar la entrada al JSON del mundo en `data/cutscenes/` (y su ilustración en `artAssets.js` +
`IMAGE_KEYS`). Asignarla a un nivel en `worlds.js` con `cutscenes: { after }` o `{ beforeBoss }`.

### Un arma
Agregarla a `data/weapons.js` (`melee`, `projectile` o `boomerang`) y asignarla con `weaponId` en
`data/characters.js`. Mantener la espada de Jumper como el arma de más DPS (`tests/weapons.test.js`).

### Una mascota nueva
Agregarla a `data/characters.js`, `data/abilities.js`, `data/weapons.js` y `data/art/petArt.js`. Si su habilidad es
nueva, crear la estrategia en `abilities/` y registrarla en `abilities/index.js`.

### Un objeto de inventario o una recompensa
Agregar el objeto a `data/items/index.js`. Usarlo como `reward: { items: { <id>: n } }` en una
misión: `ProgressionSystem` y `RewardSystem` lo entregan y `VictoryScene` lo muestra.

---

## 5. Guardado

- Clave: `salchilandia.save`. Versión actual: **3**.
- Campos:
  - `selectedCharacterId`, `coins`
  - `levels[levelId]`: `{ completed, timesCompleted, bestTimeMs, missions, collected }`
  - `pets[id].xp`, `run` (checkpoint), `inventory`
  - `settings` (`missionLogExpanded`)
  - `cutscenesSeen` (ids de escenas vistas), `worldsCompleted` (ids de mundos)
- Migraciones:
  - v0 → v1: partidas del prototipo, que sólo guardaban la mascota.
  - v1 → v2: se agrega `inventory`, sin tocar nada más.
  - v2 → v3: se agregan `cutscenesSeen` y `worldsCompleted`.
- Los campos desconocidos se conservan. Las mascotas o niveles nuevos se agregan solos.

---

## 6. Pendientes y límites conocidos

- La integración con **Tiled** no está hecha: los niveles son JS. El formato de datos está pensado para que un exportador de Tiled lo genere.
- **Fase 4** (compañeros que siguen a la mascota) no está implementada. `TeamSystem` ya maneja el equipo.
- **Compañero IA (Mundo 3):** primera versión en `CompanionSystem` (seguir, atacar, recuperarse). Pendiente: curar, defender y usar habilidades.
- **Tecla K**: el rayo de Jumper y la flecha/gancho de Zulu (`SECONDARY_WEAPONS`); el botón táctil aparece si está desbloqueado (`controls.secondaryReady` en el registro).
- `HubScene` (Refugio) y `PauseScene` no existen todavía. `AudioSettingsScene` pausa el nivel mientras está abierta; en táctil, el panel de pausa es DOM (`TouchControls`).
- App Android: preparada, sin proyecto nativo ni APK (docs/ANDROID.md).
- Ataques de enemigos comunes: ver §1.6 (todavía no usan `StateMachine`).
- `InventorySystem`: la primera misión que entrega un objeto es el cierre del 1-3 (Esmeralda de la Vida).
- `GameScene` (~500 líneas, con el cableado del compañero y el gancho) y `behaviors.js` (~390) son los archivos más grandes. Si crecen, el próximo paso es separar la conexión de input y cámara de `GameScene` en un sistema propio.
