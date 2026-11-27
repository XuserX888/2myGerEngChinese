export type ChapterId =
  | '1.1'
  | '1.2'
  | '2.1'
  | '2.2'
  | '2.3'
  | '2.4'
  | '2.5'
  | '2.6'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7';

export interface VocabEntry {
  id: string;
  chapter: ChapterId;
  de: string;
  en: string;
  zh: string;
  pinyin: string;
  trPhonetic: string;
  dePhonetic: string;
  categoryLabel?: string;
  imageSrc?: string;
  visualKey?: string;
}

export interface PinyinBridgeRule {
  id: string;
  pinyinLetter: string;
  turkishAnchor: string;
  turkishWord: string;
  turkishMeaningDe: string;
  germanHint: string;
  exampleZh: string;
  examplePinyin: string;
  exampleDe: string;
  exampleEn: string;
  exampleTrPhonetic: string;
  exampleDePhonetic: string;
  explanation: string;
}

export interface ToneInfo {
  tone: 1 | 2 | 3 | 4 | 5;
  nameDe: string;
  nameEn: string;
  markExample: string;
  contourCode: string;
  pitchDescription: string;
  germanComparison: string;
  examples: {
    zh: string;
    pinyin: string;
    de: string;
    en: string;
    trPhonetic: string;
    dePhonetic: string;
  }[];
}

export interface ChapterMeta {
  id: ChapterId;
  code: string;
  titleDe: string;
  subtitleDe: string;
  group: 'grundlagen' | 'alltag' | 'orientierung' | 'tests';
}

export type ViewMode = 'cards' | 'table' | 'focus';
