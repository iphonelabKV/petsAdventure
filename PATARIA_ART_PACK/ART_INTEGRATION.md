# Pets Adventure — Actualización gráfica 01: Villa Patitas

## Misión y límites
Trabajá en el repositorio existente de Phaser + JavaScript. Esta entrega contiene arte original, no un reemplazo del motor. Actualizá las siete mascotas, selección, HUD, menús y representación del nivel actual. Conservá geometría, colisiones, controles, cámara, física, habilidades, daño, checkpoints, progreso, guardado y reglas existentes. No rediseñes niveles, no agregues enemigos o jefes al recorrido si no existen, no cambies balance. Podés preparar una escena de pruebas aislada para recursos aún sin gameplay. No sobrescribas CLAUDE.md. Este documento corrige el roster anterior.

## Inventario
Leé assets-manifest.json y revisá visualmente todos los PNG en art_originals/. Son 17 originales únicos. Los conceptos de paisaje y roster son referencias, no fondos de colisión ni retratos finales. Los fondos originales miden 1672×941, no 1920×1080; Full HD es el objetivo de presentación, no su resolución nativa. No estires imágenes ni prometas detalle que no existe. Conservá originales intactos.

## 1. Inspección y protección
- Revisá git status, package.json, configuración Phaser, escenas, entidades, carga de texturas, animaciones, cuerpos Arcade y mapas. No descartes cambios del usuario. Identificá scripts de test/build y ejecutá una línea base.
- Adaptá rutas y nombres a la arquitectura real; no dupliques sistemas. Registrá qué comportamiento existe y cuáles recursos no tienen equivalente actual.
- Implementá por bloques pequeños, con fallback a gráficos anteriores mientras se verifica cada recurso.

## 2. Personajes (prioridad máxima)
| ID sugerido | Nombre | Apariencia confirmada | PNG |
|---|---|---|---|
| alma | Alma | salchicha marrón clara | alma.png |
| zulu | Zulu | salchicha gris | zulu.png |
| lilo | Lilo | salchicha marrón oscura | lilo.png |
| paloma | Paloma | border collie negra y blanca | paloma.png |
| jumper | Jumper Wire Estanito | gato gris | jumper_wire_estanito.png |
| manchis | Manchis | gata gris, blanca y tonos crema según referencia | manchis.png |
| poli | Poli | gata atigrada | poli.png |

Jumper Wire Estanito es UN solo personaje. Poli es atigrada; no asumir personalidad agria. Conservá IDs persistentes existentes para no romper guardados. Si hubiera IDs antiguos duplicados, reportá antes de migrar. No cambies habilidades ni estadísticas. Verificá que Manchis, Jumper y Zulu mantengan su apariencia; la ilustración grupal es solo referencia y puede diferir.

Las siete hojas son de 1254×1254, con disposición aproximada 4×4. No son spritesheets uniformes certificados: 1254 no es divisible por 4. Inspeccioná límites, poses, transparencia, halos, efectos y recortes. No pases frameWidth=313 o 314 a ciegas. Extraé cada pose a PNG RGBA con un script reproducible y revisá visualmente, o generá atlas con rectángulos exactos (Phaser JSON atlas). Normalizá anclaje de patas, padding y escala por mascota, sin deformar. No recortes colas ni orejas. Mantené el cuerpo físico original separado del tamaño de textura, ajustá origen visual y offset; no cambies el área de colisión por el tamaño del dibujo. Usá flipX según dirección.

Mapa orientativo de poses, leído de izquierda a derecha por fila (validar por mascota): fila 1 reposo/parpadeo; fila 2 locomoción; fila 3 preparación de salto, ascenso, caída y aterrizaje; fila 4 habilidad/poses especiales, daño y celebración. No todas las poses forman ciclos completos ni son idénticas entre mascotas. No inventes frames: usá poses disponibles, fallback o efectos separados. Animaciones iniciales sugeridas: idle 4–6 fps, locomoción 8–12 fps, salto/caída por estado físico, habilidad no repetitiva; calibrar según velocidad existente. No reiniciar animación en cada update. Reutilizar claves y listeners sin duplicación. Aplicar a líder y compañeros; probar cambio de líder mientras corre o salta. Generar retratos individuales a partir de poses verificadas, sin usar los animales genéricos de la hoja UI como retratos reales.

## 3. Preparación técnica de arte
- Colocá derivados en public/assets/ (o ruta equivalente). Mantener originales fuera del bundle de producción si no se usan directamente. Crear script de preparación y manifiesto de atlas con nombres, dimensiones, rectángulos y animaciones reales. No inventar coordenadas. Inspeccionar canal alfa sobre fondo claro y oscuro; no eliminar por color negro/blanco global (pelaje y brillos pueden perderse). Corregir halos o fondos residuales únicamente de forma localizada. Si no es viable, mantener fallback y reportar.
- Mantener resolución lógica existente y presentación 16:9 Full HD si el proyecto lo permite; no alterar unidades físicas. Usar escalado proporcional FIT o equivalente. Pixel art: comprobar pixelArt, antialias, roundPixels, filtro nearest y escalado; evitar blur y saltos visuales. Si usás fondo a 1920×1080, crear derivado y documentar que es reescalado.
- Centralizar claves/rutas y animaciones en módulos de datos existentes o equivalentes; carga con preload y comprobación de claves. No cargar varias veces las mismas texturas.

## 4. Villa Patitas: entorno
- backgrounds/villa_patitas.png y villa_patitas_open.png: dos alternativas de paisaje completo, elegir según legibilidad. No son capas parallax separadas. Usar fondo fijo o scrollFactor bajo, evitando repetir bordes o falsas plataformas. No simular parallax mediante recortes arbitrarios que dejan huecos. Dejar soporte para capas futuras.
- tilesets/terrain.png: hoja conceptual de césped, tierra, piedra, pendientes, puentes, escaleras, agua. La cuadrícula no está certificada; extraer piezas a partir de límites verificados, construir variantes de extremos y relleno repetible. Revestir geometría actual con imágenes, tileSprites o tilemap existente. No cambiar física ni convertir pendientes decorativas en nuevas colisiones. Evitar costuras; si una pieza no es modular, usar como decoración o dejar fallback.
- props/medieval_props.png: atlas irregular de faroles, carteles, barriles, cajas, toldos, pozos, ventanas, cercas, plantas, rocas y agua. Extraer rectángulos individuales, no superponer objetos vecinos. Colocar decoración sin cuerpos físicos salvo objetos que ya los tenían. Mantener señales y obstáculos interactivos legibles. Orden visual: fondo, fondo medio, terreno, entidades, primer plano, HUD. No ocultar saltos ni checkpoints.

## 5. Objetos, enemigos y jefe
- collectibles/items.png: moneda, corazón, huella, cofre cerrado/abierto, llave, palanca, bandera, botón, campana, manzana, hueso y cristal. Recortar individualmente. Conservar lógica de pickup/activación; no crear recompensas nuevas en niveles actuales. Las bases decorativas pueden requerir recorte o adaptación de escala para iconos HUD.
- enemies/enemies.png: cuervo, slime floral, topo y abeja; filas aproximadas con poses de reposo, locomoción y ataque. Validar separación y orden antes de animar. Reemplazar enemigos equivalentes existentes sin cambiar IA, hitboxes ni daño. Si no existen, preparar registro/galería de prueba, no introducirlos al nivel.
- boss/scarecrow.png: Espantapájaros Encantado, hoja aproximada 6×6 de reposo, movimiento, preparación, ataque, daño y derrota. Revisar fondo residual y límites (no asumir transparencia limpia); los cuadros finales pueden requerir recorte manual. Integrar solo si ya hay jefe equivalente; de lo contrario preparar recursos y prueba aislada. No crear combate nuevo en esta fase.

## 6. UI medieval
- ui/medieval_ui.png: marcos de madera/oro, corazones, medidores, iconos, botones y pergaminos. Extraer elementos individuales; usar paneles escalables/nine-slice solo donde se verifiquen márgenes. Texto, números y estados deben ser dinámicos, no horneados en imágenes. No usar retratos genéricos del perro, conejo o pájaro como mascotas reales. Mantener selección de las siete mascotas, controles de teclado, foco y acciones existentes. Revisar estados normal/hover/pulsado/deshabilitado, contraste, tamaño de texto, HUD fijo e independencia de la cámara. Conservar funcionalidad de menú, pausa y victoria si existen. No tapar tutoriales.

## 7. Orden de implementación
1. Línea base e inventario real de repo.
2. Preparar derivados y atlas; integrar una mascota piloto (Alma) y validar movimiento, salto y cuerpo físico.
3. Integrar las seis restantes, compañeros, retratos y selección.
4. Fondo, terreno y decoración sobre el nivel actual sin cambios geométricos.
5. Objetos y HUD/UI, conservar funcionalidad.
6. Enemigos/jefe equivalentes o galería de prueba aislada.
7. Validación, captura antes/después, documentación y limpieza de carga.

## 8. Criterios de aceptación
- El proyecto arranca y compila con scripts existentes; sin errores de carga ni claves de animación ausentes. Ejecutar tests existentes y reportar resultados reales, sin afirmar pruebas manuales no ejecutadas.
- Las siete mascotas son reconocibles, seleccionables y animadas según poses disponibles. Sin jitter importante, halos notorios, recortes ni cambios involuntarios de hitbox. Verificar líder/compañeros, habilidades, saltos, colisiones, daño, checkpoints y progreso.
- Nivel actual con apariencia Villa Patitas, HUD medieval legible, sin modificar trazado, posiciones funcionales o dificultad. Comprobar resolución 1920×1080 y ventana menor si es posible.
- Verificar rendimiento y no duplicar texturas/listeners. No destruir recursos originales. Registrar cualquier fallback.
- Entregar lista de archivos modificados, derivados generados, atlas/animaciones efectivas, pruebas, capturas si es posible, problemas pendientes y comandos de ejecución. Separar lo integrado de lo que es solo referencia. Dejar propuesta para futura actualización de niveles sin implementarla.
