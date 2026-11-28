export type ScaleAnswer = 1 | 2 | 3 | 4 | 5;

export interface Question {
  id: number;
  text: string;
}

export interface AnsweredQuestion {
  question: Question;
  answer: ScaleAnswer;
  pointsEarned: number;
}