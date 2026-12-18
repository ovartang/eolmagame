import React, { useEffect, useMemo, useState } from 'react';
import { QUESTIONS, getPriceStep } from './data/questions';
import { createGameDeck } from './data/deck';
import { TotalVisitorsBadge } from './components/TotalVisitorsBadge';
import type { QuestionItem } from './data/questions';
import type { RoundResult, ScreenState } from './types/game';

const ROUNDS_PER_GAME = 5;
const RARE_ROUND_INDEX = 4; // 5번째 문제(0-based index 4)에 rare 고정
const AVG_POOL_KEY = 'eolmagame_avg_scores_v1';
const CLOSE_ERROR_LIMIT = 10; // 오차 10% 이하일 때 폭죽 발사

interface FloatingMark {
  id: number;
  left: string;
  top: string;
  size: string;
  dur: string;
  delay: string;
  symbol: string;
}

interface FireworkSpark {
  id: number;
  originLeft: string;
  originTop: string;
  dx: string;
  dy: string;
  color: string;
  size: string;
  dur: string;
  delay: string;
}

interface PriceSenseTier {
  grade: number;
  name: string;
  minScore: number;
  comment: string;
  badgeClass: string;
}

const PRICE_SENSE_TIERS: PriceSenseTier[] = [
  {
    grade: 1,
    name: '신의촉',
    minScore: 450,
    comment: '영수증 발행 전에 이미 금액을 알고 계셨군요',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  {
    grade: 2,
    name: '초능력촉',
    minScore: 390,
    comment: '시세표가 눈앞에 증강현실로 뜨는 수준',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  {
    grade: 3,
    name: '황금촉',
    minScore: 320,
    comment: '호구 방지 턱걸이 상급, 웬만한 바가지엔 안 넘어감',
    badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-300',
  },
  {
    grade: 4,
    name: '인간촉',
    minScore: 250,
    comment: '평범하지만 현실 감각은 무난하게 살아있음',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  {
    grade: 5,
    name: '어림짐작촉',
    minScore: 180,
    comment: '“대충 이쯤 하겠지?” 하다가 계산대에서 멈칫',
    badgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  },
  {
    grade: 6,
    name: '허당촉',
    minScore: 100,
    comment: '느낌은 충만한데 자리수(만·억)가 자꾸 엇나감',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  {
    grade: 7,
    name: '망상촉',
    minScore: 40,
    comment: '내 지갑 사정과 희망사항이 섞인 환상의 가격표',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
  },
  {
    grade: 8,
    name: '똥촉',
    minScore: 0,
    comment: '결제 버튼 누르기 전에 손부터 묶어야 할 레벨',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
];

function getPriceSenseTier(score: number): PriceSenseTier {
  const safeScore = Math.max(0, Math.round(score));
  return PRICE_SENSE_TIERS.find((tier) => safeScore >= tier.minScore) ?? PRICE_SENSE_TIERS[PRICE_SENSE_TIERS.length - 1];
}

const FLOATING_MARKS: FloatingMark[] = [
  { id: 1, left: '6%', top: '12%', size: '3.2rem', dur: '4.6s', delay: '0s', symbol: '?' },
  { id: 2, left: '18%', top: '74%', size: '4.5rem', dur: '5.8s', delay: '0.8s', symbol: '?' },
  { id: 3, left: '28%', top: '22%', size: '2.4rem', dur: '4.2s', delay: '1.4s', symbol: '?' },
  { id: 4, left: '78%', top: '14%', size: '4.8rem', dur: '6.2s', delay: '0.4s', symbol: '?' },
  { id: 5, left: '86%', top: '68%', size: '3.6rem', dur: '5.1s', delay: '1.1s', symbol: '?' },
  { id: 6, left: '65%', top: '82%', size: '2.8rem', dur: '4.9s', delay: '1.9s', symbol: '?' },
  { id: 7, left: '48%', top: '9%', size: '2.2rem', dur: '5.4s', delay: '0.6s', symbol: '?' },
  { id: 8, left: '12%', top: '44%', size: '2.7rem', dur: '6.0s', delay: '1.6s', symbol: '?' },
  { id: 9, left: '91%', top: '38%', size: '2.5rem', dur: '4.5s', delay: '0.2s', symbol: '?' },
  { id: 10, left: '54%', top: '66%', size: '3.1rem', dur: '5.6s', delay: '1.3s', symbol: '?' },
];

const TOP_FIREWORK_SPARKS: FireworkSpark[] = [
  { id: 1, originLeft: '7%', originTop: '8%', dx: '120px', dy: '40px', color: '#f43f5e', size: '16px', dur: '1.1s', delay: '0s' },
  { id: 2, originLeft: '7%', originTop: '8%', dx: '150px', dy: '120px', color: '#f59e0b', size: '15px', dur: '1.2s', delay: '0.05s' },
  { id: 3, originLeft: '7%', originTop: '8%', dx: '75px', dy: '165px', color: '#0ea5e9', size: '18px', dur: '1.15s', delay: '0.1s' },
  { id: 4, originLeft: '7%', originTop: '8%', dx: '20px', dy: '130px', color: '#a855f7', size: '15px', dur: '1.05s', delay: '0.08s' },
  { id: 5, originLeft: '7%', originTop: '8%', dx: '175px', dy: '-10px', color: '#ec4899', size: '16px', dur: '1.25s', delay: '0.12s' },
  { id: 6, originLeft: '7%', originTop: '8%', dx: '105px', dy: '95px', color: '#22c55e', size: '14px', dur: '1.1s', delay: '0.15s' },

  { id: 7, originLeft: '93%', originTop: '8%', dx: '-120px', dy: '40px', color: '#f43f5e', size: '16px', dur: '1.1s', delay: '0.04s' },
  { id: 8, originLeft: '93%', originTop: '8%', dx: '-150px', dy: '120px', color: '#f59e0b', size: '15px', dur: '1.2s', delay: '0.09s' },
  { id: 9, originLeft: '93%', originTop: '8%', dx: '-75px', dy: '165px', color: '#0ea5e9', size: '18px', dur: '1.15s', delay: '0.14s' },
  { id: 10, originLeft: '93%', originTop: '8%', dx: '-20px', dy: '130px', color: '#a855f7', size: '15px', dur: '1.05s', delay: '0.11s' },
  { id: 11, originLeft: '93%', originTop: '8%', dx: '-175px', dy: '-10px', color: '#ec4899', size: '16px', dur: '1.25s', delay: '0.16s' },
  { id: 12, originLeft: '93%', originTop: '8%', dx: '-105px', dy: '95px', color: '#22c55e', size: '14px', dur: '1.1s', delay: '0.18s' },
];

function getStepByActualPrice(question?: QuestionItem): { step: number; label: string } {
  const actualPrice = question?.actualPrice ?? 0;
  const step = question?.step ?? getPriceStep(actualPrice);

  if (step >= 100_000_000) return { step, label: '1억 원' };
  if (step >= 10_000_000) return { step, label: '1천만 원' };
  if (step >= 1_000_000) return { step, label: '100만 원' };
  if (step >= 100_000) return { step, label: '10만 원' };
  if (step >= 10_000) return { step, label: '1만 원' };
  return { step, label: `${step.toLocaleString('ko-KR')}원` };
}

function formatCommaNumber(raw: string): string {
  const digitsOnly = raw.replace(/[^0-9]/g, '');
  if (!digitsOnly) return '0';
  const normalized = digitsOnly.replace(/^0+(?=\d)/, '');
  return Number(normalized).toLocaleString('ko-KR');
}

function formatWon(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  if (safe === 0) return '0원';

  const uk = Math.floor(safe / 100_000_000);
  const man = Math.floor((safe % 100_000_000) / 10_000);
  const rest = safe % 10_000;

  const parts: string[] = [];
  if (uk > 0) parts.push(`${uk.toLocaleString()}억`);
  if (man > 0) parts.push(`${man.toLocaleString()}만`);
  if (rest > 0) parts.push(`${rest.toLocaleString()}`);

  return `${parts.join(' ')}원`;
}

function evaluateGuess(question: QuestionItem, guessPrice: number): RoundResult {
  const safeGuess = Math.max(0, guessPrice);
  const actual = question.actualPrice;
  const diffPrice = Math.abs(actual - safeGuess);
  const rawErrorPercent = actual === 0 ? (safeGuess === 0 ? 0 : 100) : (diffPrice / actual) * 100;
  const errorPercent = Number(rawErrorPercent.toFixed(2));
  const score = Math.max(0, Math.round(100 - errorPercent * 2));
  const isShockMiss = errorPercent >= 50;

  return {
    question,
    guessPrice: safeGuess,
    actualPrice: actual,
    diffPrice,
    errorPercent,
    score,
    isShockMiss,
  };
}

function pickGameDeck(count: number): QuestionItem[] {
  return createGameDeck({
    roundCount: count,
    rareSlotIndex: RARE_ROUND_INDEX,
    allowMultipleRare: false,
  });
}

function getQuestionsFromUrl(): QuestionItem[] | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const rawIds = params.get('q');
  if (!rawIds) return null;

  const ids = rawIds
    .split(',')
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isInteger(n));

  const matched = ids
    .map((id) => QUESTIONS.find((q) => q.id === id))
    .filter((item): item is QuestionItem => Boolean(item));

  return matched.length === ROUNDS_PER_GAME ? matched : null;
}

function loadSavedScores(): number[] {
  if (typeof window === 'undefined') return [312, 278, 345, 224];
  try {
    const parsed = JSON.parse(localStorage.getItem(AVG_POOL_KEY) || 'null');
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((x) => typeof x === 'number')) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [312, 278, 345, 224];
}

export function App() {
  const [screen, setScreen] = useState<ScreenState>('intro');
  const [deck, setDeck] = useState<QuestionItem[]>(() => getQuestionsFromUrl() ?? pickGameDeck(ROUNDS_PER_GAME));
  const [isSharedDeck, setIsSharedDeck] = useState<boolean>(() => Boolean(getQuestionsFromUrl()));

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [guessInput, setGuessInput] = useState<string>('0');
  const [currentResult, setCurrentResult] = useState<RoundResult | null>(null);
  const [results, setResults] = useState<RoundResult[]>([]);

  const [participantScores, setParticipantScores] = useState<number[]>(() => loadSavedScores());
  const [copiedText, setCopiedText] = useState<string>('');

  const activeQuestion = deck[currentIndex] ?? QUESTIONS[0];

  const { step: stepUnit, label: stepLabel } = useMemo(
    () => getStepByActualPrice(activeQuestion),
    [activeQuestion]
  );

  useEffect(() => {
    if (activeQuestion) {
      setGuessInput('0');
      setCurrentResult(null);
    }
  }, [activeQuestion, currentIndex, screen]);

  const totalScore = useMemo(
    () => results.reduce((acc, item) => acc + item.score, 0),
    [results]
  );

  const resultTier = useMemo(() => getPriceSenseTier(totalScore), [totalScore]);

  const averageScore = useMemo(() => {
    if (participantScores.length === 0) return 0;
    const sum = participantScores.reduce((acc, s) => acc + s, 0);
    return Math.round(sum / participantScores.length);
  }, [participantScores]);

  const averageTier = useMemo(() => getPriceSenseTier(averageScore), [averageScore]);

  const numericGuess = useMemo(() => {
    const cleaned = Number(guessInput.replace(/[^0-9]/g, ''));
    return Number.isFinite(cleaned) ? cleaned : 0;
  }, [guessInput]);

  const startGame = (useSameDeck = false) => {
    const nextDeck = useSameDeck ? deck : pickGameDeck(ROUNDS_PER_GAME);
    setDeck(nextDeck);
    if (!useSameDeck) {
      setIsSharedDeck(false);
      if (typeof window !== 'undefined' && window.location.search) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
    setCurrentIndex(0);
    setResults([]);
    setCurrentResult(null);
    setCopiedText('');
    setScreen('play');
  };

  const goToIntro = () => {
    setDeck(pickGameDeck(ROUNDS_PER_GAME));
    setIsSharedDeck(false);
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setCurrentIndex(0);
    setResults([]);
    setCurrentResult(null);
    setGuessInput('0');
    setCopiedText('');
    setScreen('intro');
  };

  const applyDelta = (delta: number) => {
    const nextVal = Math.max(0, numericGuess + delta);
    setGuessInput(nextVal.toLocaleString('ko-KR'));
  };

  const handleConfirmAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentResult) return;
    const evaluated = evaluateGuess(activeQuestion, numericGuess);
    setCurrentResult(evaluated);
  };

  const handleNextStep = () => {
    if (!currentResult) return;
    const updatedResults = [...results, currentResult];
    setResults(updatedResults);

    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      const finalSum = updatedResults.reduce((acc, item) => acc + item.score, 0);
      const nextScores = [...participantScores, finalSum];
      setParticipantScores(nextScores);
      try {
        localStorage.setItem(AVG_POOL_KEY, JSON.stringify(nextScores));
      } catch {
        // ignore storage errors
      }
      setScreen('result');
    }
  };

  const handleShareSameQuestions = async () => {
    const qParam = deck.map((q) => q.id).join(',');
    const shareUrl = `${window.location.origin}${window.location.pathname}?q=${qParam}`;
    const shareMessage = `[얼마게] 내 가격촉은 ${resultTier.grade}등급 '${resultTier.name}' (${totalScore}/${deck.length * 100}점)! 같은 5문제로 도전해봐 👉 ${shareUrl}`;

    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopiedText('같은 문제 도전 링크가 복사됐어요! 친구에게 붙여넣기 하세요.');
    } catch {
      setCopiedText(shareUrl);
    }
  };

  if (screen === 'intro') {
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center text-center px-5 py-12 overflow-hidden bg-gradient-to-b from-sky-300 via-cyan-100 to-amber-100">
        {FLOATING_MARKS.map((mark) => (
          <span
            key={mark.id}
            className="floating-q"
            style={
              {
                left: mark.left,
                top: mark.top,
                fontSize: mark.size,
                '--dur': mark.dur,
                '--delay': mark.delay,
              } as React.CSSProperties
            }
          >
            {mark.symbol}
          </span>
        ))}

        <main className="relative z-10 w-full max-w-md mx-auto rounded-[2rem] bg-[#fffdf7]/90 border border-white/80 backdrop-blur-md px-6 py-10 shadow-xl shadow-sky-900/10 space-y-7 text-center">
          <div className="inline-block px-4 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-sky-100 text-sky-800 border border-sky-200">
            당신의 촉은? · 랜덤 5문제
          </div>

          <div className="space-y-4 text-center">
            <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-slate-900 flex items-center justify-center gap-2">
              <span className="text-2xl sm:text-3xl leading-none" aria-hidden="true">
                🦀
              </span>
              <span>
                얼마겜{' '}
                <span className="text-amber-500">?</span>
              </span>
              <span className="text-2xl sm:text-3xl leading-none" aria-hidden="true">
                🦀
              </span>
            </h1>

            <p className="text-slate-600 text-sm leading-relaxed pt-1">
              버핏 점심부터 청담르엘 실거래가까지, 감으로 찍어보세요
            </p>
          </div>

          {isSharedDeck && (
            <div className="rounded-2xl bg-amber-100/90 border border-amber-300 px-4 py-3 text-xs text-amber-900 text-center">
              친구가 보낸 <strong>같은 5문제</strong>가 준비됐어요!
            </div>
          )}

     <div className="pt-1 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => startGame(isSharedDeck)}
              className="w-full py-4 px-6 rounded-3xl bg-gradient-to-r from-sky-500 via-cyan-500 to-amber-400 text-slate-950 font-black text-xl shadow-lg shadow-sky-500/25 hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
            >
              {isSharedDeck ? '친구와 같은 문제 시작하기' : '게임 시작하기'}
            </button>
  
            <br />
            <TotalVisitorsBadge />
          </div>

          <p className="text-xs text-slate-500 text-center">
            1등급 신의촉부터 8등급 똥촉까지 · 오차 1%당 2점 감점
          </p>
        </main>
      </div>
    );
  }

  if (screen === 'play') {
    const isShock = Boolean(currentResult?.isShockMiss);
    const isCloseFirework = Boolean(
      currentResult && !currentResult.isShockMiss && currentResult.errorPercent <= CLOSE_ERROR_LIMIT
    );

    return (
      <div
        className={`relative min-h-screen flex flex-col items-center justify-center text-center px-4 py-8 transition-colors duration-300 ${
          isShock
            ? 'shock-screen bg-gradient-to-b from-rose-300 via-amber-200 to-amber-100'
            : isCloseFirework
            ? 'bg-gradient-to-b from-sky-300 via-cyan-100 to-amber-100'
            : currentResult
            ? 'bg-gradient-to-b from-sky-300 via-teal-100 to-amber-100'
            : 'bg-gradient-to-b from-sky-300 via-cyan-100 to-amber-100'
        }`}
      >
        {isShock && <div className="shock-flash-overlay" />}

        {isCloseFirework && (
          <div className="firework-layer" aria-hidden="true">
            {TOP_FIREWORK_SPARKS.map((spark) => (
              <span
                key={spark.id}
                className="firework-spark"
                style={
                  {
                    left: spark.originLeft,
                    top: spark.originTop,
                    '--dx': spark.dx,
                    '--dy': spark.dy,
                    '--color': spark.color,
                    '--size': spark.size,
                    '--dur': spark.dur,
                    '--delay': spark.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div className="relative z-10 w-full max-w-xl mx-auto rounded-[2rem] bg-[#fffdf7]/95 border border-white/90 backdrop-blur-md p-6 sm:p-8 shadow-xl shadow-sky-900/10 space-y-6 text-center">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 font-semibold">
              {activeQuestion.category}
            </span>
            <span className="font-bold text-slate-700">
              문제 {currentIndex + 1} / {deck.length}
            </span>
          </div>

          <div className="space-y-2 text-center">
            <h2 className="text-2xl sm:text-3xl font-black leading-snug text-slate-900">
              {activeQuestion.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">{activeQuestion.subtitle}</p>
          </div>

          {activeQuestion.imageUrl && (
            <div className="overflow-hidden rounded-3xl border border-amber-200/90 bg-amber-50/70 shadow-inner">
              <img
                src={activeQuestion.imageUrl}
                alt={activeQuestion.title}
                onError={(e) => {
                  (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                }}
                className="w-full h-44 sm:h-56 object-cover object-center mx-auto"
              />
            </div>
          )}

          {!currentResult ? (
            <form onSubmit={handleConfirmAnswer} className="space-y-5">
              <div className="rounded-[2rem] bg-amber-50/90 border-2 border-sky-300 focus-within:border-sky-500 p-5 sm:p-6 space-y-2 text-center shadow-inner">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>예상 금액 직접 입력(원)</span>
                  <span className="text-amber-700 font-semibold">{activeQuestion.unitHint}</span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={guessInput}
                  onChange={(e) => setGuessInput(formatCommaNumber(e.target.value))}
                  aria-label="예상 금액 입력"
                  className="w-full bg-transparent text-3xl sm:text-4xl font-black text-slate-900 outline-none tracking-tight text-center py-1"
                />
                <div className="text-base sm:text-lg font-extrabold text-sky-700 text-center">
                  {formatWon(numericGuess)}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs text-slate-500 text-center">
                  단위 버튼 (<strong className="text-slate-700">{stepLabel}</strong>씩 조절)
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => applyDelta(-stepUnit)}
                    className="py-3.5 px-4 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-slate-900 font-black text-base transition cursor-pointer"
                  >
                    - 감소
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDelta(stepUnit)}
                    className="py-3.5 px-4 rounded-2xl bg-sky-100 hover:bg-sky-200 border border-sky-300 text-slate-900 font-black text-base transition cursor-pointer"
                  >
                    + 증가
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-3xl bg-gradient-to-r from-sky-500 via-cyan-500 to-amber-400 text-slate-950 font-black text-xl shadow-lg shadow-sky-500/20 hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
              >
                정답확인
              </button>
            </form>
          ) : (
            <div className="space-y-5 text-center">
              {currentResult.isShockMiss ? (
                <div className="rounded-3xl p-5 bg-gradient-to-r from-rose-100 via-amber-100 to-rose-100 border-2 border-rose-400 shadow-lg space-y-2 text-center">
                  <div className="text-xs font-black tracking-wider uppercase text-rose-600">
                    ⚡ 50% 이상 대폭발 오차! 깜짝 놀랐죠? ⚡
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-rose-700">
                    {currentResult.score}점
                  </div>
                  <p className="text-xs sm:text-sm text-rose-800">
                    오차 {currentResult.errorPercent}% · 예상과 실제 가격 차이가 절반 이상 벌어졌습니다!
                  </p>
                </div>
              ) : isCloseFirework ? (
                <div className="rounded-3xl p-5 bg-gradient-to-r from-sky-100 via-amber-50 to-sky-100 border-2 border-sky-400 shadow-lg space-y-2 text-center">
                  <div className="text-xs font-black tracking-wider uppercase text-sky-700">
                    🎆 오차 {CLOSE_ERROR_LIMIT}% 이내 명중 근접! 폭죽 발사 🎆
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-slate-900">
                    {currentResult.score}점 획득
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    오차 {currentResult.errorPercent}% · 감이 아주 날카롭습니다!
                  </p>
                </div>
              ) : (
                <div className="rounded-3xl p-5 bg-gradient-to-r from-sky-100 via-cyan-50 to-amber-100 border-2 border-sky-300 shadow-md space-y-1 text-center">
                  <div className="text-xs font-bold text-sky-700">
                    ✨ 정답 공개 · 오차 1%당 2점 감점 ✨
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-slate-900">
                    {currentResult.score}점 획득
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    오차 {currentResult.errorPercent}%
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-3xl bg-amber-50/90 border border-amber-200 p-4 text-center">
                  <div className="text-xs text-slate-500">내 예상 금액</div>
                  <div className="text-xl sm:text-2xl font-black text-slate-800 mt-1">
                    {formatWon(currentResult.guessPrice)}
                  </div>
                </div>
                <div className="rounded-3xl bg-sky-50/90 border border-sky-200 p-4 text-center">
                  <div className="text-xs text-sky-700">실제 정답 금액</div>
                  <div className="text-xl sm:text-2xl font-black text-sky-800 mt-1">
                    {formatWon(currentResult.actualPrice)}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 px-4 py-3 text-xs sm:text-sm text-slate-700 text-center">
                💡 {activeQuestion.comment}
              </div>

              <button
                type="button"
                onClick={handleNextStep}
                className="w-full py-4 rounded-3xl bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 font-black text-xl shadow-md hover:brightness-105 transition cursor-pointer"
              >
                {currentIndex + 1 < deck.length ? '다음 문제로' : '최종 결과 보기'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 py-10 bg-gradient-to-b from-sky-300 via-cyan-100 to-amber-100">
      <div className="w-full max-w-xl mx-auto rounded-[2rem] bg-[#fffdf7]/95 border border-white/90 p-6 sm:p-8 shadow-xl shadow-sky-900/10 space-y-6 text-center">
        <div className="flex flex-col items-center justify-center gap-4 border-b border-amber-200/80 pb-6 text-center">
          <div className="stamp-badge" aria-label="참 잘했어요 도장">
            <span className="text-[11px] font-bold tracking-widest">EOLMAGAME</span>
            <span className="text-base font-black leading-tight mt-0.5">참 잘했어요</span>
            <span className="text-[10px] font-semibold mt-0.5">★ ★ ★</span>
          </div>

          <div className="space-y-2 text-center">
            <div
              className={`inline-block px-4 py-1 rounded-full text-xs font-black border ${resultTier.badgeClass}`}
            >
              당신의 가격촉 · {resultTier.grade}등급
            </div>

            <h2 className="text-4xl sm:text-5xl font-black text-slate-900">
              {resultTier.name}
            </h2>

            <p className="text-xs sm:text-sm font-semibold text-slate-700">
              “{resultTier.comment}”
            </p>

            <div className="text-base sm:text-lg font-extrabold text-sky-800 pt-0.5">
              {totalScore}점{' '}
              <span className="text-xs font-semibold text-slate-500">
                / {deck.length * 100}점
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600">
              참여자 평균:{' '}
              <strong className="text-sky-800">
                {averageScore}점 ({averageTier.grade}등급 · {averageTier.name})
              </strong>{' '}
              <span className="text-xs text-slate-500">({participantScores.length}회 기록 반영)</span>
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-center">
          {results.map((item, idx) => (
            <div
              key={`${item.question.id}-${idx}`}
              className="rounded-2xl bg-amber-50/80 border border-amber-200/80 px-4 py-3 space-y-1 text-center"
            >
              <div className="text-sm sm:text-base font-extrabold text-slate-900">
                {idx + 1}. {item.question.title}
              </div>
              <div className="text-xs text-slate-500">
                내 예측 {formatWon(item.guessPrice)} · 정답 {formatWon(item.actualPrice)} · 오차{' '}
                {item.errorPercent}%
              </div>
              <div className="text-base sm:text-lg font-black text-sky-700">
                {item.score}점
              </div>
            </div>
          ))}
        </div>

        {copiedText && (
          <div className="rounded-2xl bg-sky-100 border border-sky-300 px-4 py-2.5 text-xs text-sky-900 break-all text-center">
            {copiedText}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleShareSameQuestions}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 font-black text-base hover:brightness-105 transition cursor-pointer"
          >
            친구에게 같은 문제로 공유하기
          </button>
          <button
            type="button"
            onClick={goToIntro}
            className="w-full py-3.5 px-4 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-slate-900 font-black text-base transition cursor-pointer"
          >
            새로 시작
          </button>
        </div>
        <footer className="pt-3 pb-1 text-center">
          <a
            href="mailto:ovartang@gmail.com?subject=%5B%EC%96%BC%EB%A7%88%EA%B2%9C%5D%20%EA%B4%91%EA%B3%A0%C2%B7%EC%A0%9C%ED%9C%B4%20%EB%AC%B8%EC%9D%98"
            className="text-[11px] font-normal tracking-wide text-slate-400/60 hover:text-slate-600 transition-colors"
          >
            광고·제휴 문의 · ovartang@gmail.com
          </a>
        </footer>
      </div>
    </div>
  );
}

export default App;