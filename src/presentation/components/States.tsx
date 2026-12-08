import type { LucideIcon } from 'lucide-react-native';
import { CircleAlert } from 'lucide-react-native';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
import { useApp } from '../hooks/AppProvider';
import { motion, radius, spacing } from '../theme/tokens';
import { Button } from './Buttons';
import { Tone } from './Indicators';
import { AppText } from './Text';

/** Estado vazio útil: explica o que aparece ali e oferece a próxima ação. */
export function EmptyState({ icon: Icon, title, text, actionLabel, onAction, compact }: {
  icon?: LucideIcon; title: string; text?: string; actionLabel?: string; onAction?: () => void; compact?: boolean;
}) {
  const { colors } = useApp();
  return (
    <FadeIn style={[styles.empty, compact && { paddingVertical: spacing.lg }]}>
      {Icon && !compact ? (
        <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
          <Icon color={colors.primaryText} size={26} strokeWidth={1.8} />
        </View>
      ) : null}
      <AppText variant="item" style={{ textAlign: 'center' }}>{title}</AppText>
      {text ? <AppText variant="caption" muted style={{ textAlign: 'center', maxWidth: 300 }}>{text}</AppText> : null}
      {actionLabel && onAction ? <Button label={actionLabel} kind="soft" small onPress={onAction} style={{ marginTop: spacing.xs }} /> : null}
    </FadeIn>
  );
}

/** Aviso em faixa (ex.: backup atrasado), com ação opcional. */
export function Banner({ icon: Icon = CircleAlert, title, text, tone = 'warning', action }: {
  icon?: LucideIcon; title: string; text?: string; tone?: Exclude<Tone, 'neutral'>; action?: ReactNode;
}) {
  const { colors } = useApp();
  const bg = tone === 'warning' ? colors.warningSoft : tone === 'success' ? colors.successSoft : tone === 'danger' ? colors.dangerSoft : colors.primarySoft;
  const fg = tone === 'warning' ? colors.warningText : tone === 'success' ? colors.successText : tone === 'danger' ? colors.dangerText : colors.primaryText;
  return (
    <View style={[styles.banner, { backgroundColor: bg }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <Icon color={fg} size={20} strokeWidth={2} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label" style={{ color: fg }}>{title}</AppText>
        {text ? <AppText variant="caption" muted>{text}</AppText> : null}
        {action ? <View style={{ marginTop: spacing.sm, flexDirection: 'row' }}>{action}</View> : null}
      </View>
    </View>
  );
}

/** Indicador de carregamento que só aparece se a espera passar de 250 ms (evita piscar). */
export function Loading({ label = 'Carregando' }: { label?: string }) {
  const { colors } = useApp();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 250);
    return () => clearTimeout(timer);
  }, []);
  if (!show) return <View style={{ height: 64 }} />;
  return (
    <View style={{ height: 64, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.primary} accessibilityLabel={label} />
    </View>
  );
}

/** Mensagem curta de erro ou sucesso dentro da tela (para avisos que precisam ficar visíveis). */
export function InlineMessage({ text, error }: { text: string; error?: boolean }) {
  const { colors } = useApp();
  if (!text) return null;
  return (
    <View style={[styles.inline, { backgroundColor: error ? colors.dangerSoft : colors.successSoft }]} accessibilityLiveRegion="polite" accessibilityRole={error ? 'alert' : undefined}>
      <AppText variant="caption" tone={error ? 'danger' : 'success'} style={{ fontWeight: '600' }}>{text}</AppText>
    </View>
  );
}

/** Conteúdo que surge com um leve esmaecimento. */
export function FadeIn({ children, style }: { children: ReactNode; style?: object }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: motion.normal, useNativeDriver: true }).start();
  }, [opacity]);
  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxxl, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  banner: { flexDirection: 'row', gap: spacing.md, borderRadius: radius.md, padding: spacing.lg, alignItems: 'flex-start' },
  inline: { borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
