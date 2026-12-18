import { QUESTIONS, type QuestionItem } from './questions';

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface BuildDeckOptions {
  roundCount?: number;     // 한 판 문항 수 (기본 10)
  rareSlotIndex?: number;  // 레어 문항 고정 위치 (5번째 = 인덱스 4)
  allowMultipleRare?: boolean; // true면 나머지 칸에도 레어 섞기 허용
}

/**
 * 일반 문항 위주로 덱을 구성하고, 지정한 슬롯(기본 5번째=index 4)에 rare 문항을 배치합니다.
 */
export function createGameDeck(options: BuildDeckOptions = {}): QuestionItem[] {
  const {
    roundCount = 10,
    rareSlotIndex = 4,
    allowMultipleRare = false,
  } = options;

  const targetCount = Math.min(Math.max(1, roundCount), QUESTIONS.length);
  const rarePool = shuffleArray(QUESTIONS.filter((q) => q.tier === 'rare'));
  const normalPool = shuffleArray(QUESTIONS.filter((q) => q.tier === 'normal'));

  if (rarePool.length === 0) {
    return normalPool.slice(0, targetCount);
  }

  const slot = Math.min(Math.max(0, rareSlotIndex), targetCount - 1);
  const pickedRare = rarePool[0];

  const remainingPool = allowMultipleRare
    ? shuffleArray([...normalPool, ...rarePool.slice(1)])
    : normalPool;

  const deck = remainingPool.slice(0, Math.max(0, targetCount - 1));
  deck.splice(slot, 0, pickedRare);

  return deck;
}