import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarClock, CalendarOff, CircleCheck, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Frequency } from '../../domain/entities/Recurrence';
import { KIND_LABELS, Priority, PRIORITY_LABELS, Task, TaskKind } from '../../domain/entities/Task';
import { addDays, isISODate, isTime } from '../../shared/utils/dates';
import {
  AppText, BareInput, Button, Chips, DateField, Divider, IconButton, InlineMessage, ListGroup, Option, Screen, Section,
  SegmentedControl, TimeField,
} from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { radius, spacing, type } from '../theme/tokens';

type Repeat = 'none' | Frequency;
const REPEAT_OPTIONS: Option<Repeat>[] = [
  { value: 'none', label: 'Não repete' }, { value: 'daily', label: 'Todo dia' }, { value: 'weekly', label: 'Toda semana' },
  { value: 'monthly', label: 'Todo mês' }, { value: 'yearly', label: 'Todo ano' },
];
const UNIT: Record<Frequency, string> = { daily: 'dia(s)', weekly: 'semana(s)', monthly: 'mês(es)', yearly: 'ano(s)' };
const KINDS: Option<TaskKind>[] = [
  { value: 'task', label: KIND_LABELS.task, icon: CircleCheck },
  { value: 'appointment', label: KIND_LABELS.appointment, icon: CalendarClock },
];
const PRIORITIES = (Object.keys(PRIORITY_LABELS) as Priority[]).map((value) => ({ value, label: PRIORITY_LABELS[value] }));

export function TaskFormScreen() {
  const { container, colors } = useApp();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; date?: string; time?: string; kind?: string; title?: string }>();
  const isNew = params.id === 'nova';
  const today = container.tasks.today();

  const [loaded, setLoaded] = useState<Task | null>(null);
  const [kind, setKind] = useState<TaskKind>(params.kind === 'appointment' ? 'appointment' : 'task');
  const [title, setTitle] = useState(params.title ?? '');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState<string | null>(isISODate(params.date) ? params.date : null);
  const [time, setTime] = useState<string | null>(isISODate(params.date) && isTime(params.time) ? params.time : null);
  const [priority, setPriority] = useState<Priority>('medium');
  const [repeat, setRepeat] = useState<Repeat>('none');
  const [interval, setInterval] = useState('1');
  const [endsOn, setEndsOn] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    void container.tasks.get(params.id).then((task) => {
      if (!task) { setError('Esta tarefa não existe mais.'); return; }
      setLoaded(task);
      setKind(task.kind); setTitle(task.title); setDescription(task.description); setDate(task.dueDate);
      setTime(task.dueTime); setPriority(task.priority);
      setRepeat(task.recurrence?.frequency ?? 'none');
      setInterval(String(task.recurrence?.interval ?? 1));
      setEndsOn(task.recurrence?.endsOn ?? null);
    });
  }, [container, isNew, params.id]);

  const changeDate = (d: string | null) => { setDate(d); if (!d) { setTime(null); setRepeat('none'); } };

  async function save() {
    setSaving(true);
    try {
      await container.tasks.save({
        kind, title, description, priority, dueDate: date, dueTime: date ? time : null,
        recurrence: repeat === 'none' ? null : {
          frequency: repeat, interval: Number(interval) || 0, endsOn,
          dayOfMonth: date && (repeat === 'monthly' || repeat === 'yearly') ? Number(date.slice(8, 10)) : null,
        },
      }, isNew ? undefined : params.id);
      toast(isNew ? `${KIND_LABELS[kind]} criad${kind === 'task' ? 'a' : 'o'}` : 'Alterações salvas');
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const ok = await confirm({
      title: `Excluir ${kind === 'appointment' ? 'compromisso' : 'tarefa'}?`,
      message: `"${title}" será apagad${kind === 'appointment' ? 'o' : 'a'}.`,
      confirmLabel: 'Excluir',
      destructive: true,
    });
    if (!ok) return;
    await container.tasks.delete(params.id);
    toast(`${KIND_LABELS[kind]} excluíd${kind === 'task' ? 'a' : 'o'}`);
    router.back();
  }

  async function toggleDone() {
    const completing = loaded?.status !== 'completed';
    await container.tasks.toggle(params.id);
    toast(completing ? 'Concluída' : 'Reaberta');
    router.back();
  }

  const heading = !isNew ? 'Editar' : kind === 'appointment' ? 'Novo compromisso' : 'Nova tarefa';
  const done = loaded?.status === 'completed';

  return (
    <Screen
      footer={
        <>
          {!isNew && loaded ? (
            <Button kind={done ? 'secondary' : 'soft'} label={done ? 'Reabrir' : 'Concluir'} icon={CircleCheck} onPress={() => void toggleDone()} />
          ) : null}
          <Button label="Salvar" onPress={() => void save()} loading={saving} style={{ flex: 1 }} />
        </>
      }>
      <Stack.Screen
        options={{
          title: heading,
          headerRight: isNew ? undefined : () => <IconButton icon={Trash2} label="Excluir" tone="danger" onPress={() => void remove()} />,
        }}
      />
      <SegmentedControl options={KINDS} value={kind} onChange={setKind} />

      <View style={[styles.sheet, { backgroundColor: colors.card }]}>
        <BareInput
          variant="title"
          label="Título"
          value={title}
          onChangeText={setTitle}
          placeholder={kind === 'appointment' ? 'Ex.: Consulta no dentista' : 'Ex.: Pagar a internet'}
          maxLength={200}
          autoFocus={isNew && !title}
          multiline
          submitBehavior="blurAndSubmit"
        />
        <Divider />
        <BareInput
          label="Descrição"
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Detalhes, endereço, observações (opcional)"
          style={{ minHeight: 64 }}
        />
      </View>

      <Section title="Quando">
        <ListGroup inset={52}>
          <DateField label="Data" value={date} onChange={changeDate} today={today} />
          {date ? <TimeField label="Horário" value={time} onChange={setTime} /> : null}
        </ListGroup>
        {!date ? (
          <View style={styles.quick}>
            <Button kind="soft" small label="Hoje" onPress={() => setDate(today)} />
            <Button kind="soft" small label="Amanhã" onPress={() => setDate(addDays(today, 1))} />
            <Button kind="soft" small label="Em uma semana" onPress={() => setDate(addDays(today, 7))} />
          </View>
        ) : null}
        {!date ? (
          <View style={styles.hint}>
            <CalendarOff color={colors.textMuted} size={14} />
            <AppText variant="caption" muted style={{ flex: 1 }}>Sem data, fica em Tarefas › Sem data.</AppText>
          </View>
        ) : null}
      </Section>

      {date ? (
        <Section title="Repetir">
          <Chips options={REPEAT_OPTIONS} value={repeat} onChange={setRepeat} />
          {repeat !== 'none' ? (
            <ListGroup inset={52}>
              <View style={styles.interval}>
                <AppText variant="caption" muted style={{ width: 72, marginLeft: 36 }}>A cada</AppText>
                <TextInput
                  value={interval}
                  onChangeText={(v) => setInterval(v.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  maxLength={3}
                  accessibilityLabel="Intervalo da repetição"
                  selectionColor={colors.primary}
                  style={[type.item, styles.intervalInput, { color: colors.text, backgroundColor: colors.fill }]}
                />
                <AppText variant="item">{UNIT[repeat]}</AppText>
              </View>
              <DateField label="Até" value={endsOn} onChange={setEndsOn} today={date} icon={CalendarOff} />
            </ListGroup>
          ) : null}
        </Section>
      ) : null}

      <SegmentedControl label="Prioridade" options={PRIORITIES} value={priority} onChange={setPriority} />
      <InlineMessage text={error} error />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sheet: { borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
  quick: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  hint: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
  interval: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 54, paddingHorizontal: spacing.lg },
  intervalInput: { minWidth: 52, minHeight: 38, borderRadius: radius.sm, textAlign: 'center', paddingVertical: 0 },
});
