import React, { useState } from 'react';
import { AudioLines, Volume2 } from 'lucide-react';
import { MANDARIN_TONES } from '../data/pinyinData';
import { playToneContour, speakText } from '../utils/speech';

const TONE_PATHS: Record<number, { d: string; color: string; strokeLabel: string }> = {
  1: { d: 'M 14 22 L 106 22', color: '#0284C7', strokeLabel: '1. Ton · Hoch 55' },
  2: { d: 'M 14 58 C 45 50, 75 34, 106 20', color: '#059669', strokeLabel: '2. Ton · Steigend 35' },
  3: { d: 'M 14 48 C 38 72, 68 74, 106 34', color: '#D97706', strokeLabel: '3. Ton · Tief 214' },
  4: { d: 'M 14 18 C 48 34, 78 52, 106 72', color: '#C83E2B', strokeLabel: '4. Ton · Fallend 51' },
  5: { d: 'M 52 46 L 68 46', color: '#64748B', strokeLabel: 'Neutral · Kurz' },
};

interface ToneVisualizerProps {
  slowAudio: boolean;
  selectedVoiceURI?: string;
}

export const ToneVisualizer: React.FC<ToneVisualizerProps> = ({ slowAudio, selectedVoiceURI }) => {
  const [selectedTone, setSelectedTone] = useState<1 | 2 | 3 | 4 | 5>(1);
  const activeTone = MANDARIN_TONES.find((t) => t.tone === selectedTone) || MANDARIN_TONES[0];

  const handlePlayTone = (zh: string, pinyin: string, toneNum: 1 | 2 | 3 | 4 | 5) => {
    setSelectedTone(toneNum);
    speakText(zh, {
      lang: 'zh-CN',
      rate: slowAudio ? 0.6 : 0.85,
      preferredVoiceURI: selectedVoiceURI,
      fallbackPinyin: pinyin,
    });
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Die 4 Mandarin-Töne + Neutraler Ton
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Klicken Sie auf eine Tonkarte, um die Mandarin-Aussprache zu hören, oder nutzen Sie „Tonmelodie“ für die reine Stimmkurve.
          </p>
        </div>
        <button
          type="button"
          onClick={() => playToneContour(selectedTone, slowAudio)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto transition-colors"
        >
          <AudioLines className="w-4 h-4" />
          <span>Tonmelodie ({activeTone.markExample}) hören</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-5">
        {MANDARIN_TONES.map((tone) => {
          const isSelected = tone.tone === selectedTone;
          const curve = TONE_PATHS[tone.tone];
          return (
            <button
              key={tone.tone}
              type="button"
              onClick={() => handlePlayTone(tone.examples[0].zh, tone.examples[0].pinyin, tone.tone)}
              className={`text-left p-4 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                isSelected
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-medium ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {curve.strokeLabel}
                </span>
                <Volume2 className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-600'}`} />
              </div>

              <div className="my-3 flex items-center justify-between gap-3">
                <span className="font-hanzi text-3xl font-semibold">{tone.examples[0].zh}</span>
                <span className="font-mono text-xl font-semibold">{tone.markExample}</span>
              </div>

              <svg
                viewBox="0 0 120 84"
                className={`w-full h-16 rounded border ${
                  isSelected ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                }`}
                aria-hidden="true"
              >
                <line x1="10" y1="20" x2="110" y2="20" stroke={isSelected ? '#334155' : '#E2E8F0'} strokeDasharray="3 3" />
                <line x1="10" y1="45" x2="110" y2="45" stroke={isSelected ? '#334155' : '#E2E8F0'} strokeDasharray="3 3" />
                <line x1="10" y1="70" x2="110" y2="70" stroke={isSelected ? '#334155' : '#E2E8F0'} strokeDasharray="3 3" />
                {tone.tone === 5 ? (
                  <circle cx="60" cy="45" r="5" fill={curve.color} />
                ) : (
                  <path
                    d={curve.d}
                    fill="none"
                    stroke={curve.color}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}
              </svg>

              <p className={`mt-2.5 text-xs font-medium ${isSelected ? 'text-slate-200' : 'text-slate-700'}`}>
                {tone.examples[0].de} · {tone.examples[0].en}
              </p>
            </button>
          );
        })}
      </div>

      {/* Detailed 6-layer breakdown of active tone */}
      <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5">
          <div className="text-xs text-slate-500">
            {activeTone.nameDe} · {activeTone.nameEn}
          </div>
          <p className="text-sm text-slate-800 mt-1 leading-relaxed">{activeTone.pitchDescription}</p>
          <p className="text-sm text-slate-600 mt-1">{activeTone.germanComparison}</p>
        </div>
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {activeTone.examples.map((ex, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-lg p-3.5 flex items-start justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-slate-900">{ex.de}</div>
                <div className="text-xs text-slate-500">{ex.en}</div>
                <div className="flex items-baseline gap-2.5 pt-1">
                  <span className="font-hanzi text-2xl font-semibold text-slate-900">{ex.zh}</span>
                  <span className="font-mono text-base font-semibold text-[#C83E2B]">{ex.pinyin}</span>
                </div>
                <div className="text-xs text-slate-600 pt-1">
                  <span className="font-medium text-slate-800">TR:</span> {ex.trPhonetic}
                </div>
                <div className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">DE-Laut:</span> {ex.dePhonetic}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(ex.zh, {
                    lang: 'zh-CN',
                    rate: slowAudio ? 0.6 : 0.85,
                    preferredVoiceURI: selectedVoiceURI,
                    fallbackPinyin: ex.pinyin,
                  })
                }
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white text-slate-700 cursor-pointer shrink-0 inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
                title="Mandarin anhören"
                aria-label={`${ex.de} auf Mandarin anhören`}
              >
                <Volume2 className="w-4 h-4" />
                <span>Hören</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
