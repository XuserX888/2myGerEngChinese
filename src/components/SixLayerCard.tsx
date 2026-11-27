import React, { useState } from 'react';
import { Check, Volume2 } from 'lucide-react';
import { VocabEntry } from '../types/learning';
import { speakText } from '../utils/speech';

interface SixLayerCardProps {
  item: VocabEntry;
  isLearned: boolean;
  onToggleLearned: (id: string) => void;
  slowAudio: boolean;
  selectedVoiceURI?: string;
  indexNumber?: number;
}

export const SixLayerCard: React.FC<SixLayerCardProps> = ({
  item,
  isLearned,
  onToggleLearned,
  slowAudio,
  selectedVoiceURI,
  indexNumber,
}) => {
  const [speakingLang, setSpeakingLang] = useState<'zh' | 'de' | 'en' | null>(null);

  const play = (text: string, lang: 'zh-CN' | 'de-DE' | 'en-US', key: 'zh' | 'de' | 'en') => {
    speakText(text, {
      lang,
      rate: lang === 'zh-CN' ? (slowAudio ? 0.62 : 0.85) : 0.95,
      preferredVoiceURI: lang === 'zh-CN' ? selectedVoiceURI : undefined,
      fallbackPinyin: lang === 'zh-CN' ? item.pinyin : undefined,
      onStart: () => setSpeakingLang(key),
      onEnd: () => setSpeakingLang(null),
    });
  };

  return (
    <article
      className={`bg-white border rounded-xl p-5 flex flex-col justify-between transition-colors ${
        isLearned ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div>
        {/* Clean unboxed metadata header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="text-xs text-slate-500 tabular-nums truncate">
            {indexNumber !== undefined ? `${String(indexNumber).padStart(2, '0')}` : item.chapter}
            {item.categoryLabel ? ` · ${item.categoryLabel}` : ''}
          </div>
          <button
            type="button"
            onClick={() => onToggleLearned(item.id)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isLearned
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            aria-pressed={isLearned}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isLearned ? 'Gelernt' : 'Merken'}</span>
          </button>
        </div>

        {/* Layer 1: Deutsches Wort */}
        <div className="mt-3.5 flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-400">Deutsch</div>
            <h3 className="text-base font-semibold text-slate-900 leading-snug">{item.de}</h3>
          </div>
          <button
            type="button"
            onClick={() => play(item.de, 'de-DE', 'de')}
            className={`p-2 rounded-md border text-xs cursor-pointer shrink-0 transition-colors ${
              speakingLang === 'de'
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            title="Deutsch anhören"
            aria-label={`Deutsch anhören: ${item.de}`}
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Layer 2: English */}
        <div className="mt-2.5 flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-400">English</div>
            <p className="text-sm text-slate-700 leading-snug">{item.en}</p>
          </div>
          <button
            type="button"
            onClick={() => play(item.en, 'en-US', 'en')}
            className={`p-2 rounded-md border text-xs cursor-pointer shrink-0 transition-colors ${
              speakingLang === 'en'
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            title="English anhören"
            aria-label={`Englisch anhören: ${item.en}`}
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Layer 3 & 4: Click-to-Hear Mandarin Hanzi + Pinyin block */}
        <button
          type="button"
          onClick={() => play(item.zh, 'zh-CN', 'zh')}
          className={`w-full text-left mt-4 p-3.5 rounded-lg border flex items-center justify-between gap-3 cursor-pointer transition-colors group ${
            speakingLang === 'zh'
              ? 'bg-rose-50/70 border-[#C83E2B]'
              : 'bg-slate-50 border-slate-200 hover:border-slate-400 hover:bg-slate-100/70'
          }`}
          title="Klicken zum Anhören (Mandarin)"
          aria-label={`Mandarin anhören: ${item.zh} (${item.pinyin})`}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-400">
              Mandarin · Pinyin (Klicken zum Hören)
            </div>
            <div className="font-hanzi text-2xl sm:text-3xl font-semibold text-slate-900 mt-0.5 leading-tight">
              {item.zh}
            </div>
            <div className="font-mono text-sm font-semibold text-[#C83E2B] mt-1 break-words">
              {item.pinyin}
            </div>
          </div>
          <span
            className={`px-3 py-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              speakingLang === 'zh'
                ? 'bg-[#C83E2B] border-[#C83E2B] text-white'
                : 'bg-white border-slate-300 text-slate-800 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            <span>{speakingLang === 'zh' ? 'Spricht…' : 'Hören'}</span>
          </span>
        </button>
      </div>

      {/* Layer 5 & 6: Türkische Aussprachehilfe + Deutsche Lautschrift */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2 text-xs">
        <div>
          <span className="font-semibold text-slate-700">Türkische Aussprachebrücke: </span>
          <span className="text-slate-600">{item.trPhonetic}</span>
        </div>
        <div>
          <span className="font-semibold text-slate-700">Deutsche Lautschrift: </span>
          <span className="font-mono text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
            {item.dePhonetic}
          </span>
        </div>
      </div>
    </article>
  );
};
