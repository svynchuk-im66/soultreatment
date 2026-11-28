"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.runApp = runApp;
const readline = __importStar(require("readline"));
const questions_1 = require("../domain/questions");
const portrait_1 = require("../domain/portrait");
function askQuestion(rl, query) {
    return new Promise((resolve) => {
        rl.question(query, (answer) => {
            resolve(answer.trim());
        });
    });
}
async function askScale1to5(rl, promptText) {
    while (true) {
        const input = await askQuestion(rl, promptText);
        if (input === '1' || input === '2' || input === '3' || input === '4' || input === '5') {
            return Number(input);
        }
        console.log('Невірне значення — повторіть введення (очікується число від 1 до 5):');
    }
}
async function askYesNo(rl, promptText) {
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
async function runApp(deps) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });
    try {
        console.log('=== Персоналізований портрет (шкала від 1 до 5) ===');
        console.log('Оцініть кожне твердження числом від 1 до 5.\n');
        const answered = [];
        for (let i = 0; i < questions_1.QUESTIONS.length; i++) {
            const q = questions_1.QUESTIONS[i];
            // Прибираємо можливий початковий "1." чи "2." з тексту, бо номер уже є у [1/15]
            const cleanText = q.text.replace(/^\d+\.\s*/, '');
            const answer = await askScale1to5(rl, `[${q.id}/${questions_1.QUESTIONS.length}] ${cleanText} (1..5): `);
            const pointsEarned = (0, questions_1.scoreAnswer)(q, answer);
            answered.push({
                question: q,
                answer,
                pointsEarned,
            });
        }
        const totalScore = (0, questions_1.calculateTotalScore)(answered);
        console.log(`\nВаш підсумковий бал: ${totalScore} із ${questions_1.QUESTIONS.length * 5}\n`);
        const presetPortrait = (0, portrait_1.getPresetPortrait)(totalScore);
        console.log(presetPortrait);
        console.log('');
        const wantAi = await askYesNo(rl, 'Бажаєте подивитися ШІ-погляд (заглушка з промптом)? (так / ні): ');
        if (wantAi) {
            const prompt = (0, portrait_1.buildDeepeningPrompt)(answered, totalScore);
            const aiText = await deps.generateAiPortrait(prompt);
            console.log('\n' + aiText + '\n');
        }
        console.log('Дякую за роботу! Програму завершено.');
    }
    finally {
        rl.close();
    }
}
