import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isActiveAppRoute, isAuthPathname } from './src/routing/paths.ts';
import {
  sanitizeShortPayloadForStorage,
  SHORT_LINK_CODE_RE,
  type StoredShortInvitation,
} from './src/utils/sharePayload.ts';
import {
  FileBackedEphemeralShortLinkRepository,
  type ShortLinkRepository,
} from './src/utils/shortLinkRepository.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|png|jpg|jpeg|webp|gif|svg|ico|json|webmanifest|woff|woff2|ttf|otf|eot|map|mp3|wav|ogg|m4a|mp4|webm|txt|xml|pdf)$/i;

function loadValidTemplateIds(): Set<string> {
  const ids = new Set<string>();
  try {
    const typesPath = path.resolve(__dirname, 'src/types/invitation.ts');
    if (!fs.existsSync(typesPath)) return ids;
    const src = fs.readFileSync(typesPath, 'utf-8');
    const idx = src.indexOf('export const TEMPLATES');
    if (idx === -1) return ids;
    const end = src.indexOf('\n];', idx);
    const block = end === -1 ? src.slice(idx) : src.slice(idx, end);
    for (const match of block.matchAll(/^\s*id:\s*'([a-z0-9-]+)'/gm)) {
      ids.add(match[1]);
    }
  } catch {
    // Graceful fallback leaves the set empty
  }
  return ids;
}

const VALID_TEMPLATE_IDS = loadValidTemplateIds();

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const MAX_SHORT_LINKS = 5000;
const LINKS_DATA_DIR = path.resolve(__dirname, 'data');

function sha256Bytes(input: string): Uint8Array {
  return crypto.createHash('sha256').update(input).digest();
}

function sanitizeShortPayload(raw: unknown): StoredShortInvitation | null {
  return sanitizeShortPayloadForStorage(raw, VALID_TEMPLATE_IDS);
}

const shortLinkRepository: ShortLinkRepository = new FileBackedEphemeralShortLinkRepository({
  dataDir: LINKS_DATA_DIR,
  fileName: 'short-links.json',
  maxEntries: MAX_SHORT_LINKS,
});

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const history = (buckets.get(ip) ?? []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      res.status(429).json({
        error: 'Çok fazla istek gönderildi. Lütfen kısa süre sonra tekrar deneyin.',
      });
      return;
    }
    history.push(now);
    buckets.set(ip, history);
    if (buckets.size > 2000) {
      for (const [key, times] of buckets.entries()) {
        if (times.every((ts) => now - ts >= windowMs)) {
          buckets.delete(key);
        }
      }
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (isAuthPathname(req.path)) {
      const authCacheControl = 'no-store, no-cache, must-revalidate, private';
      res.setHeader('Cache-Control', authCacheControl);
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Referrer-Policy', 'no-referrer');
      const originalSetHeader = res.setHeader.bind(res);
      res.setHeader = ((name: string, value: number | string | readonly string[]) => {
        if (name.toLowerCase() === 'cache-control') {
          return originalSetHeader(name, authCacheControl);
        }
        return originalSetHeader(name, value);
      }) as typeof res.setHeader;
    } else {
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }
    next();
  });
  app.use(express.json({ limit: '512kb' }));

  const linksRateLimit = createRateLimiter(30, 60_000);

  // Create or retrieve a deterministic short link without ever overwriting on collision
  app.post('/api/links', linksRateLimit, async (req, res) => {
    const payload = sanitizeShortPayload(req.body);
    if (!payload) {
      res.status(400).json({ error: 'Geçersiz davetiye bilgisi.' });
      return;
    }

    try {
      const { code } = await shortLinkRepository.saveOrResolveCode(
        payload,
        sha256Bytes,
        () => crypto.randomBytes(16).toString('hex')
      );

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        code,
        path: `/d/${code}`,
        storage: shortLinkRepository.kind,
      });
    } catch {
      res.status(500).json({ error: 'Kısa bağlantı oluşturulamadı.' });
    }
  });

  app.get('/api/links/:code', async (req, res) => {
    const code = String(req.params.code ?? '').toLowerCase();
    if (!SHORT_LINK_CODE_RE.test(code)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(400).json({ error: 'Geçersiz davetiye kodu.' });
      return;
    }

    try {
      const payload = await shortLinkRepository.getByCode(code);
      if (!payload) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(404).json({ error: 'Bu davetiye bağlantısı bulunamadı.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({ payload });
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.status(500).json({ error: 'Davetiye bilgisi okunamadı.' });
    }
  });

  // Never serve index.html for unknown API routes in either dev or production.
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API uç noktası bulunamadı.' });
  });

  if (!isProduction) {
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

    // In Vite 8 middlewareMode with hmr: false, /@vite/client is still injected
    // and unconditionally calls transport.connect(...), triggering a proxied
    // "WebSocket closed without opened." error. Disable only that connect call.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled in proxied dev preview */'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });

    // Even with devOptions.enabled = false, Vite still exposes this virtual
    // module and browsers with a previously cached index.html can execute it,
    // triggering SendBeforeConnectError while HMR is disabled.
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
      res
        .set('Cache-Control', 'no-store')
        .type('application/javascript')
        .send('export default function registerDevSW() {}\n');
    });

    // Serve a self-unregistering cleanup SW for browsers that still have the
    // old dev-dist/sw.js installed and serving a stale cached index.html.
    const cleanupDevSw = `
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch (_err) {}
    try {
      await self.registration.unregister();
    } catch (_err) {}
    try {
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) {
        if ('navigate' in client) {
          client.navigate(client.url);
        }
      }
    } catch (_err) {}
  })());
});
`.trim();

    app.get(['/dev-sw.js', '/sw.js'], (_req, res) => {
      res
        .set('Cache-Control', 'no-store')
        .type('application/javascript')
        .send(cleanupDevSw);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const noCacheFiles = new Set(['sw.js', 'manifest.webmanifest', 'index.html']);
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (noCacheFiles.has(base) || base.startsWith('workbox-')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (STATIC_ASSET_EXT_RE.test(req.path)) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        const isKnownRoute = isActiveAppRoute(req.path, VALID_TEMPLATE_IDS);
        res.setHeader(
          'Cache-Control',
          isAuthPathname(req.path)
            ? 'no-store, no-cache, must-revalidate, private'
            : 'no-cache, no-store, must-revalidate'
        );
        res.status(isKnownRoute ? 200 : 404).sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aysiva.com server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
