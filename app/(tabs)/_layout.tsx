import { Link, Tabs } from 'expo-router';
import { CalendarDays, HeartHandshake, House, ListChecks, Plus, Settings } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useApp } from '../../src/presentation/hooks/AppProvider';
import { radius, TOUCH } from '../../src/presentation/theme/tokens';

export default function TabsLayout() {
  const { colors } = useApp();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <House color={color} size={22} />,
          headerRight: () => (
            <Link href="/configuracoes" asChild>
              <Pressable accessibilityLabel="Configurações" style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}>
                <Settings color={colors.text} size={22} />
              </Pressable>
            </Link>
          ),
        }}
      />
      <Tabs.Screen name="tarefas" options={{ title: 'Tarefas', tabBarIcon: ({ color }) => <ListChecks color={color} size={22} /> }} />
      <Tabs.Screen
        name="captura"
        options={{
          title: 'Capturar',
          tabBarIcon: () => (
            // Destaque visual da captura rápida.
            <View style={{ width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Plus color={colors.onPrimary} size={24} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="calendario" options={{ title: 'Calendário', tabBarIcon: ({ color }) => <CalendarDays color={color} size={22} /> }} />
      <Tabs.Screen name="espiritual" options={{ title: 'Espiritual', tabBarIcon: ({ color }) => <HeartHandshake color={color} size={22} /> }} />
    </Tabs>
  );
}
