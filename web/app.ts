import { QUESTIONS, calculateTotalScore, scoreAnswer } from '../src/domain/questions.js';
import { getPresetPortrait } from '../src/domain/portrait.js';
import type { AnsweredQuestion, ScaleAnswer } from '../src/domain/types.js';
import { mockAiPortrait } from '../src/services/aiService.js';

const questionsListEl = document.getElementById('questions-list') as HTMLDivElement;
const quizFormEl = document.getElementById('quiz-form') as HTMLFormElement;
const resultsEl = document.getElementById('results') as HTMLElement;
const scoreSummaryEl = document.getElementById('score-summary') as HTMLParagraphElement;
const presetPortraitEl = document.getElementById('preset-portrait') as HTMLParagraphElement;
const aiPortraitEl = document.getElementById('ai-portrait') as HTMLParagraphElement;

function renderQuestions(): void {
  const htmlParts: string[] = [];

  for (let i = 0; i < QUESTIONS.length; i++) {
    const q = QUESTIONS[i];
    const cleanText = q.text.replace(/^\d+\.\s*/, '');

    const radios: string[] = [];
    for (let val = 1; val <= 5; val++) {
      radios.push(`
        <label class="scale-option">
          <input type="radio" name="q-${q.id}" value="${val}" required />
          <span>${val}</span>
        </label>
      `);
    }

    htmlParts.push(`
      <div class="question-card">
        <p class="question-title">${q.id}. ${cleanText}</p>
        <div class="scale-options">
          ${radios.join('')}
        </div>
      </div>
    `);
  }

  questionsListEl.innerHTML = htmlParts.join('');
}

quizFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();

  const answered: AnsweredQuestion[] = [];

  for (let i = 0; i < QUESTIONS.length; i++) {
    const q = QUESTIONS[i];
    const checked = document.querySelector(
      `input[name="q-${q.id}"]:checked`
    ) as HTMLInputElement | null;

    if (!checked) {
      alert(`Будь ласка, оберіть оцінку (1–5) для запитання №${q.id}.`);
      return;
    }

    const answer = Number(checked.value) as ScaleAnswer;
    const pointsEarned = scoreAnswer(q, answer);

    answered.push({
      question: q,
      answer,
      pointsEarned,
    });
  }

  const totalScore = calculateTotalScore(answered);
  const maxScore = QUESTIONS.length * 5;

  scoreSummaryEl.textContent = `Ваш підсумковий бал: ${totalScore} із ${maxScore}`;
  presetPortraitEl.textContent = getPresetPortrait(totalScore);
  aiPortraitEl.textContent = await mockAiPortrait('');

  resultsEl.classList.remove('hidden');
  resultsEl.scrollIntoView({ behavior: 'smooth' });
});

renderQuestions();