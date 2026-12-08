import { Text, TextProps } from 'react-native';
import { useApp } from '../hooks/AppProvider';
import { Palette, type, TypeVariant } from '../theme/tokens';

export type TextTone = 'default' | 'muted' | 'faint' | 'primary' | 'success' | 'warning' | 'danger' | 'inverse';

export function toneColor(colors: Palette, tone: TextTone): string {
  switch (tone) {
    case 'muted': return colors.textMuted;
    case 'faint': return colors.textFaint;
    case 'primary': return colors.primaryText;
    case 'success': return colors.successText;
    case 'warning': return colors.warningText;
    case 'danger': return colors.dangerText;
    case 'inverse': return colors.onInverse;
    default: return colors.text;
  }
}

/** Texto com a escala tipográfica do app. */
export function AppText({ variant = 'body', tone = 'default', muted, style, ...props }: TextProps & {
  variant?: TypeVariant; tone?: TextTone; /** Atalho para tone="muted". */ muted?: boolean;
}) {
  const { colors } = useApp();
  return <Text {...props} style={[type[variant], { color: toneColor(colors, muted ? 'muted' : tone) }, style]} />;
}
