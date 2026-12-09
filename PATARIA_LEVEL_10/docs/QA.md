# QA — Nivel 10

## Checklist crítica
- [ ] El juego compila sin errores.
- [ ] El nivel 10 carga sin romper niveles anteriores.
- [ ] Guardado y carga funcionan antes y después del jefe.
- [ ] No aparecen controles táctiles en desktop.
- [ ] Sí aparecen controles táctiles en teléfono móvil.
- [ ] Alma puede usar su martillo y nuevas interacciones.
- [ ] Todas las mascotas pueden terminar el capítulo.
- [ ] El compañero IA no se queda atascado de forma permanente.
- [ ] Los pisos frágiles y cristales destructibles responden bien.
- [ ] Vagonetas y plataformas no generan soft-lock.
- [ ] El jefe puede completarse sin bugs de fase.
- [ ] Las copias falsas del jefe no bloquean la arena.
- [ ] La copia real del jefe es distinguible.
- [ ] Los checkpoints funcionan.
- [ ] El final desbloquea el nivel 11.

## Pruebas de combate
- [ ] Daño del jefe razonable.
- [ ] Ataques anticipables.
- [ ] Las copias falsas desaparecen correctamente.
- [ ] No hay invulnerabilidad permanente.

## Pruebas de rendimiento
- [ ] La tormenta de partículas y FX no baja demasiado los FPS.
- [ ] Las capas de nieve, hielo y aurora no rompen memoria en escenas largas.

## Criterio de aceptación
**No entregar con errores críticos conocidos.**

## Corrección global prioritaria: combate cuerpo a cuerpo
Problema reportado: al atacar a corta distancia el jugador casi siempre recibe daño simultáneo por contacto. Revisar y reproducir antes de modificar. Separar cuerpo físico, hurtbox y hitbox ofensiva; ajustar alcance y desplazamiento de la hitbox de cada arma para permitir golpear desde fuera del contacto dañino. No ampliar el cuerpo físico para simular alcance. Revisar el orden de resolución, callbacks de overlap, daño por contacto y ataques activos, evitando doble daño en un mismo intercambio. En golpes válidos aplicar reacción del enemigo (retroceso o hitstun breve según su tipo); respetar armadura, ataques activos y reglas de jefes. Evitar inmunidad general al atacar. Mantener invulnerabilidad breve tras recibir daño según sistema existente y evitar daño por frame. Ajustar valores por arma y escala real del personaje, sin cambiar estadísticas globales innecesariamente.
Pruebas: atacar desde distancia válida sin recibir daño de enemigo inactivo; fallar por distancia; recibir daño al entrar en contacto peligroso o ante ataque activo; verificar ambos sentidos, salto, esquiva, combos, enemigos blindados, jefe, compañero y armas a distancia. Probar en niveles previos y nivel 10, sin regresiones. Usar visualización de hitboxes en modo debug si existe y desactivarla en producción. Documentar causa real y cambios.
