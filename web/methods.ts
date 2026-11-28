import { QUESTIONS, calculateTotalScore, scoreAnswer } from '../src/domain/1/questions.js';
import { getPresetPortrait } from '../src/domain/1/portrait.js';
import {
  THOMAS_QUESTIONS,
  calculateThomasScores,
  scoreThomasAnswer,
  type ThomasChoice,
} from '../src/domain/2/questions2.js';
import { getThomasPortrait } from '../src/domain/2/portrait2.js';
import type {
  AnswerOption,
  AnswerValue,
  AnsweredQuestion,
  Question,
  ScaleAnswer,
} from '../src/domain/types.js';

const SCALE_1_5_OPTIONS: AnswerOption<ScaleAnswer>[] = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
];

export interface MethodologyConfig {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  options: AnswerOption[];
  maxPointsPerQuestion: number;
  scoreQuestion: (question: Question, answer: AnswerValue) => number;
  evaluate: (answered: AnsweredQuestion[]) => {
    totalScore: number;
    maxScore: number;
    presetPortrait: string;
    summaryText?: string;
  };
}

export const METHODOLOGIES: MethodologyConfig[] = [
  {
    id: 'communication-style-15',
    title: 'Опитувальник «Визначення переважаючого стилю спілкування особистості»',
    description: '15 тверджень за шкалою від 1 до 5 для визначення переважаючого стилю спілкування.',
    questions: QUESTIONS,
    options: SCALE_1_5_OPTIONS,
    maxPointsPerQuestion: 5,
    scoreQuestion: (question, answer) => scoreAnswer(question, answer as ScaleAnswer),
    evaluate: (answered) => {
      const totalScore = calculateTotalScore(answered);
      const maxScore = QUESTIONS.length * 5;
      return {
        totalScore,
        maxScore,
        presetPortrait: getPresetPortrait(totalScore),
        summaryText: `Ваш підсумковий бал: ${totalScore} із ${maxScore}`,
      };
    },
  },
  {
    id: 'thomas-conflict',
    title: 'Виявлення типових способів поведінки в конфліктних ситуаціях (К. Томас)',
    description: '30 пар альтернативних суджень (а / б) для визначення провідних стилів поведінки.',
    questions: THOMAS_QUESTIONS,
    options: [],
    maxPointsPerQuestion: 1,
    scoreQuestion: (question, answer) => scoreThomasAnswer(question, answer as ThomasChoice),
    evaluate: (answered) => {
      const scores = calculateThomasScores(answered);
      const maxStyleScore = Math.max(...Object.values(scores));
      return {
        totalScore: maxStyleScore,
        maxScore: 12,
        presetPortrait: getThomasPortrait(scores),
        summaryText: `Оцінка за 5 стилями поведінки у конфлікті (максимум 12 балів у кожному)`,
      };
    },
  },
];

export function getMethodologyById(id: string): MethodologyConfig | undefined {
  return METHODOLOGIES.find((m) => m.id === id);
}