Implementá el Mundo 4, nivel 10 de 15: La Ascensión de los Titanes, utilizando PATARIA_LEVEL_10.

Seguí README.md, docs/IMPLEMENTACION.md, docs/QA.md, assets-manifest.json, level10_config.json y storyboard.json.

Integrá el nuevo mundo de nieve, auroras y cristales, con Alma como personaje destacado. Sumá cristales destructibles, pisos frágiles, hielo, switches pesados, vagonetas y el reactor ancestral, reutilizando al máximo la arquitectura ya optimizada.

Implementá las mejoras de Alma: martillo sísmico, impacto descendente, fuerza ancestral y rompearmaduras. Todas las mascotas deben poder completar el nivel, pero Alma tiene que sentirse especialmente útil y divertida.

Implementá el jefe final del capítulo: Caniche Cristalino Arcano. Debe ser un caniche mutante mágico con cristales, varias transformaciones y mecánicas de duplicación/triplicación. Usá una lógica clara para distinguir la copia real. El combate debe ser épico, legible y sin bugs de fase.

Conservá a Jumper Wire Estanito como el personaje más poderoso del juego.

Mantené el sistema de sonido, compañero IA, guardado, portal y Cloudflare. Los controles táctiles deben mostrarse solo en teléfonos móviles; en desktop deben permanecer ocultos y desactivados.

No rompas los 9 niveles anteriores. No empieces el nivel 11. No publiques hasta aprobación. Priorizá estabilidad, calidad visual, rendimiento y ausencia de errores críticos conocidos.

Ahorrá tokens y evitá refactorizaciones innecesarias.

## Corrección global prioritaria: combate cuerpo a cuerpo
Problema reportado: al atacar a corta distancia el jugador casi siempre recibe daño simultáneo por contacto. Revisar y reproducir antes de modificar. Separar cuerpo físico, hurtbox y hitbox ofensiva; ajustar alcance y desplazamiento de la hitbox de cada arma para permitir golpear desde fuera del contacto dañino. No ampliar el cuerpo físico para simular alcance. Revisar el orden de resolución, callbacks de overlap, daño por contacto y ataques activos, evitando doble daño en un mismo intercambio. En golpes válidos aplicar reacción del enemigo (retroceso o hitstun breve según su tipo); respetar armadura, ataques activos y reglas de jefes. Evitar inmunidad general al atacar. Mantener invulnerabilidad breve tras recibir daño según sistema existente y evitar daño por frame. Ajustar valores por arma y escala real del personaje, sin cambiar estadísticas globales innecesariamente.
Pruebas: atacar desde distancia válida sin recibir daño de enemigo inactivo; fallar por distancia; recibir daño al entrar en contacto peligroso o ante ataque activo; verificar ambos sentidos, salto, esquiva, combos, enemigos blindados, jefe, compañero y armas a distancia. Probar en niveles previos y nivel 10, sin regresiones. Usar visualización de hitboxes en modo debug si existe y desactivarla en producción. Documentar causa real y cambios.
