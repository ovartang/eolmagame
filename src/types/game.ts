export type ScreenState = 'intro' | 'play' | 'result';

export interface QuestionItem {
  id: number;
  category: string;
  title: string;
  subtitle: string;
  actualPrice: number; // 원(KRW) 단위 정수
  unitHint: string;
  comment: string;
  imageUrl?: string; // 선택: /images/파일명.jpg 또는 외부 이미지 URL
}

export interface RoundResult {
  question: QuestionItem;
  guessPrice: number;
  actualPrice: number;
  diffPrice: number;
  errorPercent: number;
  score: number;
  isShockMiss: boolean;
}