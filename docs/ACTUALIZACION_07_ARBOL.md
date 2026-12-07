# Actualización 07 — Mundo 2 · Nivel 6: El Árbol Ancestral

Paquete fuente: `PATARIA_LEVEL_06/` (README, docs/IMPLEMENTACION.md, assets-manifest.json,
level06_config.json, storyboard.json). Nivel `world2-level3` (datos `arbol-ancestral`), jefe del Mundo 2.
No se copiaron `source/` ni `references/`; las hojas fuente y el póster no se publican (el póster
indica otra dificultad: rige 42/100).

## Qué se integró

| Área | Dónde |
|---|---|
| Arte: 6 enemigos × 4 poses, Guardián (6 poses), piezas, 6 tiras de efectos, 2 fondos, 3 escenas | `scripts/art/prepare-level6.mjs` → `public/assets/world2/level6/` (`npm run art:level6`) |
| Tema `ancientTree` (bosque del 04 + raíces, núcleos, puerta del árbol, fondo del corazón) | `data/art/artAssets.js` |
| Efectos `fx-corePulse`, `fx-purify`, `fx-shockwave`, `fx-rootWarning`, `fx-rootStrike`, `fx-corruptionOrb` | `FX_ANIMATIONS` |
| Nivel y decoración | `data/levels/arbolAncestral.js`, `levels/decor/arbolAncestralDecor.js` |
| Enemigos y jefe | `data/enemies/enemyTypes.js` (paquete `l6`, `BOSS_TYPES.rootGuardian`) |
| Dificultad `ancientTree`, misiones, objeto `balanceFragment`, escenas, audio | `progression/difficulty.js`, `missions/index.js`, `items/index.js`, `cutscenes/world2.json`, `audio/index.js` |
| Pruebas | `tests/level6.test.js` (+ ajustes en level5, progression, enemies, art, dialogue) |

El arte del paquete venía en RGB con el damero dibujado: el script lo limpia
(`removeBoardBackground` + `removeEnclosedBackground`). Las escenas se componen con las poses reales
de las mascotas del juego; no hay animaciones nuevas de mascotas.

### Recorrido (15–20 min)
A raíces profundas (núcleo 1) → B ramas elevadas (núcleo 2, mirador secreto con corriente) →
C cámara de vitalidad (núcleo 3, cristal conductor: E o rayo de Jumper) → reja del corazón →
D corazón del árbol: arena del Guardián → Fragmento → bandera.
Checkpoints: raíces, cámara de vitalidad y entrada al jefe.

### Misiones
- **Principales:** 3 núcleos · purificar al Guardián · Fragmento del Equilibrio.
- **Secundarias:** 3 semillas ancestrales · 2 rescates · 3 huellas · 100 monedas · 2 secretos
  (mirador y raíz secreta) · Guardián sin daño.
- Recompensa: `{ xp: 175, coins: 85, items: { balanceFragment: 1 } }`.

## Enemigos (avisos ≥ 0,8 s)
raíz corrupta (patrulla y zarpazo) · hongo somnífero (esporas) · escarabajo rúnico (blindado de frente)
· enredadera trampa (brota del suelo; élite lanza un terrón) · espíritu del bosque (orbes de corrupción)
· guardián del árbol (salto; élite suma zarpazo).

## Guardián de las Raíces (jefe)
Reutiliza `ScarecrowBoss`. Vida base 32, máximo 2 invocaciones (raíces corruptas).
- Fase 1: salto con onda, abanico de orbes, embestida que cruza el arena.
- Fase 2 (65 %): combos, abanico de 5 e invocación.
- Fase 3 (30 %): suma viento que empuja, abanico de 6 y combos de tres.
Avisos ≥ 0,85 s con la dificultad aplicada; descanso vulnerable 2,4 s.
Efectos por datos: `fx.warning` (`rootWarning` en el punto de aterrizaje), `fx.shockwave` (onda),
`defeatFx: 'purify'` (`EnemyManager.playFx`).

**Corrección tras la primera prueba:** las plataformas del arena dejaban 2 tiles libres y el Guardián
(2,5 tiles) quedaba trabado: se lo podía vencer de lejos. Ahora están un tile más arriba, una prueba
verifica que nada lo traba, y sus ataques llegan a todo el arena.

## Dificultad
Perfil `ancientTree` = nivel 5 × vida 1,12 · daño 1,08 · velocidad 1,03 (avisos 0,97).

## Sonido
`LEVEL_AUDIO['world2-level3']`: música del bosque, ambiente de bosque, pasos de madera, jefe `boss_2`.
Escenas: antes del Guardián `cinematic_sad`, cierre `cinematic_hope`.

## Limitaciones conocidas
- Las esporas del hongo dañan pero no ralentizan (no hay estado de lentitud todavía).
- `fx-rootStrike` está registrado pero sin uso; los fondos son recortes ampliados del paquete.

## Cómo probar
`http://localhost:5173/jugar/` → mapa → Mundo 2 → El Árbol Ancestral (requiere el nivel 5). O:
```js
await SIM.start('jumperWireEstanito', { levelId: 'world2-level3' }); SIM.resume();
```
Verificado en el navegador: escenas, núcleos (E y conductor), reja, Guardián en sus 3 fases con
2 invocaciones como máximo, purificación, fragmento, victoria, escena final y mapa.

`npm test` (228) · `npm run build`.

## Próximo paso
Mundo 3 · Nivel 7 (Costa de las Mareas): desbloqueado como "próximamente". No iniciado.
