import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { buildContainer, Container } from '../../config/container';
import { UserPreferences } from '../../domain/entities/UserPreferences';
import { openAppDatabase } from '../../infrastructure/database/database';
import { cacheTheme, readCachedTheme } from '../../infrastructure/storage/themeCache';
import { dark, light, Palette } from '../theme/tokens';

interface AppState {
  container: Container;
  preferences: UserPreferences;
  savePreferences(changes: Partial<UserPreferences>): Promise<void>;
  colors: Palette;
  isDark: boolean;
}

const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('useApp precisa estar dentro de AppProvider.');
  return state;
}

/** Abre o banco, carrega as preferências e só então mostra o aplicativo. */
export function AppProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [theme, setTheme] = useState<UserPreferences['theme']>('system');
  const [ready, setReady] = useState<{ container: Container; preferences: UserPreferences } | null>(null);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        setTheme(await readCachedTheme());
        const { db, schemaVersion } = await openAppDatabase();
        const container = buildContainer(db, schemaVersion);
        const preferences = await container.getPreferences.execute();
        setTheme(preferences.theme);
        setReady({ container, preferences });
      } catch (error) {
        setFailure((error as Error).message);
      }
    })();
  }, []);

  const savePreferences = useCallback(async (changes: Partial<UserPreferences>) => {
    if (!ready) return;
    const preferences = await ready.container.updatePreferences.execute(changes);
    setTheme(preferences.theme);
    void cacheTheme(preferences.theme);
    setReady({ container: ready.container, preferences });
  }, [ready]);

  const isDark = theme === 'system' ? system === 'dark' : theme === 'dark';
  const colors = isDark ? dark : light;

  if (!ready) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failure
          ? <Text style={{ color: colors.text }} accessibilityRole="alert">Não foi possível abrir seus dados. {failure}</Text>
          : <ActivityIndicator color={colors.primary} accessibilityLabel="Carregando" />}
      </View>
    );
  }
  return (
    <AppContext.Provider value={{ ...ready, savePreferences, colors, isDark }}>{children}</AppContext.Provider>
  );
}

const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 } });
