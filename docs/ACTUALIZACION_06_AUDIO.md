# Actualización 06 — Sistema de audio

Paquete fuente: `PetsAdventure_Audio.zip` (copiado en `docs/audio/`: `INSTRUCCIONES_CLAUDE_CODE.md`,
`ORIGEN_Y_RECURSOS.md`). 78 OGG procedurales originales y provisionales, sin atribución obligatoria,
en `public/assets/audio/{music,ambience,effects,ui}`. **No se escucharon uno por uno**: los nombres
describen el sonido; conviene una pasada de oído antes de publicar.

El manifiesto del paquete (`src/data/audio/audioManifest.json`) repite la clave `crystal` (efecto y
ambiente): el catálogo se arma por categoría y el ambiente de cristal se agrega en datos.

## Arquitectura

| Pieza | Qué hace |
|---|---|
| `data/audio/index.js` | Catálogo, `AUDIO_CUES` (efecto → sonido, volumen, tono, `throttleMs`, `max`), `LEVEL_AUDIO`, `SCENE_MUSIC`, `CUTSCENE_MUSIC`, fundidos. Sin Phaser. |
| `systems/audio/audioSettings.js` | Preferencias puras: valores iniciales, saneo, volumen efectivo, guardado en `localStorage` (`salchilandia:audio-settings`, aparte de la partida) y limitador. |
| `systems/AudioManager.js` | **Uno por juego** (`AudioManager.of(game)`): `playMusic`, `playAmbience`, `playSfx`, `setVolume`, `mute`/`toggleMute`, `stopSceneAudio`, `enterScene`, `pauseAll`/`resumeAll`. Fundidos de 400–700 ms; la misma pista no se reinicia; tope de 12 efectos simultáneos. Escucha `EVENTS.AUDIO_CUE`. |
| `systems/AudioDirector.js` | Audio de un nivel (lo crea `GameScene`): música y ambiente, música de jefe, efectos de eventos, aterrizaje y pasos. |
| `core/audioCue.js` | `audioCue(id)`: los sistemas piden un efecto sin conocer al AudioManager. |
| `scenes/AudioSettingsScene.js` | Ajustes: general, música, ambiente, efectos, interfaz (botones − / + grandes, aptos para toque) y silencio. |

Precarga: `PreloadScene` carga los 79 archivos (~2,4 MB). Un archivo que falla no bloquea: ese sonido
simplemente no suena. El navegador habilita el audio tras el primer clic/toque/tecla (Phaser); los
efectos pedidos antes se omiten y la música sigue al habilitarse.

Volúmenes iniciales: general 0,8 · música 0,4 · ambiente 0,25 · efectos 0,65 · interfaz 0,55.

## Música y ambiente por nivel (`LEVEL_AUDIO`)

| Nivel | Música | Ambiente | Pasos | Jefe / minijefe (al activarse la arena) |
|---|---|---|---|---|
| 1-1 Campo de entrenamiento | villa_patitas | village | grass | — |
| 1-2 Los jardines perdidos | villa_patitas | forest | grass | boss_1 (Flor Devoradora) |
| 1-3 El molino abandonado | villa_patitas | mill | wood | boss_1 (Espantapájaros) |
| 2-1 Sendero Encantado | bosque_susurros | forest | grass | boss_2 (Guardián Ciervo) |
| 2-2 Sendero Encantado II | bosque_susurros | forest | grass | boss_2 (Liria) |
| 2-3 (sin construir) | bosque_susurros | forest | grass | boss_2 |
| 3-x (sin construir) | costa_mareas | waves | sand / wood | boss_3 en 3-3 |
| 4-x (sin construir) | montanas_cristal | wind / crystal | ice | boss_4 en 4-3 |
| 5-x (sin construir) | reino_sombras | shadows / cave | stone | boss_5 en 5-3 |

Al vencer al jefe vuelve la música del nivel. Escenas: menú, selección y galería → `menu`; mapa y
resultados → `refuge`; cinemáticas → `cinematic_intro` (entradas), `cinematic_sad` (antes de jefes),
`cinematic_hope` (cierres). Tras una cinemática a mitad de nivel vuelve la música que corresponda.
`ending` queda configurada para el final del juego.

## Eventos y efectos

| Hecho | Origen | Sonido |
|---|---|---|
| Salto / doble salto (sólo si se ejecuta) | `MovementComponent.launch` | jump / double_jump |
| Aterrizaje (≥ 140 ms en el aire) | `AudioDirector` | land |
| Pasos (en el suelo y moviéndose, cada 300 ms) | `AudioDirector` + `LEVEL_AUDIO.steps` | step_<superficie> |
| Cambio de mascota | `PET_CHANGED` | switch_leader + voz por especie verificada (perro: bark · gato: meow; sintéticos) |
| Cambio rechazado | `SWITCH_DENIED` | button_back |
| Habilidades | `ABILITY_USED` (+ `cue` de la habilidad) | Impulso/Embestida/Rastreo/Llamado/Escudo/Ronroneo con sonidos propios |
| Arma / rayo de Jumper | `WEAPON_USED` | attack / teleport agudo |
| Daño, curación, sin vida | `PET_HEALTH_CHANGED` | damage / heal / death |
| Golpe y derrota de enemigo / jefe | `Enemy.hit` / `defeat` | enemy_hit, enemy_defeat / boss_hit, boss_defeat |
| Aviso de ataque del jefe | `Enemy.telegraph` (sólo jefes) | warning |
| Escudo de Paloma: bloqueo / reflejo | `EnemyManager` | enemy_hit agudo / crystal |
| Monedas, huellas, llaves, cofres, engranajes, rescates, tesoros | `LevelSession` → `collectCue` | paw_collect, key_collect, platform, pet_rescue, crystal |
| Palanca, santuario de viento, cristal conductor, placa, núcleo, reja | `MechanismSystem` | lever, wind_gust, crystal, platform, puzzle_solved, door_open |
| Pared rota | `LevelMechanics.breakBlock` | ice_break grave |
| Sala secreta, misión cumplida, puerta abierta, checkpoint | `LevelSession` / `AudioDirector` | unlock, notification, door_open, checkpoint |
| Meta | `LEVEL_COMPLETED` | victory (y se apaga la música del nivel) |
| Resultados con desbloqueo | `VictoryScene` | unlock |
| Botones, selección, diálogos, pausa | `medievalUi`, escenas | button_click / button_back, menu_select, dialogue, pause / resume |

Cada efecto tiene intervalo mínimo y máximo simultáneo: nada suena por cuadro ni se apila.

## Controles y portal
- **O**: ajustes de sonido en el nivel (pausa nivel y HUD), en el mapa y en el menú. También hay un
  botón **♪ Sonido** en el menú y en el mapa. Dentro: ↑↓ canal · ←→ volumen · M silencio · ESC/O cerrar.
- Portal (página Jugar): el botón *Sonido* silencia o activa (antes decía "próximamente"); al pausar el
  juego por perder el foco se pausa el audio. Manual actualizado. Sin cambios de diseño.

## Pruebas
- `tests/audio.test.js` (14): archivos existentes, cues válidos, audio de los 15 niveles, niveles de
  jefe con música de jefe, cinemáticas, preferencias (saneo, guardado, almacenamiento roto) y limitador.
- `tests/controls.test.js` incluye la escena de ajustes.
- Navegador (simulador `window.SIM`, panel sin foco): carga de los 79 archivos sin 404; música de menú,
  mapa, cinemática y nivel; 1-3 cambia a boss_1 al entrar en la arena; 2-2 con bosque_susurros + forest;
  salto, aterrizaje, pasos, cambio de mascota con voz, ataque, escudo, daño; meta → victory → refuge +
  unlock; reinicio (R) sin pistas duplicadas; ajustes (pausa, volumen, silencio, guardado) y botón del
  portal; el botón ♪ del menú no inicia el juego.
- **No verificado:** el desbloqueo del audio en un navegador con autoplay bloqueado (el panel de prueba
  ya lo tiene habilitado), la vuelta a la música del nivel tras vencer a un jefe completo y la calidad
  de mezcla de oído.

## Pendientes
- Escuchar y ajustar volúmenes relativos (`AUDIO_CUES.volume`) y elegir mejores sonidos donde el
  paquete no tiene uno específico (escudo, rayo, santuarios).
- Sonidos de superficie por zona (agua, piedra) cuando los niveles los tengan; hoy uno por nivel.
- Música `ending` y ambientes `rain`, `river`, `storm`, `night` disponibles, sin uso aún.
- Controles táctiles: los ajustes ya usan botones grandes; falta la interfaz táctil del juego.
