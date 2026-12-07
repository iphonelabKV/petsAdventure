# Implementación incremental — Nivel 6

## Alcance y continuidad
Leer el final real del nivel 5, Sendero Encantado, y el estado de la rama local. Liria fue purificada y reveló que las raíces del Árbol Ancestral están corrompidas. El nivel 6 entrega el segundo fragmento de la Gran Huella (Fragmento del Equilibrio), no revela aún el antagonista definitivo. El núcleo de tormenta del nivel 5 no es un fragmento. Respetar IDs y nombres ya publicados. Al finalizar, abrir el acceso al nivel 7 (Costa de las Mareas) sin construirlo; si no existe, mostrar próximo capítulo planificado. Mantener el portal, los cinco niveles, el progreso, las siete mascotas y el sistema de audio actualmente desarrollado. No introducir compañero autónomo hasta mundo 3.

## Ritmo y mapa
Objetivo 15–20 min, ampliable a 25 según exploración. Cuatro zonas conectadas, no cuatro escenas independientes si no es necesario:
1. Raíces profundas: entrada narrativa, descenso, raíces con avisos visibles, primer núcleo tras un pequeño combate. Checkpoint antes del descenso peligroso.
2. Ramas elevadas: puentes, plataformas, corrientes de aire, segundo núcleo. Paloma tiene atajo de planeo; ruta normal accesible a todas las mascotas. Un secreto alto y otro bajo. Checkpoint al salir.
3. Cámara de vitalidad: tercer núcleo con cristal conductor y alternativa de mecanismo normal. Rescates, plataformas temporales de duración suficiente. El camino de regreso siempre disponible; sin salto obligatorio exclusivo de un personaje.
4. Corazón del árbol: checkpoint antes del jefe, cinemática, arena con suelo seguro y plataformas laterales opcionales; combate y purificación. Recompensa y salida inequívoca.

Misión principal: restaurar tres núcleos únicos, purificar al guardián y recuperar el Fragmento del Equilibrio. La purificación es consecuencia de ganar el combate, no una cuarta misión bloqueante. Secundarias: tres semillas ancestrales, dos rescates, tres huellas, 100 monedas (garantizar suficientes monedas distintas), mirador secreto y desafío opcional sin daño. Mantener contadores por ID y no duplicar XP/recompensas por reintento. Restaurar checkpoint coherentemente.

## Dificultad
42/100 de campaña completa. Niveles 1–15: 10,16,24,28,34,42,46,51,60,65,71,79,85,92,100. Comparar enemigos equivalentes del nivel 5: punto de partida HP x1.12, daño x1.08, velocidad x1.03; adaptar a unidades reales, no acumular multiplicadores existentes. No aumentar todos los valores si se introducen nuevos patrones. Avisos de ataques >=0.8s en jefe, descanso >=2.4s. Evitar daño inevitable y spam de proyectiles. Probar con personajes de corto y largo alcance.

## Enemigos nuevos
- Raíz corrompida: patrulla y carga breve con aviso; vulnerable después de la carga.
- Hongo somnífero: proyectil lento de esporas; ralentización breve, no bloqueo prolongado de controles.
- Escarabajo rúnico: caparazón frontal resistente, pausa tras embestida; vulnerable por detrás o durante pausa.
- Enredadera trampa: asoma y muerde; aviso en suelo, alcance fijo.
- Espíritu del bosque: flotante, orbe lento, pausa entre disparos.
- Guardia del árbol: élite, golpe de suelo anticipado, recuperación larga.
Usar filas de la lámina enemies.png como poses (4 aproximadas por especie), no asumir ciclos de caminar completos. Recortar cada pose, limpiar damero, fijar baseline, validar colisión. Reutilizar IA existente por composición. Limitar a 2–3 amenazas simultáneas.

## Jefe principal — Guardián de las Raíces
Tres fases, umbrales 65% y 30%. Vida inicial ajustar al daño real para combate de 2–4 minutos, sin fijar HP arbitrario. Fase 1 golpe de suelo y raíces señalizadas. Fase 2 alterna orbes y una invocación limitada (máximo dos esbirros); exponer núcleo después de cada secuencia. Fase 3 combina patrones ya enseñados, no ataques simultáneos inevitables; mantener descanso. Todos los ataques deben tener telegraph, active y recovery separados; daño solo en fase activa. Permitir ataques melee durante vulnerabilidad a altura alcanzable, no exigir electricidad ni reflejo. Al derrotarlo, usar pose purificada, desactivar hitboxes/proyectiles, entregar fragmento una sola vez y guardar. Reintentar desde checkpoint restaura la arena sin duplicar objetivos. Las seis poses de boss.png son estados ilustrados, no ciclos animados; usar transiciones, temblores breves y FX; no inventar frames faltantes.

## Mascotas
Paloma: aprovechar escudo de viento, reflejo, planeo y mecanismos ya implementados; rutas altas opcionales, defensa contra orbes (reflejo si el sistema lo soporta). Jumper: mantener superioridad de combate y electricidad ya disponible; usar cristal conductor, sin volver a desbloquear poder. Alma rompe obstáculos opcionales; Lilo alcanza atajos; Zulu revela secretos; Poli trepa; Manchis cura. No cambiar identidad, estadísticas base, teclas ni atlas sin necesidad. Ninguna mascota obligatoria para terminar.

## Arte y carga
assets/source son originales para recorte, no producción. frames_review tiene regiones aproximadas. Limpiar damero RGB (no confundir con canal alfa), quitar bordes, revisar cada frame sobre fondo oscuro; si no queda limpio, usar recurso existente temporalmente y documentar. Mantener escala y pivotes actuales; spritesheet uniforme o atlas JSON con frames verificados; colisiones independientes de decoración. No usar composición como mapa jugable. Fondos recortados de resolución limitada: conservar proporción, no estirar; reutilizar capas del mundo 2 para parallax si disponibles. FX nuevos: seis tiras RGBA de 768x128, frameWidth/Height 128, 6 frames, 10 fps inicial; usar root_warning como aviso visual, root_strike durante ataque, purify y core_pulse en restauración, corruption_orb como proyectil, shockwave en golpe. Los tiempos de daño los controla gameplay, no FPS del FX. Evitar publicar fuentes duplicadas, referencias y ZIP en dist. Los objetos del nivel (semillas, núcleo, cristales, cofres) se recortan de terrain o reutilizan de los niveles anteriores.

## Cinemáticas y sonido
Usar storyboard.json con fondos del árbol y retratos reales del juego (no inventar especies). Adaptar diálogos al final real del nivel 5. Intro después de Liria, escena previa al jefe, victoria y anuncio de costa. Mantener sistema de omitir/repetir existente. Reutilizar gestor de audio ya desarrollado: ambiente bosque, música de exploración, combate de jefe, efectos de raíces/impacto, purificación y victoria. Mapear a claves realmente presentes, fallback silencioso si no hay audio; no duplicar manager ni crear dependencias, no sobrescribir cambios de audio concurrentes. No se incluyen archivos de sonido en este paquete.

## Aceptación
Probar entrada desde nivel 5, 3 núcleos, rutas normales y especiales, checkpoints, cambio de mascota, jefe en tres fases con melee y rango, purificación, guardado/recarga, recompensa única, acceso al siguiente mundo, cinemáticas, audio y ausencia de errores de consola. Ejecutar tests y npm run build, probar preview. Actualizar solo datos del portal/manual/changelog relativos al nivel 6. No rediseñar portal ni tocar Cloudflare. No publicar hasta aprobación. Informe breve de cambios y limitaciones. Reutilizar sistemas, ahorrar tokens.
