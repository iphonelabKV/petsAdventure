# Portal web

El portal oficial y el juego son **un mismo sitio estático**, multipágina, compilado con Vite.

- **Phaser se carga sólo en `/jugar/`.**
- **Despliegue:** [DEPLOYMENT.md](DEPLOYMENT.md).
- **Arquitectura del juego:** [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 1. Estructura

```
site/                     páginas HTML (generadas; raíz de Vite)
  index.html  jugar/  historia/  personajes/  mundos/  manual/  bestiario/
  armamento/  galeria/  novedades/  roadmap/  documentacion/  creditos/  404.html
portal/
  site.config.js          secciones: ruta, título, descripción (SEO), menú
  main.js                 entrada: cabecera, pie y carga diferida de la sección
  build.js                versión / commit / fecha de la compilación
  pages/<sección>.js      una función render(main) por sección
  components/             dom.js (sin innerHTML), layout, pageHero,
                          gameSession (ciclo de vida de Phaser), saveTools,
                          markdown/ (parse.js puro + render.js)
  data/gameData.js        vista del portal sobre src/data (pura, probada)
  content/                textos editoriales provisionales, roadmap, novedades,
                          galería, créditos, registro de documentos
  content/editorial/      aquí van los .md del paquete PATARIA_WEB_PORTAL
  styles/portal.css       estilo medieval (madera, oro, pergamino)
public/portal/            imágenes del portal (generadas desde el arte del juego)
scripts/portal/           generate-pages, prepare-portal-assets, check-dist
```

## 2. Decisiones

| Decisión | Motivo |
|---|---|
| **Multipágina, sin framework** | Cada sección tiene su HTML con título y descripción propios (SEO, enlaces compartibles). La navegación descarta la página entera: no quedan listeners ni timers de una sección en otra. No hace falta React ni similares para contenido mayormente estático. |
| **Páginas generadas desde `site.config.js`** | Una sola fuente para rutas, títulos, menú y entradas de Vite. `npm run build` las regenera. |
| **Datos del juego como fuente** | Personajes, armas, bestiario, mundos y controles se leen de `src/data`. Nada se copia a mano, así que el portal no puede quedar desactualizado respecto del juego. |
| **`dom.js` sin `innerHTML`** | Todo el texto entra con `textContent`. Imposible inyectar HTML. |
| **Markdown propio** | Parser puro de unas 200 líneas (sin dependencias) que produce un árbol de datos. El render crea sólo elementos de una lista cerrada. El HTML escrito dentro del Markdown se muestra como texto. Los enlaces `javascript:`, `data:` y similares se descartan. |
| **Sin fuentes externas** | Rendimiento y privacidad. Se usan serif y sans-serif del sistema. |

## 3. Integración con el juego (`/jugar/`)

- **`src/main.js`** ya no crea el juego al importarse. Exporta `createGame(host)` y `destroyGame()`, con una sola instancia garantizada.
- **`portal/components/gameSession.js`:**
  - importa el juego con `import()`, que trae el chunk de Phaser sólo en esta página;
  - muestra la carga real (eventos `salchilandia:load-progress` y `salchilandia:ready` del `PreloadScene`);
  - **pausa** el bucle de Phaser cuando el juego pierde el foco y lo reanuda al volver;
  - en `stop()` destruye Phaser (`game.destroy(true)`) y quita todos los listeners que agregó;
  - se llama en `pagehide`, y al importar una partida se recrea el juego.
- **Teclado:**
  - Phaser escucha el contenedor (`input.keyboard.target`), no la ventana. Con el foco en el resto de la página, las flechas y el espacio desplazan la página normalmente.
  - Con el juego enfocado, las flechas, el espacio y PageUp/PageDown no desplazan la página.
  - `Shift+Tab` devuelve el foco a la página.
- **Pantalla completa:** se aplica al marco del juego (`requestFullscreen`). Al cambiar se llama a `scale.refresh()`.
- **Guardado:** exportar e importar en `src/systems/SaveTransfer.js` (puro, probado).
  - El archivo valida formato, versión y tipos, y migra partidas viejas con `migrate()`.
  - Pide confirmación con un resumen y respalda la partida actual en `salchilandia.save.backup`.

## 4. Contenido editorial (paquete PATARIA_WEB_PORTAL)

Copiar los `.md` a `portal/content/editorial/` con su nombre original. Aparecen solos en `/documentacion/`.

| Archivo | Dónde se usa |
|---|---|
| `LORE.md` | Arriba de la página Historia (además de la documentación) |
| `GDD.md`, `ARCHITECTURE.md` | Reemplazan a los de `docs/` en el portal |
| Resto | Documentación, grupo "Para jugadores" o "Técnica" |

**Textos provisionales que el paquete debería reemplazar:**

- `portal/content/catalog.js`: resúmenes y personalidad de las mascotas, nombres de jefes futuros.
- `portal/content/credits.js`: nombres de personas, autoría y licencia del arte.
- `portal/pages/story.js`: la historia de Jumper Wire Estanito.

**Imágenes definitivas:** se reemplazan con el mismo nombre de archivo.

| Recurso | Archivo |
|---|---|
| Retratos | `public/portal/img/pets/<id>-portrait.webp`, `<id>-pose.webp` |
| Open Graph | `public/portal/img/og-image.jpg` (1200×630) |
| Favicon | `public/favicon-32.png`, `public/apple-touch-icon.png` |
| Banners de mundos | agregar la ruta en `WORLD_BANNERS` (`portal/content/catalog.js`) |
| Logo | hoy es texto con estilo. Para un logo en imagen, cambiar `brand` en `portal/components/layout.js` |

**Regenerar con el arte del juego:** `npm run portal:assets`.

## 5. Agregar o cambiar contenido

| Qué | Dónde |
|---|---|
| Nueva sección | `portal/site.config.js` + `portal/pages/<id>.js` + entrada en `PAGE_MODULES` (`portal/main.js`). Después correr `npm run portal:pages`. |
| Roadmap | `portal/content/roadmap.js` (estados: `available`, `inProgress`, `planned`) |
| Novedades | `portal/content/changelog.js` (sin inventar fechas ni versiones) |
| Galería | `portal/content/gallery.js` (con `world`) + `npm run portal:assets`. Capturas reales en `docs/capturas/nivel_<mundo>-<nivel>/` (con `SIM.shot`) |
| Estado del proyecto, mundos disponibles, niveles, enemigos, jefes | **No se escribe a mano:** sale de `src/data` vía `portal/data/gameData.js` (`projectStatus`, `worldList`, `bestiary`). El pie recibe el estado al compilar (`BUILD.stage`). `tests/portal.test.js` lo verifica |
| Relato, mecánicas, portada y fragmento de un mundo | `WORLD_STORIES`, `WORLD_MECHANICS`, `WORLD_BANNERS` (sólo arte del juego), `WORLD_FRAGMENTS` en `portal/content/catalog.js` |
| Imagen de un enemigo o jefe | sale de su atlas con `npm run portal:assets`; un jefe nuevo necesita su cuadro en `bossFrames` (el script falla si falta) |
| Controles | `src/data/controls.js`. Cambia el juego y el manual a la vez; `tests/controls.test.js` verifica que coincidan |

## 6. Accesibilidad y diseño adaptable

- **Navegación:**
  - enlace "Saltar al contenido"
  - foco visible en todos los controles
  - menú con `aria-expanded`; "Más" se cierra con `Esc`
- **Ventanas:** diálogos (`<dialog>`) con foco atrapado y `Esc`. Barras de estadística con `role="meter"`.
- **Imágenes:** todas tienen `alt`; las decorativas, `alt=""`.
- **Contraste:** texto claro sobre madera y oscuro sobre pergamino, ≥ 7:1.
- **Movimiento:** `prefers-reduced-motion` desactiva la animación de la portada y las transiciones.
- **Móvil:**
  - el sitio se adapta a teléfonos y tablets;
  - el juego tiene controles táctiles (`src/platform/`); la página Jugar lo explica y ofrece `/juego/` a pantalla completa;
  - sin desborde horizontal de 320 a 1366 px (cabecera compacta bajo 480 px, sólo ícono bajo 340 px).
