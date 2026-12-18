import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Prevent @vite/client from opening failing HMR WebSockets behind Cloud Run proxy
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(
        [
          'export function createHotContext() {',
          '  return {',
          '    data: {},',
          '    accept() {},',
          '    acceptExports() {},',
          '    dispose() {},',
          '    prune() {},',
          '    decline() {},',
          '    invalidate() {},',
          '    on() {},',
          '    off() {},',
          '    send() {},',
          '  };',
          '}',
          'export function updateStyle(id, content) {',
          '  if (typeof document === "undefined") return;',
          '  let style = document.querySelector(\'style[data-vite-dev-id="\' + CSS.escape(id) + \'"]\');',
          '  if (!style) {',
          '    style = document.createElement("style");',
          '    style.setAttribute("type", "text/css");',
          '    style.setAttribute("data-vite-dev-id", id);',
          '    style.textContent = content;',
          '    document.head.appendChild(style);',
          '  } else if (style.textContent !== content) {',
          '    style.textContent = content;',
          '  }',
          '}',
          'export function removeStyle(id) {',
          '  if (typeof document === "undefined") return;',
          '  const style = document.querySelector(\'style[data-vite-dev-id="\' + CSS.escape(id) + \'"]\');',
          '  if (style) style.remove();',
          '}',
          'export function injectQuery(url) { return url; }',
          'export class ErrorOverlay extends (globalThis.HTMLElement || class {}) {}',
        ].join('\n'),
      );
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log('Mobile Shop ERP server listening on http://0.0.0.0:3000');
  });
}

startServer();
