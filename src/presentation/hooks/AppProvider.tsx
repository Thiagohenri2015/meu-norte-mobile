import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { getAppContainer } from '../../config/appContainer';
import { Container } from '../../config/container';
import { UserPreferences } from '../../domain/entities/UserPreferences';
import { syncBackgroundBackup } from '../../infrastructure/backup/backgroundBackup';
import { cacheTheme, readCachedTheme } from '../../infrastructure/storage/themeCache';
import { dark, light, Palette } from '../theme/tokens';

interface AppContextValue {
  container: Container;
  preferences: UserPreferences;
  savePreferences(changes: Partial<UserPreferences>): Promise<void>;
  /** Relê as preferências (depois de importar um backup). */
  reloadPreferences(): Promise<void>;
  colors: Palette;
  isDark: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const state = useContext(AppContext);
  if (!state) throw new Error('useApp precisa estar dentro de AppProvider.');
  return state;
}

/** Envia o backup se o intervalo já passou e mantém a verificação em segundo plano em dia. */
async function checkBackup(container: Container) {
  const settings = await container.backup.loadSettings();
  await syncBackgroundBackup(settings.intervalDays > 0 && Boolean(settings.scriptUrl));
  await container.backup.runIfDue();
}

/** Abre o banco, carrega as preferências e só então mostra o aplicativo. */
export function AppProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [theme, setTheme] = useState<UserPreferences['theme']>('system');
  const [ready, setReady] = useState<{ container: Container; preferences: UserPreferences } | null>(null);
  const [failure, setFailure] = useState('');
  const containerRef = useRef<Container | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setTheme(await readCachedTheme());
        const container = await getAppContainer();
        containerRef.current = container;
        const preferences = await container.getPreferences.execute();
        setTheme(preferences.theme);
        setReady({ container, preferences });
        void checkBackup(container).catch(() => undefined);
      } catch (error) {
        setFailure((error as Error).message);
      }
    })();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && containerRef.current) void checkBackup(containerRef.current).catch(() => undefined);
    });
    return () => subscription.remove();
  }, []);

  const apply = useCallback((container: Container, preferences: UserPreferences) => {
    setTheme(preferences.theme);
    void cacheTheme(preferences.theme);
    setReady({ container, preferences });
  }, []);

  const savePreferences = useCallback(async (changes: Partial<UserPreferences>) => {
    if (!ready) return;
    apply(ready.container, await ready.container.updatePreferences.execute(changes));
  }, [ready, apply]);

  const reloadPreferences = useCallback(async () => {
    if (!ready) return;
    apply(ready.container, await ready.container.getPreferences.execute());
  }, [ready, apply]);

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
    <AppContext.Provider value={{ ...ready, savePreferences, reloadPreferences, colors, isDark }}>{children}</AppContext.Provider>
  );
}

const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 } });
