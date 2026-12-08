import { CalendarClock, Check, Clock, Repeat } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { describeRecurrence } from '../../domain/entities/Recurrence';
import { isOverdue, KIND_LABELS, PRIORITY_LABELS, Task } from '../../domain/entities/Task';
import { relativeDay, toTime } from '../../shared/utils/dates';
import { useApp } from '../hooks/AppProvider';
import { motion, size, spacing, type } from '../theme/tokens';
import { PriorityIndicator, priorityColor } from './Indicators';
import { Touchable } from './Touchable';

/**
 * Caixa de conclusão redonda com animação: preenche, dá um pequeno "pulo" e só então avisa o pai,
 * para o usuário ver a confirmação antes de a lista mudar.
 */
export function Checkbox({ checked, onPress, label, ringColor, tone = 'success' }: {
  checked: boolean; onPress(): void; label: string; ringColor?: string; tone?: 'success' | 'primary';
}) {
  const { colors } = useApp();
  const [local, setLocal] = useState(checked);
  const fill = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setLocal(checked);
    fill.setValue(checked ? 1 : 0);
  }, [checked, fill]);

  const press = () => {
    const next = !local;
    setLocal(next);
    Animated.parallel([
      Animated.timing(fill, { toValue: next ? 1 : 0, duration: motion.fast, useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(scale, { toValue: 0.8, duration: 80, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
      ]),
    ]).start();
    // Não é cancelado ao desmontar: o toque do usuário sempre vale.
    setTimeout(onPress, next ? motion.slow : motion.fast);
  };

  const filled = tone === 'success' ? colors.success : colors.primary;
  return (
    <Pressable onPress={press} accessibilityRole="checkbox" accessibilityState={{ checked: local }} accessibilityLabel={label} hitSlop={4} style={styles.checkWrap}>
      <Animated.View style={[styles.check, { borderColor: local ? filled : ringColor ?? colors.textFaint, transform: [{ scale }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.checkFill, { backgroundColor: filled, opacity: fill, transform: [{ scale: fill }] }]}>
          <Check color={colors.onAccent} size={15} strokeWidth={3.2} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

/** Texto de apoio de uma tarefa (data, hora, tipo, repetição), usado também na leitura de tela. */
export function taskSubtitle(task: Task, today: string, showDate: boolean): string {
  const parts: string[] = [];
  if (showDate && task.dueDate) parts.push(relativeDay(task.dueDate, today));
  if (task.dueTime) parts.push(task.dueTime);
  parts.push(KIND_LABELS[task.kind]);
  if (task.recurrence) parts.push(describeRecurrence(task.recurrence));
  return parts.join(' · ');
}

/**
 * Item de tarefa: conclusão à esquerda, título forte e uma linha de metadados com ícones.
 * Atrasada, concluída e pendente se distinguem por texto e forma, não só por cor.
 */
export function TaskItem({ task, today, onToggle, onPress, showDate = true, showTime = true, virtual }: {
  task: Task; today: string; onToggle(): void; onPress(): void; showDate?: boolean; showTime?: boolean; virtual?: boolean;
}) {
  const { colors } = useApp();
  const done = task.status === 'completed';
  const overdue = isOverdue(task, today, toTime(new Date()));
  const appointment = task.kind === 'appointment';

  const when = [showDate && task.dueDate ? relativeDay(task.dueDate, today) : '', showTime ? task.dueTime ?? '' : '']
    .filter(Boolean).join(', ');
  const metaColor = overdue ? colors.warningText : colors.textMuted;
  const WhenIcon = appointment ? CalendarClock : Clock;
  const a11y = [
    task.title, done ? 'concluída' : overdue ? 'atrasada' : '', taskSubtitle(task, today, showDate),
    task.priority === 'high' || task.priority === 'urgent' ? `prioridade ${PRIORITY_LABELS[task.priority]}` : '',
  ].filter(Boolean).join(', ');

  return (
    <View style={[styles.row, virtual && { opacity: 0.75 }]}>
      {virtual ? (
        <View style={styles.checkWrap}><Repeat color={colors.textMuted} size={18} accessibilityLabel="Repetição futura" /></View>
      ) : (
        <Checkbox checked={done} onPress={onToggle} label={`${done ? 'Reabrir' : 'Concluir'} ${task.title}`} ringColor={priorityColor(colors, task.priority)} />
      )}
      <Touchable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} scaleTo={0.99} pressedOpacity={0.6} style={styles.body}>
        <Text
          numberOfLines={2}
          style={[type.item, { color: done ? colors.textMuted : colors.text, textDecorationLine: done ? 'line-through' : 'none' }]}>
          {task.title}
        </Text>
        {when || appointment || task.recurrence || overdue || task.priority === 'high' || task.priority === 'urgent' ? (
          <View style={styles.meta}>
            {overdue ? <Text style={[type.caption, styles.metaStrong, { color: colors.warningText }]}>Atrasada</Text> : null}
            {when || appointment ? (
              <View style={styles.inline}>
                <WhenIcon color={metaColor} size={13} strokeWidth={2.2} />
                <Text style={[type.caption, { color: metaColor }]}>{when || KIND_LABELS.appointment}</Text>
              </View>
            ) : null}
            {task.recurrence ? (
              <View style={styles.inline}>
                <Repeat color={colors.textMuted} size={13} strokeWidth={2.2} />
                <Text style={[type.caption, { color: colors.textMuted }]} numberOfLines={1}>{describeRecurrence(task.recurrence)}</Text>
              </View>
            ) : null}
            {!done ? <PriorityIndicator priority={task.priority} /> : null}
          </View>
        ) : null}
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: spacing.xs, paddingRight: spacing.lg, minHeight: 56 },
  body: { flex: 1, paddingVertical: spacing.md, gap: 3 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: 2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaStrong: { fontWeight: '700' },
  checkWrap: { width: size.touch, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  check: { width: size.checkbox, height: size.checkbox, borderRadius: size.checkbox / 2, borderWidth: 2, overflow: 'hidden' },
  checkFill: { alignItems: 'center', justifyContent: 'center', borderRadius: size.checkbox / 2 },
});
