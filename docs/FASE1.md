# Fase 1 — Base jugable

## Qué se implementó
- Proyecto Vite + Phaser 3 (Arcade Physics), resolución interna 640×360 escalada a la ventana, `pixelArt: true`.
- Escenas: `BootScene` → `PreloadScene` → `MenuScene` → `GameScene` + `HUDScene` (en paralelo).
- Nivel de prueba data-driven (Villa Patitas): suelos, escalones, pozos, plataformas flotantes y una pared.
- Personaje placeholder (Alma por defecto) con aceleración/frenado, control aéreo, salto variable,
  *coyote time* y *jump buffer*.
- Cámara con seguimiento suave, deadzone, límites del mundo y adelanto hacia donde mira el personaje.
- Fondo parallax de 3 capas.
- Vida: caer a un pozo quita 1 corazón y reaparece en el inicio; con 0 corazones se reinicia el nivel.
- HUD mínimo: retrato + nombre del personaje activo, corazones y nombre del nivel.
- Los 7 personajes ya están definidos en datos con placeholders distintos (visibles en el menú);
  la selección y el cambio de personaje son de la Fase 2.

## Estructura
```
index.html              punto de entrada HTML
vite.config.js
public/assets/          arte, tilemaps y audio reales (vacío por ahora)
src/
  main.js               crea el juego y registra escenas
  config/
    constants.js        resolución, tile, claves de escenas/eventos, física, depth
    gameConfig.js       configuración de Phaser
  scenes/               Boot, Preload, Menu, Game, HUD
  entities/
    Pet.js              mascota jugable (compone movimiento + vida + animador)
    PetAnimator.js      representación visual (placeholder o spritesheet)
  systems/
    MovementSystem.js   física de plataformas parametrizada por stats
    HealthSystem.js     vida reutilizable (emite eventos)
    InputSystem.js      teclado → intención (left/right/jump)
    LevelBuilder.js     datos de nivel → objetos físicos
    ParallaxBackground.js
  data/
    characters.js       roster de 7 personajes (stats, colores, sprite futuro)
    levels/testLevel.js nivel de prueba
  ui/textStyles.js      estilos de texto
  utils/
    EventBus.js         eventos entre escenas
    placeholderTextures.js  texturas generadas por código
```

## Decisiones
- **Lógica separada de lo visual**: `Pet` no sabe cómo se dibuja; `PetAnimator` decide entre
  placeholder y spritesheet. Cambiar a arte real no toca la lógica.
- **Composición**: `Pet` combina sistemas (`MovementSystem`, `HealthSystem`); las habilidades de la
  Fase 3 entran como otro componente.
- **Datos, no código**: personajes y niveles son objetos de datos. Cada mascota se siente distinta
  cambiando `stats` (velocidad, salto, vida).
- **HUD desacoplado**: `HUDScene` lee el estado inicial de `GameScene.getHudState()` y luego escucha
  el `EventBus`. Los listeners se quitan al cerrar la escena.
- **Placeholders procedurales**: no hay archivos de imagen todavía, así nada contradice las fotos reales.

## Cómo conectar los sprites reales (a futuro)
1. Exportar el spritesheet a `public/assets/sprites/<id>.png`.
2. En `src/data/characters.js` completar `sprite` del personaje:
   ```js
   sprite: {
     key: 'alma',
     path: 'assets/sprites/alma.png',
     frameWidth: 32, frameHeight: 32,
     animations: {
       idle: { frames: [0, 1, 2, 3], frameRate: 6 },
       walk: { frames: [4, 5, 6, 7], frameRate: 10 },
       jump: { frames: [8], repeat: 0 },
       fall: { frames: [9], repeat: 0 },
       // run, special, hurt, sleep, victory...
     },
   },
   ```
3. `PreloadScene` lo carga y crea las animaciones `alma-idle`, `alma-walk`, etc.;
   `PetAnimator` las usa solo. Revisar la hitbox en `Pet.#configureBody()` con `?debug=1`.

## Integración futura con Tiled
`LevelBuilder.build()` devuelve `{ solids, worldWidth, worldHeight, spawn }`. Un futuro
`buildFromTilemap()` que lea JSON de Tiled y devuelva lo mismo permite cambiar el formato sin tocar `GameScene`.

## Cómo probar
1. `npm run dev` y abrir http://localhost:5173.
2. En el menú: ENTER.
3. Moverse y saltar; mantener salto = salto más alto, toque corto = salto bajo.
4. Subir las plataformas de madera y escalones; chocar contra la pared (x≈2000 px).
5. Caer a un pozo: se pierde 1 corazón (HUD) y se reaparece. Con 3 caídas se reinicia el nivel.
6. R reinicia, ESC vuelve al menú.
7. `?debug=1` muestra hitboxes.

## Fuera de alcance (próximas fases)
Selección y cambio de personaje (F2), habilidades (F3), compañeros (F4), enemigos, coleccionables,
checkpoints y jefe (F5), hub, mapa y guardado (F6).
