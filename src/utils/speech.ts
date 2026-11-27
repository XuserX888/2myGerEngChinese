export type SpeechLang = 'zh-CN' | 'de-DE' | 'en-US';

export type GeminiVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export interface MandarinSpeakerOption {
  id: string;
  label: string;
  engine: 'studio' | 'browser';
}

export const STUDIO_MANDARIN_SPEAKERS: MandarinSpeakerOption[] = [
  { id: 'Kore', label: 'Studio: Kore · Sprecherin (Klar)', engine: 'studio' },
  { id: 'Zephyr', label: 'Studio: Zephyr · Sprecherin (Warm)', engine: 'studio' },
  { id: 'Puck', label: 'Studio: Puck · Sprecher (Lebhaft)', engine: 'studio' },
  { id: 'Charon', label: 'Studio: Charon · Sprecher (Ruhig)', engine: 'studio' },
  { id: 'Fenrir', label: 'Studio: Fenrir · Sprecher (Tief)', engine: 'studio' },
];

const DB_NAME = 'hanzibruecke_audio_v1';
const STORE_NAME = 'wav_clips';
const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activeAbortController: AbortController | null = null;
let browserUtterance: SpeechSynthesisUtterance | null = null;
let browserTimerId: number | null = null;
let audioCtx: AudioContext | null = null;

type ErrorListener = (msg: string | null) => void;
const errorListeners = new Set<ErrorListener>();

export function subscribeSpeechError(listener: ErrorListener): () => void {
  errorListeners.add(listener);
  return () => {
    errorListeners.delete(listener);
  };
}

function notifySpeechError(msg: string | null): void {
  errorListeners.forEach((fn) => fn(msg));
}

export function isSpeechSynthesisAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getBrowserMandarinSpeakers(): MandarinSpeakerOption[] {
  if (!isSpeechSynthesisAvailable()) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  const zhVoices = voices.filter((v) => {
    const l = v.lang.toLowerCase();
    return (
      l.startsWith('zh') ||
      l.includes('cmn') ||
      v.name.toLowerCase().includes('chinese') ||
      v.name.toLowerCase().includes('mandarin')
    );
  });

  return zhVoices.map((v) => ({
    id: `browser:${v.voiceURI}`,
    label: `Browser: ${v.name} (${v.lang})`,
    engine: 'browser',
  }));
}

export function subscribeBrowserVoices(callback: () => void): () => void {
  if (!isSpeechSynthesisAvailable()) return () => {};
  const handler = () => callback();
  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () => {
    window.speechSynthesis.removeEventListener('voiceschanged', handler);
  };
}

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getPersistedClip(key: string): Promise<{ audioBase64: string; mimeType: string } | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as { audioBase64: string; mimeType: string }) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function persistClip(key: string, audioBase64: string, mimeType: string): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ audioBase64, mimeType }, key);
  } catch {
    // ignore IndexedDB write errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays an acoustic pitch contour for Mandarin tones 1..5 using Web Audio API
 * for ear training in Chapter 1.1 ("Tonmelodie hören").
 */
export function playToneContour(tone: 1 | 2 | 3 | 4 | 5, slow: boolean = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = tone === 5 ? 0.16 : slow ? 0.65 : 0.45;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
  gain.gain.setValueAtTime(0.18, now + Math.max(0.05, duration - 0.08));
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  if (tone === 1) {
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(340, now + duration);
  } else if (tone === 2) {
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(350, now + duration);
  } else if (tone === 3) {
    osc.frequency.setValueAtTime(215, now);
    osc.frequency.exponentialRampToValueAtTime(155, now + duration * 0.52);
    osc.frequency.exponentialRampToValueAtTime(275, now + duration);
  } else if (tone === 4) {
    osc.frequency.setValueAtTime(365, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + duration);
  } else {
    osc.frequency.setValueAtTime(245, now);
  }

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export interface SpeakOptions {
  lang?: SpeechLang;
  rate?: number;
  preferredVoiceURI?: string;
  fallbackPinyin?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return URL.createObjectURL(blob);
}

function speakWithBrowserVoice(
  text: string,
  lang: SpeechLang,
  rate: number,
  voiceURI?: string,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (!isSpeechSynthesisAvailable()) {
    onEnd?.();
    return false;
  }

  try {
    if (browserTimerId !== null) {
      window.clearTimeout(browserTimerId);
      browserTimerId = null;
    }
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const voices = window.speechSynthesis.getVoices() || [];
    const langPrefix = lang.split('-')[0].toLowerCase();
    let chosenVoice: SpeechSynthesisVoice | undefined;

    if (voiceURI && voiceURI.startsWith('browser:')) {
      const rawUri = voiceURI.slice('browser:'.length);
      chosenVoice = voices.find((v) => v.voiceURI === rawUri);
    }
    if (!chosenVoice) {
      chosenVoice =
        voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = chosenVoice?.lang || lang;
    utterance.rate = rate;
    utterance.pitch = 1;
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
    browserUtterance = utterance;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (browserUtterance === utterance) {
        browserUtterance = null;
      }
      onEnd?.();
    };
    const safety = window.setTimeout(finish, Math.max(3000, text.length * 400));

    utterance.onstart = () => onStart?.();
    utterance.onend = () => {
      window.clearTimeout(safety);
      finish();
    };
    utterance.onerror = () => {
      window.clearTimeout(safety);
      finish();
    };

    browserTimerId = window.setTimeout(() => {
      browserTimerId = null;
      onStart?.();
      window.speechSynthesis.speak(utterance);
    }, 45);

    return Boolean(chosenVoice) || voices.length > 0;
  } catch {
    onEnd?.();
    return false;
  }
}

export function stopSpeech(): void {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (browserTimerId !== null) {
    window.clearTimeout(browserTimerId);
    browserTimerId = null;
  }
  browserUtterance = null;
  if (isSpeechSynthesisAvailable()) {
    window.speechSynthesis.cancel();
  }
}

export async function speakText(
  text: string,
  langOrOptions: SpeechLang | SpeakOptions = 'zh-CN',
  rateArg: number = 0.85,
  onStartArg?: () => void,
  onEndArg?: () => void
): Promise<boolean> {
  const opts: SpeakOptions =
    typeof langOrOptions === 'string'
      ? {
          lang: langOrOptions,
          rate: rateArg,
          onStart: onStartArg,
          onEnd: onEndArg,
        }
      : langOrOptions;

  const lang = opts.lang ?? 'zh-CN';
  const rate = opts.rate ?? 0.85;
  const slow = rate < 0.75;
  const voiceSelection = opts.preferredVoiceURI || 'Kore';

  stopSpeech();
  notifySpeechError(null);

  // Reserve Studio TTS API quota strictly for Mandarin (zh-CN).
  // German and English buttons use the browser's built-in speech synthesis.
  if (lang !== 'zh-CN' || voiceSelection.startsWith('browser:') || voiceSelection === 'browser-auto') {
    return speakWithBrowserVoice(text, lang, rate, voiceSelection, opts.onStart, opts.onEnd);
  }

  const voiceName = voiceSelection;
  const cacheKey = `${voiceName}|${lang}|${slow ? 'slow' : 'normal'}|${text}`;

  const playUrl = async (url: string): Promise<boolean> => {
    const audio = new Audio(url);
    activeAudio = audio;
    opts.onStart?.();

    return new Promise<boolean>((resolve) => {
      const cleanup = () => {
        if (activeAudio === audio) {
          activeAudio = null;
        }
        opts.onEnd?.();
      };
      audio.onended = () => {
        cleanup();
        resolve(true);
      };
      audio.onerror = () => {
        cleanup();
        resolve(false);
      };
      audio.play().catch(() => {
        cleanup();
        resolve(false);
      });
    });
  };

  const memUrl = clientAudioCache.get(cacheKey);
  if (memUrl) {
    return playUrl(memUrl);
  }

  const idbClip = await getPersistedClip(cacheKey);
  if (idbClip) {
    const url = base64ToBlobUrl(idbClip.audioBase64, idbClip.mimeType);
    clientAudioCache.set(cacheKey, url);
    return playUrl(url);
  }

  const controller = new AbortController();
  activeAbortController = controller;
  opts.onStart?.();

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        lang,
        voiceName,
        slow,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      let errMsg = `Sprachausgabe fehlgeschlagen (${res.status})`;
      let isQuota = res.status === 429;
      try {
        const data = await res.json();
        if (data?.quotaExhausted) isQuota = true;
        if (data?.error && !isQuota) errMsg = data.error;
      } catch {
        // ignore parse error
      }

      if (isQuota) {
        notifySpeechError(
          'Das Tageslimit der Studio-Stimme im Free Tier (10 Anfragen/Tag) wurde erreicht. Für unbegrenzte Studio-Aussprache können Sie unter „Settings > Secrets“ einen API-Key mit aktivierter Abrechnung hinterlegen — alternativ wird jetzt automatisch die Browser-Mandarin-Stimme genutzt.'
        );
        // Attempt local browser zh-CN speaker so the user can keep practicing immediately
        return speakWithBrowserVoice(text, 'zh-CN', rate, undefined, opts.onStart, opts.onEnd);
      }

      notifySpeechError(errMsg);
      opts.onEnd?.();
      return false;
    }

    const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
    if (!data?.audioBase64) {
      notifySpeechError('Keine Audiodaten vom Server erhalten.');
      opts.onEnd?.();
      return false;
    }

    const mimeType = data.mimeType || 'audio/wav';
    await persistClip(cacheKey, data.audioBase64, mimeType);
    const blobUrl = base64ToBlobUrl(data.audioBase64, mimeType);
    clientAudioCache.set(cacheKey, blobUrl);

    if (controller.signal.aborted) {
      opts.onEnd?.();
      return false;
    }

    return await playUrl(blobUrl);
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'AbortError') {
      opts.onEnd?.();
      return false;
    }
    notifySpeechError('Verbindung zum Sprachserver fehlgeschlagen.');
    opts.onEnd?.();
    return false;
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}
