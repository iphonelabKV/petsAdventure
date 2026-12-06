# Fase 3 — Sistema de habilidades

## Cambios previos pedidos
- **Nombre del juego: Salchilandia** (título, menú, `package.json`, README, CLAUDE.md).
- **Zulu es salchicha** (gris): misma silueta que Alma y Lilo, con su propia paleta.
- `docs/CLAUDE.md` renombrado a `docs/CLAUDE_anterior.md` (histórico, no vigente).

## Qué se implementó
- **7 habilidades modulares**, una por mascota, con datos separados de la lógica.
- **Cooldowns y cargas por mascota**: cambiar de personaje no los reinicia ni los recarga.
- **Campo de entrenamiento** (nivel nuevo, predeterminado) con una estación y un obstáculo por habilidad.
- **Checkpoints**: banderines que se encienden al pasar; caer o reiniciar (R / sin vida) vuelve al último.
- **Zarzas** (peligro): quitan 1 corazón con empujón e invulnerabilidad breve.
- **HUD**: habilidad activa con tecla, barra de cooldown, usos restantes o "Pasiva"; mensajes ("No hay receptores cerca").
- **Selección**: muestra la habilidad de cada mascota.
- **Simulador de desarrollo** (`src/dev/simulator.js`, sólo con `npm run dev`): avanza el juego frame a frame
  desde la consola (`SIM`) para probar sin depender de la ventana. No entra en el build.

## Habilidades
| # | Mascota | Habilidad | Tipo | Efecto | Obstáculo |
|---|---|---|---|---|---|
| 1 | Alma | Impulso | Q · 1,2 s | ráfaga horizontal, también en el aire | pozo de 12 tiles |
| 2 | Zulu | Rastreo | Q · 5 s | revela plataformas ocultas cercanas 7 s (parpadean al final) | pozo sin apoyo visible |
| 3 | Lilo | Embestida | Q · 1,5 s | ráfaga que rompe paredes agrietadas | pared agrietada |
| 4 | Paloma | Llamado | Q · 1,5 s | activa receptores cercanos, que abren rejas | reja + receptor |
| 5 | Jumper Wire Estanito | Doble salto | pasiva | un salto extra en el aire por aterrizaje | repisa de 9 tiles |
| 6 | Manchis | Ronroneo | Q · 2 usos | cura 1 corazón | zarzas |
| 7 | Poli | Trepar | pasiva | se aferra a paredes con arañazos; ↑ ↓ trepa, ESPACIO salta | pared trepable |

Además, el **túnel de 1 tile** sólo deja pasar a las salchichas (Alma, Zulu, Lilo): es un rasgo de tamaño,
no una habilidad, y lo resuelve la regla existente de "no cambiar si no entra".

Si una habilidad no tiene objetivo (Rastreo sin plataformas cerca, Llamado sin receptores, Ronroneo con
vida completa) **no gasta** cooldown ni usos y muestra un aviso.

## Arquitectura
```
src/data/abilities.js          definiciones (id, tipo, cooldown, cargas, params de balance)
src/abilities/Ability.js       clase base: attach / detach / activate / update / onSolidContact
src/abilities/BurstAbility.js  base de ráfagas (Impulso, Embestida)
src/abilities/*Ability.js      una clase por habilidad
src/abilities/index.js         registro id → clase
src/systems/AbilitySystem.js   reglas puras: cooldown y cargas por mascota (testeado)
src/systems/AbilityController.js  conecta la habilidad de la mascota activa con la escena
src/systems/CheckpointSystem.js   reglas puras de checkpoints (testeado)
src/systems/LevelMechanics.js  acciones sobre el nivel: romper, revelar, abrir reja, chispas
src/systems/LevelBuilder.js    construye bloques con tipo (terrain, breakable, hidden, gate, climbable)
src/data/levels/               trainingLevel.js (nuevo), testLevel.js, index.js (registro)
```
- Todos los sólidos están en **un único grupo** y se distinguen por `kind`; un solo collider avisa a la
  habilidad activa qué tocó.
- `MovementSystem` no conoce habilidades: ofrece `override` (tomar el control), `maxAirJumps` y `launch()`.
- **Para agregar una habilidad**: definirla en `data/abilities.js`, crear su clase, registrarla en
  `abilities/index.js` y asignar `abilityId` al personaje.

## Reglas de cambio (se mantienen las de la Fase 2, más)
- El cooldown y los usos son por mascota y persisten al cambiar.
- Cambiar en plena ráfaga o trepando la cancela limpiamente (vuelve la gravedad).
- Cambiar en el aire no recarga el doble salto.

## Controles nuevos
| Acción | Teclas |
|---|---|
| Habilidad | Q |
| Trepar (Poli) | ↑ / ↓ (W / S) |
| Saltar desde la pared (Poli) | ESPACIO |

Nivel anterior de pruebas: `http://localhost:5173/?level=test-level`.

## Verificación realizada
- `npm test`: **39 pruebas** en verde (6 archivos): reglas de habilidades, checkpoints, datos de las
  7 habilidades, coherencia del nivel (receptores → rejas, túnel vs. tamaños).
- `npm run build`: sin errores.
- En el navegador, con el simulador a 60 FPS, se probó cada estación: Alma cae sin impulso y cruza con él;
  Zulu revela y cruza (no gasta sin rastros cerca); Lilo rompe la pared (Alma no); Paloma abre la reja;
  sólo Estanito sube la repisa; zarzas quitan vida y Manchis cura con 2 usos; sólo Poli trepa y llega a la
  meseta; checkpoints, R, cooldown persistente y meta.
- **Bugs encontrados y corregidos** durante la prueba: la embestida no rompía la pared si arrancaba pegada
  a ella; cerrar la escena en plena ráfaga causaba un error; el HUD duplicaba su panel al cambiar la vida.

## Pendientes / ajustes sugeridos
- La prueba con teclado real a velocidad normal queda para vos (las pruebas fueron simuladas porque la
  ventana estaba oculta).
- El empujón del salto desde la pared se frena rápido si no se mantiene una dirección.
- La pose de trepar del placeholder es una inclinación; el arte final tendrá su animación `climb`.
- Fase 4: equipo de 4 (líder + 3) y compañeros que siguen al líder.
