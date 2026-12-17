import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';

for (const app of ['admin', 'storefront']) {
  if (process.argv[2] && process.argv[2] !== app) continue;
  const localFile = app === 'admin' ? new URL('../.env.admin', import.meta.url) : new URL('../.env.storefront', import.meta.url);
  let local = {};
  try { local = parseEnv(await readFile(localFile, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const config = {
    'api-base-url': 'VITE_API_BASE_URL',
    'map-tile-url': 'MAP_TILE_URL',
    'map-attribution': 'MAP_ATTRIBUTION',
    'map-center-lat': 'MAP_CENTER_LAT',
    'map-center-lon': 'MAP_CENTER_LON',
  };
  const template = await readFile(new URL(`../projects/${app}/src/index.html`, import.meta.url), 'utf8');
  const output = new URL(`../.angular/config/${app}/`, import.meta.url);
  await mkdir(output, { recursive: true });
  let html = template;
  for (const [name, key] of Object.entries(config)) {
    const adminOverride = app === 'admin' && key === 'VITE_API_BASE_URL'
      ? process.env.VITE_ADMIN_API_BASE_URL
      : undefined;
    const escaped = (adminOverride ?? process.env[key] ?? local[key] ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    html = html.replace(`name="${name}" content=""`, () => `name="${name}" content="${escaped}"`);
  }
  await writeFile(new URL('index.html', output), html);
}
