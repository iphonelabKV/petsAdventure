# Actualización 05 — Mundo 2 · Nivel 5: Sendero Encantado II

Paquete fuente: `PATARIA_LEVEL_05/` (README, docs/IMPLEMENTACION.md, assets-manifest.json).
Nivel `world2-level2` (datos `sendero-lunar`). El paquete pide el mismo título que el nivel 4, así que
se conserva el nivel 4 y este se llama **Sendero Encantado II**.

En el repositorio se copiaron sólo el README, la documentación, el manifiesto y el arte nuevo.
No se copiaron las referencias de cinemática (`*_NO_PUBLICAR`, con mascotas ajenas) ni los duplicados de respaldo.

## Qué se integró

| Área | Dónde |
|---|---|
| Arte: Liria (11 cuadros), piezas del tileset, 4 tiras de efectos, fondo lunar, 3 escenas | `scripts/art/prepare-level5.mjs` → `public/assets/world2/level5/` (`npm run art:level5`) |
| Tema `moonpath` (= bosque del 04 + fondo lunar, santuarios, cristales, brasero, santuario de Liria) | `data/art/artAssets.js` |
| Animaciones de efectos `fx-shield`, `fx-reflect`, `fx-wind`, `fx-conductor` | `FX_ANIMATIONS` + `core/AnimationRegistry.js` |
| Nivel y decoración | `data/levels/senderoLunar.js`, `levels/decor/senderoLunarDecor.js` |
| Dificultad `moonpath`, misiones, objeto `stormCore`, escenas | `progression/difficulty.js`, `missions/index.js`, `items/index.js`, `cutscenes/world2.json` |
| Pruebas | `tests/level5.test.js` |

### Recorrido (10–15 min)
A sendero lunar (tutorial de viento y escudo) → B terrazas y puentes sobre raíces (rutas alta/baja) →
C antesala (secreto tras pared agrietada) → D santuario aéreo con **Liria** → puerta → portal.

### Misiones
- **Principales:** 4 santuarios de viento · 3 cristales conductores · liberar a Liria · núcleo de la
  tormenta · cruzar el santuario. El núcleo es un objeto de misión, no un fragmento de la Gran Huella.
- **Secundarias:** 80 monedas · 3 huellas · 2 secretos · Liria sin daño.
- Recompensa: `{ xp: 155, coins: 75, items: { stormCore: 1 } }` (nivel 4: 140/70).

## Paloma (sin cambiar atlas, apariencia ni arma)
- **Q contextual** (`abilities/CommandAbility.js`): si hay un receptor cerca → Llamado (como siempre,
  el nivel 1 sigue igual); si no → **escudo de viento** de 1,2 s hacia donde mira. Bloquea los
  proyectiles de frente; en los primeros 0,25 s refleja **uno** (el reflejado daña al primer enemigo
  y no vuelve a reflejarse). De cara a una ráfaga de Liria, corta el empuje. Cooldown propio de 5 s
  (`AbilitySystem.commit(…, cooldownMs)`).
- **Planeo** (pasivo): en el aire, mantener SALTO mientras cae limita la caída a 70 px/s hasta 1,3 s,
  una vez por salto; se recupera al aterrizar. Efecto `fx-wind` sobre la pose de salto/caída.
- Ayuda de controles actualizada (`data/controls.js`). Paloma nunca es obligatoria.

## Viento y electricidad
- **Santuarios de viento:** palancas con arte propio (`art: 'windShrine'`) que encienden una
  corriente (`fans`, ya existentes). Las corrientes nacen **sobre plataformas apartadas** del camino:
  son atajos opcionales a la ruta alta, al puente secreto y a cornisas.
- **Cristales conductores** (`conductor: true`): se activan con E o con el **rayo de Jumper** (K,
  `energizes`), que no se desbloquea otra vez. Las palancas cuentan en su propia misión (`missionTarget`).
- Los 4 santuarios abren la reja del viento y los 3 cristales la de la tormenta (grupos de palancas).

## Enemigos (especies del 04, variantes por comportamiento)
`enemies[].pattern` elige otro patrón de la misma especie (sin arte nuevo):
slime `anticipate` (salto con aviso largo) · murciélago `twin` (picado doble) · raicita `warned`
(viaja bajo tierra y avisa en el suelo) · búho `gale` (dispara ráfagas `windGust`). Avisos ≥ 0,6 s.

## Liria, la Lechuza del Sendero (minijefe)
`BOSS_TYPES.liria`, reutiliza `ScarecrowBoss`. Fase 1: picado con marca de aterrizaje + descanso
vulnerable (2,2 s) y vuelo rasante. Fase 2 (50 %): suma ráfaga de viento con señal y abanico de
ráfagas (bloqueables). Sin invocaciones. Vida 22 (ciervo: 19). Fondo de la arena oscurecido para
leerla. El jefe del mundo queda para el nivel 6.

## Dificultad
Perfil `moonpath` = nivel 4 × vida 1,10 · daño 1,05 · velocidad 1,03 (mismos avisos y alcance).

## Cómo probar
```bash
npm run dev
```
`http://localhost:5173/jugar/` → mapa → Mundo 2 → Sendero Encantado II (requiere el nivel 4). O en la consola:
```js
await SIM.start('paloma', { levelId: 'world2-level2' }); SIM.resume();
```
Verificado en el navegador:
- con Paloma: corriente, planeo, bloqueo, reflejo, daño por la espalda y cooldown;
- con Jumper: un cristal energizado con el rayo y otro con E;
- rejas, Liria en sus fases, núcleo, puerta, resultados y escena final;
- el Llamado del nivel 1 sigue funcionando.

`npm test` (202) · `npm run build`.

## Próximo paso
Nivel 6, *El Árbol Ancestral* (`world2-level3`, jefe del Mundo 2): figura como "próximamente". No
iniciado. El sonido queda para después de los niveles 4–6.
