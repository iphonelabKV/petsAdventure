# Compilación y despliegue

Salchilandia se publica como **sitio estático** en **Cloudflare Workers** usando **Static Assets**, en el **plan gratuito**.

- **Stack:** GitHub + Vite + Phaser + Cloudflare Workers.
- **No se usa Cloudflare Pages.**
- **No hay código de servidor.** El Worker sólo sirve los archivos de `dist/`.
- **La partida se guarda en el navegador del jugador** (LocalStorage).

> **Estado:** la configuración está lista y verificada localmente (`npm run build`, `npm run preview`, `npm run cf:dev`, `npm run cf:check`). **Todavía no se publicó.** La primera publicación necesita una cuenta de Cloudflare y la autorización del responsable del proyecto.

---

## 1. Requisitos

| Herramienta | Versión |
|---|---|
| Node.js | 20.19 o superior (probado con 22) |
| npm | el que trae Node |
| Git | cualquiera reciente |
| Cuenta de Cloudflare | gratuita; sólo para publicar |

Wrangler (la herramienta de Cloudflare) se instala como dependencia de desarrollo con `npm ci`. No hace falta instalarlo aparte.

## 2. Instalación local

```bash
git clone https://github.com/iphonelabKV/petsAdventure.git
cd petsAdventure
npm ci
npm run dev        # http://localhost:5173
```

| URL local | Qué muestra |
|---|---|
| `http://localhost:5173/` | Portal (inicio) |
| `http://localhost:5173/jugar/` | Juego |
| `http://localhost:5173/jugar/?level=molino-abandonado` | Atajo de desarrollo: abre un nivel al tocar Jugar en la selección |
| `http://localhost:5173/jugar/?debug=1` | Hitboxes y velocidades |

## 3. Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga |
| `npm test` | Pruebas automáticas (Vitest) |
| `npm run build` | Genera las páginas (`site/`), compila a `dist/` y verifica la salida (`check:dist`) |
| `npm run preview` | Sirve `dist/` con Vite (`http://localhost:4173`) |
| `npm run check:dist` | Verifica que `dist/` no tenga archivos privados ni secretos y que respete los límites de Cloudflare |
| `npm run cf:dev` | Sirve `dist/` con el runtime de Cloudflare (aplica `_headers` y la 404). Correr antes `npm run build` |
| `npm run cf:check` | `wrangler deploy --dry-run`: valida la configuración sin publicar ni pedir cuenta |
| `npm run deploy` | Compila y publica con Wrangler (necesita cuenta; **no usar sin autorización**) |
| `npm run portal:pages` | Regenera las páginas HTML desde `portal/site.config.js` |
| `npm run portal:assets` | Regenera las imágenes del portal desde el arte del juego |
| `npm run art` | Regenera el arte del juego desde los paquetes `PATARIA_*` |

## 4. Configuración

### 4.1 `wrangler.jsonc`

```jsonc
{
  "name": "petsadventure",
  "compatibility_date": "2026-12-06",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page",
    "html_handling": "auto-trailing-slash"
  },
  "workers_dev": true,
  "preview_urls": true
}
```

- **Sin `main`:** no hay código de Worker. Todas las respuestas salen de los recursos estáticos.
  - En el plan gratuito esas peticiones son ilimitadas y no consumen la cuota de Workers.
- **El portal es multipágina, no una SPA:** cada sección es un `index.html` propio.
  - Con `auto-trailing-slash`, `/jugar/` sirve `dist/jugar/index.html` y `/jugar` redirige a `/jugar/`.
  - No se usa el modo `single-page-application`: una ruta inexistente responde **404** con `dist/404.html`, que no se indexa.
- **`compatibility_date`:** fecha de creación del proyecto. Cambiarla sólo a propósito.

### 4.2 `public/_headers`

Cabeceras que Cloudflare aplica a los recursos estáticos:

- **Seguridad:** `Content-Security-Policy` (sólo scripts propios), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` y `Permissions-Policy`.
- **Caché:**
  - `/_app/*`: código compilado con hash, caché permanente.
  - `/assets/*` y `/portal/*`: arte sin hash, un día con revalidación.

Vite copia el archivo a `dist/_headers`, que no se sirve como archivo.

### 4.3 Variables de entorno (opcionales)

| Variable | Dónde | Efecto |
|---|---|---|
| `SITE_URL` | Workers Builds (variables de compilación) | URL pública, por ejemplo `https://petsadventure.<subdominio>.workers.dev`. Con ella `npm run build` genera Open Graph con URLs absolutas, `<link rel="canonical">` y `sitemap.xml` (y lo anuncia en `robots.txt`). |

Workers Builds expone `WORKERS_CI_COMMIT_SHA`. El portal lo usa para mostrar el commit de la versión publicada.

**No hay credenciales en el repositorio.** Nunca guardar tokens ni claves en archivos versionados.

## 5. Primer despliegue

### 5.1 Crear la cuenta

1. Crear una cuenta gratuita en <https://dash.cloudflare.com/sign-up>.
2. En **Workers & Pages** elegir un subdominio `*.workers.dev`. Ese nombre forma la URL pública.

### 5.2 Opción A: desde la computadora (manual)

```bash
npx wrangler login        # abre el navegador para autorizar (lo hace el responsable)
npm run build
npx wrangler deploy
```

Wrangler muestra la URL publicada: `https://petsadventure.<subdominio>.workers.dev`.

### 5.3 Opción B: Workers Builds (recomendada, publicación continua)

1. En el panel: **Workers & Pages → Create → Import a repository**.
2. Conectar GitHub y elegir `iphonelabKV/petsAdventure`.
3. Completar la configuración:

   | Campo | Valor |
   |---|---|
   | Worker name | `petsadventure` (tiene que coincidir con `name` en `wrangler.jsonc`, o la compilación falla) |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |
   | Non-production branch deploy command | `npx wrangler versions upload` |
   | Root directory | `/` (raíz del repositorio) |

4. Opcional: en **Variables** de compilación, agregar `SITE_URL` con la URL pública.
5. Guardar.

**Qué pasa después:**

- **Rama `main`:** cada push compila, publica y promueve la versión.
- **Otras ramas** (por ejemplo `feature/web-portal`): se crea una versión con su propia URL de prueba, sin tocar la versión publicada.

Workers Builds instala las dependencias con `npm ci` y usa la versión de Wrangler de `package.json`.

## 6. Despliegues de prueba

- **Con Workers Builds:** cada push a una rama que no es `main` sube una versión con URL propia (`preview_urls: true`).
- **A mano:**

  ```bash
  npm run build
  npx wrangler versions upload
  ```

  Crea una versión con URL de prueba sin promoverla.

## 7. Publicar actualizaciones

1. Trabajar en una rama, por ejemplo `feature/...`.
2. Correr `npm test` y `npm run build`.
3. Revisar la versión de prueba.
4. Fusionar a `main`, previa autorización. Workers Builds publica solo.
5. Agregar la entrada correspondiente en `portal/content/changelog.js` y, si cambia el estado, en `portal/content/roadmap.js`.
6. Subir `version` en `package.json`.

## 8. Restaurar una versión anterior

- **Desde el panel:** Worker `petsadventure` → **Deployments**. Elegir una versión anterior y usar **Rollback**.
- **Por consola:**

  ```bash
  npx wrangler deployments list
  npx wrangler rollback            # vuelve a la versión anterior
  ```

- **En Git:** el punto de restauración del juego estable es la etiqueta `world1-estable`.

## 9. Diagnóstico de errores

| Síntoma | Causa probable | Solución |
|---|---|---|
| La compilación de Workers Builds falla con un error de nombre | El nombre del Worker no coincide con `wrangler.jsonc` | Usar `petsadventure` en ambos |
| `check:dist` falla | Se coló un archivo privado o pesado en `public/` | Sacarlo de `public/` (los originales van en `PATARIA_*`, fuera de `public/`) |
| La página carga pero el juego no | Ruta de assets o CSP | Ver la consola. Los assets van con ruta absoluta (`/assets/...`). Probar con `npm run cf:dev`, que aplica las cabeceras reales |
| `/seccion` sin barra da 307 | Es lo esperado (`auto-trailing-slash`) | Enlazar con barra final: `/jugar/` |
| La partida no aparece en el sitio publicado | LocalStorage es por dominio | Exportar la partida en local e importarla en el sitio (página Jugar) |
| Error 1027 | Se superó la cuota diaria de Workers (sólo si hay código de Worker) | No aplica a este sitio, que no tiene código de Worker |

## 10. Límites del plan gratuito (diciembre de 2026)

Fuente: <https://developers.cloudflare.com/workers/platform/limits/>.

| Límite | Plan gratuito | Salchilandia hoy |
|---|---|---|
| Archivos por versión | 20.000 | ≈ 230 (ver `npm run check:dist`) |
| Tamaño por archivo | 25 MiB | el mayor es el chunk de Phaser (≈ 1,2 MB) |
| Peticiones a recursos estáticos | gratis e ilimitadas | — |
| Peticiones a código de Worker | 100.000 por día | no hay código de Worker |
| Reglas en `_headers` | 100 | 4 |

## 11. Servicios futuros de Cloudflare (no implementados)

Nada de esto existe todavía, ni genera costos. Queda documentado para cuando haga falta:

| Servicio | Para qué serviría |
|---|---|
| Workers (API) | Endpoints propios, por ejemplo `/api/*`, con `run_worker_first` sólo en esas rutas |
| D1 (SQL) | Ranking mundial, estadísticas de jugadores |
| KV | Configuración remota, eventos temporales |
| R2 | Archivos grandes (videos, paquetes de arte) |
| Durable Objects | Funciones en tiempo real (multijugador, eventos coordinados) |
| Autenticación (Access o terceros) | Cuentas y guardado en la nube |

**Reglas para sumar cualquiera:**

- Mantener el guardado local como base.
- Agregar el código de Worker sólo para las rutas que lo necesiten.
- Revisar sus límites gratuitos antes de activarlo.
