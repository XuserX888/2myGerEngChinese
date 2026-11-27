import { ChapterId, VocabEntry } from '../types/learning';
import {
  DRINK_ITEMS,
  FRUIT_ITEMS,
  RESTAURANT_ITEMS,
  SUPERMARKET_ITEMS,
  TECH_ITEMS,
  VEGETABLE_ITEMS,
} from './dailyLifeData';
import { MARKET_ITEMS, STREET_NAV_ITEMS } from './navigationMarketData';
import { ALL_CURATED_NUMBERS } from './numbersData';
import { PINYIN_SHOWCASE_WORDS } from './pinyinData';

export const VOCAB_BY_CHAPTER: Record<ChapterId, VocabEntry[]> = {
  '1.1': PINYIN_SHOWCASE_WORDS,
  '1.2': ALL_CURATED_NUMBERS,
  '2.1': RESTAURANT_ITEMS,
  '2.2': SUPERMARKET_ITEMS,
  '2.3': VEGETABLE_ITEMS,
  '2.4': FRUIT_ITEMS,
  '2.5': DRINK_ITEMS,
  '2.6': TECH_ITEMS,
  '3': STREET_NAV_ITEMS,
  '4': MARKET_ITEMS,
  '5': [],
  '6': [],
  '7': [],
};

export const ALL_VOCAB_ENTRIES: VocabEntry[] = [
  ...PINYIN_SHOWCASE_WORDS,
  ...RESTAURANT_ITEMS,
  ...SUPERMARKET_ITEMS,
  ...VEGETABLE_ITEMS,
  ...FRUIT_ITEMS,
  ...DRINK_ITEMS,
  ...TECH_ITEMS,
  ...STREET_NAV_ITEMS,
  ...MARKET_ITEMS,
];

export const SHOPPING_AND_ALLTAG_ENTRIES: VocabEntry[] = [
  ...RESTAURANT_ITEMS,
  ...SUPERMARKET_ITEMS,
  ...VEGETABLE_ITEMS,
  ...FRUIT_ITEMS,
  ...DRINK_ITEMS,
  ...TECH_ITEMS,
  ...STREET_NAV_ITEMS,
  ...MARKET_ITEMS,
];
