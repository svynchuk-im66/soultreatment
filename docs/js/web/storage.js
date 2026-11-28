const STORAGE_KEY = 'portrait_cli_methods_storage_v1';
function readAllMap() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw)
            return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    }
    catch {
        return {};
    }
}
function writeAllMap(map) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    }
    catch {
        // Ігноруємо помилку, якщо сховище недоступне
    }
}
export function saveMethodState(state) {
    const map = readAllMap();
    map[state.methodId] = state;
    writeAllMap(map);
}
export function loadMethodState(methodId) {
    const map = readAllMap();
    return map[methodId] ?? null;
}
export function clearMethodState(methodId) {
    const map = readAllMap();
    if (methodId in map) {
        delete map[methodId];
        writeAllMap(map);
    }
}
export function getAllSavedStates() {
    const map = readAllMap();
    return Object.values(map);
}
export function clearAllSavedStates() {
    try {
        localStorage.removeItem(STORAGE_KEY);
    }
    catch {
        // Ігноруємо помилку очищення
    }
}
