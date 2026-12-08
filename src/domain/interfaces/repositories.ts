import { BackupData, BackupSettings, ImportMode } from '../entities/Backup';
import { Note } from '../entities/Note';
import { BibleReading, JournalEntry, PrayerRequest, PrayerSummary, SpiritualGoal } from '../entities/Spiritual';
import { Task } from '../entities/Task';

export interface TaskQuery {
  /** Intervalo de datas (inclusive). */
  from?: string;
  to?: string;
  /** Só não concluídas. */
  open?: boolean;
  completed?: boolean;
  noDate?: boolean;
  /** Recorrentes abertas com data até `to`: para projetar as repetições. */
  recurringUntil?: string;
  limit?: number;
}

export interface ITaskRepository {
  find(query: TaskQuery): Promise<Task[]>;
  get(id: string): Promise<Task | null>;
  save(task: Task): Promise<void>;
  delete(id: string): Promise<void>;
  /** Tarefa aberta de uma série em uma data (para não duplicar ocorrências). */
  findInSeries(seriesId: string, dueDate: string): Promise<Task | null>;
}

export interface INoteRepository {
  find(search?: string): Promise<Note[]>;
  get(id: string): Promise<Note | null>;
  save(note: Note): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface ISpiritualRepository {
  prayers(): Promise<PrayerSummary[]>;
  getPrayer(id: string): Promise<PrayerSummary | null>;
  savePrayer(prayer: PrayerRequest): Promise<void>;
  deletePrayer(id: string): Promise<void>;
  addPrayerEvent(event: { id: string; prayerId: string; kind: 'prayed' | 'note' | 'status_change'; content: string; createdAt: string }): Promise<void>;

  readings(): Promise<BibleReading[]>;
  getReading(id: string): Promise<BibleReading | null>;
  saveReading(reading: BibleReading): Promise<void>;
  deleteReading(id: string): Promise<void>;

  goals(): Promise<SpiritualGoal[]>;
  getGoal(id: string): Promise<SpiritualGoal | null>;
  saveGoal(goal: SpiritualGoal): Promise<void>;
  deleteGoal(id: string): Promise<void>;

  journal(): Promise<JournalEntry[]>;
  getJournal(id: string): Promise<JournalEntry | null>;
  saveJournal(entry: JournalEntry): Promise<void>;
  deleteJournal(id: string): Promise<void>;
}

export interface IBackupRepository {
  /** Todas as linhas, menos as configurações que são só do aparelho. */
  dump(): Promise<BackupData>;
  /** Tudo em uma transação: ou entra inteiro, ou nada muda. */
  restore(data: BackupData, mode: ImportMode): Promise<void>;
}

export interface IBackupSettingsRepository {
  load(): Promise<BackupSettings>;
  save(settings: BackupSettings): Promise<void>;
}

export interface EmailMessage {
  subject: string;
  body: string;
  fileName: string;
  content: string;
}

export interface IEmailSender {
  send(settings: BackupSettings, message: EmailMessage): Promise<void>;
}

export interface Clock {
  now(): Date;
}
