import Constants from 'expo-constants';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { THEME_CHOICES, ThemeChoice } from '../../domain/entities/UserPreferences';
import { AppText, Card, Screen } from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { radius, spacing, TOUCH } from '../theme/tokens';

const THEME_LABELS: Record<ThemeChoice, string> = { system: 'Do aparelho', light: 'Claro', dark: 'Escuro' };

export function SettingsScreen() {
  const { preferences, savePreferences, colors, container } = useApp();
  const [name, setName] = useState(preferences.userName);
  const [message, setMessage] = useState('');

  async function save(changes: Parameters<typeof savePreferences>[0]) {
    try {
      await savePreferences(changes);
      setMessage('Preferência salva.');
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <Screen>
      <Card title="Como quer ser chamado">
        <TextInput
          value={name}
          onChangeText={setName}
          onEndEditing={() => void save({ userName: name })}
          maxLength={40}
          placeholder="Seu nome"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Seu nome"
          style={[styles.input, { color: colors.text, borderColor: colors.border }]}
        />
      </Card>

      <Card title="Tema">
        <View style={styles.row} accessibilityRole="radiogroup">
          {THEME_CHOICES.map((choice) => {
            const selected = preferences.theme === choice;
            return (
              <Pressable
                key={choice}
                onPress={() => void save({ theme: choice })}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [
                  styles.option,
                  { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : 'transparent', opacity: pressed ? 0.7 : 1 },
                ]}>
                <AppText variant="small" style={selected ? { color: colors.onPrimary, fontWeight: '600' } : null}>
                  {THEME_LABELS[choice]}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {message ? <AppText muted accessibilityLiveRegion="polite">{message}</AppText> : null}

      <Card title="Sobre">
        <AppText muted>
          Meu Norte {Constants.expoConfig?.version} · banco de dados versão {container.schemaVersion}
        </AppText>
        <AppText muted>Seus dados ficam somente neste aparelho. Desinstalar o app apaga tudo.</AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: TOUCH, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: spacing.md, fontSize: 16 },
  row: { flexDirection: 'row', gap: spacing.sm },
  option: { flex: 1, minHeight: TOUCH, borderWidth: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
