// Registra a tarefa de backup em segundo plano antes de o app montar.
import '../src/infrastructure/backup/backgroundBackup';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../src/presentation/hooks/AppProvider';
import { FeedbackProvider } from '../src/presentation/hooks/Feedback';
import { type } from '../src/presentation/theme/tokens';

function Navigation() {
  const { colors, isDark } = useApp();
  return (
    <FeedbackProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          // Cabeçalho plano, da cor do fundo: o conteúdo é o destaque.
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerTitleStyle: { fontSize: type.heading.fontSize, fontWeight: type.heading.fontWeight },
          contentStyle: { backgroundColor: colors.background },
          animation: 'ios_from_right',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="configuracoes/index" options={{ title: 'Configurações' }} />
        <Stack.Screen name="configuracoes/backup" options={{ title: 'Backup e restauração' }} />
        <Stack.Screen name="tarefa/[id]" options={{ title: 'Tarefa', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="anotacoes/index" options={{ title: 'Anotações' }} />
        <Stack.Screen name="anotacao/[id]" options={{ title: '', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="espiritual-item/[tipo]/[id]" options={{ title: 'Espiritual', animation: 'slide_from_bottom' }} />
      </Stack>
    </FeedbackProvider>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <Navigation />
    </AppProvider>
  );
}
