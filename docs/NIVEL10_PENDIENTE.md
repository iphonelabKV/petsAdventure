# Nivel 10 — La Ascensión de los Titanes: estado y pendientes (traspaso)

Pedido completo del usuario: `PATARIA_LEVEL_10/CLAUDE_ORDER_LEVEL_10.md`; especificación en
`PATARIA_LEVEL_10/README.md`, `docs/IMPLEMENTACION.md`, `docs/QA.md`, `level10_config.json`,
`storyboard.json`. **No empezar el nivel 11 ni publicar en `main` sin aprobación del usuario.**

## Hecho

- **Combate cuerpo a cuerpo** (commit c87a71d, probado en el navegador): `systems/meleeRules.js`,
  alcance de armas, aturdimiento con retroceso, roce recortado. Causas en el encabezado del archivo.
- **Arte** (`npm run art:level10` → `public/assets/world4/level10/`): enemigos (6 especies + copias
  `prismCopy`), jefe `poodle_*` (mirando a la derecha), objetos y efectos (sin la "Alma humana" de
  la lámina), tiles 48 px (snow, crystalrock, ice, crystal, reactor + tops), fondo y 3 escenas con
  los retratos verdaderos.
- **Datos**: `ENEMY_PACKS.l10`, tema `crystal` (objetos `heavyPlate`, `heavyBlock`,
  `crystalCluster`, `crystalReinforced`, `cart`, `reactor`…), `FX_ANIMATIONS` (seismicWave,
  hammerImpact, crystalBreak, prismSwirl, cloneRing, iceWave, crystalSpikes, prismPillar),
  coleccionables `titanSeal` / `runeShard`, ítems, perfil de dificultad `titanAscent` (65/100),
  `LEVEL_AUDIO['world4-level1']` (+ jefe boss_4), cues nuevos, escenas `world4.json`
  (`intro_4_1`, `before_poodle_4_1`, `after_4_1`), hablante "Caniche Cristalino".
- **Jefe `crystalPoodle`** (`BOSS_TYPES`, reutiliza `ScarecrowBoss`): ataque nuevo `split`
  (`splitSlots` puro en `ai/scarecrowPatterns.js`): copias de colores con 1 de vida, sin XP ni
  misiones (`illusion`, `fixedHp`, `lifeMs`, `tint` en `resolveEnemy`/`Enemy`); se retiran al
  terminar el patrón (`split.until`), al cambiar de fase y al vencerlo. Pista del verdadero:
  sombra + gema (`realMarker`). Fases 1 / 0,66 / 0,33.
- **Alma** (`SECONDARY_WEAPONS.seismicHammer`, desde `world3-level3`): K en el piso = onda;
  K en el aire = impacto descendente (`WeaponController#seismic/#updateDive`); rompearmaduras
  (`armorBreak` en martillo y sísmico → `Enemy.hit({ armorBreakMs })`); fuerza ancestral
  (`ancestralStrength`, `canUseStrength` en GameScene → GlacierSystem).
- **Mecánicas** (`systems/GlacierSystem.js` + reglas puras `systems/glacierRules.js`), datos en
  `levelData.glacier`: `ice`, `crystals` (hp; `alma: true` = reforzado, sólo martillo),
  `fragile` (se quiebra y vuelve), `heavyBlocks` (`toX`), `heavyPlates` (`gates`).
  Hielo: `MovementComponent.traction`.

## Pendiente (en orden)

1. **Nivel**: `src/data/levels/ascensionTitanes.js` (id `ascension-titanes`, `artTheme: 'crystal'`)
   + `levels/decor/ascensionTitanesDecor.js` (props `set: 'l10'`, escala ~0.4), registrar en
   `levels/index.js`. Zonas del paquete: valle de auroras · aldea congelada · minas (vagonetas =
   `movers`; falta dibujar el arte `cart` sobre el mover en `MechanismSystem#addMover`) · islas
   del vacío · reactor (palancas `conductor: true`, opcional Jumper) · santuario (arena del jefe,
   `boss: { id, type: 'crystalPoodle' }`). Checkpoints en minas y reactor (y antes del jefe).
   Ruta principal posible con cualquier mascota; lo de Alma sólo atajos/secretos.
2. En `worlds.js` cambiar `levelDataId: null` de `world4-level1` por `'ascension-titanes'`
   (hoy está "próximamente" para no romper el juego).
3. **Misiones** `MISSIONS['world4-level1']` (vencer al caniche, reclamar `titanSeal`
   con `appearsOn: 'boss'`; secundarias: huellas, secretos, monedas, sin daño) y
   `completionReward` con `items: { titanSeal: 1 }`.
4. `tests/level10.test.js` (glacierRules, splitSlots, dificultad 65, registro, Jumper el más
   fuerte) y ajustar `progression`/`level9` (mundo 4 empieza a estar construido).
5. Probar en el navegador con `window.SIM`: copias del jefe, fases, piso frágil, bloques,
   hielo, martillo sísmico, ruta principal con cada mascota, teclado y táctil (sólo teléfonos).
   Ajustar `realMarker.height/offsetX` al pecho del caniche.
6. Portal: capturas `docs/capturas/nivel_4-1/` + `GALLERY`, mundo 4 en `catalog.js`,
   `changelog.js`, `roadmap.js`, `npm run portal:assets` (ya está `crystalPoodle` en bossFrames).
7. Docs: `docs/ACTUALIZACION_12_TITANES.md` (incluir la causa real del combate), CLAUDE.md §19,
   ARCHITECTURE.md. `npm test`, `npm run build`, `npm run build:app`. Commit local.

Prueba en rojo esperada hasta el paso 1: `tests/portal.test.js` (los enemigos nuevos todavía no
aparecen en ningún nivel).

## Avance (mapa jugable)

Hecho y probado en el navegador con `window.SIM` (con `levelDataId` asignado sólo en memoria):
- Mapa `src/data/levels/ascensionTitanes.js` (6 zonas, 480×40) + decoración, registrados en
  `levels/index.js`; misiones `world4-level1`; `tests/level10.test.js` (14 pruebas, en verde).
- Martillo y cristales, impacto descendente sobre piso frágil, placa pesada (sólo Alma) y
  bloque pesado, vagoneta (las plataformas laterales ahora llevan a quien va encima,
  `MechanismSystem#carry`; el compañero también), portón de la aldea y reactor con Zulu.
- Caniche: 3 fases, 1 → 2 copias de dos colores que caen de un golpe, marca del real,
  copias eliminadas al vencerlo; Sello del Titán aparece tras el jefe; escenas de entrada,
  previa al jefe y final; resultados y guardado (`titanSeal` en inventario).
- Retratos del bestiario extraídos de `world4_crystal_enemies_sheet.png` (`portraits.png`);
  el caniche usa su cuadro `poodle_idle`.

Pendiente antes de habilitarlo (`levelDataId: 'ascension-titanes'`):
- Recorrido completo jugando con teclado y con controles táctiles (no teletransportes).
- Al habilitarlo pasa `tests/portal.test.js` (hoy falla a propósito: enemigos sin nivel).
- Capturas del portal (`docs/capturas/nivel_4-1/`), `GALLERY`, `catalog.js` del Mundo 4,
  `changelog.js`, `roadmap.js`, `docs/ACTUALIZACION_12_TITANES.md`, CLAUDE.md §19,
  `npm run build:app`.

## Habilitado para prueba (`levelDataId: 'ascension-titanes'`)

- Se desbloquea al completar el nivel 9 (también en partidas viejas: el estado se calcula).
- Portal: relato, mecánicas y portada del Mundo 4; 5 capturas reales en `docs/capturas/nivel_4-1/`;
  novedades y roadmap (sin publicar). Las copias del Caniche no figuran como especie del bestiario.
- Corregido: los cristales reforzados (sólo Alma) no caían nunca (Infinity − Infinity = NaN);
  ahora el martillo (J) y el martillo sísmico (K) los rompen de un golpe. Comprobado en el
  navegador: rompearmaduras sobre yeti y escorpión, onda sísmica, impacto descendente.
- `npm test` (344), `npm run build` y `npm run build:app` en verde.
- Pendiente: recorrido completo del usuario con teclado y táctil; `docs/ACTUALIZACION_12_TITANES.md`.
