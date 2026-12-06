# Actualización 02: Mundo 1 · Nivel 2, "Los jardines perdidos"

Integra el paquete `PATARIA_LEVEL_02`:
- arte nuevo
- el nivel 1-2 con misiones principales y secundarias
- enemigos con avisos y dificultad progresiva
- el minijefe Flor Devoradora
- mapa del reino, pantalla de resultados y guardado de progreso

Arquitectura general: [ARCHITECTURE.md](ARCHITECTURE.md).

El **nivel 1** (Campo de entrenamiento) no cambió: se juega igual y ahora es la puerta de entrada al 1-2.

---

## 1. Cómo probarlo

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 126 pruebas
```

- **Flujo normal:** Menú → Elegí tu mascota → Jugar → Mapa del reino.
  - El 1-2 se desbloquea al completar el 1-1.
- **Directo al nivel** (atajo de desarrollo): abrí `http://localhost:5173/?level=jardines-perdidos`; al tocar Jugar en la selección se salta el mapa.
- **Recorrido sugerido:**
  1. Palanca de las ruinas (E) → ascensor.
  2. Llave dorada, llave rosa (sobre las ruinas) y llave celeste (sobre la fuente).
  3. Placa de la fuente: abre el portón por 5 s.
  4. Checkpoint antes de la arena.
  5. Flor Devoradora.
  6. Puerta del jardín.
- **Secundarias:**
  - 50 monedas
  - 3 huellas doradas: alto, túnel (salchichas) y pared (Poli)
  - rescatar al conejito
  - terminar sin daño
- **Controles nuevos:** E usar · M misiones (compacto/expandido) · ESC volver al mapa.

Capturas Full HD: [`docs/capturas/nivel_1-2/`](capturas/nivel_1-2/).

---

## 2. Qué se agregó

### Nivel y contenido (datos)
- `src/data/levels/jardinesPerdidos.js`
  - 250×40 tiles, en 5 secciones.
  - 3 llaves, palanca + ascensor, placa con portón temporal.
  - plataforma oculta (Zulu), pared rompible (Lilo) y pared trepable (Poli).
  - 13 enemigos, arena del minijefe, 4 checkpoints, carteles y `mainRoute`.
- `src/data/levels/decor/jardinesPerdidosDecor.js`: arcos, columnas, estatuas y flores (sólo visual).
- `src/data/missions/index.js` (`world1-level2`):
  - principales: 3 llaves, 2 mecanismos, Flor Devoradora y puerta
  - secundarias: monedas, huellas, rescate y "sin daño" (se marca fallida al primer daño)
- `src/data/enemies/enemyTypes.js`:
  - babosa, cuervo, topo y abeja con animaciones del paquete y patrones por rango
  - Flor Devoradora con 2 fases
  - proyectil semilla
- `src/data/progression/difficulty.js`: perfil `garden` (vida ×1,15 y velocidad ×1,08 respecto del nivel 1) y escala por mundo.
- `src/data/progression/worlds.js`: 5 mundos × 3 niveles. Construidos sólo el 1-1 y el 1-2; el resto figura "próximamente".

### Sistemas y escenas
- **LevelSession**: un único orquestador de nivel (misiones, coleccionables, mecanismos, enemigos y arena).
- **MissionSystem**: objetivos que fallan (`failOn`).
- **ProgressionSystem**:
  - desbloqueos
  - checkpoint persistente ("Continuar")
  - cierre de nivel: monedas cobradas una sola vez por id, XP por mascota usada, recompensas
- **WorldMapScene** (mapa del reino) y **VictoryScene** (resultado).
- **CharacterSelectScene** rehecha con paneles nine-slice: muestra el nivel de experiencia de cada mascota.
- **HUDScene**: seguimiento de misiones, barra del jefe con marca de fase y avisos.

### Flor Devoradora (`src/entities/enemies/FlowerBoss.js`)
- Vida 5 base, escalada a 6 por la dificultad del nivel.
- **Sólo recibe daño mientras está aturdida** (estado `recover`). Se la golpea con:
  - un pisotón de cualquier mascota
  - el Impulso de Alma
  - la Embestida de Lilo
- **Semillas:** el aviso dibuja la trayectoria punteada y un óvalo rojo donde caen.
- **Raíces:** el aviso marca en rojo el suelo donde van a brotar. Siempre queda suelo libre entre zonas y se pueden saltar.
- **Fase 2** (≤ 50 % de vida): combina semillas y raíces, con pausas más cortas y nunca simultáneas.
- La IA es una `StateMachine` (`src/ai/StateMachine.js`); los cálculos están en `src/ai/flowerPatterns.js`, con pruebas.

---

## 3. Arte usado

Se genera con `npm run art:level2` (`scripts/art/prepare-level2.mjs`) en `public/assets/world1/level2/`:

| Recurso | Origen |
|---|---|
| `enemies.png/json` (32 cuadros) | `originals/board_05.png`: babosa, cuervo, topo y abeja |
| `boss.png/json` (7 cuadros) | Flor: idle, windup, attack, summon, hurt, defeat_0/1 |
| `objects.png/json` (48 cuadros) | llaves, palanca, placa, estandarte, jaula, cofre, portón, arcos, raíces, semilla… |
| `terrain_ruin_stone`, `terrain_moss_bridge`, `terrain_wood_bridge` | tiles de 48 px (16 lógicos) |
| `bg_garden_panorama.webp` | `backgrounds/garden_panorama.png` |

El manifiesto (`level2-manifest.json`) registra el hash de cada fuente, los pivotes de pies y las piezas
**agrandadas**. Agrandar no agrega detalle, así que conviene reemplazarlas por versiones más grandes:

| Pieza | Factor |
|---|---|
| `flower_summon` | ×1,31 |
| `flower_hurt` | ×1,53 |
| `flower_defeat_0` | ×1,29 |
| `flower_defeat_1` | ×1,56 |
| `gate` | ×1,55 |
| `arch` | ×1,33 |
| `arch_wide` | ×1,35 |
| `pillar` | ×1,24 |
| `arch_flowers` | ×1,03 |
| panorama del jardín | ×2 |

### Cuadros que faltan en el paquete
- **Flor: "recuperación/aturdida".** Se usa `idle` aplastada con tinte y estrellitas ✦.
- **Conejito rescatado.** Es un círculo claro dibujado por código que sale saltando; el paquete sólo trae la jaula.
- **Enemigos:** no hay ciclo de caminata dedicado para la babosa (usa idle) ni cuadro de "golpe recibido" separado para el topo (usa `recover`).

---

## 4. Limitaciones conocidas

- **Resolución:** el canvas es siempre 1920×1080 y se escala con `FIT`.
  - En pantallas más chicas (p. ej. 1280×720) se ve completo, reducido.
  - En monitores con DPR > 1 el navegador puede suavizar el escalado; no hay render por DPR.
- **Dificultad ×1,15 de vida:** se redondea. En enemigos de 1–2 de vida casi no cambia nada; se nota en la Flor (5 → 6) y en los de rango veterano o élite.
- **Alcance de las semillas:** su velocidad horizontal tiene tope (260 px/s). Si la mascota está muy lejos, la semilla cae antes, pero siempre donde marca el aviso.
- **Nivel 1-3 y Mundo 2:** no se construyeron (por pedido). En el mapa figuran "próximamente".
- **Objetos de inventario:** el sistema existe, pero ninguna misión del 1-2 entrega objetos todavía.

---

## 5. Pruebas

`npm test` corre 126 pruebas:
- Niveles:
  - la ruta principal se puede recorrer sin habilidades (subidas ≤ 3 tiles, huecos ≤ 4)
  - ≥ 50 monedas alcanzables
  - las llaves no requieren habilidad
- Misiones: incluye "sin daño" y la compuerta de puerta.
- Progresión y guardado: migración v1 → v2, monedas cobradas una sola vez, desbloqueos.
- Enemigos: poses, avisos, escalado de dificultad, fases de la Flor.
- IA y utilidades: `StateMachine`, zonas de raíces, trayectorias de semillas, `ObjectPool`, inventario y recompensas.

Además se verificó en el navegador, con el simulador de desarrollo (`window.SIM`), el recorrido completo del 1-2:
1. palanca, llaves, placa, huellas, rescate
2. Flor Devoradora: 6 golpes y fase 2 a 3 de vida
3. apertura de la arena y de la puerta
4. pantalla de resultados y guardado
