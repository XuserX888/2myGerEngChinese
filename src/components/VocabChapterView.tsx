import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Search, Volume2 } from 'lucide-react';
import { ChapterMeta, ViewMode, VocabEntry } from '../types/learning';
import { speakText } from '../utils/speech';
import { SixLayerCard } from './SixLayerCard';

interface VocabChapterViewProps {
  chapter: ChapterMeta;
  items: VocabEntry[];
  learnedIds: Set<string>;
  onToggleLearned: (id: string) => void;
  slowAudio: boolean;
  selectedVoiceURI?: string;
  viewMode: ViewMode;
}

export const VocabChapterView: React.FC<VocabChapterViewProps> = ({
  chapter,
  items,
  learnedIds,
  onToggleLearned,
  slowAudio,
  selectedVoiceURI,
  viewMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [focusIndex, setFocusIndex] = useState(0);
  const [revealChinese, setRevealChinese] = useState(true);

  useEffect(() => {
    setSearchQuery('');
    setCategoryFilter('all');
    setFocusIndex(0);
  }, [chapter.id]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.categoryLabel).filter(Boolean))) as string[];
    return unique;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.categoryLabel !== categoryFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.de.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.zh.includes(searchQuery) ||
        item.pinyin.toLowerCase().includes(q) ||
        item.trPhonetic.toLowerCase().includes(q) ||
        item.dePhonetic.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, searchQuery]);

  const safeFocusIndex = filteredItems.length > 0 ? Math.min(focusIndex, filteredItems.length - 1) : 0;
  const focusItem = filteredItems[safeFocusIndex];

  const speakMandarin = (zh: string, pinyin: string) => {
    speakText(zh, {
      lang: 'zh-CN',
      rate: slowAudio ? 0.6 : 0.85,
      preferredVoiceURI: selectedVoiceURI,
      fallbackPinyin: pinyin,
    });
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setFocusIndex(0);
            }}
            placeholder="Suchen (Deutsch, English, 汉字, Pinyin, Lautschrift)..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:bg-white"
          />
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setFocusIndex(0);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              Alle ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setFocusIndex(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === cat
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-medium text-slate-900">Keine passenden Einträge gefunden</p>
          <p className="text-sm text-slate-500 mt-1">
            Bitte passen Sie den Suchbegriff oder den Kategorie-Filter an.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
          >
            Filter zurücksetzen
          </button>
        </div>
      ) : viewMode === 'focus' && focusItem ? (
        /* Focus Flashcard Mode */
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <span className="text-xs text-slate-500 tabular-nums">
              Karte {safeFocusIndex + 1} von {filteredItems.length}
              {focusItem.categoryLabel ? ` · ${focusItem.categoryLabel}` : ''}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRevealChinese((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {revealChinese ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{revealChinese ? 'Mandarin verbergen' : 'Mandarin zeigen'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleLearned(focusItem.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                  learnedIds.has(focusItem.id)
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{learnedIds.has(focusItem.id) ? 'Gelernt' : 'Als gelernt markieren'}</span>
              </button>
            </div>
          </div>

          <div className="py-8 space-y-6 text-center">
            <div>
              <div className="text-xs text-slate-400">Deutsch</div>
              <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{focusItem.de}</h3>
              <p className="text-base text-slate-500 mt-1">{focusItem.en}</p>
            </div>

            {revealChinese ? (
              <div
                onClick={() => speakMandarin(focusItem.zh, focusItem.pinyin)}
                className="p-6 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-400 space-y-3 max-w-xl mx-auto cursor-pointer transition-colors"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    speakMandarin(focusItem.zh, focusItem.pinyin);
                  }
                }}
              >
                <div className="font-hanzi text-4xl sm:text-5xl font-bold text-slate-900">
                  {focusItem.zh}
                </div>
                <div className="font-mono text-xl font-semibold text-[#C83E2B]">
                  {focusItem.pinyin}
                </div>
                <div className="pt-3 border-t border-slate-200 text-sm text-left space-y-2">
                  <div>
                    <span className="font-semibold text-slate-800">Türkische Aussprachebrücke: </span>
                    <span className="text-slate-700">{focusItem.trPhonetic}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Deutsche Lautschrift: </span>
                    <span className="font-mono text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded">
                      {focusItem.dePhonetic}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-slate-50 border border-dashed border-slate-300 max-w-xl mx-auto">
                <p className="text-sm text-slate-600">
                  Versuchen Sie zuerst das Wort auf Mandarin zu sprechen, bevor Sie die Lösung aufdecken.
                </p>
                <button
                  type="button"
                  onClick={() => setRevealChinese(true)}
                  className="mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
                >
                  Lösung anzeigen
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => speakMandarin(focusItem.zh, focusItem.pinyin)}
                className="px-4 py-2.5 rounded-lg bg-[#C83E2B] hover:bg-[#b03322] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Mandarin anhören</span>
              </button>
              <button
                type="button"
                onClick={() => speakText(focusItem.de, { lang: 'de-DE', rate: 0.95 })}
                className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Deutsch</span>
              </button>
              <button
                type="button"
                onClick={() => speakText(focusItem.en, { lang: 'en-US', rate: 0.95 })}
                className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>English</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setFocusIndex((i) => (i > 0 ? i - 1 : filteredItems.length - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Vorherige</span>
            </button>
            <button
              type="button"
              onClick={() => setFocusIndex((i) => (i + 1) % filteredItems.length)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer"
            >
              <span>Nächste Karte</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* Compact 6-Layer Table View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Deutsch</th>
                <th className="py-3 px-4">English</th>
                <th className="py-3 px-4">汉字</th>
                <th className="py-3 px-4">Pinyin</th>
                <th className="py-3 px-4">Türkische Brücke</th>
                <th className="py-3 px-4">Deutsche Lautschrift</th>
                <th className="py-3 px-4 text-right">Mandarin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item, idx) => {
                const learned = learnedIds.has(item.id);
                return (
                  <tr key={item.id} className={learned ? 'bg-emerald-50/30' : 'hover:bg-slate-50/70'}>
                    <td className="py-3 px-4 text-xs text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{item.de}</td>
                    <td className="py-3 px-4 text-slate-600">{item.en}</td>
                    <td className="py-3 px-4 font-hanzi text-xl font-semibold text-slate-900">{item.zh}</td>
                    <td className="py-3 px-4 font-mono text-[#C83E2B] font-medium">{item.pinyin}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{item.trPhonetic}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-800">{item.dePhonetic}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => speakMandarin(item.zh, item.pinyin)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-xs font-medium cursor-pointer"
                          aria-label={`${item.de} anhören`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Hören</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLearned(item.id)}
                          className={`p-1.5 rounded-md border cursor-pointer ${
                            learned
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-slate-200 text-slate-500 hover:text-slate-900'
                          }`}
                          aria-label="Als gelernt markieren"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* 6-Layer Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item, idx) => (
            <SixLayerCard
              key={item.id}
              item={item}
              isLearned={learnedIds.has(item.id)}
              onToggleLearned={onToggleLearned}
              slowAudio={slowAudio}
              selectedVoiceURI={selectedVoiceURI}
              indexNumber={idx + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};
