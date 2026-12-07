import AsyncStorage from '@react-native-async-storage/async-storage';
import { isThemeChoice, ThemeChoice } from '../../domain/entities/UserPreferences';

/**
 * Só uma conveniência para a primeira tela não piscar na cor errada enquanto o banco abre.
 * A preferência oficial está no SQLite.
 */
const KEY = 'meu-norte:theme';

export async function readCachedTheme(): Promise<ThemeChoice> {
  const value = await AsyncStorage.getItem(KEY).catch(() => null);
  return isThemeChoice(value) ? value : 'system';
}

export async function cacheTheme(theme: ThemeChoice): Promise<void> {
  await AsyncStorage.setItem(KEY, theme).catch(() => undefined);
}
