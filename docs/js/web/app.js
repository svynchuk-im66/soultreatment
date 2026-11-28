import { mockAiPortrait } from '../src/services/aiService.js';
import { METHODOLOGIES, getMethodologyById } from './methods.js';
import { clearMethodState, loadMethodState, saveMethodState, } from './storage.js';
const pageSubtitleEl = document.getElementById('page-subtitle');
const homeScreenEl = document.getElementById('home-screen');
const methodsListEl = document.getElementById('methods-list');
const quizScreenEl = document.getElementById('quiz-screen');
const backToHomeBtnEl = document.getElementById('back-to-home-btn');
const questionsListEl = document.getElementById('questions-list');
const quizFormEl = document.getElementById('quiz-form');
const resultsEl = document.getElementById('results');
const scoreSummaryEl = document.getElementById('score-summary');
const presetPortraitEl = document.getElementById('preset-portrait');
const aiPortraitEl = document.getElementById('ai-portrait');
const resetBtnEl = document.getElementById('reset-btn');
let activeMethod = null;
function getQuestionOptions(q, method) {
    return q.options && q.options.length > 0 ? q.options : method.options;
}
function parseInputValue(rawValue, q, method) {
    const opts = getQuestionOptions(q, method);
    const matched = opts.find((opt) => String(opt.value) === rawValue);
    return matched ? matched.value : rawValue;
}
function renderHomeScreen() {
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
    const selectButtons = methodsListEl.querySelectorAll('button[data-method-id]');
    selectButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-method-id');
            if (!id)
                return;
            const found = getMethodologyById(id);
            if (found) {
                openMethodology(found);
            }
        });
    });
}
function renderQuestions(method) {
    const htmlParts = [];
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
function applySavedAnswers(method, answers) {
    for (const q of method.questions) {
        const val = answers[q.id];
        if (val === undefined)
            continue;
        const escapedVal = CSS.escape(String(val));
        const input = document.querySelector(`input[name="q-${q.id}"][value="${escapedVal}"]`);
        if (input) {
            input.checked = true;
        }
    }
}
function showSavedResult(state) {
    scoreSummaryEl.textContent =
        state.summaryText ?? `Ваш підсумковий бал: ${state.totalScore} із ${state.maxScore}`;
    presetPortraitEl.textContent = state.presetPortrait;
    aiPortraitEl.textContent = state.aiPortrait || 'поки недоступно';
    resultsEl.classList.remove('hidden');
}
function hideResultsOnly() {
    scoreSummaryEl.textContent = '';
    presetPortraitEl.textContent = '';
    aiPortraitEl.textContent = 'поки недоступно';
    resultsEl.classList.add('hidden');
}
function openMethodology(method) {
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
    if (!activeMethod)
        return;
    clearMethodState(activeMethod.id);
    quizFormEl.reset();
    hideResultsOnly();
    questionsListEl.scrollIntoView({ behavior: 'smooth' });
});
quizFormEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!activeMethod)
        return;
    const answered = [];
    const answersMap = {};
    for (let i = 0; i < activeMethod.questions.length; i++) {
        const q = activeMethod.questions[i];
        const checked = document.querySelector(`input[name="q-${q.id}"]:checked`);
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
    const stateToSave = {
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
