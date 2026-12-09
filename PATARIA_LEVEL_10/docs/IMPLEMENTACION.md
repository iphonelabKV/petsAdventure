# Implementación — Nivel 10

## Objetivo general
Construir el primer capítulo del Mundo 4 sin romper la arquitectura ya optimizada, reutilizando sistemas existentes de combate, compañero, sonido, cinemáticas, guardado y controles táctiles.

## Reglas del capítulo
1. Mantener todos los 9 niveles anteriores intactos.
2. Mantener controles táctiles **solo en teléfonos móviles**.
3. Conservar a Jumper Wire Estanito como el personaje más fuerte.
4. Dar a Alma una mejora real, útil y divertida.
5. Todas las mascotas deben poder terminar el nivel.
6. Las ventajas de Alma deben abrir rutas óptimas, secretos y soluciones más rápidas, no bloquear por completo a otras mascotas.

## Alma — nuevas utilidades
- **Martillo sísmico:** golpe pesado con onda expansiva.
- **Impacto descendente:** rompe piso frágil y cristales desde arriba.
- **Fuerza ancestral:** puede mover bloques pesados y activar mecanismos de presión.
- **Rompearmaduras:** debuff ligero contra enemigos blindados.

## Estructura sugerida del nivel
### 1. Valle de las auroras
- Introducción del mundo.
- Plataformas con nieve y hielo.
- Primeros cristales destructibles.

### 2. Aldea congelada
- Ambientación narrativa.
- Puertas bloqueadas y switches pesados.
- Enemigos básicos.

### 3. Minas del titán
- Vagonetas.
- Puzzles de peso y destrucción.
- Checkpoint intermedio.

### 4. Islas del vacío
- Plataformas precisas.
- Viento, hielo y caída.

### 5. Reactor ancestral
- Mecanismos energéticos.
- Interacción opcional con Jumper para cristales conductores.
- Segundo checkpoint.

### 6. Santuario del titán
- Arena del jefe.
- Cinemática de entrada.

## Jefe — Caniche Cristalino Arcano
### Identidad
Caniche mutante mágico, elegante pero amenazante. Usa cristales, ilusiones y duplicación. Puede generar copias de colores distintos (lavanda, azul hielo, rosa cristal).

### Fases
#### Fase 1 — Presencia arcana
- Ataques de zarpazo y embestida.
- Proyectiles pequeños de cristal.
- Invoca una copia falsa ocasional.

#### Fase 2 — Duplicación
- Se divide en 2 o 3 copias temporales.
- Solo una recibe daño real.
- Las falsas desaparecen con 1 golpe o al completar su patrón.

#### Fase 3 — Tríada prismática
- Tres caniches coordinados.
- Ataques combinados de carga y zonas de cristal.
- Ventanas claras de vulnerabilidad tras ataque sincronizado.

### Reglas de diseño del jefe
- No hacer daño injusto.
- Anticipación clara en cada ataque.
- El jugador debe poder distinguir la copia real: brillo central más fuerte, sombra real, o gema del pecho más luminosa.
- Duración ideal del combate: 4–6 minutos en una primera victoria.

## Enemigos comunes sugeridos
Usar el sheet de enemigos como base conceptual para:
- Lobo cristalino.
- Escorpión glaciar.
- Águila espectral.
- Yeti acorazado.
- Elemental prismático.
- Centinela ancestral.

## Compañero IA
- Mantener la versión actual.
- Mejorar solo si hace falta para sobrevivir al terreno vertical y helado.
- No ampliar demasiado el alcance del sistema en este capítulo.

## Sonido
- Reutilizar sistema ya integrado.
- Añadir ambiente frío, viento, cristales y boss theme si ya existe pipeline.
- No romper ni rehacer el stack actual de audio.

## Corrección global prioritaria: combate cuerpo a cuerpo
Problema reportado: al atacar a corta distancia el jugador casi siempre recibe daño simultáneo por contacto. Revisar y reproducir antes de modificar. Separar cuerpo físico, hurtbox y hitbox ofensiva; ajustar alcance y desplazamiento de la hitbox de cada arma para permitir golpear desde fuera del contacto dañino. No ampliar el cuerpo físico para simular alcance. Revisar el orden de resolución, callbacks de overlap, daño por contacto y ataques activos, evitando doble daño en un mismo intercambio. En golpes válidos aplicar reacción del enemigo (retroceso o hitstun breve según su tipo); respetar armadura, ataques activos y reglas de jefes. Evitar inmunidad general al atacar. Mantener invulnerabilidad breve tras recibir daño según sistema existente y evitar daño por frame. Ajustar valores por arma y escala real del personaje, sin cambiar estadísticas globales innecesariamente.
Pruebas: atacar desde distancia válida sin recibir daño de enemigo inactivo; fallar por distancia; recibir daño al entrar en contacto peligroso o ante ataque activo; verificar ambos sentidos, salto, esquiva, combos, enemigos blindados, jefe, compañero y armas a distancia. Probar en niveles previos y nivel 10, sin regresiones. Usar visualización de hitboxes en modo debug si existe y desactivarla en producción. Documentar causa real y cambios.
