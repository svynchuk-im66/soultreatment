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
const resetBtnEl = document.getElementById('reset-btn') as HTMLButtonElement | null;

const STORAGE_KEY = 'portrait_cli_web_state_v1';

interface SavedQuizState {
  answers: Record<number, ScaleAnswer>;
  totalScore: number;
  maxScore: number;
  presetPortrait: string;
  aiPortrait: string;
}

function saveQuizState(state: SavedQuizState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ігноруємо помилку, якщо сховище недоступне
  }
}

function loadQuizState(): SavedQuizState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedQuizState) : null;
  } catch {
    return null;
  }
}

function applySavedAnswers(answers: Record<number, ScaleAnswer>): void {
  for (const q of QUESTIONS) {
    const val = answers[q.id];
    if (!val) continue;
    const input = document.querySelector(
      `input[name="q-${q.id}"][value="${val}"]`
    ) as HTMLInputElement | null;
    if (input) {
      input.checked = true;
    }
  }
}

function clearSavedQuiz(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ігноруємо помилку очищення
  }

  quizFormEl.reset();
  scoreSummaryEl.textContent = '';
  presetPortraitEl.textContent = '';
  aiPortraitEl.textContent = '';
  resultsEl.classList.add('hidden');
  questionsListEl.scrollIntoView({ behavior: 'smooth' });
}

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

function showSavedState(state: SavedQuizState): void {
  applySavedAnswers(state.answers);
  scoreSummaryEl.textContent = `Ваш підсумковий бал: ${state.totalScore} із ${state.maxScore}`;
  presetPortraitEl.textContent = state.presetPortrait;
  aiPortraitEl.textContent = state.aiPortrait;
  resultsEl.classList.remove('hidden');
}

resetBtnEl?.addEventListener('click', clearSavedQuiz);

quizFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();

  const answered: AnsweredQuestion[] = [];
  const answersMap: Record<number, ScaleAnswer> = {};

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

    answersMap[q.id] = answer;
    answered.push({
      question: q,
      answer,
      pointsEarned,
    });
  }

  const totalScore = calculateTotalScore(answered);
  const maxScore = QUESTIONS.length * 5;
  const presetPortrait = getPresetPortrait(totalScore);
  const aiPortrait = await mockAiPortrait('');

  scoreSummaryEl.textContent = `Ваш підсумковий бал: ${totalScore} із ${maxScore}`;
  presetPortraitEl.textContent = presetPortrait;
  aiPortraitEl.textContent = aiPortrait;

  resultsEl.classList.remove('hidden');

  saveQuizState({
    answers: answersMap,
    totalScore,
    maxScore,
    presetPortrait,
    aiPortrait,
  });

  resultsEl.scrollIntoView({ behavior: 'smooth' });
});

renderQuestions();

const savedState = loadQuizState();
if (savedState) {
  showSavedState(savedState);
}