# Pets Adventure: El reino de las huellas — integración de audio

Implementar audio en TODO el juego desde el nivel 1-1, incluyendo niveles existentes, menú, refugio, cinemáticas y futuros niveles. No modificar mapas, mecánicas, físicas ni recursos visuales salvo lo estrictamente necesario para conectar eventos. Proyecto Phaser 3, JavaScript ES modules, Vite. Inspeccionar el código real antes de editar.

1. Copiar `public/assets/audio/` al directorio equivalente del proyecto (sin borrar archivos existentes). Usar `audio-manifest.json` como catálogo; las rutas son relativas a la base pública de Vite. Respetar BASE_URL si hay despliegue en subruta. Precargar con `this.load.audio(key, url)` solo una vez por clave; manejar errores de carga sin bloquear el juego.
2. Crear `src/systems/AudioManager.js` (o adaptar el sistema existente), compartido entre escenas. Métodos sugeridos: playMusic(key), playAmbience(key), playSfx(key), setVolume(category,value), mute(), stopSceneAudio(). Usar Phaser Sound Manager y distinguir música, ambiente, efectos e interfaz; no duplicar loops al cambiar escena. Fundidos de 300–700 ms cuando proceda; limpiar instancias y listeners. Volúmenes iniciales master 0.8, music 0.4, ambience 0.25, effects 0.65, ui 0.55; persistir en localStorage con fallback seguro. Desbloquear audio tras el primer clic/toque/tecla válido, no depender del autoplay. Pausar/resumir según la lógica de pausa y visibilidad, evitar duplicados al reiniciar.
3. Asignación propuesta por mundo (adaptar a escenas reales):

| Nivel | Música | Ambiente | Eventos particulares |
|---|---|---|---|
| 1-1 | villa_patitas | village | tutorial, salto, pasos, huella, checkpoint |
| 1-2 | villa_patitas | forest | cambio líder, túnel |
| 1-3 | villa_patitas → boss_1 | mill | plataformas móviles, jefe del molino |
| 2-1 | bosque_susurros | forest | hongos, rebotes |
| 2-2 | bosque_susurros | forest | verticalidad, acertijos |
| 2-3 | bosque_susurros → boss_2 | forest | jefe |
| 3-1 | costa_mareas | waves | agua, salpicaduras |
| 3-2 | costa_mareas | waves | mareas, acertijos |
| 3-3 | costa_mareas → boss_3 | waves | jefe |
| 4-1 | montanas_cristal | wind | hielo, viento |
| 4-2 | montanas_cristal | crystal | cristales, hielo |
| 4-3 | montanas_cristal → boss_4 | wind | jefe |
| 5-1 | reino_sombras | shadows | obstáculos anteriores |
| 5-2 | reino_sombras | cave | laberinto |
| 5-3 | reino_sombras → boss_5 | shadows | jefe final |

Menú: menu; refugio: refuge; escenas narrativas: cinematic_intro, cinematic_sad o cinematic_hope según contexto; final: ending. Jefes: cambiar música al activarse el BossTrigger real, no al inicio del nivel; victoria/derrota con jingle y transición. No inventar eventos ausentes ni crear niveles aún no desarrollados: dejar configuración para ellos.

4. Conectar efectos a eventos existentes: salto solo si se ejecuta, aterrizaje al pasar de aire a suelo, pasos solo si se desplaza en suelo con intervalo y superficie (fallback grass), daño solo si se aplica, huellas/checkpoint una vez por recogida/activación, habilidades según mascota real, ataques, golpes y derrotas, puertas, palancas, puzzles, agua, hielo, viento. No reproducir por frame. No asociar maullidos/ladridos a mascotas cuya especie no se haya verificado. Usar efectos UI en botones y selección; evitar disparos dobles. Los sonidos de mascotas de este paquete son sintéticos provisionales.
5. Agregar ajustes de audio accesibles en menú/pausa: volumen general, música, ambiente, efectos, interfaz y silencio; respetar visual existente y futuros controles táctiles.
6. Validar todos los niveles existentes, transiciones, pausa, reinicio, muerte, victoria, cambio de líder, desbloqueo del navegador y persistencia. Ejecutar scripts de test/build disponibles y verificar consola y archivos 404. Probar escucha manual y niveles de volumen; no afirmar pruebas que no se ejecutaron. Entregar resumen de archivos modificados, tabla nivel/evento/audio y pendientes. No implementar APK en esta tarea.
7. Mantener un registro de audio por nivel en la configuración/data del proyecto. Para cada nivel futuro, exigir música, ambiente, acciones, jefe si corresponde y pruebas antes de darlo por terminado.
