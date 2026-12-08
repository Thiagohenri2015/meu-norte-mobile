import { isISODate } from '../../shared/utils/dates';

export type PrayerStatus = 'active' | 'answered' | 'archived';
export const PRAYER_STATUS_LABELS: Record<PrayerStatus, string> = { active: 'Orando', answered: 'Respondida', archived: 'Arquivada' };

export interface PrayerRequest {
  id: string;
  title: string;
  description: string;
  status: PrayerStatus;
  answeredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrayerSummary extends PrayerRequest {
  prayedCount: number;
  lastPrayedAt: string | null;
}

export interface BibleReading {
  id: string;
  book: string;
  chapter: number;
  verses: string;
  scheduledDate: string | null;
  readAt: string | null;
  reflection: string;
  createdAt: string;
  updatedAt: string;
}

export type GoalStatus = 'active' | 'achieved' | 'archived';
export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = { active: 'Em andamento', achieved: 'Alcançado', archived: 'Arquivado' };

export interface SpiritualGoal {
  id: string;
  title: string;
  description: string;
  status: GoalStatus;
  targetDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  entryDate: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

type Editable<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;
export type PrayerInput = Pick<PrayerRequest, 'title' | 'description' | 'status'>;
export type ReadingInput = Editable<BibleReading>;
export type GoalInput = Editable<SpiritualGoal>;
export type JournalInput = Editable<JournalEntry>;

const required = (value: string, message: string) => {
  const v = value.trim();
  if (!v) throw new Error(message);
  if (v.length > 200) throw new Error('O título pode ter até 200 caracteres.');
  return v;
};
const optionalDate = (value: string | null) => {
  if (value !== null && !isISODate(value)) throw new Error('Data inválida.');
  return value;
};

export function validatePrayer(input: PrayerInput): PrayerInput {
  if (!['active', 'answered', 'archived'].includes(input.status)) throw new Error('Situação inválida.');
  return { ...input, title: required(input.title, 'Escreva pelo que você está orando.'), description: input.description.trim() };
}

export function validateReading(input: ReadingInput): ReadingInput {
  const chapter = Math.trunc(input.chapter);
  if (!(chapter >= 1 && chapter <= 150)) throw new Error('Capítulo inválido.');
  return {
    ...input,
    book: required(input.book, 'Escreva o livro.'),
    chapter,
    verses: input.verses.trim(),
    scheduledDate: optionalDate(input.scheduledDate),
    reflection: input.reflection.trim(),
  };
}

export function validateGoal(input: GoalInput): GoalInput {
  if (!['active', 'achieved', 'archived'].includes(input.status)) throw new Error('Situação inválida.');
  return { ...input, title: required(input.title, 'Escreva o objetivo.'), description: input.description.trim(), targetDate: optionalDate(input.targetDate) };
}

export function validateJournal(input: JournalInput): JournalInput {
  if (!isISODate(input.entryDate)) throw new Error('Data inválida.');
  if (!input.content.trim()) throw new Error('Escreva algo no diário.');
  return { ...input, title: input.title.trim(), content: input.content.replace(/\s+$/, '') };
}
