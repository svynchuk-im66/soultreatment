import { runApp } from './cli/runner';
import { mockAiPortrait } from './services/aiService';

runApp({
  generateAiPortrait: mockAiPortrait,
}).catch((err) => {
  console.error('Сталася помилка під час виконання:', err);
  process.exitCode = 1;
});