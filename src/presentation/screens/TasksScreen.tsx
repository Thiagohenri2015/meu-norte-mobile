import { useRouter } from 'expo-router';
import { CalendarRange, CircleAlert, CircleCheck, Inbox, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { TaskFilter } from '../../application/use-cases/tasks';
import { Task } from '../../domain/entities/Task';
import { formatDate, relativeDay } from '../../shared/utils/dates';
import { Chips, EmptyState, Fab, InlineMessage, ListGroup, Loading, Option, Screen, Section, TaskItem } from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFocusData } from '../hooks/useFocusData';
import { useTaskActions } from '../hooks/useTaskActions';

const FILTERS: Option<TaskFilter>[] = [
  { value: 'today', label: 'Hoje', icon: Sun },
  { value: 'overdue', label: 'Atrasadas', icon: CircleAlert },
  { value: 'upcoming', label: 'Próximas', icon: CalendarRange },
  { value: 'nodate', label: 'Sem data', icon: Inbox },
  { value: 'done', label: 'Concluídas', icon: CircleCheck },
];

const EMPTY: Record<TaskFilter, { title: string; text: string }> = {
  today: { title: 'Nada para hoje', text: 'Toque em + para adicionar uma tarefa ou compromisso.' },
  overdue: { title: 'Nenhuma atrasada', text: 'Tudo em dia. Continue assim!' },
  upcoming: { title: 'Agenda livre', text: 'Nada marcado para os próximos dias.' },
  nodate: { title: 'Nenhuma tarefa sem data', text: 'Tarefas sem data ficam aqui, como uma lista de "algum dia".' },
  done: { title: 'Nada concluído ainda', text: 'O que você concluir aparece aqui.' },
};

/** Agrupa por data (para "Próximas" e "Atrasadas"). */
function groupByDate(tasks: Task[]): { date: string; tasks: Task[] }[] {
  const groups: { date: string; tasks: Task[] }[] = [];
  for (const task of tasks) {
    const date = task.dueDate ?? '';
    const last = groups[groups.length - 1];
    if (last && last.date === date) last.tasks.push(task);
    else groups.push({ date, tasks: [task] });
  }
  return groups;
}

export function TasksScreen() {
  const { container } = useApp();
  const router = useRouter();
  const [filter, setFilter] = useState<TaskFilter>('today');
  const { data, error, reload } = useFocusData(() => container.tasks.list(filter), [filter]);
  const { toggle } = useTaskActions(reload);
  const today = container.tasks.today();
  const open = (id: string) => router.push({ pathname: '/tarefa/[id]', params: { id } });
  const pending = data?.filter((t) => t.status !== 'completed').length ?? 0;

  const subtitle = !data ? undefined
    : filter === 'done' ? `${data.length} ${data.length === 1 ? 'concluída' : 'concluídas'}`
      : `${pending} ${pending === 1 ? 'pendente' : 'pendentes'}`;
  const grouped = filter === 'upcoming' || filter === 'overdue';
  const item = (task: Task, showDate: boolean) => (
    <TaskItem key={task.id} task={task} today={today} showDate={showDate} onPress={() => open(task.id)} onToggle={() => void toggle(task)} />
  );

  return (
    <Screen
      inTabs
      title="Tarefas"
      subtitle={subtitle}
      onRefresh={reload}
      fab={<Fab label="Nova tarefa" onPress={() => router.push({ pathname: '/tarefa/[id]', params: { id: 'nova', date: filter === 'today' ? today : undefined } })} />}>
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      <InlineMessage text={error} error />
      {!data ? <Loading /> : null}
      {data?.length === 0 ? (
        <EmptyState
          icon={FILTERS.find((f) => f.value === filter)!.icon}
          title={EMPTY[filter].title}
          text={EMPTY[filter].text}
          actionLabel={filter === 'done' || filter === 'overdue' ? undefined : 'Nova tarefa'}
          onAction={() => router.push({ pathname: '/tarefa/[id]', params: { id: 'nova', date: filter === 'today' ? today : undefined } })}
        />
      ) : null}

      {data?.length && grouped ? groupByDate(data).map((g) => (
        <Section key={g.date} title={`${relativeDay(g.date, today)} · ${formatDate(g.date)}`} tone={filter === 'overdue' ? 'warning' : 'muted'}>
          <ListGroup inset={52}>{g.tasks.map((t) => item(t, false))}</ListGroup>
        </Section>
      )) : null}

      {data?.length && !grouped ? (
        <ListGroup inset={52}>{data.map((t) => item(t, filter !== 'today'))}</ListGroup>
      ) : null}
    </Screen>
  );
}
