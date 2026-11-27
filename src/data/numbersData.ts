import { VocabEntry } from '../types/learning';

export interface NumberGroup {
  id: string;
  titleDe: string;
  subtitleDe: string;
  items: VocabEntry[];
}

const DIGIT_ZH = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const DIGIT_PY = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
const DIGIT_TR = ['ling', 'i', 'ör', 'san', 'sı (noktasız ı)', 'vu', 'lyu', 'çi (çanta ç)', 'ba', 'cyu (cam c)'];
const DIGIT_DE_PHON = ['ling', 'ji', 'arr / err', 'ßan', 'ßö (dumpf)', 'wu', 'ljuh', 'tschi', 'ba', 'dschjuh'];

const DE_UNITS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
const DE_TEENS = ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const DE_TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

const EN_UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const EN_TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberToGerman(n: number): string {
  if (n === 0) return 'null';
  if (n < 10) return DE_UNITS[n];
  if (n < 20) return DE_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (u === 0) return DE_TENS[t];
    return `${u === 1 ? 'ein' : DE_UNITS[u]}und${DE_TENS[t]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    const prefix = h === 1 ? 'einhundert' : `${DE_UNITS[h]}hundert`;
    return rem === 0 ? prefix : `${prefix}${numberToGerman(rem)}`;
  }
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  const prefix = th === 1 ? 'eintausend' : `${DE_UNITS[th]}tausend`;
  return rem === 0 ? prefix : `${prefix}${numberToGerman(rem)}`;
}

export function numberToEnglish(n: number): string {
  if (n === 0) return 'zero';
  if (n < 10) return EN_UNITS[n];
  if (n < 20) return EN_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? EN_TENS[t] : `${EN_TENS[t]}-${EN_UNITS[u]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? `${EN_UNITS[h]} hundred` : `${EN_UNITS[h]} hundred ${numberToEnglish(rem)}`;
  }
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  return rem === 0 ? `${EN_UNITS[th]} thousand` : `${EN_UNITS[th]} thousand ${numberToEnglish(rem)}`;
}

export function buildMandarinNumber(n: number, categoryLabel?: string): VocabEntry {
  const safe = Math.max(0, Math.min(9999, Math.floor(n)));
  const deRaw = numberToGerman(safe);
  const de = deRaw.charAt(0).toUpperCase() + deRaw.slice(1);
  const enRaw = numberToEnglish(safe);
  const en = enRaw.charAt(0).toUpperCase() + enRaw.slice(1);

  if (safe === 0) {
    return {
      id: `num-${safe}`,
      chapter: '1.2',
      de: `${safe} (${de})`,
      en: `${safe} (${en})`,
      zh: '零',
      pinyin: 'líng',
      trPhonetic: 'ling',
      dePhonetic: 'ling (steigend)',
      categoryLabel,
    };
  }

  const zhParts: string[] = [];
  const pyParts: string[] = [];
  const trParts: string[] = [];
  const dePhonParts: string[] = [];

  const thousands = Math.floor(safe / 1000);
  const hundreds = Math.floor((safe % 1000) / 100);
  const tens = Math.floor((safe % 100) / 10);
  const units = safe % 10;

  let needZero = false;

  if (thousands > 0) {
    const useLiang = thousands === 2;
    zhParts.push(useLiang ? '两千' : `${DIGIT_ZH[thousands]}千`);
    pyParts.push(useLiang ? 'liǎngqiān' : `${DIGIT_PY[thousands]}qiān`);
    trParts.push(useLiang ? 'lyang-çyen' : `${DIGIT_TR[thousands]}-çyen`);
    dePhonParts.push(useLiang ? 'ljang-tschjen' : `${DIGIT_DE_PHON[thousands]}-tschjen`);
  }

  if (hundreds > 0) {
    zhParts.push(`${DIGIT_ZH[hundreds]}百`);
    pyParts.push(`${DIGIT_PY[hundreds]}bǎi`);
    trParts.push(`${DIGIT_TR[hundreds]}-bay`);
    dePhonParts.push(`${DIGIT_DE_PHON[hundreds]}-bai`);
    if (hundreds === 2 && thousands === 0) {
      pyParts[pyParts.length - 1] = 'èrbǎi / liǎngbǎi';
      trParts[trParts.length - 1] = 'ör-bay / lyang-bay';
      dePhonParts[dePhonParts.length - 1] = 'arr-bai / ljang-bai';
    }
  } else if (thousands > 0 && (tens > 0 || units > 0)) {
    needZero = true;
  }

  if (tens > 0) {
    if (needZero) {
      zhParts.push('零');
      pyParts.push('líng');
      trParts.push('ling');
      dePhonParts.push('ling');
      needZero = false;
    }
    if (tens === 1 && thousands === 0 && hundreds === 0) {
      zhParts.push('十');
      pyParts.push('shí');
      trParts.push('şı (şeker ş + noktasız ı)');
      dePhonParts.push('schö / schy (steigend)');
    } else {
      zhParts.push(`${DIGIT_ZH[tens]}十`);
      pyParts.push(`${DIGIT_PY[tens]}shí`);
      trParts.push(`${DIGIT_TR[tens]}-şı`);
      dePhonParts.push(`${DIGIT_DE_PHON[tens]}-schö`);
    }
  } else if ((thousands > 0 || hundreds > 0) && units > 0) {
    needZero = true;
  }

  if (units > 0) {
    if (needZero) {
      zhParts.push('零');
      pyParts.push('líng');
      trParts.push('ling');
      dePhonParts.push('ling');
    }
    zhParts.push(DIGIT_ZH[units]);
    pyParts.push(DIGIT_PY[units]);
    trParts.push(DIGIT_TR[units]);
    dePhonParts.push(DIGIT_DE_PHON[units]);
  }

  return {
    id: `num-${safe}`,
    chapter: '1.2',
    de: `${safe} · ${de}`,
    en: `${safe} · ${en}`,
    zh: zhParts.join(''),
    pinyin: pyParts.join(' '),
    trPhonetic: trParts.join(' '),
    dePhonetic: dePhonParts.join(' '),
    categoryLabel,
  };
}

export const NUMBER_GROUPS: NumberGroup[] = [
  {
    id: '1-10',
    titleDe: 'Zahlen 1 bis 10',
    subtitleDe: 'Die Basis-Ziffern im Mandarin',
    items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => buildMandarinNumber(n, 'Basis 1–10')),
  },
  {
    id: '11-20',
    titleDe: 'Zahlen 11 bis 20',
    subtitleDe: 'Logisch zusammengesetzt: 10 + Ziffer bzw. 2 × 10',
    items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((n) => buildMandarinNumber(n, '11–20')),
  },
  {
    id: 'tens-40',
    titleDe: '40 & Zehnerschritte (30–90)',
    subtitleDe: 'Besonders wichtig: 40 (sìshí) und die Zehner',
    items: [30, 40, 50, 60, 70, 80, 90].map((n) => buildMandarinNumber(n, n === 40 ? 'Schwerpunkt 40' : 'Zehner')),
  },
  {
    id: '100-111',
    titleDe: '100 bis 111 (inkl. 101, 102 … 110, 111)',
    subtitleDe: 'Bei Lücken in der Zehnerstelle steht „líng“ (零 = Null), bei 110–111 wieder „yīshí“',
    items: [100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111].map((n) =>
      buildMandarinNumber(n, '100–111')
    ),
  },
  {
    id: '200-1000',
    titleDe: '200, 201, 210, 211 & 1000',
    subtitleDe: 'Hinweis: Im Alltag sagt man bei 200 oft 两百 (liǎngbǎi) statt 二百 (èrbǎi)',
    items: [200, 201, 210, 211, 1000].map((n) => buildMandarinNumber(n, n === 1000 ? 'Tausend' : '200er-Reihe')),
  },
];

export const ALL_CURATED_NUMBERS: VocabEntry[] = NUMBER_GROUPS.flatMap((g) => g.items);
