# PATARIA_LEVEL_07 — El naufragio de las almas
Mundo 3: Costa de las Mareas. Nivel 7/15. Dificultad global 46/100 (no es multiplicador de estadísticas).

Leer docs/IMPLEMENTACION.md y los cuatro JSON de la raíz. Son especificaciones para adaptar al código real, no módulos ejecutables. El nombre canónico es El naufragio de las almas; los nombres alternativos de los pósteres no son vinculantes.

## Recursos
- assets/backgrounds/costa.png: arte original panorámico 1672×941. Las demás vistas son recortes pequeños de referencias, no fondos Full HD ni capas parallax independientes.
- assets/enemies y assets/boss: recortes preliminares de poses; revisar bordes, transparencia y proporciones. No son ciclos completos de animación.
- assets/fx: 10 hojas RGBA de 6 frames, 128×128, orden horizontal, 12 fps sugeridos.
- assets/ui: 6 iconos RGBA independientes, 96×96.
- references: láminas y recortes de terreno, mecanismos, gancho y compañero. No publicar pósteres ni usar sus animales como las mascotas reales. No usar imágenes con textos incrustados como tiles.

Reutilizar los atlas existentes de las siete mascotas. Las animaciones específicas de Zulu se pueden componer con poses existentes + gancho, cuerda y efectos. Las referencias de terreno requieren preparación; si no hay recorte limpio, adaptar tiles modulares existentes con paleta marina y documentar el recurso pendiente. No introducir fondos de baja resolución estirados como si fueran arte final.

Los JSON y este documento prevalecen sobre cualquier texto de las ilustraciones. No hay audio nuevo: conectar al sistema existente. No hay cambios de código del juego ni pruebas Phaser realizadas aquí.
