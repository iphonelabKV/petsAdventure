# Actualización 09 — Mundo 3 · Nivel 7: El naufragio de las almas

> Estado: **integrado en local, sin publicar** (rama `feature/arquitectura-movil`).
> Fuente: paquete `PATARIA_LEVEL_07/` (README, `docs/IMPLEMENTACION.md`, `level07_config.json`,
> `companion_config.json`, `storyboard.json`). `references/` no se copió.

## Qué se agregó

| Pieza | Dónde |
|---|---|
| Nivel (320×40 tiles): playa, muelles, gruta, cueva del capitán, templo y arena del abismo | `data/levels/naufragioAlmas.js` + `decor/naufragioAlmasDecor.js` |
| Arte (enemigos, Krakor, 10 efectos, íconos, fondo de costa, 3 ilustraciones de escena) | `public/assets/world3/level7/`, generado por `npm run art:level7` (`scripts/art/prepare-level7.mjs`) |
| Tema `coast`, atlas y `FX_ANIMATIONS` | `data/art/artAssets.js` |
| Mareas dinámicas | `systems/TideModel.js` (puro) + `systems/TideSystem.js`; `MovementComponent.speedFactor` |
| Misiones: 3 sellos, Prisma Marino, Krakor; secundarias: cofres, rescates, monedas, Tesoro del Capitán | `data/missions/index.js` |
| Seis enemigos (`coralCrab`, `electricJelly`, `shadowRay`, `crystalPiranha`, `corruptTurtle`, `spectralSailor`) | `data/enemies/enemyTypes.js` (paquete `l7`) |
| Minijefe **Krakor** (20 PV, 2 fases; fase 2: picos de coral, invocación de cangrejos, burbujas) | `enemyTypes.js` + ataque `coral` en `ScarecrowBoss` |
| Zulu: gancho, flecha rastreadora (poleas), marca (+15 % daño, 4 s) | `abilities/tracker.js`, `abilities/GrappleController.js`, `SECONDARY_WEAPONS.trackerArrow`, `WeaponController` |
| Compañero autónomo V1 (opcional) | `data/companionAi.js`, `ai/companionBrain.js`, `systems/CompanionSystem.js`, `GameScene`, `WorldMapScene` |
| Escenas `intro_3_1`, `before_krakor_3_1`, `after_3_1` | `data/cutscenes/world3.json` |
| Dificultad `coast` (global 46/100: pequeños ajustes sobre `ancientTree`) | `data/progression/difficulty.js` |
| Objeto `marinePrism` (recompensa de cierre) | `data/items/index.js` |
| Audio: `boss_3`, música de escenas, 10 cues nuevos (reutilizan archivos existentes) | `data/audio/index.js` |
| Controles: C (compañero), A (mapa); acción táctil "Compañero" en la pausa | `data/controls.js`, `platform/touchModel.js` |
| Portal: banner, relato y mecánicas del Mundo 3, bestiario, galería (`docs/capturas/nivel_3-1/`), novedades y roadmap | `portal/content/*`, `prepare-portal-assets.mjs` |

## Reglas de juego

- **Mareas:** ciclo de 14 s (baja → subida con aviso de 1,5 s → alta → bajada). En el agua la
  mascota va al 70 % de velocidad; sumergida 2,5 s pierde 1 corazón y vuelve al último punto seco.
- **Zulu (K, desde completar el nivel 6):** si hay un ancla al frente a ≤ 6 tiles con línea libre,
  se engancha (máx. 1,2 s, cooldown 1,5 s; se cancela con daño, cambio de mascota o pausa). Si no,
  dispara la flecha: 1 de daño, activa poleas y el Prisma, marca al enemigo.
- **Compañero:** sigue, alcanza, ataca a 1,6 tiles y se retira 6 s al quedarse sin vida (3 propia,
  la del equipo no cambia). Reaparece junto a la mascota si queda a > 20 tiles o trabado 2,5 s.
- La ruta principal no exige mascota ni arma: el Prisma se puede activar también con E; el gancho
  y las poleas llevan a secretos y atajos.
- Jumper Wire Estanito sigue siendo el más fuerte (no se tocaron sus valores).

## Verificación

- `npm test`: 26 archivos, 276 pruebas en verde (`tests/level7.test.js`: 28).
- `npm run build` y `npm run build:app` en verde; `check:dist` sin archivos privados.
- Navegador (`window.SIM`): niveles 1–7 cargan; sellos, prisma, ganchos, mareas (aviso, daño,
  reinicio), Krakor en ambas fases, victoria con Prisma Marino, compañero (seguir, atacar,
  recuperar, reagrupar, C y acción táctil). Nivel 7 con compañero y mareas: ~3,7 ms por cuadro.

## Pendiente / límites

- Terreno: tiles del bosque recoloreados; faltan tiles nativos de costa, muelle y gruta.
- Gruta, templo y abismo usan el mismo fondo teñido (el paquete sólo trae referencias chicas).
- Enemigos y Krakor tienen una pose por estado, no ciclos animados completos.
- Sin audio nuevo: los cues reutilizan sonidos existentes.
- Compañero: falta curar, defender y usar habilidades.
- No se probó una partida completa de punta a punta en un celular real.
