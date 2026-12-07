import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { greeting, longDate } from '../../shared/utils/greeting';
import { AppText, Card, Screen } from '../components/ui';
import { useApp } from '../hooks/AppProvider';

export function HomeScreen() {
  const { preferences } = useApp();
  const [now, setNow] = useState(() => new Date());
  // Atualiza a saudação e a data sempre que a tela volta a aparecer.
  useFocusEffect(useCallback(() => setNow(new Date()), []));

  return (
    <Screen>
      <View>
        <AppText variant="large">{greeting(now, preferences.userName)}</AppText>
        <AppText muted>{longDate(now)}</AppText>
      </View>
      <Card>
        <AppText muted>O resumo das tarefas de hoje, atrasadas e próximos compromissos chega na Fase 2.</AppText>
      </Card>
    </Screen>
  );
}
