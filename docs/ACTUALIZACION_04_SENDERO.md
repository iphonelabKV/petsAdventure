# Actualización 04 — Mundo 2 · Nivel 4: Sendero Encantado

Paquete fuente: `PATARIA_LEVEL_04/` (docs: CLAUDE_ORDER_LEVEL_04, LEVEL_04_GDD, ART_INTEGRATION,
LEVEL_04_MANIFEST). Primer nivel del Bosque de los Susurros (`world2-level1`, datos
`sendero-encantado`). Dirección de arte oscura, bioluminiscente y cinematográfica.

## Qué se integró

| Área | Dónde |
|---|---|
| Arte (atlas enemigos, jefe, objetos; terrenos; fondos; escenas) | `scripts/art/prepare-level4.mjs` → `public/assets/world2/level4/` (`npm run art:level4`) |
| Tema `forest` (objetos, tiles, borde de pasto, agua, fondo base, fondo del santuario) | `data/art/artAssets.js` |
| Nivel y decoración | `data/levels/senderoEncantado.js`, `levels/decor/senderoEncantadoDecor.js` |
| Mundo, dificultad `forest`, misiones, objeto `spiritCrystal` | `progression/worlds.js`, `progression/difficulty.js`, `missions/index.js`, `items/index.js` |
| Escenas | `data/cutscenes/world2.json` (`intro_2_1`, `before_guardian_2_1`, `after_2_1`) |
| Rayo eléctrico | `data/weapons.js` (`SECONDARY_WEAPONS.thunderBolt`), `systems/WeaponController.js` |
| Pruebas | `tests/level4.test.js` |

### Recorrido
Zona A (sendero y mirador secreto) → B (ruinas en terrazas, rescate del espíritu) → C (pasarela alta,
sala secreta tras pared rompible) → santuario sellado por **3 runas** → arena del guardián →
puerta del santuario → portal.

### Misiones
- **Principales:** activar las 3 runas · calmar al Guardián Ciervo Místico · recuperar el cristal
  espiritual · cruzar la puerta del santuario.
- **Secundarias:** 75 monedas · 3 huellas doradas · liberar al espíritu · 2 secretos · guardián sin daño.
- Recompensa: `{ xp: 140, coins: 70, items: { spiritCrystal: 1 } }`.

### Enemigos (`pack: 'l4'`)
Slime espinoso (no se puede pisar) · Murciélago del susurro · Duende de esporas (proyectil `spore`) ·
Raicita (surge del suelo) · Búho vigía maldito (picada; veterano/élite sueltan plumas) ·
Enjambre embrujado. Rangos normal/veterano por zona; todo con comportamientos existentes.

### Minijefe: Guardián Ciervo Místico (`BOSS_TYPES.mysticStag`)
Reutiliza `ScarecrowBoss` (ahora parametrizado por `type.art`, `summonType`, `projectile`, `handsY`).
Fases: 100 % zarpazo/embestida · 60 % hojas + invoca raicitas · 30 % combos. Orbes rúnicos
(`runeOrb`). Al vencerlo aparece el cristal (`appearsOn: 'boss'`). El nivel 3 no cambia
(su invocación conserva el id `puppet`).

## Decisiones

- **Escenas con mascotas incorrectas:** las ilustraciones del paquete muestran mascotas que no son las
  nuestras. Se usan sus fondos (bosque, santuario) y encima los retratos originales de los siete
  personajes (`public/portal/img/pets/*-pose.webp`). La cinemática de luna llena no se usa (todas sus
  zonas incluyen mascotas incorrectas).
- **Fondo del tema:** `LEVEL_THEMES.<tema>.background.base` reemplaza el paisaje de Villa Patitas
  (se escala para cubrir la pantalla). Los temas sin `base` siguen igual.
- **Palancas en grupo:** `levers[].group` + `gates`: la reja se abre cuando TODAS las del grupo están
  activas (también al restaurar el intento).
- **Escena de entrada del nivel:** `cutscenes.intro` se muestra la primera vez al entrar.
  La de cierre (`after`) se muestra al volver al mapa, como en el nivel 3.
- **Rayo eléctrico (K):** arma secundaria de Jumper Wire Estanito, desbloqueada al completar
  `world2-level1` (se consulta el progreso; sin cambios en la forma del guardado, sigue la v3).
  Antes de eso K muestra "La chispa todavía duerme…". La evolución eléctrica completa sigue
  `implemented: false`.
- No se implementó el compañero autónomo. Los niveles 1–3 no se modificaron.

## Cómo probar

```bash
npm run dev
```
Abrir `http://localhost:5173/jugar/`, elegir el Mundo 2 en el mapa (requiere el nivel 3 completo) o,
en la consola de desarrollo:
```js
await SIM.start('jumperWireEstanito', { levelId: 'world2-level1' }); SIM.resume();
```
Pruebas y compilación: `npm test` (190) · `npm run build`.

## Próximo paso
Nivel 5 — *Raíces profundas* (`world2-level2`, figura como "próximamente"). No iniciado.
