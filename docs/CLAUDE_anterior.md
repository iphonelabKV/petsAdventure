> **Documento histórico, NO vigente.** Las reglas actuales están en `/CLAUDE.md` (raíz). En particular, este archivo separa a Jumper Wire y Estanito en dos personajes: eso es incorrecto; es un único personaje (gato gris) y el roster tiene 7 mascotas.

# PETS ADVENTURE — El reino de las huellas

## 1. Instrucciones para Claude Code

Actuá como desarrollador senior de videojuegos 2D, diseñador de sistemas y responsable técnico del proyecto. El objetivo es construir un juego real, ejecutable y extensible, no solamente una maqueta. Este archivo es la fuente inicial de requisitos; las decisiones provisionales pueden modificarse con el propietario.

- Antes de editar, inspeccioná el repositorio, su estado Git, dependencias y scripts. Si está vacío, inicializá el proyecto en su raíz; si ya existe, preservá el trabajo previo.
- Explicá brevemente el plan y ejecutá las tareas de la fase autorizada. No te limites a devolver ejemplos de código en el chat.
- No avances a otra fase sin validación del usuario. No generes los 15 niveles de golpe.
- No sobrescribas archivos ajenos, no borres cambios del usuario y no publiques ni hagas push sin autorización.
- Usá JavaScript moderno con módulos ES, Phaser y Vite. Para un proyecto nuevo, elegí Phaser 3 con Arcade Physics y fijá versiones compatibles en package.json y el lockfile; no migres un proyecto existente sin justificarlo.
- Priorizá código legible, composición, configuración basada en datos y pruebas de comportamientos importantes. Evitá abstracciones prematuras.
- Ejecutá los comandos de verificación disponibles y reportá resultados reales. No afirmes que una prueba visual pasó si no se pudo ejecutar en un navegador.
- Mantené README.md, docs/GDD.md (diseño actualizado), docs/PROGRESS.md (estado, decisiones, pendientes) y este CLAUDE.md. No dupliques lógica ni requisitos contradictorios.
- Idioma de la interfaz y documentación de producto: español. Identificadores de código: inglés.

## 2. Visión del producto

**Nombre provisional:** Pets Adventure: El reino de las huellas.  
**Lema:** Pequeñas patas, grandes héroes.  
**Género:** plataformas 2D lateral, aventura, exploración y acertijos ligeros.  
**Estética:** pixel art moderno inspirado en 16 bits.  
**Plataforma inicial:** navegador de escritorio, teclado, un jugador.  
**Alcance final:** 5 mundos, 15 niveles (3 por mundo), 5 jefes incluidos en los terceros niveles, un refugio central, 8 mascotas iniciales y 45 huellas doradas.  
**Tono:** familiar, fantástico, humorístico y emotivo; sin violencia gráfica.  
**Duración orientativa:** 5–10 minutos por nivel, ajustable tras pruebas.

Pilares: movimiento agradable y preciso; protagonismo reconocible de las mascotas reales; cooperación mediante cambio de líder; exploración recompensada; progreso claro. No incorporar multijugador, monetización, cuentas, servidores ni generación procedural en el alcance inicial.

## 3. Historia

Pataria es un reino de animales protegido por una piedra ancestral, la Gran Huella. El Rey de las Sombras la roba y la divide en cinco fragmentos, corrompiendo los guardianes de cada territorio. Las mascotas forman la Orden de las Huellas y parten a recuperar los fragmentos. Al liberar un guardián se restaura parte del reino y del refugio. El último fragmento permite devolver la luz al castillo y reunir a todos en una celebración final.

Paloma, una border collie negra y blanca, puede tener una misión secundaria de hogar y familia cuando el usuario decida cómo incorporar a sus futuras crías. No se conoce su cantidad, nombres ni apariencia. No inventarlos como hechos ni incluirlos en el plantel inicial obligatorio.

## 4. Plantel de mascotas

Datos confirmados: tres chichas (Alma, Zulu y Lilo), cuatro michis (Jumper Wire, Esta;ito, Manchis y Poli) y Paloma (border collie negra y blanca). La grafía de «Esta;ito» queda pendiente de confirmación; usar `estanito` como identificador interno provisional. Confirmar también los nombres de presentación y detalles de cada mascota con el propietario antes del arte definitivo. No inventar colores, sexo, tamaño ni rasgos reales a partir de sus nombres.

Los roles y habilidades siguientes son propuestas de diseño, no descripciones de sus personalidades reales.

| ID | Nombre visible | Tipo | Rol propuesto | Habilidad principal |
|---|---|---|---|---|
| alma | Alma | Chicha | Exploradora | Impulso horizontal y detección de secretos |
| zulu | Zulu | Chicha | Rastreadora | Olfato que revela pistas y plataformas ocultas |
| lilo | Lilo | Chicha | Protectora | Embestida que rompe bloques débiles |
| jumper-wire | Jumper Wire | Michi | Acróbata | Doble salto |
| estanito | Esta;ito | Michi | Infiltrador | Deslizamiento por conductos bajos |
| manchis | Manchis | Michi | Guardiana | Ronroneo sanador con cargas limitadas |
| poli | Poli | Michi | Escaladora | Trepar superficies marcadas |
| paloma | Paloma | Border collie | Estratega | Llamado que activa mecanismos de cooperación señalizados |

Alma y Zulu tienen funciones diferenciadas: Alma detecta coleccionables cercanos y se desplaza rápidamente; Zulu revela elementos invisibles específicos de acertijos. Paloma no pierde capacidades por su maternidad real; su historia de familia es opcional y no condiciona el combate.

### 4.1 Equipo

- Las ocho mascotas se habilitan desde el inicio. El jugador selecciona un líder y hasta tres compañeros activos; las demás permanecen en el refugio. Este límite provisional reduce el caos visual y la complejidad de seguimiento.
- Se puede elegir cualquier mascota como líder. Cambiar entre los cuatro integrantes activos con teclas 1–4; editar el equipo en el refugio y, si el nivel lo exige, en puntos de reunión seguros.
- Solo el líder recibe controles directos, daño, recoge objetos y activa colisiones de juego. Los compañeros siguen visualmente su recorrido, no bloquean al líder y se reagrupan de forma segura si quedan atrás.
- Al cambiar de líder, conservar la posición, velocidad y estado válido del cuerpo controlado; no permitir cambio dentro de sólidos ni usarlo para atravesar obstáculos o reiniciar saltos/cooldowns.
- Vida compartida inicial de 3 corazones, para impedir que cambiar de mascota reinicie la vida. Los cooldowns y cargas son individuales y persisten al cambiar.
- Todas las rutas principales deben poder completarse con cualquier composición de equipo; los secretos pueden exigir habilidades específicas. Si una habilidad fuera obligatoria, proporcionar un punto seguro de cambio y señalar el requisito.

### 4.2 Parámetros iniciales de balance (ajustables)

Resolución lógica 480×270, tiles de 16 px, render pixelado sin suavizado, escalado FIT y centrado. Gravedad 900 px/s², velocidad base 110 px/s, salto base 300 px/s hacia arriba, coyote time 100 ms, buffer de salto 120 ms. Ajustar mediante playtesting y centralizar constantes. Implementar altura de salto variable al soltar el botón. No atar física al frame rate.

Habilidades propuestas: impulso de Alma 220 ms / cooldown 1,5 s; rastreo de Zulu 4 s / cooldown 8 s; embestida de Lilo 250 ms / cooldown 2 s; segundo salto de Jumper Wire una vez por aterrizaje; conductos de Esta;ito mediante postura y colisión reducida validada; Manchis cura un corazón con una carga por checkpoint (sin recarga por cambio de líder); Poli trepa únicamente superficies marcadas; Paloma activa receptores de cooperación cercanos / cooldown 3 s. Los valores no son definitivos.

## 5. Bucle de juego y controles

Refugio → selección de equipo → mapa → nivel → exploración y obstáculos → meta o jefe → resultados → guardar progreso → siguiente nivel/refugio.

| Entrada | Acción |
|---|---|
| A/D o flechas | Moverse |
| Espacio | Saltar |
| Q | Habilidad especial |
| E | Interactuar |
| 1–4 | Cambiar líder dentro del equipo |
| Esc | Pausa / continuar |

La habilidad contextual puede utilizar dirección de movimiento; mostrar tutoriales breves en el escenario. No exigir combinaciones simultáneas complejas. Prevenir scroll del navegador mientras el juego tiene foco. Pausar al perder foco y limpiar entradas al retomar.

Daño: perder un corazón, retroceso breve e invulnerabilidad temporal (1 s inicialmente). Caída fuera del mapa: perder un corazón y reaparecer en checkpoint; con cero corazones reiniciar desde el último checkpoint con vida completa. Monedas y huellas de intentos fallidos deben restaurarse a un snapshot coherente, evitando duplicaciones. Sin vidas limitadas ni game over punitivo. Enemigos derrotados se purifican o desaparecen en partículas, sin sangre.

## 6. Mundos y niveles

Cada nivel contiene inicio seguro, introducción de una mecánica, desarrollo, desafío final, meta, checkpoints razonables y tres huellas doradas con IDs únicos. Los jefes de 1-3 a 5-3 forman parte del nivel y no son niveles adicionales. Diseñar una ruta principal accesible y rutas secretas con habilidades opcionales.

| ID | Nivel | Mecánica / objetivo | Enemigos / clímax |
|---|---|---|---|
| 1-1 | El despertar | Tutorial de movimiento, salto, monedas y meta; jardines de la villa | Babosas de sombra |
| 1-2 | Los jardines perdidos | Cambio de líder, túneles, bloques rompibles y rutas alternativas | Abejas encantadas |
| 1-3 | El molino abandonado | Plataformas móviles y mecanismos del molino | Espantapájaros encantado |
| 2-1 | Sendero encantado | Hongos trampolín y plataformas revelables | Setas saltarinas |
| 2-2 | Entre las copas | Verticalidad, ramas y paredes escalables | Búhos de sombra |
| 2-3 | El árbol ancestral | Palancas, raíces y acertijos | Guardián de las raíces |
| 3-1 | Playa de los tesoros | Plataformas flotantes y rutas de marea | Cangrejos |
| 3-2 | El barco fantasma | Cubiertas, cuerdas y mecanismos temporizados | Fantasmas marineros |
| 3-3 | La cueva del capitán | Alternancia de mareas y zonas seguras | Capitán Pulpo |
| 4-1 | Camino congelado | Inercia en hielo, saltos de precisión | Bolas de nieve encantadas |
| 4-2 | Cavernas brillantes | Cristales, plataformas frágiles y secretos | Murciélagos de cristal |
| 4-3 | La cima eterna | Ráfagas de viento y plataformas | Golem de hielo |
| 5-1 | Las puertas oscuras | Combinación de obstáculos previos | Centinelas de sombra |
| 5-2 | El laberinto real | Interruptores, puertas y rutas alternativas | Espectros |
| 5-3 | La última huella | Recapitulación de mecánicas y desenlace | Rey de las Sombras |

Fragmentos por mundo: Esmeralda de la vida, Ámbar de la naturaleza, Zafiro del océano, Diamante del invierno y Corazón de Pataria. Cada jefe otorga exactamente un fragmento al vencerlo por primera vez.

### 6.1 Diseño de jefes

| Jefe | Patrón legible | Ventana de oportunidad |
|---|---|---|
| Espantapájaros | Saltos anunciados y semillas | Queda aturdido tras aterrizar |
| Guardián de raíces | Raíces que emergen con señales previas | Núcleo expuesto al retirar raíces |
| Capitán Pulpo | Tentáculos y mareas alternadas | Descansa tras la secuencia |
| Golem de hielo | Pisotones, cristales y suelo resbaladizo | Núcleo expuesto tras embestida |
| Rey de las Sombras | Tres fases que recuperan patrones anteriores | Gran Huella expuesta tras cada ciclo |

Usar máquina de estados simple: idle, telegraph, attack, recovery, defeated. Evitar daño inevitable. Los jefes deben poder derrotarse con acciones básicas; habilidades especiales dan ventajas, no son requisitos ocultos. Inicialmente usar salto sobre punto vulnerable o interacción contextual según jefe.

## 7. Progresión, economía y refugio

- Los niveles se desbloquean secuencialmente; el siguiente mundo requiere completar el jefe anterior. Se pueden repetir niveles ya completados.
- Tres huellas doradas por nivel, 45 en total. Guardar IDs encontrados; no sumar una misma huella dos veces.
- Monedas: moneda común para accesorios cosméticos. Contabilizar al completar nivel, con reglas claras para repetirlo. Premios/comida: recuperar vida en el nivel.
- Cofres: recompensas o secretos. Accesorios: pañuelos, capas, sombreros y collares, sin ventajas estadísticas obligatorias. Tienda y accesorios se posponen hasta que el juego base sea estable.
- Refugio de Pataria: zona segura para seleccionar equipo, consultar colección, recuperar vida y acceder al mapa. Evoluciona visualmente con cada fragmento recuperado.
- Guardado local versionado con LocalStorage, validación y valores por defecto si el dato está corrupto o falta. Guardar al completar un nivel, editar equipo o comprar/equipar cosméticos. Si no está disponible, permitir jugar e informar que no se guardará. Reiniciar partida requiere confirmación.

Esquema conceptual de guardado: schemaVersion, unlockedLevels, completedLevels, goldenPawIds, fragmentIds, coins, unlockedCosmetics, equippedCosmetics, partyIds, leaderId, settings. Las entidades en memoria no se serializan directamente.

## 8. Dirección artística y contrato de recursos

Arte pixelado, paletas cálidas y diferenciadas por mundo, fondos parallax discretos, siluetas legibles y animaciones con personalidad. No usar imágenes comerciales copiadas ni asumir licencias de assets externos. Usar placeholders propios hasta recibir las fotografías y spritesheets definitivos.

Propuesta de contrato inicial: PNG transparente, frames de 64×48 px, misma línea de suelo (y=43), origen del sprite cerca de los pies (ajustado por personaje), sin deformar la anatomía para rellenar la celda. Orientación base hacia la derecha y flip horizontal cuando corresponda. Los frames deben tener tamaños uniformes dentro de cada hoja. Ajustar hitboxes independientemente de la imagen. Si los spritesheets finales requieren otro tamaño, actualizar manifiestos por mascota, no la lógica de movimiento.

| Animación | Frames orientativos | FPS | Loop |
|---|---:|---:|---|
| idle | 4 | 5 | sí |
| walk | 6 | 10 | sí |
| run | 6 | 12 | sí |
| jump | 3 | 8 | no |
| fall | 2 | 6 | sí |
| ability | 6 | 12 | no |
| hurt | 2 | 8 | no |
| sleep | 4 | 4 | sí |
| victory | 6 | 8 | sí |

Un manifiesto por mascota describe archivo, frameWidth, frameHeight, clips, rangos de frames, frameRate, repeat, origen y hitbox. Puede haber una hoja por animación o una hoja consolidada con índices explícitos. No codificar índices globales de spritesheets en Player.js. Los archivos definitivos deben ser revisados antes de fijar posiciones o rangos. En desarrollo, si falta un recurso, usar placeholder y dejar aviso claro sin bloquear la partida.

Ruta propuesta: public/assets/characters/{petId}/. Ejemplo: alma/idle.png, alma/run.png. Retratos separados portrait.png. Preparar una escena de inspección de animaciones para validar alineación y consistencia cuando llegue el arte.

## 9. Pantallas y experiencia de usuario

Boot/preload con indicador de carga → menú (Nueva partida, Continuar, Configuración, Créditos) → selector de equipo → refugio → mapa → partida → resultados. Pausa superpuesta con continuar, reiniciar y volver al mapa, con confirmación cuando se pierde progreso. HUD: nombre/retrato del líder, corazones compartidos, monedas del intento, huellas del nivel, retratos de los cuatro miembros y disponibilidad de habilidades. Ajustes: volumen música/efectos, reducción de destellos y sacudida de cámara. No depender exclusivamente del color para comunicar peligros.

## 10. Arquitectura técnica orientativa

```text
src/
  main.js
  config/gameConfig.js
  config/tuning.js
  scenes/BootScene.js
  scenes/PreloadScene.js
  scenes/MenuScene.js
  scenes/CharacterSelectScene.js
  scenes/HubScene.js
  scenes/WorldMapScene.js
  scenes/GameScene.js
  scenes/HUDScene.js
  scenes/PauseScene.js
  scenes/ResultsScene.js
  entities/Player.js
  entities/Companion.js
  entities/Enemy.js
  entities/Boss.js
  systems/InputSystem.js
  systems/TeamSystem.js
  systems/AbilitySystem.js
  systems/HealthSystem.js
  systems/ProgressionSystem.js
  systems/SaveSystem.js
  data/pets.js
  data/levels.js
  data/worlds.js
  data/animations.js
public/assets/
  characters/ enemies/ bosses/ tilesets/ backgrounds/ maps/ audio/ ui/
docs/
  GDD.md
  PROGRESS.md
tests/
CLAUDE.md
README.md
package.json
```

Crear archivos cuando sean necesarios, no docenas de clases vacías. GameScene orquesta el nivel; Player maneja el cuerpo activo; TeamSystem administra miembros, cambio y seguimiento; AbilitySystem despacha habilidades por ID con cooldown; SaveSystem gestiona persistencia; los datos no dependen de escenas. HUD consume eventos/estado y no decide reglas de juego. Desregistrar eventos, temporizadores, input y colisiones al cerrar o reiniciar escenas. Usar pools si se justifica por rendimiento.

Mapas: prototipo con plataformas estáticas programáticas. Luego importar JSON de Tiled con capas visuales, colisiones, decoración y objetos. Convención de objetos: Spawn, Exit, Checkpoint, Coin, GoldenPaw, EnemySpawn, Breakable, AbilityGate, BossTrigger. IDs estables. Validar datos, spawn y salida; evitar una escena distinta por cada nivel.

## 11. Plan de implementación y aceptación

### Fase 1 — Prototipo jugable (única fase autorizada inicialmente)

1. Inspeccionar repositorio, configurar Phaser/Vite y scripts `dev`, `build`, `preview`; incluir pruebas cuando exista lógica comprobable.
2. Implementar menú básico y escenario de prueba con terreno, plataformas, zona de caída y meta. Usar gráficos generados por Phaser, no assets externos.
3. Crear Player con movimiento, salto, colisiones, cámara que sigue y límites de mundo; implementar buffer y coyote time.
4. Incorporar configuración de resolución y escalado pixelado. Reinicio por caída y regreso al menú al llegar a la meta. Documentar controles.
5. Registrar las ocho mascotas como datos configurables con IDs estables, sin implementar todavía selector, compañeros ni habilidades definitivas.
6. Crear documentación y registrar qué falta. Ejecutar build y pruebas disponibles.

Aceptación: `npm install` y `npm run dev` permiten abrir el juego; `npm run build` termina sin errores; menú inicia partida; movimiento y salto funcionan con teclado; personaje no atraviesa suelo/plataformas sólidas; cámara sigue sin mostrar fuera del mapa; caer reinicia de forma segura; meta permite volver al menú; reiniciar no duplica listeners; no hay dependencia de imágenes aún inexistentes. Si no hay navegador disponible, dejar checklist manual y distinguirlo de pruebas ejecutadas.

### Fase 2 — Equipo y habilidades

Selector de ocho mascotas, party de hasta cuatro, cambio de líder, compañeros con seguimiento por historial de posiciones y reagrupación segura; vida compartida; habilidades iterativas. Primero validar dos mascotas contrastantes y luego ampliar a ocho. Aceptación: ningún cambio permite resetear vida, saltos o cooldowns; cada habilidad tiene prueba específica; compañeros no atascan ni bloquean.

### Fase 3 — Corte vertical de Villa Patitas

Tres niveles, enemigos, daño, monedas, huellas, checkpoints y Espantapájaros; integrar Tiled si resulta adecuado. Aceptación: mundo completo de principio a fin, tres huellas por nivel, jefe legible, rutas principales completables y secretos opcionales.

### Fase 4 — Progresión y refugio

Mapa, guardado, selección de equipo persistente, resultados, refugio y fragmentos. Aceptación: recargar navegador conserva progreso; datos corruptos no impiden jugar; coleccionables y fragmentos no se duplican.

### Fase 5 — Expansión a los cinco mundos

Añadir mundos 2–5 de forma incremental, reutilizando sistemas y ajustando dificultad. Aceptación: 15 niveles accesibles según progreso, 5 jefes, 45 huellas únicas, final y repetición de niveles. Verificar combinaciones de equipo y evitar softlocks.

### Fase 6 — Arte, audio y pulido

Integrar spritesheets revisados de las mascotas reales, tilesets, retratos, música y efectos con licencia adecuada; accesorios, accesibilidad, pruebas, rendimiento y publicación únicamente con permiso. Objetivo orientativo: 60 FPS en un equipo de escritorio razonable, sin garantizarlo hasta medir.

## 12. Entregable al cerrar cada fase

Informar: resumen funcional, archivos cambiados, comandos para ejecutar, pruebas y resultados reales, decisiones técnicas, limitaciones y checklist manual. Actualizar docs/PROGRESS.md. Detenerse al cerrar la fase y pedir validación antes de avanzar.

## 13. Pendientes de confirmación del propietario

- Grafía exacta de Esta;ito y nombres de presentación (incluido Jumper Wire).
- Fotografías, aspecto, carácter y preferencias de cada mascota. Habilidades y roles todavía provisionales.
- Incorporación narrativa de las futuras crías de Paloma después de conocerlas.
- Aprobación del límite de cuatro integrantes activos, nombres del mundo, controles, balance, economía y dimensiones finales de spritesheets.
- No bloquear la fase 1 por estas decisiones: usar los valores provisionales documentados.

## 14. Orden de arranque

Leé este archivo, inspeccioná el repositorio, presentá un plan corto y ejecutá únicamente la fase 1. Generá un prototipo real con recursos provisionales. No esperes fotografías ni spritesheets para empezar. No avances a la fase 2 sin autorización.
