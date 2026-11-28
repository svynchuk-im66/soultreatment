export type ScaleAnswer = 1 | 2 | 3 | 4 | 5;
export type AnswerValue = number | string | boolean;

export interface AnswerOption<TValue extends AnswerValue = AnswerValue> {
  value: TValue;
  label: string;
}

export interface Question {
  id: number;
  text: string;
  options?: AnswerOption[];
}

export interface AnsweredQuestion<TAnswer extends AnswerValue = AnswerValue> {
  question: Question;
  answer: TAnswer;
  pointsEarned: number;
}