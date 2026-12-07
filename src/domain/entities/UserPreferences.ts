export const THEME_CHOICES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

export interface UserPreferences {
  userName: string;
  theme: ThemeChoice;
}

export const DEFAULT_PREFERENCES: Readonly<UserPreferences> = { userName: '', theme: 'system' };

export const isThemeChoice = (value: unknown): value is ThemeChoice => THEME_CHOICES.includes(value as ThemeChoice);

/** Aplica alterações validando cada campo; valores inválidos são recusados. */
export function changePreferences(current: UserPreferences, changes: Partial<UserPreferences>): UserPreferences {
  const next = { ...current, ...changes };
  next.userName = next.userName.trim();
  if (next.userName.length > 40) throw new Error('O nome pode ter até 40 caracteres.');
  if (!isThemeChoice(next.theme)) throw new Error('Tema inválido.');
  return next;
}
