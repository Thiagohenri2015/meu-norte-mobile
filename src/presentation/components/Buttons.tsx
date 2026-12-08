import type { LucideIcon } from 'lucide-react-native';
import { Plus } from 'lucide-react-native';
import { ActivityIndicator, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { useApp } from '../hooks/AppProvider';
import { Palette, radius, shadow, size, spacing, type } from '../theme/tokens';
import { Touchable } from './Touchable';

export type ButtonKind = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';

function buttonColors(colors: Palette, kind: ButtonKind) {
  switch (kind) {
    case 'primary': return { bg: colors.primary, fg: colors.onPrimary, border: colors.primary };
    case 'secondary': return { bg: colors.card, fg: colors.text, border: colors.border };
    case 'soft': return { bg: colors.primarySoft, fg: colors.primaryText, border: colors.primarySoft };
    case 'danger': return { bg: colors.dangerSoft, fg: colors.dangerText, border: colors.dangerSoft };
    default: return { bg: 'transparent', fg: colors.primaryText, border: 'transparent' };
  }
}

/**
 * Botão padrão. primary: ação principal da tela (uma só) · secondary: alternativa ·
 * soft: ação de apoio em destaque leve · ghost: ação de texto · danger: destrutiva.
 */
export function Button({ label, onPress, kind = 'primary', small, icon: Icon, loading, disabled, style, accessibilityHint }: {
  label: string; onPress(): void; kind?: ButtonKind; small?: boolean; icon?: LucideIcon; loading?: boolean;
  disabled?: boolean; style?: StyleProp<ViewStyle>; accessibilityHint?: string;
}) {
  const { colors } = useApp();
  const c = buttonColors(colors, kind);
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[styles.button, {
        minHeight: small ? size.buttonSmall : size.button,
        paddingHorizontal: small ? spacing.md : spacing.xl,
        backgroundColor: c.bg, borderColor: c.border,
      }, style]}>
      {loading
        ? <ActivityIndicator color={c.fg} size="small" />
        : Icon ? <Icon color={c.fg} size={small ? size.iconSmall : 18} strokeWidth={2.2} /> : null}
      <Text style={[type.label, small && { fontSize: 14 }, { color: c.fg }]} numberOfLines={1}>{label}</Text>
    </Touchable>
  );
}

/** Botão só com ícone (cabeçalhos, ações em linha). Sempre com rótulo de acessibilidade. */
export function IconButton({ icon: Icon, label, onPress, tone = 'default', filled, iconSize = size.icon, style }: {
  icon: LucideIcon; label: string; onPress(): void; tone?: 'default' | 'muted' | 'primary' | 'danger';
  filled?: boolean; iconSize?: number; style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useApp();
  const color = tone === 'muted' ? colors.textMuted : tone === 'primary' ? colors.primaryText : tone === 'danger' ? colors.dangerText : colors.text;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      scaleTo={0.9}
      style={[styles.icon, filled && { backgroundColor: colors.fill }, style]}>
      <Icon color={color} size={iconSize} strokeWidth={2} />
    </Touchable>
  );
}

/** Botão flutuante da ação principal da tela (posicionado pelo Screen). */
export function Fab({ onPress, label, icon: Icon = Plus }: { onPress(): void; label: string; icon?: LucideIcon }) {
  const { colors } = useApp();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      scaleTo={0.92}
      style={[styles.fab, shadow.md, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
      <Icon color={colors.onPrimary} size={26} strokeWidth={2.4} />
    </Touchable>
  );
}

/** Link de texto pequeno (ex.: "Ver tudo" ao lado do título da seção). */
export function TextLink({ label, onPress }: { label: string; onPress(): void }) {
  const { colors } = useApp();
  return (
    <Touchable onPress={onPress} accessibilityRole="link" accessibilityLabel={label} hitSlop={10} scaleTo={0.95} style={styles.link}>
      <Text style={[type.caption, { color: colors.primaryText, fontWeight: '600' }]}>{label}</Text>
    </Touchable>
  );
}


const styles = StyleSheet.create({
  button: {
    borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', gap: spacing.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { width: size.touch - 4, height: size.touch - 4, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  fab: { width: size.fab, height: size.fab, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 32, justifyContent: 'center', paddingHorizontal: spacing.xs },
});
