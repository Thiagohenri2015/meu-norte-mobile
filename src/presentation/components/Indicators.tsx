import type { LucideIcon } from 'lucide-react-native';
import { Flag } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Priority, PRIORITY_LABELS } from '../../domain/entities/Task';
import { MONTHS_SHORT, parseISODate, WEEKDAYS_SHORT } from '../../shared/utils/dates';
import { useApp } from '../hooks/AppProvider';
import { motion, Palette, radius, spacing, type } from '../theme/tokens';

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

function toneColors(colors: Palette, tone: Tone) {
  switch (tone) {
    case 'primary': return { fg: colors.primaryText, bg: colors.primarySoft };
    case 'success': return { fg: colors.successText, bg: colors.successSoft };
    case 'warning': return { fg: colors.warningText, bg: colors.warningSoft };
    case 'danger': return { fg: colors.dangerText, bg: colors.dangerSoft };
    default: return { fg: colors.textMuted, bg: colors.fill };
  }
}

/** Selo com texto (e ícone opcional): a informação nunca depende só da cor. */
export function Badge({ label, tone = 'neutral', icon: Icon }: { label: string; tone?: Tone; icon?: LucideIcon }) {
  const { colors } = useApp();
  const c = toneColors(colors, tone);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      {Icon ? <Icon color={c.fg} size={12} strokeWidth={2.5} /> : null}
      <Text style={[type.caption, styles.badgeText, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

/** Cor da prioridade (anel da caixa de conclusão e bandeira). */
export function priorityColor(colors: Palette, priority: Priority): string {
  return priority === 'urgent' ? colors.danger : priority === 'high' ? colors.warning : colors.textFaint;
}

export function priorityTextColor(colors: Palette, priority: Priority): string {
  return priority === 'urgent' ? colors.dangerText : priority === 'high' ? colors.warningText : colors.textMuted;
}

/** Bandeira + texto da prioridade. Só aparece para Alta e Urgente, para não poluir a lista. */
export function PriorityIndicator({ priority, compact }: { priority: Priority; compact?: boolean }) {
  const { colors } = useApp();
  if (priority !== 'high' && priority !== 'urgent') return null;
  const color = priorityTextColor(colors, priority);
  return (
    <View style={styles.inline} accessibilityLabel={`Prioridade ${PRIORITY_LABELS[priority]}`}>
      <Flag color={color} size={12} strokeWidth={2.5} fill={priority === 'urgent' ? color : 'transparent'} />
      {compact ? null : <Text style={[type.caption, { color, fontWeight: '600' }]}>{PRIORITY_LABELS[priority]}</Text>}
    </View>
  );
}

/** Data compacta em bloco (dia da semana + número), para compromissos e diário. */
export function DateBadge({ date, highlight }: { date: string; highlight?: boolean }) {
  const { colors } = useApp();
  const d = parseISODate(date);
  const fg = highlight ? colors.primaryText : colors.text;
  return (
    <View style={[styles.dateBadge, { backgroundColor: highlight ? colors.primarySoft : colors.fill }]} accessible={false}>
      <Text style={[styles.dateWeek, { color: highlight ? colors.primaryText : colors.textMuted }]}>{WEEKDAYS_SHORT[d.getDay()]}</Text>
      <Text style={[styles.dateDay, { color: fg }]}>{d.getDate()}</Text>
      <Text style={[styles.dateWeek, { color: highlight ? colors.primaryText : colors.textMuted }]}>{MONTHS_SHORT[d.getMonth()]}</Text>
    </View>
  );
}

export function Dot({ color, size = 6 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

/** Barra de progresso fina e animada. */
export function ProgressBar({ value, tone = 'success', label }: { value: number; tone?: 'success' | 'primary'; label: string }) {
  const { colors } = useApp();
  const width = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(1, value));
  useEffect(() => {
    Animated.timing(width, { toValue: clamped, duration: motion.slow, useNativeDriver: false }).start();
  }, [clamped, width]);
  return (
    <View
      style={[styles.track, { backgroundColor: colors.fill }]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}>
      <Animated.View style={[styles.bar, {
        backgroundColor: tone === 'success' ? colors.success : colors.primary,
        width: width.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
      }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 2, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dateBadge: { width: 48, borderRadius: radius.sm, alignItems: 'center', paddingVertical: 5 },
  dateWeek: { fontSize: 10, lineHeight: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  dateDay: { fontSize: 18, lineHeight: 22, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
});
