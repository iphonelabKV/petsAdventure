# Android (Capacitor): preparación y pasos futuros

> **Estado:** preparado, **no implementado**. No hay proyecto `android/`, no hay
> dependencias de Capacitor instaladas y **no se publica ni distribuye ningún APK**.
> Este documento describe lo que ya está listo en el código y cómo armar la app
> cuando se decida.

## Lo que ya está listo

| Necesidad | Dónde está | Cómo funciona |
|---|---|---|
| Juego sin el portal | `app/` + `vite.app.config.js` | `npm run build:app` → `dist-app/` con rutas relativas (`base: './'`): funciona desde `https://localhost` (Capacitor), `file://` o una subcarpeta. |
| Una sola fuente | `src/main.js` | El portal (`/jugar/`), la página `/juego/` y la app usan el mismo `createGame()`. No hay copias del juego. |
| Sin conexión | `dist-app/` | Todo el arte, la música y el código van dentro de la app (184 archivos, ~25 MiB). No se pide nada a internet. |
| Partidas persistentes | `SaveSystem` (localStorage `salchilandia.save`) | El WebView de Android guarda localStorage en los datos de la app; sobrevive a cierres y actualizaciones. `app/boot.js` pide `navigator.storage.persist()`. Exportar/Importar partida sigue disponible desde el portal. |
| Preferencias de sonido | `AudioManager` (localStorage) | Volúmenes y silencio se guardan igual que en la web. |
| Pausa al minimizar | `src/platform/pause.js` (`pauseWhenHidden`) | `visibilitychange` (que el WebView dispara al pasar a segundo plano) duerme el bucle de Phaser y pausa el audio; al volver se reanuda. La pausa es por motivos: no se reanuda si otro motivo (menú táctil, vertical) sigue activo. |
| Controles táctiles | `src/platform/TouchControls.js` | Palanca, saltar, atacar, habilidad, usar, cambiar, ataque secundario (si está desbloqueado), pausa y pantalla completa. Multitouch. Envían las mismas teclas que el teclado: no hay lógica duplicada. |
| Orientación | `TouchControls` + `display.js` | En vertical el juego se pausa y pide girar. Al pasar a pantalla completa intenta bloquear horizontal (`screen.orientation.lock`). En la app se fija además en el manifiesto (abajo). |
| Botón Atrás | `app/boot.js` | Si existe el plugin `App` de Capacitor, "atrás" equivale a `Esc` (volver / mapa). En la web no hace nada. |
| Configuración | `capacitor.config.json` | `webDir: dist-app`, esquema `https`, sin contenido mixto, depuración del WebView apagada. **`appId` es provisional** (`ar.salchilandia.game`): elegir el definitivo antes del primer build, después no se puede cambiar en Play Store. |

`.gitignore` ya excluye `dist-app/` y `android/`.

## Pasos para crear la app (cuando se autorice)

1. Instalar dependencias (requiere aprobación; agrega paquetes al proyecto):
   ```bash
   npm install @capacitor/core @capacitor/android @capacitor/app
   npm install -D @capacitor/cli
   ```
2. Compilar el juego y crear el proyecto nativo:
   ```bash
   npm run build:app
   npx cap add android
   npx cap sync android
   ```
3. En `android/app/src/main/AndroidManifest.xml`, en la `<activity>` principal:
   `android:screenOrientation="sensorLandscape"` y
   `android:configChanges="orientation|screenSize|keyboardHidden|keyboard|navigation"`.
4. Pantalla completa inmersiva (opcional): plugin `@capacitor/status-bar` o
   `WindowInsetsControllerCompat` en `MainActivity`. El CSS ya respeta las zonas
   seguras (`env(safe-area-inset-*)`).
5. Probar en un dispositivo: `npx cap run android` (o abrir en Android Studio).
6. Firmar y generar el APK/AAB **sólo cuando el usuario lo decida**. Las claves de
   firma nunca se versionan.

## Lista de verificación en dispositivo

- [ ] Arranca sin conexión (modo avión) y carga los niveles 1–6.
- [ ] Partida: jugar, cerrar la app desde recientes, abrir: el progreso sigue.
- [ ] Minimizar en pleno nivel: se pausa la música y el juego; al volver continúa.
- [ ] Girar a vertical: pausa y aviso; a horizontal: continúa.
- [ ] Botón Atrás en un nivel: abre el mapa (igual que `Esc`).
- [ ] Multitouch: correr + saltar + atacar a la vez.
- [ ] Sonido: ajustes (botón Ⅱ → Sonido) se conservan entre sesiones.
- [ ] Rendimiento: 60 FPS estables en el nivel 6 (el más pesado).
