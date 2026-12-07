# Implementación — capítulo 7
## Alcance
Partir de la arquitectura optimizada que ya está trabajando Claude. Revisar las interfaces existentes antes de añadir sistemas; reutilizar la carga de niveles, misiones, armas, checkpoints, guardado y audio. No reestructurar ni duplicar. Mantener niveles 1–6, el portal y Cloudflare. No iniciar el nivel 8. No publicar sin aprobación.

## Historia
Tras purificar el Árbol Ancestral, los dos fragmentos guían al equipo a la costa. El guardián advirtió que las mareas ya no obedecen a la luna. Zulu detecta que todos los naufragios convergen en un mismo punto. El Prisma Marino es una llave de tránsito, no el tercer fragmento. Este queda para el nivel 9. Usar storyboard.json con fondos sin texto y retratos verdaderos. Si no hay retrato/ilustración adecuada, usar únicamente fondo y diálogos. No reemplazar animales por los del póster.

## Recorrido (20–25 minutos objetivo)
1. Playa de los náufragos: tutorial seguro de marea, cangrejo y rastro visible de Zulu. Una ruta lateral de tesoro.
2. Muelles hundidos: gancho, anclajes, poleas y plataformas; sello 1. Ruta principal por puentes y plataformas convencionales, sin requerir mascota concreta. Checkpoint al entrar.
3. Gruta bioluminiscente: zonas húmedas, marea baja revela camino, medusas y peces en zonas acuáticas; sello 2 y rescate opcional. Checkpoint.
4. Templo de las mareas: sello 3, mecanismo de tracción y prisma. El jugador puede resolverlo por interacción directa o mediante Zulu a distancia. Checkpoint previo a arena.
5. Abismo del prisma: minijefe Krakor, purificación, escena de salida y acceso al nivel 8 (bloqueado hasta que exista el nivel). No otorgar tercer fragmento.

## Mareas
Ciclo inicial 14 s, transición suave de 3 s, advertencia visual al menos 1,5 s antes de subir. Oscilación inicial de hasta 2 tiles según geometría. Mantener una ruta de recuperación y plataformas seguras a todas las alturas. Separar superficie visual de lógica de agua. Usar sistema de física actual; si no existe natación, utilizar rutas de aire y plataformas/burbujas, sin construir un motor acuático global. Evitar muerte instantánea no anticipada. Resetear el ciclo al recuperar checkpoint. El agua no debe obstaculizar cámara, controles o HUD.

## Zulu — exploradora táctica
Conservar rastreo y ballesta actuales; identificar los controles reales antes de asignar otro. No reemplazar Q si ya está ocupado. Gancho contextual en anclajes señalizados dentro de alcance inicial de 6 tiles. Seleccionar el más cercano hacia la orientación del personaje con línea de visión. Mostrar indicador de objetivo antes de activar. Trayectoria de arco o tracción controlada con colisión; no simular cuerda física compleja en esta etapa. Cancelar al recibir daño, cambiar de personaje, perder anclaje o pausar; restaurar siempre gravedad y controles. Limitar duración a 1,2 s y cooldown inicial de 1,5 s. No permitir atravesar suelo o paredes. Flecha de tracción activa poleas autorizadas. Marca del rastreador: +15% daño recibido por enemigo durante 4 s, cooldown 8 s, sin acumulación; no afecta invulnerabilidad del jefe. Reutilizar rastreo para revelar tesoros. Ofrecer una ruta principal sin gancho y dos secretos especialmente cómodos con Zulu. Usar efectos incluidos, línea de cuerda dinámica y sprites originales. No agregar disparo perforante todavía.

## Compañero autónomo V1
Opcional, seleccionable antes del nivel; elección sugerida Jumper Wire Estanito + Zulu, nunca duplicar el personaje activo. Si el proyecto usa cambio de mascota, intercambiar roles al seleccionar el compañero; conservar progreso individual. Estados follow, catchup, attack, recover. Seguir por tierra, saltar ante obstáculos simples y usar puntos seguros/waypoints del nivel; si queda atrás o cae, reaparecer cerca de una posición segura fuera de peligros, sin teletransporte continuo visible. Sin colisión física con jugador ni bloqueo de plataformas. Ataque básico automático contra enemigo cercano visible, con cooldown, daño inicial 40% del base y sin habilidades definitivas, sin activar mecanismos ni recoger objetivos. No permitir que su derrota bloquee avance; recuperar en checkpoint o tras breve cooldown. No consumir vida del jugador. Botón para desactivar apoyo; funcionar también en solitario. No construir navegación general, multijugador ni combos aún. Reservar sinergias avanzadas para niveles posteriores. Usar atlas originales y los iconos de estado. Integrar eventos de daño con el sistema existente, evitando doble XP por muerte.

## Enemigos y dificultad
46/100 en campaña, frente a 42/100 del nivel 6. Multiplicadores orientativos para enemigos equivalentes: HP 1.06, daño 1.04, velocidad 1.02; no aplicar acumulativamente si ya hay escala global. Cangrejo: defensa frontal y recuperación tras golpe. Medusa: descarga telegrafiada, zona de peligro. Raya: carga lateral anticipada. Piraña cristalina: emboscada solo en agua. Tortuga: lenta, caparazón frontal, vulnerable por detrás. Náufrago: proyectil espectral con pausa entre disparos. Combinar enemigos gradualmente, máximo dos amenazas de alto impacto simultáneas al principio. No convertir la marea en daño inevitable. Los seis recortes son poses preliminares, usar movimiento/tweens y efectos donde no existan frames limpios, no afirmar animaciones completas.

## Krakor, Guardián del Arrecife
Minijefe de dos fases, no tres como en algunos pósteres. 100–50%: pinzas y onda lateral, núcleo visible después de ataque. 50–0%: agrega invocación limitada a dos criaturas y coral emergente señalizado. Señal previa inicial 850 ms, ventana de vulnerabilidad 2400 ms. Arena con zonas secas y marea acotada; ataques evitables por cualquier mascota. Zulu marca el núcleo durante la ventana; Paloma refleja proyectiles autorizados; Jumper conserva mayor potencial de daño. No forzar uso de Prisma en cada ataque. Al vencer, purificación, recompensa y salida. No cambiar el jefe del nivel 6.

## Misiones, arte y audio
Tres sellos, prisma y jefe obligatorio. Opcionales: 3 cofres, 2 rescates, 120 monedas y tesoro del capitán; no impedir salida. Identificadores únicos para eventos, coleccionables y recompensas; persistir estado con el mecanismo actual y evitar duplicación tras reintentos. Usar assets-manifest.json para medidas. Los efectos son spritesheets técnicos horizontal 6×128. Cargar bajo demanda por mundo; preservar nearest-neighbor donde corresponda. Mantener geometría física separada del arte. Reusar audio existente para oleaje, paso, impacto, habilidad y jefe; si no hay sonidos adecuados, registrar claves pendientes sin introducir otro motor de audio. Limitar partículas, enemigos activos, listeners y proyectiles usando mecanismos de rendimiento actuales.

## Pruebas mínimas
- Niveles 1–6 y guardado anterior intactos.
- Completar nivel 7 con Jumper solo, con Zulu y con otro personaje; sin bloquear rutas.
- Zulu: anclaje válido/inválido, cancelación, colisión, marca sin acumulación.
- Compañero: seguimiento, salto, combate, caída, cambio de personaje, pausa y salida de escena; modo solo.
- Mareas: señales, cambio, checkpoint, rutas recuperables.
- Tres sellos, prisma, recompensas únicas y las dos fases del jefe.
- Cinemáticas con nombres/mascotas correctos; nivel 8 aún no implementado.
- Ejecutar las pruebas existentes y npm run build; reportar fallos reales y assets pendientes, no declarar validado lo que no se probó.
