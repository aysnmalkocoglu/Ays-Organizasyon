import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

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
  app.use(express.json({ limit: '64kb' }));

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
