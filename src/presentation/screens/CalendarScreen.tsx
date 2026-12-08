import { useRouter } from 'expo-router';
import { CalendarHeart, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { AgendaItem } from '../../application/use-cases/tasks';
import { isDone } from '../../domain/entities/Task';
import {
  addDays, addMonths, longDate, monthGrid, MONTHS_SHORT, monthTitle, parseISODate, relativeDay, weekDays, WEEKDAYS_SHORT,
} from '../../shared/utils/dates';
import {
  AppText, Button, Dot, EmptyState, Fab, IconButton, InlineMessage, ListGroup, Screen, Section, SegmentedControl, TaskItem,
} from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFocusData } from '../hooks/useFocusData';
import { animateList, useTaskActions } from '../hooks/useTaskActions';
import { radius, spacing, type } from '../theme/tokens';

type Mode = 'month' | 'week';
const MODES = [{ value: 'month' as const, label: 'Mês' }, { value: 'week' as const, label: 'Semana' }];

export function CalendarScreen() {
  const { container, colors } = useApp();
  const router = useRouter();
  const today = container.tasks.today();
  const [selected, setSelected] = useState(today);
  const [mode, setMode] = useState<Mode>('month');

  const days = useMemo(() => {
    if (mode === 'week') return weekDays(selected);
    const grid = monthGrid(selected);
    const month = selected.slice(0, 7);
    // Remove a última semana se ela for toda do mês seguinte.
    return grid.slice(35).some((d) => d.slice(0, 7) === month) ? grid : grid.slice(0, 35);
  }, [mode, selected]);
  const from = days[0]!;
  const to = days[days.length - 1]!;

  const { data, error, reload } = useFocusData(() => container.tasks.agenda(from, to), [from, to]);
  const { toggle } = useTaskActions(reload);
  const byDay = useMemo(() => {
    const map = new Map<string, AgendaItem[]>();
    for (const item of data ?? []) map.set(item.date, [...(map.get(item.date) ?? []), item]);
    return map;
  }, [data]);

  const move = (step: number) => {
    animateList();
    setSelected((current) => (mode === 'month' ? addMonths(current, step) : addDays(current, 7 * step)));
  };
  const moveRef = useRef(move);
  moveRef.current = move;
  // Deslizar para os lados troca o mês (ou a semana).
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) > 60) moveRef.current(g.dx < 0 ? 1 : -1); },
  })).current;

  const items = byDay.get(selected) ?? [];
  const allDay = items.filter((i) => !i.task.dueTime);
  const timed = items.filter((i) => i.task.dueTime);
  const pendingCount = items.filter((i) => !isDone(i.task)).length;
  const open = (item: AgendaItem) => router.push({ pathname: '/tarefa/[id]', params: { id: item.task.id } });
  const title = mode === 'month' ? monthTitle(selected) : weekTitle(days);
  const selectedLabel = `${relativeDay(selected, today) === 'Hoje' ? 'Hoje · ' : ''}${longDate(parseISODate(selected))}`;

  return (
    <Screen
      inTabs
      title="Agenda"
      headerRight={selected !== today ? <Button label="Hoje" kind="soft" small onPress={() => { animateList(); setSelected(today); }} /> : undefined}
      onRefresh={reload}
      fab={<Fab label="Novo compromisso neste dia" onPress={() => router.push({ pathname: '/tarefa/[id]', params: { id: 'nova', date: selected, kind: 'appointment' } })} />}>
      <View style={{ gap: spacing.md }}>
        <View style={styles.nav}>
          <AppText variant="heading" style={{ flex: 1 }} accessibilityRole="header" accessibilityLiveRegion="polite">{title}</AppText>
          <IconButton icon={ChevronLeft} label={mode === 'month' ? 'Mês anterior' : 'Semana anterior'} onPress={() => move(-1)} filled />
          <IconButton icon={ChevronRight} label={mode === 'month' ? 'Próximo mês' : 'Próxima semana'} onPress={() => move(1)} filled />
        </View>
        <SegmentedControl options={MODES} value={mode} onChange={(m) => { animateList(); setMode(m); }} />

        <View {...swipe.panHandlers} style={[styles.calendar, { backgroundColor: colors.card }]}>
          <View style={styles.week}>
            {WEEKDAYS_SHORT.map((d, i) => (
              <Text key={d} maxFontSizeMultiplier={1.3} style={[styles.weekday, { color: i === 0 ? colors.textMuted : colors.textFaint }]}>{d.slice(0, 3)}</Text>
            ))}
          </View>
          {chunk(days, 7).map((week) => (
            <View key={week[0]} style={styles.week}>
              {week.map((day) => (
                <DayCell
                  key={day}
                  day={day}
                  items={byDay.get(day) ?? []}
                  isToday={day === today}
                  isSelected={day === selected}
                  outside={mode === 'month' && day.slice(0, 7) !== selected.slice(0, 7)}
                  tall={mode === 'week'}
                  onPress={() => setSelected(day)}
                />
              ))}
            </View>
          ))}
          <View style={styles.legend} accessible accessibilityLabel="Legenda: ponto azul é compromisso, ponto verde é tarefa">
            <Dot color={colors.primary} /><AppText variant="caption" muted>Compromisso</AppText>
            <View style={{ width: spacing.md }} />
            <Dot color={colors.success} /><AppText variant="caption" muted>Tarefa</AppText>
          </View>
        </View>
      </View>

      <Section title={selectedLabel} right={pendingCount ? <AppText variant="caption" muted>{pendingCount} {pendingCount === 1 ? 'pendente' : 'pendentes'}</AppText> : undefined}>
        <InlineMessage text={error} error />
        {data && items.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card }]}>
            <EmptyState icon={CalendarHeart} compact title="Nada marcado neste dia" text="Toque em + para adicionar um compromisso." />
          </View>
        ) : null}

        {allDay.length ? (
          <ListGroup inset={52}>
            {allDay.map((item) => (
              <TaskItem key={item.key} task={item.task} today={today} showDate={false} virtual={item.virtual} onPress={() => open(item)} onToggle={() => void toggle(item.task)} />
            ))}
          </ListGroup>
        ) : null}

        {timed.length ? (
          <ListGroup inset={76}>
            {timed.map((item) => (
              <View key={item.key} style={styles.timed}>
                <View style={styles.timeCol}>
                  <Text style={[type.label, { color: isDone(item.task) ? colors.textMuted : colors.text }]}>{item.task.dueTime}</Text>
                  <View style={[styles.timeBar, { backgroundColor: item.task.kind === 'appointment' ? colors.primary : colors.success }]} />
                </View>
                <View style={{ flex: 1 }}>
                  <TaskItem task={item.task} today={today} showDate={false} showTime={false} virtual={item.virtual} onPress={() => open(item)} onToggle={() => void toggle(item.task)} />
                </View>
              </View>
            ))}
          </ListGroup>
        ) : null}
      </Section>
    </Screen>
  );
}

function DayCell({ day, items, isToday, isSelected, outside, tall, onPress }: {
  day: string; items: AgendaItem[]; isToday: boolean; isSelected: boolean; outside: boolean; tall: boolean; onPress(): void;
}) {
  const { colors } = useApp();
  const pending = items.filter((i) => !isDone(i.task));
  const appointments = pending.filter((i) => i.task.kind === 'appointment').length;
  const tasks = pending.length - appointments;
  const dots = pending.slice(0, 3).map((i) => (i.task.kind === 'appointment' ? colors.primary : colors.success));
  const number = Number(day.slice(8, 10));
  const textColor = isSelected ? colors.onPrimary : isToday ? colors.primaryText : outside ? colors.textFaint : colors.text;
  const label = [
    longDate(parseISODate(day)), isToday ? 'hoje' : '',
    appointments ? `${appointments} compromisso(s)` : '', tasks ? `${tasks} tarefa(s)` : '',
  ].filter(Boolean).join(', ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [styles.cell, tall && { minHeight: 76 }, { opacity: pressed ? 0.6 : 1 }]}>
      <View style={[styles.number, {
        backgroundColor: isSelected ? colors.primary : isToday ? colors.primarySoft : 'transparent',
      }]}>
        <Text maxFontSizeMultiplier={1.3} style={{ color: textColor, fontSize: 15, fontWeight: isToday || isSelected ? '700' : pending.length ? '600' : '400' }}>{number}</Text>
      </View>
      {tall && pending.length ? (
        <Text maxFontSizeMultiplier={1.2} style={[type.caption, { color: colors.textMuted, fontSize: 11 }]}>{pending.length} {pending.length === 1 ? 'item' : 'itens'}</Text>
      ) : null}
      <View style={styles.dots}>
        {dots.map((c, i) => <Dot key={i} color={c} size={5} />)}
        {pending.length > 3 ? <Text style={{ color: colors.textMuted, fontSize: 9, lineHeight: 9 }}>+</Text> : null}
      </View>
    </Pressable>
  );
}

function chunk<T>(list: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
}

function weekTitle(days: string[]): string {
  const first = parseISODate(days[0]!);
  const last = parseISODate(days[6]!);
  const months = MONTHS_SHORT;
  return first.getMonth() === last.getMonth()
    ? `${first.getDate()} a ${last.getDate()} de ${months[last.getMonth()]}`
    : `${first.getDate()} ${months[first.getMonth()]} a ${last.getDate()} ${months[last.getMonth()]}`;
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  calendar: { borderRadius: radius.md, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm, gap: 2 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, paddingVertical: spacing.xs },
  cell: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 2, gap: 3 },
  number: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 3, height: 6, alignItems: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, justifyContent: 'center', paddingTop: spacing.sm },
  emptyBox: { borderRadius: radius.md },
  timed: { flexDirection: 'row', alignItems: 'stretch' },
  timeCol: { width: 64, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'flex-end', gap: spacing.sm, paddingTop: spacing.md + 1, paddingLeft: spacing.sm },
  timeBar: { width: 3, alignSelf: 'stretch', borderRadius: 2, marginBottom: spacing.md },
});
