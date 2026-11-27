import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
const MAX_CACHE_ENTRIES = 500;
const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
const DISK_CACHE_DIR = '/tmp/hanzibruecke-tts-cache';

try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
} catch {
  // ignore if /tmp is unavailable
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildStyleDirection(lang: string, slow: boolean): string {
  const pace = slow
    ? 'slow, carefully articulated, clear syllable-by-syllable pace for language learners'
    : 'natural, clear, conversational pace';

  if (lang === 'de-DE') {
    return `Native German speaker, standard High German pronunciation, warm and clear studio voice, ${pace}.`;
  }
  if (lang === 'en-US') {
    return `Native English speaker, clear neutral accent, warm studio voice, ${pace}.`;
  }
  return `Native Mandarin Chinese speaker from Beijing, standard Putonghua pronunciation with accurate tones, warm natural human voice, ${pace}.`;
}

function getCacheHash(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
}

function readDiskCache(hash: string): { audioBase64: string; mimeType: string } | null {
  try {
    const filePath = path.join(DISK_CACHE_DIR, `${hash}.json`);
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (parsed?.audioBase64) {
        return { audioBase64: parsed.audioBase64, mimeType: parsed.mimeType || 'audio/wav' };
      }
    }
  } catch {
    // ignore disk cache read errors
  }
  return null;
}

function writeDiskCache(hash: string, audioBase64: string, mimeType: string): void {
  try {
    const filePath = path.join(DISK_CACHE_DIR, `${hash}.json`);
    fs.writeFileSync(filePath, JSON.stringify({ audioBase64, mimeType }));
  } catch {
    // ignore disk cache write errors
  }
}

async function synthesizeWithModel(
  ai: GoogleGenAI,
  model: string,
  text: string,
  style: string,
  voiceName: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  const base64Audio = inlineData?.data;
  const mimeType = inlineData?.mimeType || 'audio/wav';

  if (!base64Audio) {
    throw new Error('No audio data returned by the speech model.');
  }

  return { audioBase64: base64Audio, mimeType };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const lang = typeof req.body?.lang === 'string' ? req.body.lang : 'zh-CN';
      const slow = Boolean(req.body?.slow);
      const requestedVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName : 'Kore';
      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

      if (!rawText || rawText.length > 300) {
        res.status(400).json({ error: 'Text must be between 1 and 300 characters.' });
        return;
      }

      const cacheKey = `${voiceName}|${lang}|${slow ? 'slow' : 'normal'}|${rawText}`;
      const memCached = ttsCache.get(cacheKey);
      if (memCached) {
        res.json({
          audioBase64: memCached.audioBase64,
          mimeType: memCached.mimeType,
          voiceName,
          cached: true,
        });
        return;
      }

      const diskHash = getCacheHash(cacheKey);
      const diskCached = readDiskCache(diskHash);
      if (diskCached) {
        ttsCache.set(cacheKey, diskCached);
        res.json({
          audioBase64: diskCached.audioBase64,
          mimeType: diskCached.mimeType,
          voiceName,
          cached: true,
        });
        return;
      }

      const ai = getGeminiClient();
      const style = buildStyleDirection(lang, slow);

      let result: { audioBase64: string; mimeType: string };
      try {
        result = await synthesizeWithModel(ai, 'gemini-3.8-flash-lite-tts', rawText, style, voiceName);
      } catch (primaryErr: unknown) {
        const msg = (primaryErr as { message?: string })?.message || '';
        const status = (primaryErr as { status?: number })?.status;
        if (status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
          // Try secondary TTS model quota bucket before returning 429
          result = await synthesizeWithModel(ai, 'gemini-3.8-flash-tts', rawText, style, voiceName);
        } else {
          throw primaryErr;
        }
      }

      if (ttsCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) {
          ttsCache.delete(oldestKey);
        }
      }
      ttsCache.set(cacheKey, result);
      writeDiskCache(diskHash, result.audioBase64, result.mimeType);

      res.json({
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        voiceName,
        cached: false,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const rawMessage = errorObj?.message || 'Speech synthesis failed.';
      const isQuota =
        errorObj?.status === 429 ||
        rawMessage.includes('429') ||
        rawMessage.includes('RESOURCE_EXHAUSTED');
      const status = isQuota
        ? 429
        : typeof errorObj?.status === 'number' && errorObj.status >= 400
        ? errorObj.status
        : 500;
      res.status(status).json({
        error: rawMessage,
        quotaExhausted: isQuota,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HanziBrücke server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
