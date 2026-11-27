import React, { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { buildMandarinNumber, NUMBER_GROUPS } from '../data/numbersData';
import { ViewMode } from '../types/learning';
import { speakText } from '../utils/speech';
import { SixLayerCard } from './SixLayerCard';

interface NumbersSectionProps {
  learnedIds: Set<string>;
  onToggleLearned: (id: string) => void;
  slowAudio: boolean;
  selectedVoiceURI?: string;
  viewMode: ViewMode;
}

const PRESET_NUMBERS = [1, 10, 15, 20, 40, 100, 101, 102, 110, 111, 200, 201, 210, 211, 1000];

export const NumbersSection: React.FC<NumbersSectionProps> = ({
  learnedIds,
  onToggleLearned,
  slowAudio,
  selectedVoiceURI,
  viewMode,
}) => {
  const [customInput, setCustomInput] = useState<string>('211');
  const [activeGroupId, setActiveGroupId] = useState<string>('all');

  const parsedNum = useMemo(() => {
    const num = parseInt(customInput, 10);
    if (Number.isNaN(num)) return 0;
    return Math.max(0, Math.min(9999, num));
  }, [customInput]);

  const builtEntry = useMemo(() => buildMandarinNumber(parsedNum, 'Live-Baukasten'), [parsedNum]);

  const visibleGroups = useMemo(() => {
    if (activeGroupId === 'all') return NUMBER_GROUPS;
    return NUMBER_GROUPS.filter((g) => g.id === activeGroupId);
  }, [activeGroupId]);

  const playBuiltNumber = (zh: string, pinyin: string) => {
    speakText(zh, {
      lang: 'zh-CN',
      rate: slowAudio ? 0.6 : 0.85,
      preferredVoiceURI: selectedVoiceURI,
      fallbackPinyin: pinyin,
    });
  };

  return (
    <div className="space-y-8">
      {/* Interactive Number Builder 0-9999 */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Interaktiver Zahlen-Baukasten (0 – 9999)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Geben Sie eine beliebige Zahl ein oder klicken Sie eine Schnellzahl an, um sie sofort auf Mandarin zu hören.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="number-builder-input" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Zahl eingeben:
            </label>
            <input
              id="number-builder-input"
              type="number"
              min={0}
              max={9999}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="w-28 px-3 py-2 text-base font-mono font-semibold tabular-nums border border-slate-300 rounded-lg bg-slate-50 text-slate-900 focus:outline-none focus:border-slate-900 focus:bg-white"
            />
          </div>
        </div>

        {/* Preset quick buttons */}
        <div className="flex flex-wrap gap-1.5 mt-4">
          {PRESET_NUMBERS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setCustomInput(String(n));
                const item = buildMandarinNumber(n);
                playBuiltNumber(item.zh, item.pinyin);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold tabular-nums border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                parsedNum === n
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        {/* Live Result Display */}
        <div className="mt-5 p-5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-1.5">
            <div className="text-xs text-slate-500">Deutsch & Englisch</div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{builtEntry.de}</div>
            <div className="text-base text-slate-600 tabular-nums">{builtEntry.en}</div>
            <div className="pt-2 text-xs text-slate-600 space-y-1">
              <div>
                <span className="font-semibold text-slate-800">Türkische Brücke: </span>
                {builtEntry.trPhonetic}
              </div>
              <div>
                <span className="font-semibold text-slate-800">Deutsche Lautschrift: </span>
                <span className="font-mono text-slate-900 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                  {builtEntry.dePhonetic}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => playBuiltNumber(builtEntry.zh, builtEntry.pinyin)}
            className="lg:col-span-7 text-left bg-white border border-slate-200 hover:border-slate-400 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors group"
          >
            <div>
              <div className="text-xs text-slate-400">Chinesische Schriftzeichen · Pinyin (Klicken zum Hören)</div>
              <div className="font-hanzi text-4xl sm:text-5xl font-bold text-slate-900 mt-1">
                {builtEntry.zh}
              </div>
              <div className="font-mono text-lg font-semibold text-[#C83E2B] mt-2">
                {builtEntry.pinyin}
              </div>
            </div>
            <span className="px-4 py-3 rounded-lg bg-[#C83E2B] group-hover:bg-[#b03322] text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors">
              <Volume2 className="w-4 h-4" />
              <span>Zahl anhören</span>
            </span>
          </button>
        </div>
      </section>

      {/* Group Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveGroupId('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeGroupId === 'all'
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Alle Zahlengruppen
        </button>
        {NUMBER_GROUPS.map((grp) => (
          <button
            key={grp.id}
            type="button"
            onClick={() => setActiveGroupId(grp.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeGroupId === grp.id
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {grp.titleDe}
          </button>
        ))}
      </div>

      {/* Curated Number Groups */}
      <div className="space-y-8">
        {visibleGroups.map((group) => (
          <section key={group.id} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{group.titleDe}</h3>
                <p className="text-sm text-slate-600">{group.subtitleDe}</p>
              </div>
              <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                {group.items.length} Zahlen
              </span>
            </div>

            {viewMode === 'table' ? (
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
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
                    {group.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-slate-900 tabular-nums">{item.de}</td>
                        <td className="py-3 px-4 text-slate-600 tabular-nums">{item.en}</td>
                        <td className="py-3 px-4 font-hanzi text-xl font-semibold text-slate-900">{item.zh}</td>
                        <td className="py-3 px-4 font-mono text-[#C83E2B] font-medium">{item.pinyin}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{item.trPhonetic}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-800">{item.dePhonetic}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => playBuiltNumber(item.zh, item.pinyin)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-xs font-medium cursor-pointer"
                            aria-label={`${item.de} anhören`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Hören</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {group.items.map((item) => (
                  <SixLayerCard
                    key={item.id}
                    item={item}
                    isLearned={learnedIds.has(item.id)}
                    onToggleLearned={onToggleLearned}
                    slowAudio={slowAudio}
                    selectedVoiceURI={selectedVoiceURI}
                  />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
