import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { ALL_VOCAB_ENTRIES, SHOPPING_AND_ALLTAG_ENTRIES, VOCAB_BY_CHAPTER } from '../data/allVocab';
import { ALL_CURATED_NUMBERS, buildMandarinNumber } from '../data/numbersData';
import { ChapterId, VocabEntry } from '../types/learning';
import { speakText } from '../utils/speech';

interface TestArenaProps {
  mode: '5' | '6' | '7';
  slowAudio: boolean;
  selectedVoiceURI?: string;
  onScoreRecorded: (testId: string, score: number, total: number) => void;
}

interface QuizItem {
  target: VocabEntry;
  options: VocabEntry[];
  promptType: 'de-to-zh' | 'zh-to-de' | 'audio-to-de';
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const TestArena: React.FC<TestArenaProps> = ({
  mode,
  slowAudio,
  selectedVoiceURI,
  onScoreRecorded,
}) => {
  const [scope, setScope] = useState<string>('all');
  const [promptDirection, setPromptDirection] = useState<'de-to-zh' | 'zh-to-de' | 'audio-to-de'>('de-to-zh');
  const [questions, setQuestions] = useState<QuizItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ item: VocabEntry; correct: boolean }[]>([]);
  const [finished, setFinished] = useState(false);

  const speakMandarin = useCallback(
    (zh: string, pinyin: string) => {
      speakText(zh, {
        lang: 'zh-CN',
        rate: slowAudio ? 0.62 : 0.85,
        preferredVoiceURI: selectedVoiceURI,
        fallbackPinyin: pinyin,
      });
    },
    [slowAudio, selectedVoiceURI]
  );

  const pool = useMemo<VocabEntry[]>(() => {
    if (mode === '6') {
      if (scope === '1-20') {
        return Array.from({ length: 20 }, (_, i) => buildMandarinNumber(i + 1, '1–20'));
      }
      if (scope === '100-211') {
        const nums = [40, 100, 101, 102, 105, 109, 110, 111, 200, 201, 210, 211, 1000];
        return nums.map((n) => buildMandarinNumber(n, 'Hunderter & 1000'));
      }
      return ALL_CURATED_NUMBERS;
    }

    if (mode === '7') {
      if (scope === 'all') return SHOPPING_AND_ALLTAG_ENTRIES;
      return VOCAB_BY_CHAPTER[scope as ChapterId] || SHOPPING_AND_ALLTAG_ENTRIES;
    }

    if (scope === 'all') return ALL_VOCAB_ENTRIES;
    return VOCAB_BY_CHAPTER[scope as ChapterId] || ALL_VOCAB_ENTRIES;
  }, [mode, scope]);

  const buildQuiz = useCallback(() => {
    const safePool = pool.length >= 4 ? pool : ALL_VOCAB_ENTRIES;
    const count = Math.min(10, safePool.length);
    const chosenTargets = shuffleArray(safePool).slice(0, count);

    const built: QuizItem[] = chosenTargets.map((target) => {
      const distractors = shuffleArray(safePool.filter((x) => x.id !== target.id)).slice(0, 3);
      const options = shuffleArray([target, ...distractors]);
      return {
        target,
        options,
        promptType: promptDirection,
      };
    });

    setQuestions(built);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setAnswers([]);
    setFinished(false);
  }, [pool, promptDirection]);

  useEffect(() => {
    setScope('all');
  }, [mode]);

  useEffect(() => {
    buildQuiz();
  }, [buildQuiz]);

  const currentQ = questions[currentIndex];

  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId !== null || !currentQ) return;
    setSelectedOptionId(optionId);
    const isCorrect = optionId === currentQ.target.id;
    const nextAnswers = [...answers, { item: currentQ.target, correct: isCorrect }];
    setAnswers(nextAnswers);
    speakMandarin(currentQ.target.zh, currentQ.target.pinyin);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      const finalScore = answers.filter((a) => a.correct).length;
      onScoreRecorded(`test-${mode}`, finalScore, questions.length);
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOptionId(null);
    }
  };

  const scopeOptions = useMemo(() => {
    if (mode === '6') {
      return [
        { id: 'all', label: 'Alle Zahlen (1–1000)' },
        { id: '1-20', label: 'Nur 1–20' },
        { id: '100-211', label: '40, 100–111, 200–211, 1000' },
      ];
    }
    if (mode === '7') {
      return [
        { id: 'all', label: 'Alle Alltagssituationen' },
        { id: '2.1', label: 'Restaurant & Essen' },
        { id: '2.2', label: 'Supermarkt' },
        { id: '2.6', label: 'Technik-Shop' },
        { id: '3', label: 'Straßen & Metro' },
        { id: '4', label: 'Morning & Night Market' },
      ];
    }
    return [
      { id: 'all', label: 'Gesamter Wortschatz' },
      { id: '1.1', label: '1.1 Pinyin-Wörter' },
      { id: '2.3', label: '2.3 Gemüse' },
      { id: '2.4', label: '2.4 Obst' },
      { id: '2.5', label: '2.5 Getränke' },
      { id: '2.6', label: '2.6 Technik' },
    ];
  }, [mode]);

  const testTitle =
    mode === '5'
      ? '5. Vokabeltest'
      : mode === '6'
      ? '6. Zahlentest (1–20, 40, 100–211, 1000)'
      : '7. Test beim Einkaufen & im Alltag';

  const correctCount = answers.filter((a) => a.correct).length;

  return (
    <div className="space-y-6">
      {/* Configuration Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{testTitle}</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              10 Fragen pro Durchgang mit direkter Audio-Ausgabe, Pinyin, türkischer Aussprachebrücke und deutscher Lautschrift.
            </p>
          </div>
          <button
            type="button"
            onClick={buildQuiz}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Neue Runde starten</span>
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {scopeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  scope === opt.id
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setPromptDirection('de-to-zh')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                promptDirection === 'de-to-zh'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              DE/EN → Mandarin
            </button>
            <button
              type="button"
              onClick={() => setPromptDirection('zh-to-de')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                promptDirection === 'zh-to-de'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              汉字/Pinyin → DE
            </button>
            <button
              type="button"
              onClick={() => setPromptDirection('audio-to-de')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                promptDirection === 'audio-to-de'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hörtest
            </button>
          </div>
        </div>
      </section>

      {/* Active Quiz or Result Summary */}
      {finished ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Testergebnis</div>
              <h3 className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {correctCount} von {questions.length} richtig ({Math.round((correctCount / Math.max(1, questions.length)) * 100)}%)
              </h3>
            </div>
            <button
              type="button"
              onClick={buildQuiz}
              className="px-5 py-2.5 rounded-lg bg-[#C83E2B] hover:bg-[#b03322] text-white text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              Nächsten Test starten
            </button>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-800">Auswertung aller 10 Fragen</h4>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {answers.map((ans, idx) => (
                <div
                  key={`${ans.item.id}-${idx}`}
                  className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {ans.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#C83E2B] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {ans.item.de} <span className="font-normal text-slate-500">· {ans.item.en}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        <span className="font-hanzi text-base text-slate-900 mr-2">{ans.item.zh}</span>
                        <span className="font-mono text-[#C83E2B] mr-2">{ans.item.pinyin}</span>
                        <span>· DE-Laut: {ans.item.dePhonetic}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMandarin(ans.item.zh, ans.item.pinyin)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-xs font-medium cursor-pointer self-end sm:self-center shrink-0"
                    aria-label={`${ans.item.de} anhören`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Hören</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : currentQ ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto space-y-6">
          {/* Progress header */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              Frage {currentIndex + 1} von {questions.length}
            </span>
            <span className="text-xs font-medium text-slate-700 tabular-nums">
              Richtig bisher: {correctCount}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#C83E2B] transition-all duration-200"
              style={{ width: `${((currentIndex + (selectedOptionId ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>

          {/* Prompt */}
          <div className="py-4 text-center space-y-3">
            {currentQ.promptType === 'de-to-zh' && (
              <>
                <div className="text-xs text-slate-500">Wählen Sie die passende Mandarin-Übersetzung</div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">{currentQ.target.de}</h3>
                <p className="text-base text-slate-500">{currentQ.target.en}</p>
              </>
            )}

            {currentQ.promptType === 'zh-to-de' && (
              <>
                <div className="text-xs text-slate-500">Was bedeutet dieser Mandarin-Ausdruck?</div>
                <div className="font-hanzi text-4xl sm:text-5xl font-bold text-slate-900">
                  {currentQ.target.zh}
                </div>
                <div className="font-mono text-lg font-semibold text-[#C83E2B]">
                  {currentQ.target.pinyin}
                </div>
                <button
                  type="button"
                  onClick={() => speakMandarin(currentQ.target.zh, currentQ.target.pinyin)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Anhören</span>
                </button>
              </>
            )}

            {currentQ.promptType === 'audio-to-de' && (
              <>
                <div className="text-xs text-slate-500">Hören Sie genau hin und wählen Sie die deutsche Bedeutung</div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => speakMandarin(currentQ.target.zh, currentQ.target.pinyin)}
                    className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-base font-medium cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5" />
                    <span>Mandarin abspielen</span>
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  Hinweis nach Lautschrift: <span className="font-mono">{currentQ.target.dePhonetic}</span>
                </p>
              </>
            )}
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isCorrectOption = opt.id === currentQ.target.id;
              const showResult = selectedOptionId !== null;

              let btnStyle = 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900';
              if (showResult) {
                if (isCorrectOption) {
                  btnStyle = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                } else if (isSelected) {
                  btnStyle = 'bg-rose-50 border-[#C83E2B] text-rose-950';
                } else {
                  btnStyle = 'bg-white border-slate-200 text-slate-400';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={showResult}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-default flex flex-col justify-between gap-1.5 ${btnStyle}`}
                >
                  {currentQ.promptType === 'de-to-zh' ? (
                    <>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-hanzi text-2xl font-semibold">{opt.zh}</span>
                        <span className="font-mono text-sm font-semibold">{opt.pinyin}</span>
                      </div>
                      <div className="text-xs opacity-80 font-mono">{opt.dePhonetic}</div>
                    </>
                  ) : (
                    <>
                      <div className="text-sm font-semibold">{opt.de}</div>
                      <div className="text-xs opacity-75">{opt.en}</div>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant 6-Layer Explanation After Answering */}
          {selectedOptionId !== null && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {selectedOptionId === currentQ.target.id ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span className="text-sm font-semibold text-emerald-800">Richtig!</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-[#C83E2B] shrink-0" />
                      <span className="text-sm font-semibold text-[#C83E2B]">
                        Nicht ganz — richtige Lösung:
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  {currentIndex + 1 >= questions.length ? 'Ergebnis anzeigen' : 'Nächste Frage'}
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs space-y-1 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {currentQ.target.de} <span className="font-normal text-slate-500">· {currentQ.target.en}</span>
                  </div>
                  <div className="flex items-baseline gap-2.5 pt-0.5">
                    <span className="font-hanzi text-xl font-semibold text-slate-900">{currentQ.target.zh}</span>
                    <span className="font-mono text-sm font-semibold text-[#C83E2B]">{currentQ.target.pinyin}</span>
                  </div>
                  <div className="text-slate-600 pt-1">
                    <span className="font-semibold text-slate-800">TR:</span> {currentQ.target.trPhonetic}
                  </div>
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">DE-Laut:</span>{' '}
                    <span className="font-mono text-slate-900">{currentQ.target.dePhonetic}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakMandarin(currentQ.target.zh, currentQ.target.pinyin)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-xs font-medium cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Hören</span>
                </button>
              </div>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
};
