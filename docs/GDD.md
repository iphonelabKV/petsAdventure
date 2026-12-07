# Salchilandia — Documento de diseño (GDD)

Documento vivo de diseño de juego. Las reglas de implementación están en [CLAUDE.md](../CLAUDE.md)
y la arquitectura en [ARCHITECTURE.md](ARCHITECTURE.md). Este documento dice **qué** es el juego.
Cada actualización dice **cómo** se construyó: [ACTUALIZACION_02_JARDINES.md](ACTUALIZACION_02_JARDINES.md)
y [ACTUALIZACION_03_MOLINO.md](ACTUALIZACION_03_MOLINO.md).

---

## 1. Resumen

- **Género:** platformer 2D lateral con exploración, acción ligera y obstáculos que se resuelven con las habilidades de cada mascota.
- **Tono:** tierno, aventurero, fantástico y familiar.
- **Historia:** Pataria está protegida por la **Gran Huella**. Una fuerza oscura la rompe en cinco fragmentos y los esparce por el reino. Un equipo de mascotas sale a recuperarlos.
- **Formato:** 1 jugador, una mascota activa a la vez, cambio de mascota durante el nivel.
- **Tamaño:** 5 mundos × 3 niveles, con un jefe por mundo.

---

## 2. Estructura del mundo

| Mundo | Nombre | Niveles | Jefe | Fragmento | Estado |
|---|---|---|---|---|---|
| 1 | Villa Patitas | 1-1 Campo de entrenamiento · 1-2 Los jardines perdidos (minijefe Flor Devoradora) · 1-3 El molino abandonado | Espantapájaros encantado | Esmeralda de la Vida | **Completo** |
| 2 | Bosque de los Susurros | — | Guardián de las raíces | — | Sin desarrollar |
| 3 | Costa de las Mareas | — | Capitán Pulpo | — | Sin desarrollar · llega el compañero IA (§7) |
| 4 | Montañas de Cristal | — | Golem de hielo | — | Sin desarrollar |
| 5 | Reino de las Sombras | — | Rey de las Sombras | — | Sin desarrollar |

Un mundo cuenta como **completado** cuando están terminados sus tres niveles y vencido su jefe. Recién ahí se desbloquea el mundo siguiente.

### Narrativa entre niveles
Hay escenas narrativas con ilustración y diálogo (`src/data/cutscenes/*.json`):

| Escena | Cuándo se ve |
|---|---|
| `after_1_2` — Rumbo al molino | Al terminar el 1-2 |
| `before_boss` — El corazón del molino | Al entrar a la arena del Espantapájaros |
| `after_1_3` — La Esmeralda de la Vida | Al terminar el 1-3; presenta el Bosque de los Susurros |

- Cada escena se ve completa la primera vez.
- Las que ya se vieron se pueden saltar con ESC y repetir desde el mapa (botón **Historia** o tecla H).

---

## 3. Personajes

Siete mascotas jugables. Cada una tiene una habilidad (Q) y un arma (J).

| Mascota | Aspecto | Rol | Habilidad (Q) | Arma (J) |
|---|---|---|---|---|
| Alma | Salchicha marrón clara | **Fuerza**: rompe obstáculos | Embestida: rompe paredes débiles | Martillo: lento, pesado, rompe paredes |
| Zulu | Salchicha gris | Rastreadora | Rastreo: revela plataformas ocultas | Ballesta: virote a distancia |
| Lilo | Salchicha marrón oscura | **Exploradora ágil** | Impulso: dash horizontal | Dagas: golpes rápidos y cortos |
| Paloma | Border collie negra y blanca | Estratega | Llamado: activa mecanismos lejanos | Escudo: boomerang que atraviesa enemigos |
| Jumper Wire Estanito | Gato gris | **Campeón acróbata** (el más fuerte) | Doble salto (pasiva) | Espada mágica |
| Manchis | Felina guardiana | Soporte | Ronroneo: cura (2 usos) | Orbes: proyectil mágico |
| Poli | Gata de carácter agrio | Precisión | Trepar paredes (pasiva) | Garras: zarpazos muy rápidos |

### Cambio de roles entre Alma y Lilo (actualización 03)
- **Alma** pasó a ser la mascota de fuerza: Embestida y martillo, más lenta.
- **Lilo** pasó a ser la exploradora ágil: Impulso y dagas, más rápida.
- No cambiaron su aspecto, sus ids ni las partidas guardadas.

### Jumper Wire Estanito
- Es la mascota más fuerte: el salto más alto del roster, doble salto, gran velocidad y control aéreo, y la espada (≈25 % más daño por segundo que la segunda arma).
- **Evolución eléctrica:** está prevista en sus datos (`evolution: jumperElectric`, desde el Mundo 2) y todavía no está implementada.

### Reglas de diseño
- Vida **compartida** del equipo: 3 corazones. Cambiar de mascota no la reinicia.
- Los túneles de 1 tile son sólo para las salchichas (Alma, Zulu y Lilo).
- **Ninguna ruta obligatoria exige una mascota o un arma concreta**: las habilidades abren atajos, secretos y coleccionables opcionales.

---

## 4. Combate y armas

- **J** ataca con el arma de la mascota activa. **K** está reservada para un ataque secundario futuro.
- Cada ataque tiene tres fases: **preparación → golpe activo → recuperación**. Un mismo golpe daña a cada enemigo una sola vez.
- Los proyectiles se reciclan en un pool y tienen tiempo de vida.
- El pisotón sigue funcionando como en los niveles 1 y 2.

| Arma | Tipo | Daño | Cadencia | Particularidad |
|---|---|---|---|---|
| Martillo (Alma) | Cuerpo a cuerpo | 2 | 900 ms | Rompe paredes débiles |
| Dagas (Lilo) | Cuerpo a cuerpo | 1 | 380 ms | Muy corto alcance |
| Ballesta (Zulu) | Proyectil | 1 | 650 ms | Recto, a distancia |
| Escudo (Paloma) | Boomerang | 1 | 950 ms | Atraviesa y vuelve |
| Espada (Jumper) | Cuerpo a cuerpo | 2 | 525 ms | La de más DPS |
| Orbes (Manchis) | Proyectil | 1 | 600 ms | Trayectoria ondulada |
| Garras (Poli) | Cuerpo a cuerpo | 1 | 330 ms | La más rápida |

Valores en `src/data/weapons.js`.

---

## 5. Nivel 1-3 — El molino abandonado

Cinco zonas en un único recorrido de 324 tiles:

1. **Campos dorados:** exterior, presentación de los enemigos acorazados.
   - Checkpoint 1 al final.
2. **Interior del molino:** palanca y ascensor, engranajes vivientes y sala secreta tras una pared débil (Alma o el martillo).
3. **Catacumbas:** zona oscura, placa de presión, topos y espíritus.
   - Checkpoint 2 al final.
4. **Torre del viento:** ventilador con corriente de aire ascendente que se enciende con una palanca, puente móvil y núcleo del molino.
   - Checkpoint 3 antes del jefe.
5. **Arena del jefe y salida.**

### Misiones
- **Principales:**
  - 4 engranajes
  - 3 mecanismos (ascensor, ventilador, placa)
  - activar el núcleo con los engranajes
  - vencer al Espantapájaros
  - recoger la Esmeralda
  - salir por la puerta
- **Secundarias:**
  - 75 monedas
  - 3 huellas doradas
  - 2 rescates
  - sala secreta
  - jefe sin recibir daño

**Recompensa de cierre:** 120 XP, 60 monedas y la **Esmeralda de la Vida**.
- La Esmeralda se entrega una sola vez.
- Las cifras del paquete (500 XP / 250 monedas) se ajustaron a la economía de los niveles 1 y 2.

### Enemigos nuevos
| Enemigo | Comportamiento | Cómo vencerlo |
|---|---|---|
| Slime acorazado | Patrulla; su frente está blindado | Desde atrás, desde arriba o en su recuperación |
| Cuervo veterano | Dos picadas encadenadas | Esperar la segunda picada |
| Topo acorazado | Se entierra y emerge | Cuando está afuera |
| Muñeco de paja | Zarpazo con aviso | Después del zarpazo |
| Engranaje viviente | Rueda y queda aturdido | Pisotón sólo en su recuperación (aturdido) |
| Espíritu del molino | Flota y dispara fuegos fatuos | A distancia o saltando |

### Jefe — Espantapájaros encantado
Tiene tres fases según la vida que le queda:
- **100–65 %:** golpe con salto y onda expansiva, y zarpazo.
- **65–30 %:** suma abanicos de hojas y ráfagas de viento.
- **30–0 %:** combos e invocación de hasta 2 muñecos de paja a la vez.

Reglas del combate:
- Sólo recibe daño en su ventana de recuperación, después de cada ataque.
- Al vencerlo desaparecen sus ataques y sus invocaciones, aparece la Esmeralda y se abren los portones.

---

## 6. Progresión y guardado

- Guardado local, versión 3. Incluye:
  - niveles, misiones y coleccionables
  - monedas y XP por mascota
  - inventario
  - escenas vistas (`cutscenesSeen`)
  - mundos completados (`worldsCompleted`)
- Las migraciones nunca borran una partida.

---

## 7. Futuro: compañero IA (desde el Mundo 3)

Desde el **Mundo 3 — Costa de las Mareas** llega un **compañero IA secundario**: un segundo personaje que acompaña a la mascota activa controlado por la computadora.

- **Lo que hace:** sigue al jugador, ayuda un poco en combate y espera en bordes y huecos.
- **Lo que no hace:**
  - no resuelve obstáculos de habilidad
  - no junta coleccionables
  - no tiene vida propia que el jugador deba cuidar
- **Estado:** **preparado, no implementado.**
  - La configuración está en `src/data/companionAi.js` (`implemented: false`, `unlockWorld: 'world3'`), con los pasos de implementación documentados en el archivo.
  - `isCompanionAiEnabled()` devuelve `false` en todos los mundos hasta que se implemente.

---

## 8. Fuera de alcance por ahora

- Contenido del Mundo 2 en adelante (niveles, enemigos y jefe).
- Refugio de Pataria (hub) y escena de pausa.
- Ataque secundario (K) y evolución eléctrica de Jumper.
- Integración con Tiled.
