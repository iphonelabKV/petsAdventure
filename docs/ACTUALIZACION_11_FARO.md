# Actualización 11 — Mundo 3 · Nivel 9: El Faro del Equilibrio

Paquete: `PATARIA_LEVEL_09/` (README, `docs/IMPLEMENTACION.md`, `docs/QA.md`,
`assets-manifest.json`, `level09_config.json`, `storyboard.json`). Las hojas de
`references/` sólo se usaron para recortar sprites y **no se versionan ni se publican**
(`.gitignore`). Estado: **integrado, sin publicar**. No se inició el nivel 10.

## Qué se agregó

- **Nivel** `src/data/levels/faroEquilibrio.js` (`faro-equilibrio`, 470 × 40 tiles) +
  decoración. Registrado como `world3-level3` (`difficulty: 'lighthouseStorm'`, jefe final).
  Seis zonas con checkpoint y otro antes del jefe:
  1. **Acantilados de la tormenta**: olas en la playa y la orilla, rayos en el acantilado
     (refugio entre los dos), ruta alta opcional; rastro de Zulu → cueva secreta.
  2. **Observatorio perdido**: 3 espejos (E, cualquier orden) abren el nicho del
     **núcleo 1** (escena `observatory_3_3`).
  3. **Fosa Nautilus**: agua y corrientes con refugios (`sea`); **núcleo 2** en el fondo.
  4. **Cementerio de barcos**: escalera del mástil o polea (E o flecha de Zulu) al
     **núcleo 3**; ancla del gancho; rastro de Zulu → cofa secreta.
  5. **Ascenso del faro**: escalera con rayos; los 3 núcleos abren la **linterna** y la
     linterna, el puente a la cúpula (plataforma móvil que va sola).
  6. **Cúpula del equilibrio**: arena de **Leviathor**.
- **Tormenta** (`StormSystem` + `StormModel`, por datos `level.storm.strikes`): rayos
  (columna) y olas bajas con ciclo calma → aviso (1,1 s, anillo y franja titilante) → golpe
  (0,65 s). Siempre hay hueco o refugio; nada en la arena.
- **Seis enemigos** (`pack: 'l9'`): manta abisal, caracol coral (frente acorazado),
  corsario espectral, pez león (**veneno**: ×0,8 de velocidad 5 s, no se acumula),
  orbe náutico (llama hasta 2 medusas) y gólem marea (onda de golpe que se salta).
  Ataques nuevos una sola vez en `ai/behaviors.js`: `quake`, `call`.
- **Leviathor, el Devorador de las Mareas** (reutiliza `ScarecrowBoss` vía `BOSS_CLASSES`):
  4 fases (100/75/50/25 %), aviso ≥ 0,85 s, ventana vulnerable 2,8–2,9 s, un ataque a la vez.
  - F1 mordida, coletazo y ola. F2 olas, hasta 3 medusas y proyectil de núcleo.
  - F3 **la arena se transforma**: caen los escombros (`arena.phaseGates`) y quedan dos
    **interruptores de luz** (grupo `light-core`, `bossStun: 3500`): activar los dos lo
    aturde. Columnas de coral anunciadas; las plataformas de la arena son la ruta segura
    permanente.
  - F4 tormenta + **rayo de luz** horizontal (`beam`, línea de aviso) + coletazo.
  - Un golpe que cruza varios umbrales abre también las compuertas de las fases saltadas.
  - No exige electricidad ni una mascota. Al morir se reinicia desde el checkpoint con la
    arena restaurada (los núcleos quedan activos).
- **Evolución de Manchis — aura guardiana (K)** (`abilities/manchisSupport.js`, puro, y
  `ManchisAura.js`): un botón con prioridad compañero caído → herida/veneno → barrera.
  - Curación en área: +1 corazón y purifica; 18 s de enfriamiento, 3 por intento.
  - Purificación: quita el veneno aunque la vida esté llena.
  - Barrera espiritual: absorbe el próximo golpe durante 6 s; 22 s; no se acumula.
  - Revitalizar al compañero caído con ≈ 30 % de su vida (mínimo 1); 60 s. Nunca revive a la
    mascota principal.
  - Se desbloquea al completar el nivel 8. Manchis compañera también purifica al jugador.
- **Recompensa**: **Fragmento de las Mareas** (`tideFragment`), tercer fragmento de la Gran
  Huella (no es la Llave del Faro del nivel 8). Se entrega una vez (`completionReward`).
  Completar el nivel cierra el Mundo 3 y deja el Mundo 4 "próximamente".
- **Escenas**: `intro_3_3`, `observatory_3_3`, `before_leviathor_3_3`, `after_3_3`
  (storyboard; el cierre anuncia las Montañas de Cristal **sin nombrar a su jefe**).
- **Arte** (`scripts/art/prepare-level9.mjs`, `extract-level9-sprites.mjs`,
  `cutsceneKit.mjs`) → `public/assets/world3/level9/`: enemigos animados (paso/nado
  generados), Leviathor (cabezas reales de la hoja, ×2), efectos en tiras, íconos, fondo y
  4 ilustraciones. Tema `lighthouse`.
- **Audio** (sin archivos nuevos): música de la costa, ambiente de tormenta, `boss_3`; cues
  `stormWarning`, `lightning`, `mirror`, `lightCore`, `bossPhase`, `barrier`, `auraHeal`,
  `poison`.
- **Portal**: bestiario (6 enemigos + Leviathor), fragmento del Mundo 3, relato, mecánicas,
  galería (`docs/capturas/nivel_3-3/`), novedades y hoja de ruta. Los jefes futuros ya no
  se nombran ("Por revelar"): desde el Mundo 4 se inspirarán en personas y animales reales.

## Adaptaciones al juego real

- Vida compartida de 3 corazones enteros: los porcentajes del paquete (12 %, 15 %, 30 %) se
  llevan a la unidad mínima con enfriamientos y cargas, nunca curación infinita.
- "Fragmento del Equilibrio Marino" → **Fragmento de las Mareas**, porque "Fragmento del
  Equilibrio" ya es el segundo fragmento.
- Duración objetivo 35–45 min: el nivel es el más largo (470 tiles, 6 zonas, 3 núcleos que
  se pueden hacer en cualquier orden, 3 rescates, 4 huellas, 2 secretos, 180 monedas de
  misión). La duración real depende del jugador; no se midió con jugadores.
- Dificultad 60/100: perfil `lighthouseStorm` (vida ×1,10, daño ×1,05, velocidad ×1,03 sobre
  el nivel 8; avisos sin acortar).
- Jumper Wire Estanito sigue siendo el más fuerte (prueba).

## Verificación (QA del paquete)

- `npm test`: 325 pruebas en verde (nuevo `tests/level9.test.js`: ruta, núcleos, tormenta,
  fases y salto de fases, transformación, Manchis, veneno, arte, audio, Jumper).
- Navegador con `window.SIM`:
  - Ruta principal recorrida punto por punto (todas las posiciones con suelo).
  - Núcleos en otro orden (núcleo antes de los espejos, espejo al final) → linterna →
    cúpula; muerte en la pelea → checkpoint, jefe al 100 %, arena restaurada, núcleos activos.
  - Las 4 fases, daño masivo de F2 a F4 (caen los escombros de F3), interruptores →
    aturdimiento, derrota → fragmento → victoria.
  - Aura de Manchis: curación (+1), barrera (6 s), veneno (×0,8) y su limpieza.
  - Niveles 1–9 abren y se juegan unos segundos sin errores de consola.
  - Costo por cuadro simulado: nivel 9 ≈ 2,6 ms frente a ≈ 3,0 ms del nivel 8; ~98 MB de
    memoria JS.
- Táctil: el botón K se llama ahora "Especial" (rayo, gancho, esquiva o aura según la
  mascota) y sólo aparece en teléfonos con la mascota que lo tiene desbloqueado.

## Pendiente / límites

- No se probó en un teléfono real ni con jugadores la duración de 35–45 min.
- Props nativos del faro, barcos y observatorio: la decoración reutiliza piezas de otros
  paquetes.
- Mundo 4: anunciado, sin construir. Sus jefes esperan las fotografías.
