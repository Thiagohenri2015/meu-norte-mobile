import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextProps, View } from 'react-native';
import { useApp } from '../hooks/AppProvider';
import { font, radius, spacing } from '../theme/tokens';

export function Screen({ children }: { children: ReactNode }) {
  const { colors } = useApp();
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useApp();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {title ? <AppText variant="title" accessibilityRole="header">{title}</AppText> : null}
      {children}
    </View>
  );
}

export function AppText({ variant = 'body', muted, style, ...props }: TextProps & { variant?: keyof typeof font; muted?: boolean }) {
  const { colors } = useApp();
  const weight = variant === 'title' || variant === 'large' ? '600' : '400';
  return <Text {...props} style={[{ color: muted ? colors.textMuted : colors.text, fontSize: font[variant], fontWeight: weight }, style]} />;
}

const styles = StyleSheet.create({
  screen: { padding: spacing.lg, gap: spacing.md },
  card: { padding: spacing.lg, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, gap: spacing.md },
});
