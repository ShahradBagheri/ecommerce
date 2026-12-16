import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';

for (const app of ['admin', 'storefront']) {
  if (process.argv[2] && process.argv[2] !== app) continue;
  const localFile = app === 'admin' ? new URL('../.env.admin', import.meta.url) : new URL('../../store-frontend/.env', import.meta.url);
  let local = {};
  try { local = parseEnv(await readFile(localFile, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const adminOverride = app === 'admin' ? process.env.VITE_ADMIN_API_BASE_URL : undefined;
  const value = adminOverride ?? process.env.VITE_API_BASE_URL ?? local.VITE_API_BASE_URL ?? '';
  const escaped = value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const template = await readFile(new URL(`../projects/${app}/src/index.html`, import.meta.url), 'utf8');
  const output = new URL(`../.angular/config/${app}/`, import.meta.url);
  await mkdir(output, { recursive: true });
  await writeFile(new URL('index.html', output), template.replace('name="api-base-url" content=""', () => `name="api-base-url" content="${escaped}"`));
}
