import type { AnswerOption, AnswerValue, AnsweredQuestion, Question } from '../src/domain/types.js';
import { mockAiPortrait } from '../src/services/aiService.js';
import { METHODOLOGIES, getMethodologyById, type MethodologyConfig } from './methods.js';
import {
  clearMethodState,
  loadMethodState,
  saveMethodState,
  type SavedMethodState,
} from './storage.js';

interface PsychFact {
  text: string;
  source: string;
}

const PSYCH_FACTS: PsychFact[] = [
  {
    text: "Ефект Зейгарник: наш мозок набагато краще пам'ятає незавершені справи та перервані розмови, ніж повністю виконані задачі.",
    source: 'Когнітивна психологія',
  },
  {
    text: 'Навіть 20 хвилин споглядання природи помітно знижують рівень кортизолу — гормону стресу — без жодних додаткових вправ.',
    source: 'Нейробіологія та стрес-менеджмент',
  },
  {
    text: 'Ефект прожектора: люди схильні переоцінювати те, наскільки сильно навколишні помічають їхні дрібні помилки чи хвилювання.',
    source: 'Соціальна психологія',
  },
  {
    text: 'Записування тривожних думок на папір перед сном допомагає розвантажити робочу памʼять і швидше заснути.',
    source: 'Поведінкова психологія',
  },
  {
    text: 'Дзеркальні нейрони дозволяють нам буквально «зчитувати» емоційний стан співрозмовника через міміку, темп мовлення та інтонацію.',
    source: 'Нейропсихологія спілкування',
  },
];

const pageSubtitleEl = document.getElementById('page-subtitle') as HTMLParagraphElement;
const mainScreenEl = document.getElementById('main-screen') as HTMLElement | null;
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

const randomFactTextEl = document.getElementById('random-fact-text') as HTMLParagraphElement | null;
const randomFactSourceEl = document.getElementById('random-fact-source') as HTMLElement | null;
const nextFactBtnEl = document.getElementById('next-fact-btn') as HTMLButtonElement | null;

let activeMethod: MethodologyConfig | null = null;
let currentFactIndex = Math.floor(Math.random() * PSYCH_FACTS.length);

function setActiveNav(target: 'main' | 'methods'): void {
  document.querySelectorAll<HTMLElement>('.subnav .nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.navTarget === target);
  });
}

function renderMainHub(): void {
  activeMethod = null;
  pageSubtitleEl.textContent = 'Психологічні факти та діагностичні методики.';

  mainScreenEl?.classList.remove('hidden');
  homeScreenEl.classList.add('hidden');
  quizScreenEl.classList.add('hidden');

  setActiveNav('main');
}

function renderHomeScreen(): void {
  activeMethod = null;
  pageSubtitleEl.textContent = 'Оберіть методику для проходження.';

  mainScreenEl?.classList.add('hidden');
  homeScreenEl.classList.remove('hidden');
  quizScreenEl.classList.add('hidden');

  setActiveNav('methods');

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
            ${saved ? 'Відкрити' : 'Обрати методику'}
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

function getQuestionOptions(q: Question, method: MethodologyConfig): AnswerOption[] {
  return q.options && q.options.length > 0 ? q.options : method.options;
}

function parseInputValue(rawValue: string, q: Question, method: MethodologyConfig): AnswerValue {
  const opts = getQuestionOptions(q, method);
  const matched = opts.find((opt) => String(opt.value) === rawValue);
  return matched ? matched.value : rawValue;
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

  mainScreenEl?.classList.add('hidden');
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

function renderRandomFact(): void {
  const fact = PSYCH_FACTS[currentFactIndex];
  if (!fact) return;
  if (randomFactTextEl) {
    randomFactTextEl.textContent = fact.text;
  }
  if (randomFactSourceEl) {
    randomFactSourceEl.textContent = `Розділ: ${fact.source}`;
  }
}

function initFactWidget(): void {
  renderRandomFact();

  nextFactBtnEl?.addEventListener('click', () => {
    currentFactIndex = (currentFactIndex + 1) % PSYCH_FACTS.length;
    renderRandomFact();
  });
}

function initNavigationControls(): void {
  document.querySelectorAll<HTMLElement>('[data-nav-target]').forEach((el) => {
    el.addEventListener('click', (event) => {
      event.preventDefault();
      const target = el.dataset.navTarget;
      if (target === 'methods') {
        renderHomeScreen();
      } else {
        renderMainHub();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function applyTheme(theme: string): void {
  if (theme === 'rose') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
  localStorage.setItem('portrait-theme', theme);

  document.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.setTheme === theme);
  });
}

function initUiControls(): void {
  const savedTheme = localStorage.getItem('portrait-theme') || 'rose';
  applyTheme(savedTheme);

  document.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.setTheme || 'rose';
      applyTheme(theme);
    });
  });

  const modal = document.getElementById('feature-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const modalClose = document.getElementById('modal-close');

  const messages: Record<string, { title: string; desc: string }> = {
    login: {
      title: 'Вхід у кабінет',
      desc: 'Авторизація поки недоступна.',
    },
    register: {
      title: 'Реєстрація',
      desc: 'Створення профілю поки недоступне.',
    },
    about: {
      title: 'Про проєкт',
      desc: 'Платформа для створення психологічних портретів.',
    },
  };

  document.querySelectorAll<HTMLElement>('[data-auth-modal]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const key = trigger.dataset.authModal || 'login';
      const info = messages[key];
      if (info && modalTitle && modalDesc) {
        modalTitle.textContent = info.title;
        modalDesc.textContent = info.desc;
      }
      modal?.classList.remove('hidden');
    });
  });

  modalClose?.addEventListener('click', () => modal?.classList.add('hidden'));
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
}

initUiControls();
initFactWidget();
initNavigationControls();
renderMainHub();