
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function createApiMiddleware() {
  return async (req: any, res: any, next: () => void) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;

    if (!pathname.startsWith('/api/')) {
      return next();
    }

    const root = path.dirname(fileURLToPath(import.meta.url));

    const routes: Record<string, string> = {
      '/api/db': path.resolve(root, 'api', 'db.js'),
      '/api/auth/login': path.resolve(root, 'api', 'auth', 'login.js'),
      '/api/auth/logout': path.resolve(root, 'api', 'auth', 'logout.js'),
      '/api/auth/me': path.resolve(root, 'api', 'auth', 'me.js'),
      '/api/chat': path.resolve(root, 'api', 'chat.js'),
    };

    const file = routes[pathname];

    if (!file) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Rota da API nÃ£o encontrada.' }));
      return;
    }

    try {
      if (req.method === 'POST') {
        const chunks: Buffer[] = [];

        for await (const chunk of req) {
          chunks.push(Buffer.from(chunk));
        }

        const rawBody = Buffer.concat(chunks).toString('utf8');

        try {
          req.body = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'JSON invÃ¡lido.' }));
          return;
        }
      }

      const module = await import(pathToFileURL(file).href);
      const handler = module.default;

      if (typeof handler !== 'function') {
        throw new Error('Manipulador da API invÃ¡lido.');
      }

      const apiRes = Object.assign(res, {
        status(code: number) {
          res.statusCode = code;
          return apiRes;
        },
        json(data: unknown) {
          if (!res.headersSent) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          }
          res.end(JSON.stringify(data));
          return apiRes;
        },
      });

      await handler(req, apiRes);
    } catch (error) {
      console.error('[local-api]', error);

      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Erro interno na API local.' }));
      }
    }
  };
}

function localApiPlugin(): Plugin {
  const middleware = createApiMiddleware();
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  Object.assign(process.env, env);

  return {
    server: {
      port: 4000,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      localApiPlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.'),
      },
    },
  };
});
