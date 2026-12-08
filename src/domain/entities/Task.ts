import { isISODate, isTime } from '../../shared/utils/dates';
import { Recurrence, validateRecurrence } from './Recurrence';

export const TASK_KINDS = ['task', 'appointment'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export const KIND_LABELS: Record<TaskKind, string> = { task: 'Tarefa', appointment: 'Compromisso' };
export const PRIORITY_LABELS: Record<Priority, string> = { low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente' };

export interface Task {
  id: string;
  kind: TaskKind;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string | null;
  dueTime: string | null;
  recurrence: Recurrence | null;
  seriesId: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskInput = Pick<Task, 'kind' | 'title' | 'description' | 'priority' | 'dueDate' | 'dueTime' | 'recurrence'>;

export function validateTaskInput(input: TaskInput): TaskInput {
  const title = input.title.trim();
  if (!title) throw new Error('Escreva um título.');
  if (title.length > 200) throw new Error('O título pode ter até 200 caracteres.');
  if (!TASK_KINDS.includes(input.kind)) throw new Error('Tipo inválido.');
  if (!PRIORITIES.includes(input.priority)) throw new Error('Prioridade inválida.');
  if (input.dueDate !== null && !isISODate(input.dueDate)) throw new Error('Data inválida.');
  if (input.dueTime !== null && !isTime(input.dueTime)) throw new Error('Horário inválido.');
  if (input.dueTime && !input.dueDate) throw new Error('Para marcar um horário, escolha também a data.');
  if (input.recurrence && !input.dueDate) throw new Error('Para repetir, escolha a data da primeira vez.');
  const recurrence = input.recurrence ? validateRecurrence(input.recurrence) : null;
  if (recurrence?.endsOn && input.dueDate && recurrence.endsOn < input.dueDate) {
    throw new Error('A repetição não pode terminar antes da primeira data.');
  }
  return { ...input, title, description: input.description.trim(), recurrence };
}

export const isDone = (task: Pick<Task, 'status'>) => task.status === 'completed' || task.status === 'cancelled';

/** Não concluída e com data anterior a hoje, ou de hoje com horário já passado. */
export function isOverdue(task: Pick<Task, 'status' | 'dueDate' | 'dueTime'>, today: string, nowTime: string): boolean {
  if (isDone(task) || !task.dueDate) return false;
  if (task.dueDate < today) return true;
  return task.dueDate === today && task.dueTime !== null && task.dueTime < nowTime;
}

/** Ordem do dia: sem horário primeiro ("dia todo"), depois por horário; concluídas ao fim. */
export function compareByAgenda(a: Task, b: Task): number {
  if (isDone(a) !== isDone(b)) return isDone(a) ? 1 : -1;
  const da = a.dueDate ?? '9999-99-99';
  const db = b.dueDate ?? '9999-99-99';
  if (da !== db) return da < db ? -1 : 1;
  const ta = a.dueTime ?? '';
  const tb = b.dueTime ?? '';
  if (ta !== tb) return ta < tb ? -1 : 1;
  return PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority);
}
