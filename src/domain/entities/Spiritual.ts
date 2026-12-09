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
  /** Capítulo inicial (no livro inteiro, sempre 1). */
  chapter: number;
  /** Capítulo final de um intervalo; null quando é um capítulo só. */
  chapterEnd: number | null;
  /** Leitura do livro inteiro: capítulos e versículos são ignorados. */
  wholeBook: boolean;
  /** Versículos, só para um capítulo único (ex.: "1-6"). */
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

/** Maior número de capítulos de um livro da Bíblia (Salmos). */
export const MAX_CHAPTER = 150;

export function validateReading(input: ReadingInput): ReadingInput {
  const book = required(input.book, 'Escreva o livro.');
  const common = { scheduledDate: optionalDate(input.scheduledDate), reflection: input.reflection.trim() };
  if (input.wholeBook) {
    return { ...input, ...common, book, chapter: 1, chapterEnd: null, wholeBook: true, verses: '' };
  }
  const chapter = Math.trunc(input.chapter);
  if (!(chapter >= 1 && chapter <= MAX_CHAPTER)) throw new Error('Capítulo inválido.');
  let chapterEnd = input.chapterEnd === null ? null : Math.trunc(input.chapterEnd);
  if (chapterEnd === chapter) chapterEnd = null;
  if (chapterEnd !== null) {
    if (chapterEnd < 1) throw new Error('Escreva até qual capítulo.');
    if (!(chapterEnd <= MAX_CHAPTER)) throw new Error('Capítulo final inválido.');
    if (chapterEnd < chapter) throw new Error('O capítulo final precisa vir depois do inicial.');
  }
  return {
    ...input,
    ...common,
    book,
    chapter,
    chapterEnd,
    wholeBook: false,
    // Versículos só fazem sentido em um capítulo único.
    verses: chapterEnd === null ? input.verses.trim() : '',
  };
}

/** Referência legível: "Salmos 23:1-6", "Gênesis 1–3" ou "Rute (livro inteiro)". */
export function readingReference(r: Pick<BibleReading, 'book' | 'chapter' | 'chapterEnd' | 'wholeBook' | 'verses'>): string {
  if (r.wholeBook) return `${r.book} (livro inteiro)`;
  if (r.chapterEnd !== null && r.chapterEnd !== r.chapter) return `${r.book} ${r.chapter}–${r.chapterEnd}`;
  return `${r.book} ${r.chapter}${r.verses ? `:${r.verses}` : ''}`;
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
