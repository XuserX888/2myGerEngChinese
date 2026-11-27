import React from 'react';
import { Volume2 } from 'lucide-react';
import { PINYIN_BRIDGE_RULES, PINYIN_SHOWCASE_WORDS } from '../data/pinyinData';
import { ViewMode } from '../types/learning';
import { speakText } from '../utils/speech';
import { SixLayerCard } from './SixLayerCard';
import { ToneVisualizer } from './ToneVisualizer';

interface PinyinSectionProps {
  learnedIds: Set<string>;
  onToggleLearned: (id: string) => void;
  slowAudio: boolean;
  selectedVoiceURI?: string;
  viewMode: ViewMode;
}

export const PinyinSection: React.FC<PinyinSectionProps> = ({
  learnedIds,
  onToggleLearned,
  slowAudio,
  selectedVoiceURI,
  viewMode,
}) => {
  return (
    <div className="space-y-8">
      {/* 1. Interactive Tone Visualizer */}
      <ToneVisualizer slowAudio={slowAudio} selectedVoiceURI={selectedVoiceURI} />

      {/* 2. Turkish & German Phonetic Bridge Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Türkische & Deutsche Aussprachebrücke für Pinyin-Buchstaben
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Viele chinesische Laute existieren direkt im Türkischen (ç, ş, ı, j, c, ü) — kombiniert mit deutscher Lautschrift lernen Sie die exakte Aussprache sofort.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {PINYIN_BRIDGE_RULES.length} Kernregeln
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {PINYIN_BRIDGE_RULES.map((rule) => (
            <div
              key={rule.id}
              className="border border-slate-200 rounded-xl p-5 bg-slate-50/70 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">Pinyin-Laut</div>
                    <div className="font-mono text-lg font-semibold text-[#C83E2B] mt-0.5">
                      {rule.pinyinLetter}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Türkischer Anker</div>
                    <div className="text-base font-semibold text-slate-900 mt-0.5">
                      „{rule.turkishAnchor}“ wie <span className="underline decoration-slate-300 underline-offset-4">{rule.turkishWord}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">({rule.turkishMeaningDe})</div>
                  </div>
                </div>

                <p className="text-sm text-slate-700 mt-3 leading-relaxed">{rule.explanation}</p>
                <div className="mt-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Deutsche Orientierung: </span>
                  {rule.germanHint}
                </div>
              </div>

              {/* 6-Layer Click-to-Hear Example strip */}
              <button
                type="button"
                onClick={() =>
                  speakText(rule.exampleZh, {
                    lang: 'zh-CN',
                    rate: slowAudio ? 0.6 : 0.85,
                    preferredVoiceURI: selectedVoiceURI,
                    fallbackPinyin: rule.examplePinyin,
                  })
                }
                className="w-full text-left bg-white border border-slate-200 hover:border-slate-400 rounded-lg p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors group"
                aria-label={`${rule.exampleDe} auf Mandarin anhören`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {rule.exampleDe} <span className="font-normal text-slate-500">· {rule.exampleEn}</span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-hanzi text-2xl font-semibold text-slate-900">{rule.exampleZh}</span>
                    <span className="font-mono text-sm font-semibold text-[#C83E2B]">{rule.examplePinyin}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">TR:</span> {rule.exampleTrPhonetic}
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">DE-Laut:</span>{' '}
                    <span className="font-mono text-slate-800">{rule.exampleDePhonetic}</span>
                  </div>
                </div>
                <span className="px-3 py-2.5 rounded-lg border border-slate-300 bg-slate-50 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900 text-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors">
                  <Volume2 className="w-4 h-4" />
                  <span>Hören</span>
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Pinyin Practice Vocabulary */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Praxiswörter mit 6-Ebenen-Aussprachekarte
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Jede Karte folgt exakt dem Aufbau: Deutsch · English · 汉字 · Pinyin · Türkische Aussprache · Deutsche Lautschrift.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {PINYIN_SHOWCASE_WORDS.length} Einträge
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
                {PINYIN_SHOWCASE_WORDS.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">{item.de}</td>
                    <td className="py-3 px-4 text-slate-600">{item.en}</td>
                    <td className="py-3 px-4 font-hanzi text-xl font-semibold text-slate-900">{item.zh}</td>
                    <td className="py-3 px-4 font-mono text-[#C83E2B] font-medium">{item.pinyin}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{item.trPhonetic}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-800">{item.dePhonetic}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          speakText(item.zh, {
                            lang: 'zh-CN',
                            rate: slowAudio ? 0.6 : 0.85,
                            preferredVoiceURI: selectedVoiceURI,
                            fallbackPinyin: item.pinyin,
                          })
                        }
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
            {PINYIN_SHOWCASE_WORDS.map((item, idx) => (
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
      </section>
    </div>
  );
};
