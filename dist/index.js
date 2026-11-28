"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const runner_1 = require("./cli/runner");
const aiService_1 = require("./services/aiService");
(0, runner_1.runApp)({
    generateAiPortrait: aiService_1.mockAiPortrait,
}).catch((err) => {
    console.error('Сталася помилка під час виконання:', err);
    process.exitCode = 1;
});
