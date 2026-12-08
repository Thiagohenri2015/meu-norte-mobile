import { addDays, addMonths, daysInMonth, parseISODate, toISODate } from '../../shared/utils/dates';

export type CaptureKind = 'note' | 'task' | 'appointment' | 'prayer';

export interface CaptureAnalysis {
  /** Texto sem as expressões de data e hora reconhecidas. */
  title: string;
  date: string | null;
  time: string | null;
  /** Tipo sugerido pelo conteúdo (null = nada a sugerir; fica como anotação). */
  suggestion: CaptureKind | null;
}

const WEEKDAYS: Record<string, number> = {
  domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6,
};

const PRAYER = /\b(orar|ora[çc][ãa]o|ora[çc][õo]es|rezar|interceder|intercess[ãa]o)\b/i;
const APPOINTMENT = /\b(reuni[ãa]o|consulta|encontro|culto|anivers[áa]rio|dentista|m[ée]dico|entrevista|aula|almo[çc]o com|jantar com|visita|ensaio|c[ée]lula|evento)\b/i;
const TASK = /^(comprar|pagar|ligar|enviar|mandar|fazer|marcar|agendar|levar|buscar|resolver|lembrar|terminar|estudar|limpar|organizar|responder|revisar|renovar|cancelar|devolver|entregar|preparar|separar|ver|checar|conferir)\b/i;

/** Remove acentos só para comparar palavras, mantendo o mesmo comprimento do texto original. */
function plain(text: string): string {
  return text.split('').map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().charAt(0) || ' ').join('');
}

interface Match { start: number; end: number }

function findTime(text: string): { time: string; match: Match } | null {
  // "14h", "14h30", "14:30", "às 9h", "as 9:15", "às 9"
  const patterns = [
    // Sem \b: em JavaScript ele não reconhece letras acentuadas como "à".
    /(?:(?<![A-Za-zÀ-ÿ\d])[àa]s\s+)?(?<![A-Za-zÀ-ÿ\d])(\d{1,2})(?::(\d{2})|h(\d{2})?)(?![A-Za-zÀ-ÿ\d/])/i,
    /(?<![A-Za-zÀ-ÿ\d])[àa]s\s+(\d{1,2})(?![A-Za-zÀ-ÿ\d:/])/i,
  ];
  for (const pattern of patterns) {
    const m = pattern.exec(text);
    if (!m) continue;
    const hour = Number(m[1]);
    const minute = Number(m[2] ?? m[3] ?? 0);
    if (hour > 23 || minute > 59) continue;
    return {
      time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      match: { start: m.index, end: m.index + m[0].length },
    };
  }
  return null;
}

function findDate(text: string, today: string): { date: string; match: Match } | null {
  const lower = plain(text);
  const simple: [RegExp, (m: RegExpExecArray) => string | null][] = [
    [/\b(?:para\s+|pra\s+)?depois de amanha\b/, () => addDays(today, 2)],
    [/\b(?:para\s+|pra\s+)?amanha\b/, () => addDays(today, 1)],
    [/\b(?:para\s+|pra\s+)?hoje\b/, () => today],
    [
      /\b(?:(?:na|no|nesta|neste|esta|este)\s+)?(proxim[oa]\s+)?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b/,
      (m) => {
        const target = WEEKDAYS[m[2]!]!;
        let diff = (target - parseISODate(today).getDay() + 7) % 7;
        if (m[1] && diff === 0) diff = 7;
        return addDays(today, diff);
      },
    ],
    [
      /\b(?:no\s+)?dia\s+(\d{1,2})\b(?!\s*\/)/,
      (m) => {
        const day = Number(m[1]);
        if (day < 1 || day > 31) return null;
        const base = Number(today.slice(8, 10)) <= day ? today : addMonths(today, 1);
        const year = Number(base.slice(0, 4));
        const month = Number(base.slice(5, 7));
        if (day > daysInMonth(year, month - 1)) return null;
        return `${base.slice(0, 7)}-${String(day).padStart(2, '0')}`;
      },
    ],
    [
      /\b(?:(?:no\s+)?dia\s+|em\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/,
      (m) => {
        const day = Number(m[1]);
        const month = Number(m[2]);
        if (month < 1 || month > 12 || day < 1) return null;
        let year = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : Number(today.slice(0, 4));
        if (day > daysInMonth(year, month - 1)) return null;
        let date = toISODate(new Date(year, month - 1, day, 12));
        if (!m[3] && date < today) {
          year += 1;
          date = toISODate(new Date(year, month - 1, day, 12));
        }
        return date;
      },
    ],
  ];
  for (const [pattern, resolve] of simple) {
    // O texto sem acento tem o mesmo comprimento do original, então os índices valem para os dois.
    const m = pattern.exec(lower);
    if (!m) continue;
    const date = resolve(m);
    if (date) return { date, match: { start: m.index, end: m.index + m[0].length } };
  }
  return null;
}

function cut(text: string, matches: Match[]): string {
  let result = text;
  for (const m of [...matches].sort((a, b) => b.start - a.start)) {
    result = `${result.slice(0, m.start)} ${result.slice(m.end)}`;
  }
  return result
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, '')
    .replace(/\s+(e|de|da|do|para|pra|em|na|no)$/i, '')
    .trim();
}

/**
 * Lê o texto da captura rápida: sugere o tipo e encontra data e hora escritas
 * de forma natural ("amanhã", "sexta", "dia 15", "15/12", "às 14h", "9h30").
 */
export function analyzeCapture(text: string, today: string): CaptureAnalysis {
  const source = text.trim();
  if (!source) return { title: '', date: null, time: null, suggestion: null };
  const firstLine = source.split('\n')[0]!;
  const time = findTime(firstLine);
  const withoutTime = time ? `${firstLine.slice(0, time.match.start)}${' '.repeat(time.match.end - time.match.start)}${firstLine.slice(time.match.end)}` : firstLine;
  const date = findDate(withoutTime, today);
  const matches = [time?.match, date?.match].filter((m): m is Match => Boolean(m));
  const title = cut(firstLine, matches) || firstLine;

  let suggestion: CaptureKind | null = null;
  if (PRAYER.test(source)) suggestion = 'prayer';
  else if (time || APPOINTMENT.test(firstLine)) suggestion = 'appointment';
  else if (date || TASK.test(firstLine)) suggestion = 'task';

  return { title, date: date?.date ?? null, time: time?.time ?? null, suggestion };
}
