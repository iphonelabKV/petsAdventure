# Salchilandia

Platformer 2D pixel art hecho con **Phaser 3 + JavaScript + Vite**.
Diseño, reglas y roster: ver [CLAUDE.md](CLAUDE.md). Estado técnico por fase:
[docs/FASE1.md](docs/FASE1.md), [docs/FASE2.md](docs/FASE2.md), [docs/FASE3.md](docs/FASE3.md).
Arte: [docs/ACTUALIZACION_GRAFICA_01.md](docs/ACTUALIZACION_GRAFICA_01.md).
Nivel 1-2: [docs/ACTUALIZACION_02_JARDINES.md](docs/ACTUALIZACION_02_JARDINES.md).
Nivel 1-3: [docs/ACTUALIZACION_03_MOLINO.md](docs/ACTUALIZACION_03_MOLINO.md).
Diseño del juego: [docs/GDD.md](docs/GDD.md).
Arquitectura del código: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requisitos
- Node.js 18 o superior (probado con Node 22)

## Ejecutar
```bash
npm install      # sólo la primera vez
npm run dev      # servidor local en http://localhost:5173
```

Otros comandos:
```bash
npm run build    # build de producción en dist/
npm run preview  # sirve el build en local
npm test         # pruebas automáticas (Vitest)
npm run art      # regenera el arte desde PATARIA_ART_PACK/, PATARIA_LEVEL_02/ y PATARIA_LEVEL_03/
```

Se presenta en Full HD (1920×1080, mundo lógico 640×360 con zoom 3).
Galería de arte (enemigos, jefe, ítems, props): tecla **G** en el menú.

Debug de físicas (hitboxes y velocidades): abrir `http://localhost:5173/?debug=1`.
Ir directo a un nivel (atajo de desarrollo, salta el mapa al tocar Jugar): `http://localhost:5173/?level=jardines-perdidos` (o `molino-abandonado`, `training`, `test-level`).

Flujo de juego: Menú → Elegí tu mascota → Mapa del reino → Nivel → Resultados → Mapa.
El progreso (niveles, monedas, experiencia, checkpoint) se guarda en LocalStorage.

Si `npm run dev` dice *"Found another Vite dev process"*, el servidor ya está corriendo:
abrí http://localhost:5173 o cerralo con Ctrl+C en la terminal donde se inició.

## Controles
| Acción | Teclas |
|---|---|
| Mover | ← → o A D |
| Saltar (mantener = más alto) | ↑, W o ESPACIO |
| Cambiar de mascota | 1–7, o TAB (siguiente) |
| Habilidad de la mascota | Q |
| Atacar con el arma | J (K reservada) |
| Usar (palancas) | E |
| Misiones: compacto / expandido | M |
| Trepar / bajar (Poli) | ↑ / ↓ (W / S) · ESPACIO salta desde la pared |
| Reiniciar nivel | R |
| Volver al mapa del reino | ESC |
| Menú → selección → jugar | ENTER, ESPACIO o clic |
| Elegir mascota (selección) | ← → / A D / 1–7 |
| Mapa: nivel / mundo / jugar / continuar | ← → / ↑ ↓ / ENTER / C |
| Mapa: historia (repetir escenas) | H |
| Escena narrativa: seguir / omitir | ENTER, ESPACIO o clic / ESC |
| Galería de arte (menú) | G · ← → página · ESC volver |

## Estado
- **Fase 1 — Base jugable**: completa.
- **Fase 2 — Sistema de personaje activo**: completa.
- **Fase 3 — Sistema de habilidades**: completa.
- **Actualización gráfica 01 — Villa Patitas**: integrada (sin cambios de niveles ni mecánicas).
- **Mundo 1 · Nivel 2 — Los jardines perdidos**: integrado (misiones, minijefe Flor Devoradora, mapa, guardado).
- **Arquitectura consolidada**: capas core/ai/components/factories, Event Bus, State Machine, Object Pool, inventario y recompensas.
- **Mundo 1 · Nivel 3 — El molino abandonado**: escenas narrativas, armas (J), cambio de roles Alma/Lilo, jefe Espantapájaros. Mundo 1 completo.

Las fases siguientes se implementan sólo tras validación.
