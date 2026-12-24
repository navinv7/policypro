const STORAGE_PREFIX = 'policypro_das_v1_';

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`LocalStorage write failed for key "${key}":`, err);
    return false;
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    // Ignore storage removal errors
  }
}

export const STORAGE_KEYS = {
  DATA: 'data',
  SESSION_USER_ID: 'session_user_id',
  THEME: 'theme',
} as const;
