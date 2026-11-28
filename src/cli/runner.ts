import * as readline from 'readline';
import { QUESTIONS, calculateTotalScore, scoreAnswer } from '../domain/1/questions.js';
import { buildDeepeningPrompt, getPresetPortrait } from '../domain/1/portrait.js';
import { AnsweredQuestion, ScaleAnswer } from '../domain/types.js';
import { AiPortraitGenerator } from '../services/aiService.js';

export interface AppDependencies {
  generateAiPortrait: AiPortraitGenerator;
}

function askQuestion(rl: readline.Interface, query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function askScale1to5(rl: readline.Interface, promptText: string): Promise<ScaleAnswer> {
  while (true) {
    const input = await askQuestion(rl, promptText);
    if (input === '1' || input === '2' || input === '3' || input === '4' || input === '5') {
      return Number(input) as ScaleAnswer;
    }
    console.log('Невірне значення — повторіть введення (очікується число від 1 до 5):');
  }
}

async function askYesNo(rl: readline.Interface, promptText: string): Promise<boolean> {
  while (true) {
    const input = (await askQuestion(rl, promptText)).toLowerCase();
    if (input === 'так' || input === 'y' || input === 'yes') {
      return true;
    }
    if (input === 'ні' || input === 'н' || input === 'n' || input === 'no') {
      return false;
    }
    console.log('Введіть "так" або "ні".');
  }
}

export async function runApp(deps: AppDependencies): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log('=== Персоналізований портрет (шкала від 1 до 5) ===');
    console.log('Оцініть кожне твердження числом від 1 до 5.\n');

    const answered: AnsweredQuestion[] = [];

    for (let i = 0; i < QUESTIONS.length; i++) {
      const q = QUESTIONS[i];
      // Прибираємо можливий початковий "1." чи "2." з тексту, бо номер уже є у [1/15]
      const cleanText = q.text.replace(/^\d+\.\s*/, '');
      const answer = await askScale1to5(
        rl,
        `[${q.id}/${QUESTIONS.length}] ${cleanText} (1..5): `
      );
      const pointsEarned = scoreAnswer(q, answer);

      answered.push({
        question: q,
        answer,
        pointsEarned,
      });
    }

    const totalScore = calculateTotalScore(answered);
    console.log(`\nВаш підсумковий бал: ${totalScore} із ${QUESTIONS.length * 5}\n`);

    const presetPortrait = getPresetPortrait(totalScore);
    console.log(presetPortrait);
    console.log('');

    const wantAi = await askYesNo(
      rl,
      'Бажаєте подивитися ШІ-погляд? (так / ні): '
    );

    if (wantAi) {
      const prompt = buildDeepeningPrompt(answered, totalScore);
      const aiText = await deps.generateAiPortrait(prompt);
      console.log('\n' + aiText + '\n');
    }

    console.log('Дякую за роботу!');
  } finally {
    rl.close();
  }
}