import type { SessionRecord, ThemePreference } from '../types';

export const THEME_KEY = 'meting-console-theme';
export const SESSION_KEY = 'meting-console-session';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 无痕模式或存储受限时，仅保留内存状态。
  }
};

const remove = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // 忽略存储访问异常。
  }
};

export const readTheme = (): ThemePreference => {
  const stored = read(THEME_KEY);
  return stored === 'light' || stored === 'dark' || stored === 'auto' ? stored : 'auto';
};

export const writeTheme = (theme: ThemePreference): void => write(THEME_KEY, theme);

export const readSession = (): SessionRecord | null => {
  const raw = read(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SessionRecord>;
    if (!parsed.id || !parsed.username) return null;
    return {
      id: parsed.id,
      username: parsed.username,
      role: parsed.role === 'admin' ? 'admin' : 'user',
    };
  } catch {
    return null;
  }
};

export const writeSession = (session: SessionRecord): void => write(SESSION_KEY, JSON.stringify(session));

export const clearSession = (): void => remove(SESSION_KEY);
