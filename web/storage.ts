import type { AnswerValue } from '../src/domain/types.js';

const STORAGE_KEY = 'portrait_cli_methods_storage_v1';

export interface SavedMethodState {
  methodId: string;
  methodTitle: string;
  answers: Record<number, AnswerValue>;
  totalScore: number;
  maxScore: number;
  presetPortrait: string;
  aiPortrait: string;
  summaryText?: string;
  updatedAt: string;
}
type StorageMap = Record<string, SavedMethodState>;

function readAllMap(): StorageMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StorageMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllMap(map: StorageMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ігноруємо помилку, якщо сховище недоступне
  }
}

export function saveMethodState(state: SavedMethodState): void {
  const map = readAllMap();
  map[state.methodId] = state;
  writeAllMap(map);
}

export function loadMethodState(methodId: string): SavedMethodState | null {
  const map = readAllMap();
  return map[methodId] ?? null;
}

export function clearMethodState(methodId: string): void {
  const map = readAllMap();
  if (methodId in map) {
    delete map[methodId];
    writeAllMap(map);
  }
}

export function getAllSavedStates(): SavedMethodState[] {
  const map = readAllMap();
  return Object.values(map);
}

export function clearAllSavedStates(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ігноруємо помилку очищення
  }
}