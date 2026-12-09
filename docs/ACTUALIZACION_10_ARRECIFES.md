# Actualización 10 — Mundo 3 · Nivel 8: Arrecifes Profundos

> Estado: **integrado en local, sin publicar** (rama `feature/arquitectura-movil`).
> Fuente: paquete `PATARIA_LEVEL_08/` (README, `docs/IMPLEMENTACION.md`, `docs/QA.md`,
> `assets-manifest.json`, `level08_config.json`, `storyboard.json`). `references/` no se copió.

## Qué se agregó

| Pieza | Dónde |
|---|---|
| Nivel (340×40 tiles): ciudad sumergida, bosque de coral, cámara de presión, abismo silencioso y palacio | `data/levels/arrecifesProfundos.js` + `decor/arrecifesProfundosDecor.js` |
| Arte: 6 enemigos y Abyssara (recortados de la lámina de concepto del paquete), 8 efectos, íconos, fondo submarino, 3 ilustraciones de escena | `public/assets/world3/level8/`, generado por `npm run art:level8` (`scripts/art/prepare-level8.mjs`; recorte: `scripts/art/extract-level8-sprites.mjs`) |
| Tema `reef`, atlas y `FX_ANIMATIONS` | `data/art/artAssets.js` |
| Agua (gravedad reducida, sin nado) y corrientes con aviso y refugios | `systems/SeaModel.js` (puro) + `systems/SeaSystem.js`; `MovementComponent.drift` |
| Misiones: 3 válvulas, 4 sellos, archivo, Abyssara, Llave del Faro; secundarias: huellas, rescates, sala secreta, 150 monedas | `data/missions/index.js` |
| Seis enemigos (`electricEel`, `armoredSeahorse`, `abyssalOctopus`, `lanternFish`, `atlanteanSentinel`, `ghostShark`) | `data/enemies/enemyTypes.js` (paquete `l8`) |
| Minijefe **Abyssara** (22 PV base, 2 fases) | `enemyTypes.js`, `EnemyFactory` (reutiliza `ScarecrowBoss`; aviso propio `fx.wind`) |
| Lilo: combo triple, esquiva (K) y contraataque | `abilities/liloCombat.js`, `SECONDARY_WEAPONS.liloDodge`, `WeaponController`, `GameScene` |
| Compañero autónomo V2: modos, objetivo prioritario, apoyo | `data/companionAi.js`, `ai/companionBrain.js`, `CompanionSystem`, tecla V, acción táctil de pausa |
| Escenas `intro_3_2`, `archive_3_2` (al leer el archivo), `after_3_2` | `data/cutscenes/world3.json`; palancas con `story` (`MechanismSystem` → `LevelSession.onStory`) |
| Dificultad `deepReef` (global 51/100) | `data/progression/difficulty.js` |
| Objeto `lighthouseKey` (Llave del Faro; NO es un fragmento) | `data/items/index.js` |
| Audio: música de la costa, ambiente de cueva, `boss_3`, 7 cues nuevos (reutilizan archivos) | `data/audio/index.js` |
| Portal: relato y mecánicas del Mundo 3, bestiario, galería (`docs/capturas/nivel_3-2/`), novedades y roadmap | `portal/content/*`, `prepare-portal-assets.mjs` |

## Reglas de juego

- **Agua:** dentro de una zona sumergida la gravedad baja a ×0,55 (×0,5 en el abismo) y la caída
  máxima a 220 px/s. Se calcula por posición cada cuadro: salir, morir o cambiar de mascota la
  restauran solas. El camino principal nunca la necesita (escalones de ≤ 3 tiles).
- **Corrientes:** ciclo de 6 s (calma → aviso de 1 s con titilado, sonido y mensaje → 2,6 s
  activa). Empujan 70 px/s con tope de 95 (menos de la mitad de la mascota más lenta). Entre dos
  corrientes siempre queda un refugio. La arena del jefe no tiene mar.
- **Válvulas:** las 3 abren la compuerta de la cámara; se pueden activar en cualquier orden y
  quedan activas al morir o reaparecer. El **archivo** abre el palacio y muestra su escena una vez.
- **Abyssara:** fase 1 embestida y coletazo (aviso `tailWarning`); al 50 % pasa a la fase 2, que
  alterna corriente (empuje lateral) y burbujas, siempre en serie, nunca a la vez. Aviso ≥ 0,89 s,
  ventana de daño 2,3–2,4 s. Al vencerla aparece la Llave del Faro (una sola vez) y se desbloquea el
  nivel 9 (que queda "próximamente").
- **Lilo** (desde completar el nivel 7): combo de dagas ×1 → ×1,15 → ×1,35 si el siguiente golpe
  llega a ≤ 400 ms de que el arma vuelve a estar lista; recibir daño o cambiar de mascota lo
  reinicia. K = esquiva: 180 ms invulnerable con un paso corto, enfriamiento 1,6 s. Si un golpe
  llega durante la esquiva, no hace daño y el próximo ataque en 0,7 s es un contraataque ×1,5.
  La embestida de Alma (Burst) ahora daña una sola vez por enemigo y por uso.
- **Compañero V2:** modo ofensivo (igual que la V1, por defecto), defensivo (sólo enemigos a
  ≤ 4 tiles del jugador, sigue más cerca) o seguir (no pelea). Prioriza al enemigo marcado por Zulu
  y al que amenaza al jugador. Apoyo con enfriamiento: Manchis cura 1 corazón al equipo herido
  (45 s); Paloma da 0,7 s de protección ante un ataque avisado cercano (20 s). No junta objetos de
  misión, no activa mecanismos, no bloquea; apagado, el juego es igual.
- **Jumper Wire Estanito sigue siendo el más fuerte:** el combo de Lilo promedia ×1,17 y queda por
  debajo de la espada (prueba en `tests/level8.test.js`).

## Controles táctiles (pedido de esta entrega)

`platform/device.js` (`isPhone`): sólo aparecen en un teléfono con pantalla táctil (Client Hints
`mobile` o agente de usuario de teléfono). En computadoras —ventana chica, pantalla táctil o
tableta— no se crean y no escuchan eventos. Teclado y joystick siguen igual. Al girar o cambiar de
tamaño se vuelve a decidir; `pointercancel`, `blur` y cambio de pestaña sueltan las teclas.

## Verificación (QA del paquete)

- `npm test`: 28 archivos, 305 pruebas en verde (`tests/level8.test.js`: 21).
- `npm run lint`: **no existe** en el proyecto (no hay linter configurado).
- `npm run build`, `npm run build:app` y `check:dist` en verde; `art:optimize` sin cambios.
- Navegador (`window.SIM`), nivel 8:
  - Misiones: 4 sellos, 3 válvulas (repetir una no suma), archivo con su escena, palacio abierto,
    Abyssara en ambas fases (cambio al 50 %, fase 2 alterna corriente y burbujas), Llave del Faro
    visible sólo tras el jefe, nivel completado, Llave en el inventario y partida guardada.
  - Muerte con 2 válvulas: reaparece en el checkpoint de la cámara y las válvulas siguen activas.
  - Agua: gravedad reducida para la mascota y el compañero; seca al salir. Corriente: aviso,
    empuje de 70 px/s y vuelta a 0 fuera. Cambio de mascota dentro de una corriente: conserva
    agua y empuje correctos.
  - Lilo: combo ×1/×1,15/×1,35 y reinicio; esquiva (invulnerable, bloqueada en enfriamiento),
    contraataque ×1,5. Compañero: V rota ofensivo → defensivo → seguir.
  - 3 reinicios: mismos oyentes del EventBus (30) y sin sonidos duplicados.
  - Rendimiento (mismo equipo y panel): lógica del juego 0,07 ms (nivel 7) y 0,38 ms (nivel 8)
    por cuadro; con dibujo, 1,7–4 ms (nivel 7) y 2,6–5,8 ms (nivel 8). Memoria JS ~91 MB (nivel 7:
    ~94 MB).
- Controles táctiles: verificados con emulación (escritorio, ventana angosta y Pixel 8 emulado).

## Pendiente / límites

- **Sin dispositivo real:** multitáctil, rotación, áreas seguras y pausa al cambiar de pestaña en un
  teléfono real quedan pendientes (sólo emulación).
- No se jugó el nivel completo a mano de punta a punta con las 7 mascotas ni se midió la duración
  (25–30 min): la ruta se verificó por datos (`mainRoute`, pruebas) y por tramos con el simulador.
- Enemigos y Abyssara: animados con cuadros generados desde su única pose (`scripts/art/procAnim.mjs`):
  paso con piernas y balanceo (centinela, pulpo), nado ondulante (resto y Abyssara), inclinación de
  aviso y de ataque. No son ciclos dibujados a mano. Caballito, pez linterna y tiburón se espejan
  para mirar a la derecha como el resto del arte.
- Terreno y props: los de la costa y paquetes anteriores (no hay tiles nativos submarinos).
- Sin audio nuevo: los cues reutilizan sonidos existentes.
- La esquiva de Lilo es corta en distancia (≈ 1 tile): es una evasión con invulnerabilidad, no un
  desplazamiento largo.
