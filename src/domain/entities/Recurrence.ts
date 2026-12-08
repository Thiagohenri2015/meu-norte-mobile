import { addDays, addMonths, isISODate } from '../../shared/utils/dates';

export const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export interface Recurrence {
  frequency: Frequency;
  /** A cada quantos dias/semanas/meses/anos. */
  interval: number;
  /** Dia do mês de referência (mensal/anual): "dia 31" cai no último dia em meses menores. */
  dayOfMonth: number | null;
  endsOn: string | null;
}

export function validateRecurrence(rule: Recurrence): Recurrence {
  if (!FREQUENCIES.includes(rule.frequency)) throw new Error('Repetição inválida.');
  const interval = Math.trunc(rule.interval);
  if (!(interval >= 1 && interval <= 365)) throw new Error('O intervalo da repetição deve ficar entre 1 e 365.');
  if (rule.endsOn !== null && !isISODate(rule.endsOn)) throw new Error('Data final da repetição inválida.');
  const day = rule.dayOfMonth;
  if (day !== null && !(day >= 1 && day <= 31)) throw new Error('Dia do mês inválido.');
  return { ...rule, interval };
}

/** Próxima data depois de `date`, ou `null` se passar da data final. */
export function nextOccurrence(date: string, rule: Recurrence): string | null {
  const anchor = rule.dayOfMonth ?? Number(date.slice(8, 10));
  let next: string;
  switch (rule.frequency) {
    case 'daily': next = addDays(date, rule.interval); break;
    case 'weekly': next = addDays(date, 7 * rule.interval); break;
    case 'monthly': next = addMonths(date, rule.interval, anchor); break;
    case 'yearly': next = addMonths(date, 12 * rule.interval, anchor); break;
  }
  return rule.endsOn && next > rule.endsOn ? null : next;
}

/** Ocorrências a partir de `start` (inclusive) que caem entre `from` e `to`. */
export function occurrencesBetween(start: string, rule: Recurrence, from: string, to: string, limit = 400): string[] {
  const result: string[] = [];
  let current: string | null = start;
  for (let i = 0; current && current <= to && i < limit * 4; i++) {
    if (current >= from) {
      result.push(current);
      if (result.length >= limit) break;
    }
    current = nextOccurrence(current, rule);
  }
  return result;
}

const UNITS: Record<Frequency, [string, string]> = {
  daily: ['Todo dia', 'dias'],
  weekly: ['Toda semana', 'semanas'],
  monthly: ['Todo mês', 'meses'],
  yearly: ['Todo ano', 'anos'],
};

export function describeRecurrence(rule: Recurrence): string {
  const [single, plural] = UNITS[rule.frequency];
  return rule.interval === 1 ? single : `A cada ${rule.interval} ${plural}`;
}
