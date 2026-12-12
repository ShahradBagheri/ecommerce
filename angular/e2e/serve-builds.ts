import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { once } from 'node:events';

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

async function serve(app: string, port: number) {
  const root = resolve('dist', app, 'browser');
  const index = await readFile(resolve(root, 'index.html'));
  const server = createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      const file = resolve(root, '.' + path);
      if (file !== resolve(root) && !file.startsWith(resolve(root) + sep)) {
        response.writeHead(404).end();
        return;
      }
      const extension = extname(file);
      const body = extension ? await readFile(file) : index;
      response.writeHead(200, { 'Content-Type': mime[extension || '.html'] ?? 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end(); }
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return async () => {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  };
}

export default async function setup() {
  const stopStore = await serve('storefront', 4300);
  try {
    const stopAdmin = await serve('admin', 4301);
    return async () => { await Promise.all([stopStore(), stopAdmin()]); };
  } catch (error) { await stopStore(); throw error; }
}
