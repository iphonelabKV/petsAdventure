# Fase 2 — Sistema de personaje activo

## Qué se implementó
- **Datos configurables**: los 7 personajes en `src/data/characters.js` con stats base propios
  (velocidad, aceleración, frenado, control aéreo, salto) y helpers para la UI (`getStatRatings`).
- **Selección de personaje**: `CharacterSelectScene` (Menú → Selección → Nivel). Tarjetas de los 7,
  vista grande, descripción, rol y barras de Velocidad / Salto / Control. Recuerda la última mascota usada.
- **Cambio de personaje activo en el nivel**: teclas **1–7** o **TAB** (siguiente).
- **Placeholders distintos para los 7** (silueta + paleta), ya presentes desde la Fase 1.
- **HUD**: barra del equipo con las 7 mascotas y su tecla, la activa resaltada; aviso si un cambio no entra.
- **Meta del nivel** (pendiente de la Fase 1 según el documento anterior): al tocar la bandera aparece
  "¡Zona completada!" y se vuelve a la selección.
- **Pruebas automáticas** con Vitest (`npm test`): 19 pruebas de vida, equipo, datos y nivel.

## Reglas del cambio de mascota
| Regla | Dónde |
|---|---|
| Vida **compartida** (3 corazones): cambiar no la reinicia | `TEAM.MAX_HEALTH`, `GameScene.health` |
| Se conservan posición, velocidad y estado de salto (coyote/buffer) | `Pet.setCharacter()` reutiliza el mismo cuerpo |
| No se puede cambiar si la hitbox nueva quedaría dentro de un sólido | `GameScene.requestSwitch()` |
| Cooldown de 350 ms entre cambios | `TEAM.SWITCH_COOLDOWN_MS`, `TeamSystem` |
| El cambio no "recarga" el salto en el aire | no se tocan los timers de `MovementSystem` |

## Stats base (provisionales)
| Mascota | Velocidad | Salto | Rasgo |
|---|---:|---:|---|
| Alma | 215 | 405 | la más rápida, arranque ágil |
| Zulu | 195 | 420 | equilibrada |
| Lilo | 165 | 390 | pesada: arranque lento, frena en seco |
| Paloma | 190 | 425 | control aéreo preciso |
| Jumper Wire Estanito | 185 | 480 | el salto más alto |
| Manchis | 180 | 430 | equilibrada |
| Poli | 200 | 440 | respuesta muy precisa (aceleración y frenado altos) |

Unidades en px/s con gravedad 1100 px/s². Todas superan los escalones de 4 tiles de la ruta principal
(lo verifica una prueba). Se ajustan sólo en `src/data/characters.js`.

## Archivos nuevos y cambiados
- Nuevos: `scenes/CharacterSelectScene.js`, `systems/TeamSystem.js`, `utils/Emitter.js`,
  `ui/fitImage.js`, `tests/*.test.js`, este documento.
- Cambiados: `data/characters.js` (stats, orden, helpers), `entities/Pet.js` (cambio de personaje,
  vida inyectada), `entities/PetAnimator.js`, `systems/MovementSystem.js` (`setStats`),
  `systems/HealthSystem.js` (sin Phaser, testeable), `systems/InputSystem.js` (1–7, TAB, limpieza al
  perder foco), `systems/LevelBuilder.js` (meta), `scenes/GameScene.js`, `scenes/HUDScene.js`,
  `scenes/MenuScene.js`, `config/constants.js`, `utils/placeholderTextures.js` (bandera, efecto).

## Decisiones
- **Un solo cuerpo físico que cambia de mascota** en vez de destruir y crear sprites: la continuidad
  de movimiento sale gratis y no hay forma de "reiniciar" saltos o vida cambiando.
- **Lógica pura sin Phaser** (`HealthSystem`, `TeamSystem`, datos): se prueba en Node con Vitest.
- **Roster = las 7 mascotas** en esta fase. En la Fase 4, `TeamSystem` recibirá el equipo elegido
  (líder + hasta 3 compañeros) y la selección pasará a armar ese equipo; `GameScene` ya acepta `rosterIds`.

## Cómo probar
1. `npm test` → 19 pruebas en verde.
2. `npm run dev` → http://localhost:5173 → ENTER.
3. Selección: ← → o 1–7, mirar cómo cambian vista y barras; ENTER para jugar.
4. En el nivel: correr y saltar con distintas mascotas (Lilo vs. Alma vs. Jumper Wire Estanito se
   sienten distintas). Cambiar en pleno salto con 1–7 o TAB: la trayectoria sigue.
5. Caer a un pozo y luego cambiar: los corazones perdidos se mantienen.
6. Llegar a la bandera al final: "¡Zona completada!" y vuelta a la selección.
7. El bloqueo por espacio (“¡X no entra acá!”) aún no tiene un pasillo bajo en el nivel de prueba;
   se verificó por consola. Los túneles para Alma llegan con las habilidades (Fase 3).

## Fuera de alcance (próximas fases)
Habilidades especiales (F3), party de 4 y compañeros que siguen al líder (F4), enemigos,
coleccionables y checkpoints (F5), hub, mapa y guardado (F6).
