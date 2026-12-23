import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const SHORT_LINK_CODE_RE = /^[a-z0-9]{6,10}$/;
const SHORT_ID_RE = /^[a-z0-9-]{2,48}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const PHOTO_DATA_URL_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO_DATA_URL_LENGTH = 360_000;
const MAX_SHORT_LINKS = 5000;
const LINKS_DATA_DIR = path.resolve(__dirname, 'data');
const LINKS_FILE_PATH = path.resolve(LINKS_DATA_DIR, 'short-links.json');

interface StoredShortInvitation {
  v: 1;
  t: string;
  et: string;
  n: string;
  s: string;
  d: string;
  tm: string;
  vn: string;
  tc: string;
  bg: string;
  f: string;
  a: string;
  m?: string;
  sc?: 'left' | 'right';
  p?: string;
  te?: string;
  td?: 'left' | 'right' | 'up' | 'down';
  ti?: number;
  ts?: number;
  tr?: boolean;
  cd?: boolean;
  mu?: string;
  mn?: string;
}

function loadShortLinks(): Map<string, StoredShortInvitation> {
  const map = new Map<string, StoredShortInvitation>();
  try {
    if (!LINKS_FILE_PATH.startsWith(LINKS_DATA_DIR + path.sep)) return map;
    if (!fs.existsSync(LINKS_FILE_PATH)) return map;
    const raw = JSON.parse(fs.readFileSync(LINKS_FILE_PATH, 'utf-8')) as Record<
      string,
      StoredShortInvitation
    >;
    if (!raw || typeof raw !== 'object') return map;
    for (const [code, value] of Object.entries(raw)) {
      if (SHORT_LINK_CODE_RE.test(code) && value && typeof value === 'object') {
        map.set(code, value);
      }
    }
  } catch {
    // Fallback to empty in-memory map if persistence file is unavailable
  }
  return map;
}

function persistShortLinks(map: Map<string, StoredShortInvitation>): void {
  try {
    if (!LINKS_FILE_PATH.startsWith(LINKS_DATA_DIR + path.sep)) return;
    fs.mkdirSync(LINKS_DATA_DIR, { recursive: true });
    const obj: Record<string, StoredShortInvitation> = {};
    for (const [key, val] of map.entries()) {
      obj[key] = val;
    }
    const tmpPath = path.resolve(LINKS_DATA_DIR, `short-links.${process.pid}.tmp`);
    if (!tmpPath.startsWith(LINKS_DATA_DIR + path.sep)) return;
    fs.writeFileSync(tmpPath, JSON.stringify(obj), 'utf-8');
    fs.renameSync(tmpPath, LINKS_FILE_PATH);
  } catch {
    // Ignore write failure on read-only hosts; keep working in memory
  }
}

function sanitizeShortPayload(raw: unknown): StoredShortInvitation | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const safeStr = (val: unknown, maxLen: number): string =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : '';

  const t = safeStr(input.t, 48);
  const f = safeStr(input.f, 24);
  const a = safeStr(input.a, 24);
  if (!SHORT_ID_RE.test(t) || !SHORT_ID_RE.test(f) || !SHORT_ID_RE.test(a)) {
    return null;
  }

  const tc = typeof input.tc === 'string' && HEX_COLOR_RE.test(input.tc) ? input.tc : '#A5875A';
  const bg = typeof input.bg === 'string' && HEX_COLOR_RE.test(input.bg) ? input.bg : '#FAF6EE';
  const mRaw = safeStr(input.m, 32);
  const m = mRaw && SHORT_ID_RE.test(mRaw) ? mRaw : undefined;
  const sc = input.sc === 'left' || input.sc === 'right' ? input.sc : undefined;
  const p =
    typeof input.p === 'string' &&
    input.p.length <= MAX_PHOTO_DATA_URL_LENGTH &&
    PHOTO_DATA_URL_RE.test(input.p)
      ? input.p
      : undefined;

  const teRaw = safeStr(input.te, 32);
  const te = teRaw && SHORT_ID_RE.test(teRaw) ? teRaw : undefined;
  const td =
    input.td === 'left' || input.td === 'right' || input.td === 'up' || input.td === 'down'
      ? input.td
      : undefined;
  const ti =
    typeof input.ti === 'number' && Number.isFinite(input.ti)
      ? Math.round(Math.max(20, Math.min(100, input.ti)))
      : undefined;
  const ts =
    typeof input.ts === 'number' && Number.isFinite(input.ts)
      ? Number(Math.max(0.9, Math.min(4.2, input.ts)).toFixed(2))
      : undefined;
  const tr = typeof input.tr === 'boolean' ? input.tr : undefined;
  const cd = typeof input.cd === 'boolean' ? input.cd : undefined;
  let mu: string | undefined;
  if (typeof input.mu === 'string') {
    const trimmed = input.mu.trim();
    if (trimmed.length > 0 && trimmed.length <= 320) {
      try {
        if (new URL(trimmed).protocol === 'https:') {
          mu = trimmed;
        }
      } catch {
        mu = undefined;
      }
    }
  }
  const mn = mu ? safeStr(input.mn, 60) || undefined : undefined;

  return {
    v: 1,
    t,
    et: safeStr(input.et, 40) || 'Düğün',
    n: safeStr(input.n, 80) || 'Davetiye',
    s: safeStr(input.s, 260),
    d: safeStr(input.d, 50),
    tm: safeStr(input.tm, 40),
    vn: safeStr(input.vn, 140),
    tc,
    bg,
    f,
    a,
    ...(m ? { m } : {}),
    ...(sc ? { sc } : {}),
    ...(p ? { p } : {}),
    ...(te ? { te } : {}),
    ...(td ? { td } : {}),
    ...(ti !== undefined ? { ti } : {}),
    ...(ts !== undefined ? { ts } : {}),
    ...(tr !== undefined ? { tr } : {}),
    ...(cd !== undefined ? { cd } : {}),
    ...(mu ? { mu } : {}),
    ...(mn ? { mn } : {}),
  };
}

function deriveShortCode(payload: StoredShortInvitation): string {
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest();
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 7; i += 1) {
    code += alphabet[hash[i] % alphabet.length];
  }
  return code;
}

const shortLinksStore = loadShortLinks();

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

const TEMPLATE_TONE_GUIDE: Record<string, string> = {
  'cream-butterfly':
    'Zarif, şiirsel, sıcak ve klasik bir düğün zarfı üslubu; hafif kelebek metaforu veya huzurlu bir zarafet çağrışımı taşıyabilir.',
  'baby-shower':
    'Neşeli, samimi, sıcak ve aile içi kutlama havasında; yeni bebek heyecanını yansıtan yumuşak ve sevimli bir Türkçe üslup.',
  'eucalyptus-envelope':
    'Doğal, sade, modern ve dingin; abartıdan uzak, samimi ve çağdaş bir davet dili.',
  'wrought-iron-arch':
    'Görkemli ama içten, romantik ve İstanbul yalısı/bahçe atmosferine yakışan zamansız bir davet dili.',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Create or retrieve a deterministic 7-character short link for a shared invitation
  app.post('/api/links', (req, res) => {
    const payload = sanitizeShortPayload(req.body);
    if (!payload) {
      res.status(400).json({ error: 'Geçersiz davetiye bilgisi.' });
      return;
    }

    const code = deriveShortCode(payload);
    if (!shortLinksStore.has(code)) {
      if (shortLinksStore.size >= MAX_SHORT_LINKS) {
        const oldestKey = shortLinksStore.keys().next().value;
        if (oldestKey) shortLinksStore.delete(oldestKey);
      }
      shortLinksStore.set(code, payload);
      persistShortLinks(shortLinksStore);
    }

    res.json({ code, path: `/d/${code}` });
  });

  app.get('/api/links/:code', (req, res) => {
    const code = String(req.params.code ?? '').toLowerCase();
    if (!SHORT_LINK_CODE_RE.test(code)) {
      res.status(400).json({ error: 'Geçersiz davetiye kodu.' });
      return;
    }
    const payload = shortLinksStore.get(code);
    if (!payload) {
      res.status(404).json({ error: 'Bu davetiye bağlantısı bulunamadı.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.json({ payload });
  });

  app.post('/api/generate-copy', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI ile metin üretmek için Gemini API anahtarı henüz tanımlı değil.',
        });
        return;
      }

      const body = req.body ?? {};
      const templateId = String(body.templateId ?? '').slice(0, 60);
      const templateName = String(body.templateName ?? '').slice(0, 80);
      const eventType = String(body.eventType ?? 'Düğün').slice(0, 60);
      const names = String(body.names ?? '').slice(0, 120);
      const date = String(body.date ?? '').slice(0, 80);
      const time = String(body.time ?? '').slice(0, 60);
      const venue = String(body.venue ?? '').slice(0, 160);
      const currentSubtitle = String(body.currentSubtitle ?? '').slice(0, 300);
      const genderChoice =
        body.genderChoice === 'boy'
          ? 'Erkek bebek'
          : body.genderChoice === 'girl'
            ? 'Kız bebek'
            : '';

      const toneGuide =
        TEMPLATE_TONE_GUIDE[templateId] ??
        'Kısa, samimi, zarif ve doğal bir Türkçe davet dili.';

      const systemInstruction = [
        'Sen Türkiye’nin önde gelen dijital davetiye editörüsün.',
        'Kullanıcının seçtiği animasyonlu dijital davetiye şablonuna uygun, kısa, samimi ve akıcı bir Türkçe davet ara cümlesi yaz.',
        'Kesin kurallar:',
        '- Türk dil kurallarına, yazım ve noktalama işaretlerine eksiksiz uy.',
        '- Kelimeleri ASLA bitişik yazma. Her kelime arasında ve her noktalama işaretinden sonra mutlaka tek bir boşluk bırak.',
        '- Yalnızca davet kartının ortasında yer alacak 1 veya 2 kısa cümle döndür (en fazla 22 kelime).',
        '- Başlık, tırnak işareti, yıldız (*), madde işareti, emoji veya hashtag ekleme.',
        '- Klişe matbaa kalıplarından ("tertip olunmuştur", "teşrifleriniz") kaçın.',
        '- Mevcut metinden farklı, taze, sıcak ve doğal bir ifade üret.',
      ].join('\n');

      const promptParts = [
        `Şablon: ${templateName || templateId}`,
        `Üslup yönü: ${toneGuide}`,
        `Etkinlik türü: ${eventType}`,
        names ? `İsimler: ${names}` : '',
        date ? `Tarih: ${date}` : '',
        time ? `Saat: ${time}` : '',
        venue ? `Mekân: ${venue}` : '',
        genderChoice ? `Seçim: ${genderChoice}` : '',
        currentSubtitle ? `Mevcut metin (farklı bir öneri yaz): ${currentSubtitle}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: promptParts,
        generation_config: {
          thinking_level: 'medium',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() ?? '';
      const cleaned = rawText
        .replace(/[*_`~#]+/g, '')
        .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
        // Ensure a space always follows sentence punctuation when followed by a letter
        .replace(/([.,!?;:])([A-Za-zÇĞİÖŞÜçğıöşü])/g, '$1 $2')
        // Collapse extra spaces and remove spaces before punctuation
        .replace(/\s+([.,!?;:])/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleaned) {
        res.status(502).json({
          error: 'Gemini yanıtı boş döndü. Lütfen tekrar deneyin.',
        });
        return;
      }

      res.json({ subtitle: cleaned });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      console.error('[/api/generate-copy error]', status, errorObj?.message ?? err);

      if (status === 429) {
        res.status(429).json({
          error: 'İstek kotası geçici olarak doldu. Biraz sonra tekrar deneyin.',
        });
        return;
      }
      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'API anahtarı doğrulanamadı. Lütfen Settings > Secrets panelini kontrol edin.',
        });
        return;
      }

      res.status(500).json({
        error: 'Metin üretilirken bir hata oluştu. Lütfen tekrar deneyin.',
      });
    }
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
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Davetname server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
