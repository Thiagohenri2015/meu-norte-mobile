import { Frequency } from '../../../domain/entities/Recurrence';
import { Priority, Task, TaskKind, TaskStatus } from '../../../domain/entities/Task';
import { ITaskRepository, TaskQuery } from '../../../domain/interfaces/repositories';
import { SqlDatabase, SqlValue } from '../SqlDatabase';

interface Row {
  id: string; kind: TaskKind; title: string; description: string; priority: Priority; status: TaskStatus;
  due_date: string | null; due_time: string | null; series_id: string | null; completed_at: string | null;
  created_at: string; updated_at: string;
  frequency: Frequency | null; interval: number | null; day_of_month: number | null; ends_on: string | null;
}

const SELECT = `SELECT t.*, r.frequency, r.interval, r.day_of_month, r.ends_on
  FROM tasks t LEFT JOIN recurrence_rules r ON r.id = t.recurrence_id`;

/** Cada tarefa recorrente tem a própria regra, com id derivado do id da tarefa. */
const ruleId = (taskId: string) => `${taskId}-r`;

function toTask(r: Row): Task {
  return {
    id: r.id, kind: r.kind, title: r.title, description: r.description, priority: r.priority, status: r.status,
    dueDate: r.due_date, dueTime: r.due_time, seriesId: r.series_id, completedAt: r.completed_at,
    createdAt: r.created_at, updatedAt: r.updated_at,
    recurrence: r.frequency
      ? { frequency: r.frequency, interval: r.interval ?? 1, dayOfMonth: r.day_of_month, endsOn: r.ends_on }
      : null,
  };
}

export class TaskRepository implements ITaskRepository {
  constructor(private readonly db: SqlDatabase) {}

  async find(q: TaskQuery): Promise<Task[]> {
    const where: string[] = [];
    const params: SqlValue[] = [];
    const open = "t.status IN ('pending','in_progress')";
    if (q.recurringUntil) {
      // Ocorrências reais no intervalo OU séries abertas que podem projetar repetições nele.
      where.push(`((t.due_date BETWEEN ? AND ?) OR (${open} AND t.recurrence_id IS NOT NULL AND t.due_date <= ?))`);
      params.push(q.from ?? '0000-00-00', q.to ?? '9999-12-31', q.recurringUntil);
    } else {
      if (q.from) { where.push('t.due_date >= ?'); params.push(q.from); }
      if (q.to) { where.push('t.due_date <= ?'); params.push(q.to); }
    }
    if (q.open) where.push(open);
    if (q.completed) where.push("t.status = 'completed'");
    if (q.noDate) where.push('t.due_date IS NULL');
    const order = q.completed
      ? 't.completed_at DESC'
      : "t.due_date IS NULL, t.due_date, t.due_time IS NOT NULL, t.due_time, t.created_at";
    const sql = `${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${order} LIMIT ?`;
    const rows = await this.db.all<Row>(sql, [...params, q.limit ?? 1000]);
    return rows.map(toTask);
  }

  async get(id: string): Promise<Task | null> {
    const [row] = await this.db.all<Row>(`${SELECT} WHERE t.id = ?`, [id]);
    return row ? toTask(row) : null;
  }

  async findInSeries(seriesId: string, dueDate: string): Promise<Task | null> {
    const [row] = await this.db.all<Row>(`${SELECT} WHERE t.series_id = ? AND t.due_date = ? LIMIT 1`, [seriesId, dueDate]);
    return row ? toTask(row) : null;
  }

  async save(task: Task): Promise<void> {
    await this.db.transaction(async (tx) => {
      const rule = task.recurrence;
      if (rule) {
        await tx.run(
          `INSERT INTO recurrence_rules (id, frequency, interval, day_of_month, ends_on) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET frequency = excluded.frequency, interval = excluded.interval,
             day_of_month = excluded.day_of_month, ends_on = excluded.ends_on`,
          [ruleId(task.id), rule.frequency, rule.interval, rule.dayOfMonth, rule.endsOn]);
      }
      await tx.run(
        `INSERT INTO tasks (id, kind, title, description, priority, status, due_date, due_time, recurrence_id, series_id,
           completed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET kind = excluded.kind, title = excluded.title, description = excluded.description,
           priority = excluded.priority, status = excluded.status, due_date = excluded.due_date, due_time = excluded.due_time,
           recurrence_id = excluded.recurrence_id, series_id = excluded.series_id, completed_at = excluded.completed_at,
           updated_at = excluded.updated_at`,
        [task.id, task.kind, task.title, task.description, task.priority, task.status, task.dueDate, task.dueTime,
          rule ? ruleId(task.id) : null, task.seriesId, task.completedAt, task.createdAt, task.updatedAt]);
      if (!rule) await tx.run('DELETE FROM recurrence_rules WHERE id = ?', [ruleId(task.id)]);
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.run('DELETE FROM tasks WHERE id = ?', [id]);
      await tx.run('DELETE FROM recurrence_rules WHERE id = ?', [ruleId(id)]);
    });
  }
}
