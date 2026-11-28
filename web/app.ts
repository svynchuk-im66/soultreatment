import type { AnswerOption, AnswerValue, AnsweredQuestion, Question } from '../src/domain/types.js';
import { mockAiPortrait } from '../src/services/aiService.js';
import { METHODOLOGIES, getMethodologyById, type MethodologyConfig } from './methods.js';
import {
  clearMethodState,
  loadMethodState,
  saveMethodState,
  type SavedMethodState,
} from './storage.js';

const pageSubtitleEl = document.getElementById('page-subtitle') as HTMLParagraphElement;
const homeScreenEl = document.getElementById('home-screen') as HTMLElement;
const methodsListEl = document.getElementById('methods-list') as HTMLDivElement;

const quizScreenEl = document.getElementById('quiz-screen') as HTMLElement;
const backToHomeBtnEl = document.getElementById('back-to-home-btn') as HTMLButtonElement;
const questionsListEl = document.getElementById('questions-list') as HTMLDivElement;
const quizFormEl = document.getElementById('quiz-form') as HTMLFormElement;
const resultsEl = document.getElementById('results') as HTMLElement;
const scoreSummaryEl = document.getElementById('score-summary') as HTMLParagraphElement;
const presetPortraitEl = document.getElementById('preset-portrait') as HTMLParagraphElement;
const aiPortraitEl = document.getElementById('ai-portrait') as HTMLParagraphElement;
const resetBtnEl = document.getElementById('reset-btn') as HTMLButtonElement;

let activeMethod: MethodologyConfig | null = null;

function getQuestionOptions(q: Question, method: MethodologyConfig): AnswerOption[] {
  return q.options && q.options.length > 0 ? q.options : method.options;
}

function parseInputValue(rawValue: string, q: Question, method: MethodologyConfig): AnswerValue {
  const opts = getQuestionOptions(q, method);
  const matched = opts.find((opt) => String(opt.value) === rawValue);
  return matched ? matched.value : rawValue;
}

function renderHomeScreen(): void {
  activeMethod = null;
  pageSubtitleEl.textContent = 'Оберіть методику для проходження.';
  homeScreenEl.classList.remove('hidden');
  quizScreenEl.classList.add('hidden');

  const cardsHtml = METHODOLOGIES.map((method) => {
    const saved = loadMethodState(method.id);
    const statusText = saved
      ? `Збережено: ${saved.totalScore} із ${saved.maxScore}`
      : 'Ще не пройдено';

    return `
      <article class="card">
        <h2>${method.title}</h2>
        <p class="card-text">${method.description}</p>
        <p class="card-text" style="margin-top: 8px; font-weight: 600;">${statusText}</p>
        <div class="actions">
          <button type="button" class="btn btn-primary" data-method-id="${method.id}">
            ${saved ? 'Відкрити / Пройти знову' : 'Обрати методику'}
          </button>
        </div>
      </article>
    `;
  });

  methodsListEl.innerHTML = cardsHtml.join('');

  const selectButtons = methodsListEl.querySelectorAll<HTMLButtonElement>('button[data-method-id]');
  selectButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-method-id');
      if (!id) return;
      const found = getMethodologyById(id);
      if (found) {
        openMethodology(found);
      }
    });
  });
}

function renderQuestions(method: MethodologyConfig): void {
  const htmlParts: string[] = [];

  for (let i = 0; i < method.questions.length; i++) {
    const q = method.questions[i];
    const cleanText = q.text.replace(/^\d+\.\s*/, '');
    const opts = getQuestionOptions(q, method);

    const radios = opts.map((opt) => {
      const valStr = String(opt.value);
      return `
        <label class="scale-option">
          <input type="radio" name="q-${q.id}" value="${valStr}" required />
          <span>${opt.label}</span>
        </label>
      `;
    });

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

function applySavedAnswers(method: MethodologyConfig, answers: Record<number, AnswerValue>): void {
  for (const q of method.questions) {
    const val = answers[q.id];
    if (val === undefined) continue;
    const escapedVal = CSS.escape(String(val));
    const input = document.querySelector(
      `input[name="q-${q.id}"][value="${escapedVal}"]`
    ) as HTMLInputElement | null;
    if (input) {
      input.checked = true;
    }
  }
}

function showSavedResult(state: SavedMethodState): void {
  scoreSummaryEl.textContent =
    state.summaryText ?? `Ваш підсумковий бал: ${state.totalScore} із ${state.maxScore}`;
  presetPortraitEl.textContent = state.presetPortrait;
  aiPortraitEl.textContent = state.aiPortrait || 'поки недоступно';
  resultsEl.classList.remove('hidden');
}

function hideResultsOnly(): void {
  scoreSummaryEl.textContent = '';
  presetPortraitEl.textContent = '';
  aiPortraitEl.textContent = 'поки недоступно';
  resultsEl.classList.add('hidden');
}

function openMethodology(method: MethodologyConfig): void {
  activeMethod = method;
  pageSubtitleEl.textContent = `${method.title} — ${method.description}`;

  homeScreenEl.classList.add('hidden');
  quizScreenEl.classList.remove('hidden');

  quizFormEl.reset();
  hideResultsOnly();
  renderQuestions(method);

  const saved = loadMethodState(method.id);
  if (saved) {
    applySavedAnswers(method, saved.answers);
    showSavedResult(saved);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

backToHomeBtnEl.addEventListener('click', () => {
  renderHomeScreen();
});

resetBtnEl.addEventListener('click', () => {
  if (!activeMethod) return;
  clearMethodState(activeMethod.id);
  quizFormEl.reset();
  hideResultsOnly();
  questionsListEl.scrollIntoView({ behavior: 'smooth' });
});

quizFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!activeMethod) return;

  const answered: AnsweredQuestion[] = [];
  const answersMap: Record<number, AnswerValue> = {};

  for (let i = 0; i < activeMethod.questions.length; i++) {
    const q = activeMethod.questions[i];
    const checked = document.querySelector(
      `input[name="q-${q.id}"]:checked`
    ) as HTMLInputElement | null;

    if (!checked) {
      alert(`Будь ласка, оберіть варіант відповіді для запитання №${q.id}.`);
      return;
    }

    const answer = parseInputValue(checked.value, q, activeMethod);
    const pointsEarned = activeMethod.scoreQuestion(q, answer);

    answersMap[q.id] = answer;
    answered.push({
      question: q,
      answer,
      pointsEarned,
    });
  }

  const evaluated = activeMethod.evaluate(answered);
  const aiPortrait = await mockAiPortrait('');

  const stateToSave: SavedMethodState = {
    methodId: activeMethod.id,
    methodTitle: activeMethod.title,
    answers: answersMap,
    totalScore: evaluated.totalScore,
    maxScore: evaluated.maxScore,
    presetPortrait: evaluated.presetPortrait,
    aiPortrait,
    summaryText: evaluated.summaryText,
    updatedAt: new Date().toISOString(),
  };

  saveMethodState(stateToSave);
  showSavedResult(stateToSave);
  resultsEl.scrollIntoView({ behavior: 'smooth' });
});

renderHomeScreen();