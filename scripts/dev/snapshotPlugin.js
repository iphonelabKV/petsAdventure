import { writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Sólo `npm run dev`: recibe capturas del canvas (POST /__snapshot?name=x,
 * cuerpo = data URL PNG) y las guarda en <tmp>/salchilandia-snapshots/.
 * Sirve para revisar el arte a resolución real (Full HD) en pruebas.
 * No existe en el build de producción.
 */
export function snapshotPlugin() {
  const dir = join(tmpdir(), 'salchilandia-snapshots');
  return {
    name: 'salchilandia-snapshots',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__snapshot', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const name = (new URL(req.url, 'http://x').searchParams.get('name') ?? 'shot').replace(/[^\w-]/g, '');
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', async () => {
          await mkdir(dir, { recursive: true });
          const file = join(dir, `${name}.png`);
          await writeFile(file, Buffer.from(body.replace(/^data:image\/png;base64,/, ''), 'base64'));
          res.end(file);
        });
      });
    },
  };
}
