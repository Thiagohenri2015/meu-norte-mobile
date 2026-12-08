import { nextOccurrence, occurrencesBetween } from '../../domain/entities/Recurrence';
import { compareByAgenda, isDone, isOverdue, Task, TaskInput, validateTaskInput } from '../../domain/entities/Task';
import { Clock, ITaskRepository } from '../../domain/interfaces/repositories';
import { addDays, toISODate, toTime } from '../../shared/utils/dates';

export type TaskFilter = 'today' | 'overdue' | 'upcoming' | 'nodate' | 'done';

export interface AgendaItem {
  key: string;
  task: Task;
  /** Data em que aparece na agenda. */
  date: string;
  /** Repetição futura ainda não criada: tocar abre a tarefa original. */
  virtual: boolean;
}

export interface Dashboard {
  overdue: Task[];
  today: Task[];
  nextAppointments: AgendaItem[];
}

export class TaskService {
  constructor(
    private readonly repo: ITaskRepository,
    private readonly clock: Clock,
    private readonly newId: () => string,
  ) {}

  today(): string {
    return toISODate(this.clock.now());
  }

  get(id: string) {
    return this.repo.get(id);
  }

  async save(input: TaskInput, id?: string): Promise<Task> {
    const valid = validateTaskInput(input);
    const now = this.clock.now().toISOString();
    const current = id ? await this.repo.get(id) : null;
    if (id && !current) throw new Error('Esta tarefa não existe mais.');
    const task: Task = current
      ? { ...current, ...valid, updatedAt: now }
      : {
          ...valid, id: this.newId(), status: 'pending', seriesId: null, completedAt: null, createdAt: now, updatedAt: now,
        };
    await this.repo.save(task);
    return task;
  }

  delete(id: string) {
    return this.repo.delete(id);
  }

  /** Concluir uma tarefa recorrente cria a próxima ocorrência. */
  async complete(id: string): Promise<Task | null> {
    const task = await this.repo.get(id);
    if (!task || isDone(task)) return null;
    const now = this.clock.now().toISOString();
    const seriesId = task.recurrence ? task.seriesId ?? task.id : task.seriesId;
    await this.repo.save({ ...task, status: 'completed', completedAt: now, seriesId, updatedAt: now });

    if (!task.recurrence || !task.dueDate || !seriesId) return null;
    const date = nextOccurrence(task.dueDate, task.recurrence);
    if (!date || (await this.repo.findInSeries(seriesId, date))) return null;
    const next: Task = {
      ...task, id: this.newId(), dueDate: date, status: 'pending', completedAt: null, seriesId, createdAt: now, updatedAt: now,
    };
    await this.repo.save(next);
    return next;
  }

  /** Desfaz a conclusão; a ocorrência seguinte criada automaticamente é removida se ainda estiver aberta. */
  async reopen(id: string): Promise<void> {
    const task = await this.repo.get(id);
    if (!task || task.status !== 'completed') return;
    const now = this.clock.now().toISOString();
    await this.repo.save({ ...task, status: 'pending', completedAt: null, updatedAt: now });
    if (task.recurrence && task.dueDate && task.seriesId) {
      const date = nextOccurrence(task.dueDate, task.recurrence);
      const next = date ? await this.repo.findInSeries(task.seriesId, date) : null;
      if (next && !isDone(next) && next.id !== task.id) await this.repo.delete(next.id);
    }
  }

  async toggle(id: string): Promise<void> {
    const task = await this.repo.get(id);
    if (!task) return;
    if (task.status === 'completed') await this.reopen(id);
    else await this.complete(id);
  }

  async list(filter: TaskFilter): Promise<Task[]> {
    const today = this.today();
    const now = toTime(this.clock.now());
    switch (filter) {
      case 'today':
        return (await this.repo.find({ from: today, to: today }))
          .filter((t) => t.status !== 'cancelled')
          .sort(compareByAgenda);
      case 'overdue':
        return (await this.repo.find({ to: today, open: true })).filter((t) => isOverdue(t, today, now));
      case 'upcoming':
        return this.repo.find({ from: addDays(today, 1), open: true, limit: 500 });
      case 'nodate':
        return this.repo.find({ noDate: true, open: true });
      case 'done':
        return this.repo.find({ completed: true, limit: 200 });
    }
  }

  /** Itens de cada dia entre `from` e `to`, incluindo as repetições futuras. */
  async agenda(from: string, to: string): Promise<AgendaItem[]> {
    const tasks = await this.repo.find({ from, to, recurringUntil: to });
    const items: AgendaItem[] = [];
    const real = new Set<string>();
    for (const task of tasks) {
      if (task.dueDate && task.dueDate >= from && task.dueDate <= to && task.status !== 'cancelled') {
        items.push({ key: task.id, task, date: task.dueDate, virtual: false });
        real.add(`${task.seriesId ?? task.id}|${task.dueDate}`);
      }
    }
    for (const task of tasks) {
      if (!task.recurrence || !task.dueDate || isDone(task)) continue;
      const start = nextOccurrence(task.dueDate, task.recurrence);
      if (!start) continue;
      const series = task.seriesId ?? task.id;
      for (const date of occurrencesBetween(start, task.recurrence, from, to)) {
        if (real.has(`${series}|${date}`)) continue;
        items.push({ key: `${task.id}@${date}`, task: { ...task, dueDate: date }, date, virtual: true });
      }
    }
    return items.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : compareByAgenda(a.task, b.task)));
  }

  async dashboard(): Promise<Dashboard> {
    const today = this.today();
    const now = toTime(this.clock.now());
    const open = await this.repo.find({ to: today, open: true });
    const overdue = open.filter((t) => isOverdue(t, today, now));
    const todayList = (await this.repo.find({ from: today, to: today }))
      .filter((t) => t.status !== 'cancelled' && !isOverdue(t, today, now))
      .sort(compareByAgenda);
    const upcoming = await this.agenda(addDays(today, 1), addDays(today, 30));
    const nextAppointments = upcoming.filter((i) => i.task.kind === 'appointment' && !isDone(i.task)).slice(0, 5);
    return { overdue, today: todayList, nextAppointments };
  }
}
