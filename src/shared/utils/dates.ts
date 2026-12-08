/**
 * Datas locais como texto: `AAAA-MM-DD` e `HH:MM`. Assim "amanhã" não muda com o fuso.
 * Nada aqui depende do Intl do aparelho.
 */
export const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(moment: Date): string {
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
}

export function toTime(moment: Date): string {
  return `${pad(moment.getHours())}:${pad(moment.getMinutes())}`;
}

/** Meio-dia evita surpresas com horário de verão. */
export function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y!, m! - 1, d!, 12);
}

export function isISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toISODate(parseISODate(value)) === value;
}

export function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(date: string, days: number): string {
  const d = parseISODate(date);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Soma meses; o dia `anchorDay` (padrão: o da data) cai no último dia em meses menores. */
export function addMonths(date: string, months: number, anchorDay?: number): string {
  const d = parseISODate(date);
  const total = d.getFullYear() * 12 + d.getMonth() + months;
  const year = Math.floor(total / 12);
  const month = total % 12;
  const day = Math.min(anchorDay ?? d.getDate(), daysInMonth(year, month));
  return toISODate(new Date(year, month, day, 12));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);
}

/** Semana começando no domingo, como nos calendários brasileiros. */
export function startOfWeek(date: string): string {
  return addDays(date, -parseISODate(date).getDay());
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

/** As 6 semanas (42 dias) que aparecem na grade do mês. */
export function monthGrid(date: string): string[] {
  const first = startOfWeek(startOfMonth(date));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

export function weekDays(date: string): string[] {
  const first = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** Ex.: "Terça-feira, 8 de dezembro". */
export function longDate(moment: Date): string {
  return `${WEEKDAYS[moment.getDay()]}, ${moment.getDate()} de ${MONTHS[moment.getMonth()]}`;
}

export function monthTitle(date: string): string {
  const d = parseISODate(date);
  const name = MONTHS[d.getMonth()]!;
  return `${name[0]!.toUpperCase()}${name.slice(1)} ${d.getFullYear()}`;
}

/** "08/12/2026". */
export function formatDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

/** "Hoje", "Amanhã", "Ontem" ou "Ter, 9 dez" (com o ano se for outro). */
export function relativeDay(date: string, today: string): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Amanhã';
  if (diff === -1) return 'Ontem';
  const d = parseISODate(date);
  const year = date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${d.getFullYear()}`;
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${year}`;
}

/** "08/12/2026 14:30" a partir de um instante ISO (UTC), no horário do aparelho. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${formatDate(toISODate(d))} ${toTime(d)}`;
}
