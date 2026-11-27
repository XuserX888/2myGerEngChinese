import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, GraduationCap, LayoutGrid, Menu, Table2, Volume2, X } from 'lucide-react';
import { NumbersSection } from './components/NumbersSection';
import { PinyinSection } from './components/PinyinSection';
import { TestArena } from './components/TestArena';
import { VocabChapterView } from './components/VocabChapterView';
import { ALL_VOCAB_ENTRIES, VOCAB_BY_CHAPTER } from './data/allVocab';
import { CHAPTERS } from './data/chapters';
import { ALL_CURATED_NUMBERS } from './data/numbersData';
import { ChapterId, ViewMode } from './types/learning';
import {
  getBrowserMandarinSpeakers,
  MandarinSpeakerOption,
  speakText,
  STUDIO_MANDARIN_SPEAKERS,
  subscribeBrowserVoices,
  subscribeSpeechError,
} from './utils/speech';

const LEARNED_STORAGE_KEY = 'hanzibruecke_learned_v1';
const SCORES_STORAGE_KEY = 'hanzibruecke_scores_v1';

const GROUP_LABELS: Record<'grundlagen' | 'alltag' | 'orientierung' | 'tests', string> = {
  grundlagen: '1. Grundlagen & Aussprache',
  alltag: '2. Alltagssprache (je 20 Einträge)',
  orientierung: '3–4. Straßen & Märkte',
  tests: '5–7. Interaktive Tests',
};

export default function App() {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('1.1');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [slowAudio, setSlowAudio] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('Kore');
  const [browserSpeakers, setBrowserSpeakers] = useState<MandarinSpeakerOption[]>(() =>
    getBrowserMandarinSpeakers()
  );
  const [speechError, setSpeechError] = useState<string | null>(null);

  const [learnedIds, setLearnedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(LEARNED_STORAGE_KEY);
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
    return new Set();
  });

  const [testScores, setTestScores] = useState<Record<string, { score: number; total: number }>>(() => {
    try {
      const saved = localStorage.getItem(SCORES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(LEARNED_STORAGE_KEY, JSON.stringify(Array.from(learnedIds)));
    } catch {
      // ignore storage errors
    }
  }, [learnedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(testScores));
    } catch {
      // ignore storage errors
    }
  }, [testScores]);

  useEffect(() => {
    const unsubError = subscribeSpeechError((msg) => setSpeechError(msg));
    const unsubVoices = subscribeBrowserVoices(() => {
      setBrowserSpeakers(getBrowserMandarinSpeakers());
    });
    return () => {
      unsubError();
      unsubVoices();
    };
  }, []);

  const handleToggleLearned = (id: string) => {
    setLearnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleScoreRecorded = (testId: string, score: number, total: number) => {
    setTestScores((prev) => ({
      ...prev,
      [testId]: { score, total },
    }));
  };

  const selectChapter = (id: ChapterId) => {
    setActiveChapter(id);
    setMobileMenuOpen(false);
    if ((id === '1.1' || id === '1.2') && viewMode === 'focus') {
      setViewMode('cards');
    }
  };

  const currentChapterMeta = useMemo(
    () => CHAPTERS.find((c) => c.id === activeChapter) || CHAPTERS[0],
    [activeChapter]
  );

  const totalLearnableItems = useMemo(() => {
    return ALL_VOCAB_ENTRIES.length + ALL_CURATED_NUMBERS.length;
  }, []);

  const isTestChapter = activeChapter === '5' || activeChapter === '6' || activeChapter === '7';

  const chapterGroups = useMemo(() => {
    const order: ('grundlagen' | 'alltag' | 'orientierung' | 'tests')[] = [
      'grundlagen',
      'alltag',
      'orientierung',
      'tests',
    ];
    return order.map((group) => ({
      group,
      label: GROUP_LABELS[group],
      items: CHAPTERS.filter((c) => c.group === group),
    }));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              selectChapter('1.1');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            HanziBrücke
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => selectChapter('1.1')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeChapter === '1.1' ? 'text-slate-900 underline underline-offset-8 decoration-[#C83E2B] decoration-2' : ''
              }`}
            >
              Pinyin & Töne
            </button>
            <button
              type="button"
              onClick={() => selectChapter('1.2')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeChapter === '1.2' ? 'text-slate-900 underline underline-offset-8 decoration-[#C83E2B] decoration-2' : ''
              }`}
            >
              Zahlen
            </button>
            <button
              type="button"
              onClick={() => selectChapter('2.1')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                ['2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '3', '4'].includes(activeChapter)
                  ? 'text-slate-900 underline underline-offset-8 decoration-[#C83E2B] decoration-2'
                  : ''
              }`}
            >
              Alltag & Märkte
            </button>
            <button
              type="button"
              onClick={() => selectChapter('6')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                ['5', '6', '7'].includes(activeChapter)
                  ? 'text-slate-900 underline underline-offset-8 decoration-[#C83E2B] decoration-2'
                  : ''
              }`}
            >
              Tests
            </button>
          </nav>

          {/* Zone 3: 1 primary action + mobile drawer trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => selectChapter('5')}
              className="px-4 py-2 text-xs font-medium text-white bg-[#C83E2B] hover:bg-[#b03322] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vokabeltest starten
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Kapitelmenü öffnen"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Layout */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6 lg:py-8 flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Chapter Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-72 shrink-0 bg-white border border-slate-200 rounded-xl p-4 lg:sticky lg:top-24`}
        >
          <div className="pb-3 mb-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Lernfortschritt</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {learnedIds.size} / {totalLearnableItems}
            </span>
          </div>

          <div className="space-y-5">
            {chapterGroups.map((grp) => (
              <div key={grp.group}>
                <div className="px-2 pb-1.5 text-xs font-semibold text-slate-400">
                  {grp.label}
                </div>
                <div className="space-y-1">
                  {grp.items.map((ch) => {
                    const isActive = ch.id === activeChapter;
                    const chapterItems = VOCAB_BY_CHAPTER[ch.id] || [];
                    const learnedInChapter = chapterItems.filter((item) => learnedIds.has(item.id)).length;
                    const scoreEntry = testScores[`test-${ch.id}`];

                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => selectChapter(ch.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isActive
                            ? 'bg-slate-900 text-white font-medium'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate">
                          <span className={`font-mono text-xs mr-2 ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>
                            {ch.code}
                          </span>
                          {ch.titleDe}
                        </span>
                        {chapterItems.length > 0 ? (
                          <span
                            className={`text-xs font-mono tabular-nums shrink-0 ${
                              isActive ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {learnedInChapter}/{chapterItems.length}
                          </span>
                        ) : scoreEntry ? (
                          <span
                            className={`text-xs font-mono tabular-nums shrink-0 ${
                              isActive ? 'text-slate-300' : 'text-emerald-700'
                            }`}
                          >
                            {scoreEntry.score}/{scoreEntry.total}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Right Interactive Stage */}
        <main className="flex-1 min-w-0 w-full space-y-6">
          {/* Chapter Hero & Workspace Controls Toolbar */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
              <div className="max-w-2xl">
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <span>Kapitel {currentChapterMeta.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>Deutsch / English / Mandarin Chinese</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
                  {currentChapterMeta.titleDe}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 mt-1.5">
                  {currentChapterMeta.subtitleDe}
                </p>
              </div>

              {/* Workspace Toolbar Controls (Speaker selector + Audio Speed + View mode) */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50">
                  <label htmlFor="mandarin-speaker-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                    Mandarin-Sprecher:
                  </label>
                  <select
                    id="mandarin-speaker-select"
                    value={selectedVoiceURI}
                    onChange={(e) => setSelectedVoiceURI(e.target.value)}
                    className="text-xs font-medium text-slate-900 bg-transparent focus:outline-none max-w-[210px] truncate cursor-pointer"
                  >
                    <optgroup label="Studio-Stimmen (Gemini TTS)">
                      {STUDIO_MANDARIN_SPEAKERS.map((spk) => (
                        <option key={spk.id} value={spk.id}>
                          {spk.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Browser-Stimmen (Unbegrenzt)">
                      {browserSpeakers.length > 0 ? (
                        browserSpeakers.map((spk) => (
                          <option key={spk.id} value={spk.id}>
                            {spk.label}
                          </option>
                        ))
                      ) : (
                        <option value="browser-auto">Browser: Mandarin Standard (zh-CN)</option>
                      )}
                    </optgroup>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      speakText('你好，欢迎学习中文！', {
                        lang: 'zh-CN',
                        rate: slowAudio ? 0.6 : 0.85,
                        preferredVoiceURI: selectedVoiceURI,
                      })
                    }
                    className="ml-1 px-2.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-900 hover:text-white text-[11px] font-medium text-slate-700 cursor-pointer whitespace-nowrap transition-colors"
                    title="Echte Mandarin-Stimme testen"
                  >
                    Test „你好“
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSlowAudio((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    slowAudio
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  aria-pressed={slowAudio}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{slowAudio ? 'Tempo: Langsam (0.6×)' : 'Tempo: Normal'}</span>
                </button>

                {!isTestChapter && (
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        viewMode === 'cards'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Karten</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        viewMode === 'table'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Table2 className="w-3.5 h-3.5" />
                      <span>Tabelle</span>
                    </button>
                    {activeChapter !== '1.1' && activeChapter !== '1.2' && (
                      <button
                        type="button"
                        onClick={() => setViewMode('focus')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          viewMode === 'focus'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Fokus-Trainer</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Compact 6-Layer Anatomy Legend on Chapter 1.1 */}
            {activeChapter === '1.1' && (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Aufbau jeder Lernkarte:</span>
                <span>1. Deutsches Wort</span>
                <span aria-hidden="true">→</span>
                <span>2. English</span>
                <span aria-hidden="true">→</span>
                <span className="font-hanzi font-medium text-slate-900">3. 汉字 Schriftzeichen</span>
                <span aria-hidden="true">→</span>
                <span className="font-mono text-[#C83E2B]">4. Pinyin</span>
                <span aria-hidden="true">→</span>
                <span>5. Türkische Aussprache (ç, ş, ı, j, c)</span>
                <span aria-hidden="true">→</span>
                <span>6. Deutsche Lautschrift</span>
              </div>
            )}
            {speechError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center justify-between gap-3">
                <span>Sprachausgabe-Hinweis: {speechError}</span>
                <button
                  type="button"
                  onClick={() => setSpeechError(null)}
                  className="text-rose-700 hover:text-rose-950 font-medium cursor-pointer shrink-0"
                >
                  Schließen
                </button>
              </div>
            )}
          </section>

          {/* Dynamic Chapter Stage */}
          {activeChapter === '1.1' ? (
            <PinyinSection
              learnedIds={learnedIds}
              onToggleLearned={handleToggleLearned}
              slowAudio={slowAudio}
              selectedVoiceURI={selectedVoiceURI}
              viewMode={viewMode}
            />
          ) : activeChapter === '1.2' ? (
            <NumbersSection
              learnedIds={learnedIds}
              onToggleLearned={handleToggleLearned}
              slowAudio={slowAudio}
              selectedVoiceURI={selectedVoiceURI}
              viewMode={viewMode}
            />
          ) : isTestChapter ? (
            <TestArena
              mode={activeChapter}
              slowAudio={slowAudio}
              selectedVoiceURI={selectedVoiceURI}
              onScoreRecorded={handleScoreRecorded}
            />
          ) : (
            <VocabChapterView
              chapter={currentChapterMeta}
              items={VOCAB_BY_CHAPTER[activeChapter] || []}
              learnedIds={learnedIds}
              onToggleLearned={handleToggleLearned}
              slowAudio={slowAudio}
              selectedVoiceURI={selectedVoiceURI}
              viewMode={viewMode}
            />
          )}

          {/* Quick Bottom Jump Bar to Tests */}
          {!isTestChapter && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-[#C83E2B] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Bereit zum Überprüfen?
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Testen Sie Ihren Wortschatz im Vokabeltest (5), Zahlentest (6) oder Einkaufs- & Alltagstest (7).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => selectChapter('5')}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap"
                >
                  5. Vokabeltest
                </button>
                <button
                  type="button"
                  onClick={() => selectChapter('6')}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap"
                >
                  6. Zahlentest
                </button>
                <button
                  type="button"
                  onClick={() => selectChapter('7')}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  7. Alltagstest
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>HanziBrücke · Dreisprachiges Mandarin-Lernstudio (Deutsch · English · 中文)</span>
          <span>Natürliche Mandarin-Sprachausgabe (Studio-Stimmen)</span>
        </div>
      </footer>
    </div>
  );
}
