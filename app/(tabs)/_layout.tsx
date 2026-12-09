import { Tabs } from 'expo-router';
import { CalendarDays, HandsFolded, House, ListChecks, Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../src/presentation/hooks/AppProvider';
import { radius, shadow, size } from '../../src/presentation/theme/tokens';

export default function TabsLayout() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        // Cada tela das abas mostra o próprio título grande, dentro do conteúdo.
        headerShown: false,
        animation: 'fade',
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.divider,
          height: size.tabBar + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color, focused }) => <House color={color} size={size.icon} strokeWidth={focused ? 2.4 : 2} /> }} />
      <Tabs.Screen name="tarefas" options={{ title: 'Tarefas', tabBarIcon: ({ color, focused }) => <ListChecks color={color} size={size.icon} strokeWidth={focused ? 2.4 : 2} /> }} />
      <Tabs.Screen
        name="captura"
        options={{
          title: 'Capturar',
          tabBarAccessibilityLabel: 'Captura rápida',
          tabBarIcon: ({ focused }) => (
            // Botão central em destaque: a captura é a ação mais frequente.
            <View style={[{
              width: 46, height: 34, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
              backgroundColor: colors.primary, transform: [{ scale: focused ? 1.05 : 1 }],
            }, shadow.sm]}>
              <Plus color={colors.onPrimary} size={24} strokeWidth={2.6} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="calendario" options={{ title: 'Agenda', tabBarIcon: ({ color, focused }) => <CalendarDays color={color} size={size.icon} strokeWidth={focused ? 2.4 : 2} /> }} />
      <Tabs.Screen name="espiritual" options={{ title: 'Espiritual', tabBarIcon: ({ color, focused }) => <HandsFolded color={color} size={size.icon} strokeWidth={focused ? 2.4 : 2} /> }} />
    </Tabs>
  );
}
