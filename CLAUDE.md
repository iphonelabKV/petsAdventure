# CLAUDE.md
# Salchilandia

## 1. Identidad del proyecto

Este proyecto es un videojuego 2D de plataformas desarrollado con **Phaser + JavaScript**, con estética **pixel art**, ambientado en un **reino fantástico**.

El juego se llama:

**Salchilandia**

(Nombre anterior: "Pets Adventure: El Reino de las Huellas". El reino dentro de la historia sigue siendo Pataria.)

El tono general del juego debe ser:
- tierno
- aventurero
- fantástico
- familiar
- con personalidad propia

No queremos un clon genérico de un platformer clásico. Queremos un juego con identidad propia, protagonizado por nuestras mascotas reales convertidas en héroes de un reino.

---

## 2. Concepto general

El juego transcurre en **Pataria**, un reino mágico protegido por una reliquia ancestral llamada **La Gran Huella**.

Una fuerza oscura rompe el equilibrio del reino al fragmentar esa reliquia en cinco partes y esparcirlas por distintas regiones. A partir de ese momento:
- los caminos se vuelven peligrosos,
- criaturas del reino se corrompen,
- aparecen obstáculos mágicos,
- y la capital cae en sombras.

Un equipo de mascotas emprende la aventura para restaurar el reino.

---

## 3. Género y estructura

### Género
- Platformer 2D lateral
- Exploración
- Acción ligera
- Resolución de obstáculos con habilidades de personajes

### Estructura del juego
- 1 jugador
- sistema de equipo
- un personaje activo a la vez
- cambio de personaje durante el nivel
- progresión por mundos y niveles
- coleccionables
- jefes de mundo
- secretos y zonas opcionales

---

## 4. Personajes principales (CORREGIDOS)

### IMPORTANTE
El roster jugable principal actual tiene **7 personajes**.

## 4.1 Perros

### Alma
- Es una **salchicha marrón clara**.
- Rol jugable sugerido: **exploradora ágil**.
- Personalidad jugable: curiosa, rápida, liviana.
- Posibles habilidades:
  - impulso corto horizontal
  - meterse en túneles pequeños
  - detectar secretos o tesoros cercanos

### Zulu
- Es una **salchicha gris**.
- Rol jugable sugerido: **rastreadora**.
- Personalidad jugable: observadora, orientada a descubrir caminos.
- Posibles habilidades:
  - revelar plataformas ocultas
  - detectar pistas
  - activar rastros o caminos secretos

### Lilo
- Es una **salchicha marrón oscura**.
- Rol jugable sugerido: **protectora / fuerte**.
- Personalidad jugable: sólida, valiente.
- Posibles habilidades:
  - embestida
  - romper paredes débiles
  - mover objetos pesados

### Paloma
- Es una **border collie negra y blanca**.
- Está embarazada / por tener crías.
- Rol jugable sugerido: **estratega / coordinadora**.
- Personalidad jugable: inteligente, precisa, líder táctica.
- Posibles habilidades:
  - activar mecanismos complejos
  - dar una mejora temporal al equipo
  - coordinar plataformas o elementos móviles

Nota narrativa:
Paloma y sus futuras crías pueden abrir una línea secundaria de historia en el refugio/hub.

---

## 4.2 Gatos

### Jumper Wire Estanito
- Es **un solo personaje**.
- Es el **gato gris**.
- Su nombre completo jugable debe figurar como:
  **Jumper Wire Estanito**
- Rol jugable sugerido: **acróbata / especialista en movilidad**.
- Posibles habilidades:
  - doble salto
  - salto más alto
  - movilidad aérea
  - acceso a plataformas difíciles

### Manchis
- Es un **personaje felino** de **soporte / guardiana**.
- Ya existe referencia visual previa en fotos del proyecto.
- Rol jugable sugerido: **guardiana / soporte**.
- Personalidad jugable: protectora, especial.
- Posibles habilidades:
  - ronroneo sanador
  - curación parcial del personaje activo
  - activación de mecanismos mágicos suaves
  - aura de recuperación

### Poli
- Es una **gata**.
- Tiene personalidad **agridulce / agria**.
- Rol jugable sugerido: **personaje de precisión y actitud**.
- Debe sentirse algo arisca, especial, con carácter fuerte.
- Posibles habilidades:
  - trepar paredes
  - atacar o activar con un zarpazo preciso
  - atravesar zonas estrechas con agilidad
- Su expresión visual debe reflejar su carácter:
  - seria
  - algo fastidiada
  - elegante pero distante

---

## 5. Reglas de diseño de personajes

Cada mascota debe sentirse única en:
- silueta
- color principal
- animación
- personalidad
- utilidad jugable

### Requisitos de identidad visual
- Alma: salchicha marrón clara
- Zulu: salchicha gris
- Lilo: salchicha marrón oscura
- Paloma: border collie negra y blanca
- Jumper Wire Estanito: gato gris
- Manchis: felina de soporte/guardiana; usar referencia visual real cuando se carguen sus fotos
- Poli: gata; personalidad agria visible en expresión y animaciones

Jumper Wire Estanito es **un único personaje** (gato gris). Nunca separarlo en dos personajes.

### Requisito importante
No inventar diseños finales cerrados que contradigan las fotos reales futuras.  
Mientras no existan los sprites definitivos:
- usar placeholders,
- pero dejar la arquitectura preparada para integrar spritesheets reales luego.

---

## 6. Sistema de equipo

El juego debe estar diseñado alrededor de un **team system**.

### Funcionamiento base
- el jugador controla un personaje activo
- los demás personajes disponibles lo acompañan o quedan asignados al equipo
- se puede cambiar de personaje durante el nivel
- cada personaje resuelve distintos obstáculos
- algunos secretos requieren volver con otro personaje

### Objetivo de diseño
Que el juego incentive:
- exploración
- combinación de habilidades
- rejugabilidad
- identidad de cada mascota

### Restricción recomendada para implementación inicial
Para simplificar el prototipo, el juego puede manejar:
- 1 personaje activo
- hasta 3 compañeros equipados
- el resto queda disponible en el hub

Esta limitación es técnica y de alcance inicial. Puede ampliarse más adelante si el proyecto lo soporta.

---

## 7. Estructura del mundo

Dimensión del juego: **medium**

Eso significa:
- **5 mundos**
- **3 niveles por mundo**
- **1 jefe por mundo**
- total: **15 niveles principales**

### Mundos propuestos

#### Mundo 1 — Villa Patitas
- tutorial
- hogar inicial
- jardines
- molinos
- senderos
- primeros enemigos y secretos

#### Mundo 2 — Bosque de los Susurros
- bosque mágico
- plataformas vegetales
- hongos saltarines
- raíces, lianas y secretos

#### Mundo 3 — Costa de las Mareas
- playa
- muelles
- barcos
- cuevas húmedas
- mecanismos ligados al agua

#### Mundo 4 — Montañas de Cristal
- hielo
- nieve
- viento
- cristales
- superficies resbaladizas
- desafíos de precisión

#### Mundo 5 — Reino de las Sombras
- castillo oscuro
- trampas
- acertijos
- combinación de habilidades
- jefe final

---

## 8. Diseño de niveles

Cada nivel debe incluir:
- plataformas
- enemigos simples
- al menos 1 uso intencional de habilidad de personaje
- coleccionables
- rutas opcionales
- checkpoint si el tamaño del nivel lo justifica

### Coleccionables sugeridos
- monedas
- corazones
- huellas doradas
- fragmentos de historia
- cofres secretos

### Rejugar niveles
El diseño debe permitir volver con otro personaje para:
- desbloquear zonas antes inaccesibles
- recolectar secretos
- conseguir 100% del nivel

---

## 9. Jefes

Cada mundo termina con un jefe.

Los jefes deben ser:
- legibles
- memorables
- no excesivamente complejos al inicio del proyecto
- vulnerables a mecánicas del platformer
- temáticamente conectados al mundo

Sugerencias:
- Mundo 1: Espantapájaros encantado
- Mundo 2: Guardián de las raíces
- Mundo 3: Capitán Pulpo
- Mundo 4: Golem de hielo
- Mundo 5: Rey de las Sombras

---

## 10. Hub central

Debe existir un hub / refugio entre niveles.

Nombre sugerido:
**Refugio de Pataria**

Funciones:
- seleccionar personajes
- organizar equipo
- ver coleccionables
- acceder al mapa del reino
- mostrar progreso
- tienda o accesorios a futuro
- espacio narrativo para Paloma y sus futuras crías

Este hub debe evolucionar visualmente a medida que se recuperan los fragmentos de la Gran Huella.

---

## 11. Mecánicas principales

### Núcleo
- movimiento horizontal
- salto
- gravedad y colisiones
- plataformas estáticas y móviles
- cambio de personaje
- habilidades especiales
- daño y vida
- checkpoints
- completar nivel

### Habilidades por personaje
Deben implementarse de forma modular y desacoplada, para permitir:
- agregar mascotas nuevas
- ajustar balance
- reutilizar lógica
- habilitar o deshabilitar personajes según el nivel

---

## 12. Estilo visual

### Dirección artística
- pixel art
- legible
- expresivo
- adorable
- fondos con profundidad
- colores diferenciados por mundo

### Referencia estética
- estilo 16-bit moderno
- sprites con personalidad
- animaciones claras
- fondos ricos pero no recargados

### Animaciones esperadas por personaje
Preparar la arquitectura para estas animaciones:
- idle
- walk
- run
- jump
- fall
- special ability
- hurt
- sleep
- victory

No es necesario tener arte final en la Fase 1.  
Sí es necesario que la estructura del código soporte esto más adelante.

---

## 13. Tecnología y arquitectura

### Stack
- Phaser
- JavaScript
- Vite
- Arcade Physics
- LocalStorage para guardado
- Tiled para mapas (preparar integración)
- Aseprite o similar para futuros spritesheets

### Arquitectura esperada
Organizar el proyecto con separación de responsabilidades.

Estructura sugerida:

src/
  main.js
  config/
  scenes/
  entities/
  systems/
  data/
  ui/
  utils/

### Escenas sugeridas
- BootScene
- PreloadScene
- MenuScene
- CharacterSelectScene
- HubScene
- WorldMapScene
- GameScene
- HUDScene
- PauseScene
- VictoryScene

### Entidades sugeridas
- Pet
- Companion
- Enemy
- Boss
- Collectible

### Sistemas sugeridos
- TeamSystem
- MovementSystem
- AbilitySystem
- HealthSystem
- InventorySystem
- SaveSystem
- LevelStateSystem

---

## 14. Reglas de implementación para Claude Code

Claude Code debe:
- trabajar sobre archivos reales del proyecto
- mantener una arquitectura modular
- evitar archivos gigantes con demasiadas responsabilidades
- documentar decisiones
- usar nombres descriptivos
- preparar el proyecto para escalar
- no intentar construir todo el juego en una sola iteración
- avanzar por fases

### Muy importante
No generar una solución monolítica ni improvisada.  
Primero construir un prototipo estable, luego ampliar.

---

## 15. Fases de desarrollo

### Fase 1 — Base jugable
Implementar:
- creación del proyecto con Vite + Phaser
- estructura de carpetas
- configuración base
- BootScene
- PreloadScene
- MenuScene
- Test/GameScene
- un personaje placeholder
- movimiento
- salto
- cámara
- colisiones con plataformas
- HUD mínimo

### Fase 2 — Sistema de personaje activo
Implementar:
- datos configurables de personajes
- selección de personaje
- stats base
- cambio de personaje activo
- placeholders visuales distintos para los 7 personajes

### Fase 3 — Sistema de habilidades
Implementar:
- habilidades modulares
- cooldowns si hace falta
- obstáculos específicos por habilidad
- integración en niveles de prueba

### Fase 4 — Equipo y compañeros
Implementar:
- lógica de team system
- seguimiento básico de compañeros
- swap de personaje
- comportamiento mínimo de companions

### Fase 5 — Primer mundo completo
Implementar:
- World 1
- 3 niveles
- enemigos básicos
- coleccionables
- primer jefe
- transición de nivel
- victoria básica

### Fase 6 — Mapa, hub y guardado
Implementar:
- Refugio de Pataria
- WorldMapScene
- SaveSystem
- progreso local
- desbloqueo de niveles

### Fase 7 — Expansión al juego medium
Implementar:
- 5 mundos
- 15 niveles
- 5 jefes
- balance
- pulido
- secretos

---

## 16. Criterios de aceptación iniciales

La primera entrega es válida si:
- el proyecto corre en local
- hay una escena jugable
- el personaje puede moverse y saltar
- existen colisiones funcionales
- la cámara sigue al personaje
- la estructura del proyecto es clara
- la base técnica permite escalar

---

## 17. Instrucción especial sobre arte futuro

En el futuro se integrarán **spritesheets personalizados basados en fotos reales** de las mascotas.

Por lo tanto:
- no asumir diseños definitivos irreversibles
- separar la lógica del personaje de su representación visual
- usar placeholders intercambiables
- documentar dónde conectar los sprites reales luego

Cuando estén disponibles las fotos, se crearán spritesheets por personaje.

---

## 18. Instrucción operativa para comenzar

Cuando leas este archivo, hacé lo siguiente:

1. Inspeccioná el repositorio.
2. Verificá el estado actual del proyecto.
3. Proponé un plan corto de implementación para la Fase 1.
4. Implementá la Fase 1 en archivos reales.
5. Explicá qué creaste.
6. Indicá cómo correr el proyecto.
7. No avances automáticamente a todas las fases siguientes sin validación.

---

## 19. Estado del proyecto

- **Fase 1 — Base jugable: completa** (ver `docs/FASE1.md` y `README.md`).
- **Fase 2 — Sistema de personaje activo: completa** (ver `docs/FASE2.md`).
- **Fase 3 — Sistema de habilidades: completa** (ver `docs/FASE3.md`).
- **Actualización gráfica 01 — Villa Patitas: integrada** (ver `docs/ACTUALIZACION_GRAFICA_01.md`).
- **Mundo 1 · Nivel 2 — Los jardines perdidos: integrado** (ver `docs/ACTUALIZACION_02_JARDINES.md`):
  misiones, minijefe Flor Devoradora, mapa del reino, resultados, guardado v2.
- **Arquitectura consolidada** (ver `docs/ARCHITECTURE.md`).
- **Mundo 1 · Nivel 3 — El molino abandonado: integrado** (ver `docs/ACTUALIZACION_03_MOLINO.md`):
  escenas narrativas, armas, cambio de roles Alma/Lilo, 6 enemigos, jefe Espantapájaros,
  Esmeralda de la Vida. **Mundo 1 completo.**
- **Mundo 2 · Nivel 4 — Sendero Encantado: integrado** (ver `docs/ACTUALIZACION_04_SENDERO.md`):
  tema `forest`, 6 enemigos, minijefe Guardián Ciervo Místico, 3 runas, rayo eléctrico de Jumper (K).
- Diseño de juego vigente: `docs/GDD.md`.
- **Mundo 2 · Nivel 5 — Sendero Encantado II: integrado** (ver `docs/ACTUALIZACION_05_SENDERO_LUNAR.md`):
  escudo/planeo de Paloma, santuarios de viento, cristales conductores, minijefe Liria.
- **Sistema de audio: integrado** (ver `docs/ACTUALIZACION_06_AUDIO.md`): `AudioManager` único,
  música por mundo y jefe, ambientes, efectos por evento, cinemáticas, ajustes (tecla O) y silencio
  guardados, botón del portal. Los niveles 1–5 tienen sonido.
- **Mundo 2 · Nivel 6 — El Árbol Ancestral: integrado** (ver `docs/ACTUALIZACION_07_ARBOL.md`):
  tema `ancientTree`, 6 enemigos, jefe Guardián de las Raíces (3 fases), 3 núcleos, Fragmento del
  Equilibrio. **Mundo 2 completo**; el Mundo 3 queda desbloqueado como "próximamente".
- **Actualización 08 — Arquitectura, rendimiento, móvil y portal: integrada** (ver
  `docs/ACTUALIZACION_08_ARQUITECTURA_MOVIL.md`): juego independiente (`/juego/`, `dist-app/`),
  controles táctiles y pausa por motivos (`src/platform/`), carga diferida por nivel (arranque
  25,1 → 11,2 MB), PNG sin pérdida, portal sincronizado con `src/data`, preparación Android
  (`docs/ANDROID.md`, sin APK). Astro descartado: se mantienen Phaser + Vite.
- **Mundo 3 · Nivel 7 — El naufragio de las almas: integrado, sin publicar** (ver
  `docs/ACTUALIZACION_09_NAUFRAGIO.md`): tema `coast`, mareas dinámicas (`TideSystem`), 3 sellos +
  Prisma Marino, 6 enemigos, minijefe Krakor (2 fases), gancho/flecha/marca de Zulu (K),
  compañero autónomo V1 opcional (C/A).
- **Mundo 3 · Nivel 8 — Arrecifes Profundos: integrado, sin publicar** (ver
  `docs/ACTUALIZACION_10_ARRECIFES.md`): tema `reef`, agua y corrientes (`SeaSystem`), 3 válvulas,
  4 sellos oceánicos, archivo, 6 enemigos, minijefe Abyssara (2 fases), Llave del Faro, combo y
  esquiva de Lilo (K), compañero V2 (modos con V, apoyo). Controles táctiles sólo en teléfonos.
- **Mundo 3 · Nivel 9 — El Faro del Equilibrio: integrado, sin publicar** (ver
  `docs/ACTUALIZACION_11_FARO.md`): tema `lighthouse`, tormenta (`StormSystem`), espejos, 3 núcleos
  y linterna, 6 enemigos (veneno del pez león), jefe Leviathor (4 fases, arena que se
  transforma), aura guardiana de Manchis (K), Fragmento de las Mareas. **Mundo 3 completo**; el
  Mundo 4 queda "próximamente".
- **Mundo 4 · Nivel 10 — La Ascensión de los Titanes: jugable, sin publicar, en prueba del
  usuario** (ver `docs/NIVEL10_PENDIENTE.md`): tema `crystal`, `GlacierSystem` (hielo, piso
  frágil, cristales, placas y bloques pesados), vagoneta, 6 enemigos, jefe Caniche Cristalino
  Arcano (3 fases, copias de dos colores), martillo sísmico de Alma (K), Sello del Titán.
- Próximo paso: Nivel 11, sólo tras validación del usuario. **No iniciar el nivel 11 sin
  autorización.** Desde el Mundo 4, los jefes principales se basan en personas y animales reales
  (fotos por llegar): no inventarlos.

### Decisiones vigentes
- Vida **compartida** del equipo (3 corazones): cambiar de mascota no la reinicia.
- El cambio conserva posición, velocidad y estado de salto; se bloquea si la mascota nueva no
  entra en el espacio disponible; cooldown de 350 ms.
- Teclas de cambio: 1–7 y TAB. Q: habilidad. E: usar. J: atacar con el arma. K: ataque
  secundario (hoy sólo el rayo eléctrico de Jumper, desbloqueado al completar el nivel 4). H en el mapa: historia.
  O: ajustes de sonido (nivel, mapa y menú).
- **Roles intercambiados (actualización 03):** Alma = fuerza (Embestida + martillo); Lilo =
  exploradora ágil (Impulso + dagas). Sin cambiar ids, arte ni partidas.
- Habilidades: Alma Embestida · Zulu Rastreo · Lilo Impulso · Paloma Llamado/Escudo de viento
  (Q contextual: receptor cerca → Llamado; si no, escudo 1,2 s que bloquea de frente y refleja uno;
  cooldown propio 5 s) + Planeo pasivo (mantener salto al caer, 1,3 s por salto) ·
  Jumper Wire Estanito Doble salto (pasiva) · Manchis Ronroneo (2 usos) · Poli Trepar (pasiva).
  Cooldowns y usos son por mascota y no se reinician al cambiar.
- Armas (`data/weapons.js`): Alma martillo · Zulu ballesta · Lilo dagas · Paloma escudo ·
  Jumper espada · Manchis orbes · Poli garras. Cada golpe daña una vez por objetivo.
- **Jumper Wire Estanito es el más fuerte** (espada ≈ +25 % DPS sobre la siguiente, mejor salto).
  Evolución eléctrica prevista en datos (`implemented: false`); su primer poder, `thunderBolt`
  (`SECONDARY_WEAPONS`), ya funciona tras completar `world2-level1`.
- Jefes nuevos reutilizan `ScarecrowBoss` vía `BOSS_CLASSES` + datos (`art`, `summonType`, `projectile`,
  `defeatFx`, `fx.warning`/`fx.shockwave`). Las plataformas de un arena dejan libre el alto del jefe.
- Palancas con `group` abren sus `gates` cuando todas están activas. Un tema puede traer su fondo
  propio (`background.base`). Escenas por nivel: `cutscenes.intro` / `beforeBoss` / `after`.
- Variantes de enemigo por comportamiento: `enemies[].pattern` elige otro patrón de la misma especie.
- Palancas con `art` (santuario, cristal) y `missionTarget`; `conductor: true` → también las activa
  el rayo de Jumper (`energizes`). Efectos animados: `FX_ANIMATIONS` (`fx-<id>`).
- Ninguna ruta principal exige una mascota ni un arma concreta.
- Compañero autónomo (Mundo 3+): opcional, V1 en `CompanionSystem` (seguir, atacar, recuperarse;
  vida propia de 3, no toca la vida compartida; pelea a distancia de borde a borde, esquiva avisos;
  sin vida vuelve en el próximo checkpoint o a los 30 s). Elegido en `save.settings.companionId` (por defecto
  Zulu; C en el nivel lo cambia o apaga, A en el mapa). Si el jugador cambia a esa mascota, los
  roles se intercambian. Curar/defender/habilidades: pendientes.
- Zulu (desde completar `world2-level3`): K = gancho si hay ancla al frente (≤ 6 tiles, cooldown
  1,5 s), si no flecha rastreadora (tira de poleas, marca: +15 % de daño 4 s). Jumper sigue siendo
  el más fuerte.
- Mareas (`level.tide`): el agua frena (×0,7); marea alta + 1,2 s de contacto (o 2,5 s sumergida en
  bajamar) → −1 corazón y vuelta a lo seco. Las arenas de jefe no tienen marea.
- Guardado v3 (`cutscenesSeen`, `worldsCompleted`). Un mundo se completa con sus 3 niveles.
- Mar (`level.sea`): agua = gravedad ×0,55 y caída lenta, sin nado; corrientes de 70 px/s (tope 95)
  con aviso de 1 s y refugios entre ellas. Las arenas de jefe no tienen mar.
- Lilo (desde completar `world3-level1`): combo de dagas ×1/×1,15/×1,35 (ventana 400 ms, se corta
  con daño o cambio); K = esquiva (180 ms invulnerable, 1,6 s de enfriamiento); esquiva perfecta →
  contraataque ×1,5 en 0,7 s. Jumper sigue siendo el más fuerte.
- Compañero V2: modo en `save.settings.companionMode` (ofensivo por defecto = V1). La Llave del Faro
  no es un fragmento: el tercero es del nivel 9.
- Controles táctiles: sólo si `detectPhone()` (teléfono con tacto); en computadoras nunca.
- Manchis (desde completar `world3-level2`): K = aura guardiana (compañero caído → curar +1 y
  purificar → barrera de 1 golpe); enfriamientos 18/22/60 s, 3 curaciones por intento, nunca
  revive a la mascota principal. Fragmentos: Esmeralda de la Vida, Fragmento del Equilibrio,
  Fragmento de las Mareas (`tideFragment`).
- Los túneles de 1 tile son sólo para salchichas (Alma, Zulu, Lilo).
- `docs/CLAUDE_anterior.md` es histórico y no vigente.
- La lógica de reglas (vida, equipo, datos) es JavaScript puro y tiene pruebas en `tests/` (`npm test`).

---

## 20. Reglas permanentes de desarrollo

Detalle y ejemplos en `docs/ARCHITECTURE.md`. Estas reglas valen para todo cambio futuro.

### Capas
`core · scenes · entities · components · systems · abilities · ai · data · factories · ui · utils`
+ `platform` (dispositivo: táctil, pausa, pantalla completa, orientación)
(+ `dev` sólo para desarrollo). Las dependencias van de escenas hacia sistemas, factories y
entidades, nunca al revés. `data/` no importa Phaser.

### Entradas y compilaciones
- Una sola fuente del juego: `src/main.js` (`createGame`). El portal (`/jugar/`), `/juego/` y la
  app (`npm run build:app` → `dist-app/`) la reutilizan; nunca copiar el juego.
- Controles táctiles: sólo envían teclas virtuales (`platform/keys.js`). Una acción nueva del
  teclado necesita su botón o su entrada de pausa en `platform/touchModel.js`; no duplicar la lógica.
- Pausar siempre con `gamePause(game).add/remove('<motivo>')`, nunca `scene.pause` ad hoc desde
  fuera del juego.

### Carga de recursos
- El arte de un nivel va en `public/assets/world<N>/level<M>/` y se declara en `artAssets.js`:
  `data/art/assetGroups.js` lo asigna al nivel M sin registrarlo en otro lado. No cargar arte de
  nivel desde `PreloadScene`.
- Ilustraciones grandes de escenas: sólo en `CutsceneScene` (se liberan al cerrarse).
- PNG nuevos: `npm run art:optimize` (sin pérdida). Nunca cuantizar color sin aprobación.

### Contenido por datos, no por código
- **Un nivel = un archivo de datos** en `src/data/levels/` + su decoración en `levels/decor/`.
  Se registra en `levels/index.js` y `progression/worlds.js`. Todos los niveles corren en la misma
  `GameScene` + `LevelSession`: nunca crear una escena por nivel.
- Enemigos, jefes, misiones, mundos, dificultad, objetos, personajes, habilidades y arte se
  configuran en `src/data/`. Si un comportamiento no existe, se agrega **una vez** al sistema,
  a `ai/behaviors.js` o a `abilities/`, y se elige por nombre desde los datos.
- Dificultad: sólo con perfiles (`LEVEL_DIFFICULTY`) y escala por mundo (`WORLD_SCALING`),
  combinados con `resolveDifficulty()`. No poner números de dificultad en entidades.

### Sin duplicar
No duplicar movimiento, física, combate, animaciones, misiones, recompensas ni progresión
entre niveles o entidades.
- Recompensas: siempre `{ coins, xp, items }` vía `RewardSystem`.
- Objetos: catálogo `data/items`, guardados con `InventorySystem`.

### Arte y animaciones centralizados
- Texturas, atlas, spritesheets y temas de nivel se declaran en `data/art/artAssets.js` (mascotas: `data/art/petArt.js`).
- Las animaciones se crean sólo en `core/AnimationRegistry.js`. Las entidades piden claves.
- Siempre debe existir un placeholder de respaldo.

### Patrones
| Patrón | Uso |
|---|---|
| Event Bus (`core/EventBus.js` + `EVENTS`) | comunicación entre sistemas y HUD |
| Factory (`factories/`) | creación de entidades |
| Strategy (`abilities/`) | habilidades |
| State Machine (`ai/StateMachine.js`) | IA de jefes y enemigos complejos |
| Object Pool (`utils/ObjectPool.js`, `ProjectileFactory`) | proyectiles, partículas y efectos repetidos |
| Composición | antes que herencia profunda: `Enemy` → `XBoss` es el único nivel permitido |

### Sonido (obligatorio en todo nivel nuevo)
Un nivel no está terminado sin su audio. Detalle en `docs/ACTUALIZACION_06_AUDIO.md`.
- Declarar su entrada en `LEVEL_AUDIO` (`src/data/audio/index.js`): `music`, `ambience`, `steps` y
  `boss` si tiene jefe o minijefe. Sus cinemáticas nuevas, en `CUTSCENE_MUSIC` si no son de entrada.
- Todo sonido pasa por el `AudioManager` (uno por juego). Los sistemas piden efectos con
  `audioCue('<cue>')` (`core/audioCue.js`); nunca `scene.sound.play` directo, nunca por cuadro.
- Mecánica, enemigo, obstáculo o interacción nueva → su cue en `AUDIO_CUES` (con `throttleMs`/`max`)
  emitido donde el hecho ocurre. Archivos nuevos en `public/assets/audio/<categoría>/` y en el catálogo.
- Voces de mascotas sólo según la especie verificada en `data/characters.js`.
- Probar el audio del nivel (música, jefe, efectos, reinicio sin duplicados) y mantener
  `tests/audio.test.js` en verde.

### Pruebas y guardado
- La lógica de reglas se escribe como JavaScript puro con pruebas en `tests/`.
- Correr `npm test` y `npm run build` después de cada cambio importante.
- Verificar en el navegador con `window.SIM` (`src/dev/simulator.js`) los cambios jugables.
- Guardado: si cambia la forma de la partida, subir `SAVE_VERSION` y agregar una migración no
  destructiva en `SaveSystem` con su prueba. No renombrar ids guardados (niveles, mascotas, objetos).

### Presentación
- Objetivo Full HD (1920×1080, mundo lógico 640×360, zoom 3), escalado `FIT`.
- Interfaz medieval con las piezas de `ui/medievalUi.js` (`panel`, `textButton`, …): no dibujar
  paneles o botones ad hoc.

### Portal
- El estado del proyecto, los mundos disponibles, niveles, enemigos y jefes **salen de `src/data`**
  (`portal/data/gameData.js`); no escribir "Mundo N jugable" a mano. `tests/portal.test.js` lo vigila.
- Imágenes del portal: sólo arte del juego o capturas reales (`npm run portal:assets`), nunca
  fotos de las mascotas ni imágenes genéricas.

### Protocolo de nivel nuevo (todo nivel debe cumplirlo)
1. Diseño y ambientación: datos en `src/data/levels/` + decoración + tema de arte.
2. Mecánicas, enemigos y obstáculos por datos (comportamientos nuevos una sola vez en su sistema).
3. Animaciones en `AnimationRegistry` (por datos) y placeholders de respaldo.
4. Música, ambiente y efectos (`LEVEL_AUDIO`, `AUDIO_CUES`); prueba de audio en verde.
5. Teclado **y táctil**: probar en el navegador con teclado y con los controles táctiles (palanca,
   salto, habilidad, ataque, usar) que la ruta principal se completa.
6. Recursos optimizados: arte en `world<N>/level<M>/`, `npm run art:optimize`, prueba
   `tests/assets.test.js` en verde (el nivel trae todo su arte y audio).
7. Pruebas automáticas del nivel (`tests/level<N>.test.js`) y datos de progresión actualizados.
8. Portal: capturas reales en `docs/capturas/nivel_<mundo>-<nivel>/` + `GALLERY` (con `world`),
   `npm run portal:assets` (imágenes de enemigos y jefes; agregar el cuadro del jefe en
   `bossFrames`), relato y mecánicas del mundo en `catalog.js` si es mundo nuevo.
9. Novedades (`changelog.js`) y roadmap (`roadmap.js`) actualizados, sin presentar como hecho lo
   que no está.
10. `npm test`, `npm run build`, `npm run build:app` en verde; documento de la entrega en `docs/`.

### Proceso
- Cambios incrementales. No reconstruir desde cero ni romper el nivel 1 ni lo que ya funciona.
- Documentar cada entrega en `docs/` y mantener `docs/ARCHITECTURE.md` al día cuando cambie la estructura.

