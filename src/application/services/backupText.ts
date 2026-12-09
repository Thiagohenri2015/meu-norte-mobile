/**
 * Arquivo de backup: um TXT organizado para leitura e, no final, um bloco de dados que permite
 * restaurar tudo. O mesmo arquivo serve para ler e para importar.
 */
import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, BACKUP_TABLES, BackupPayload, BackupRow, BackupTable } from '../../domain/entities/Backup';
import { describeRecurrence, Frequency } from '../../domain/entities/Recurrence';
import { GOAL_STATUS_LABELS, GoalStatus, PRAYER_STATUS_LABELS, PrayerStatus, readingReference } from '../../domain/entities/Spiritual';
import { KIND_LABELS, Priority, PRIORITY_LABELS, TaskKind } from '../../domain/entities/Task';
import { formatDate, formatDateTime } from '../../shared/utils/dates';

export const DATA_BEGIN = '-----BEGIN MEU-NORTE BACKUP-----';
export const DATA_END = '-----END MEU-NORTE BACKUP-----';

export const TABLE_LABELS: Record<BackupTable, string> = {
  categories: 'categorias', recurrence_rules: 'regras de repetição', tasks: 'tarefas e compromissos', notes: 'anotações',
  prayer_requests: 'pedidos de oração', prayer_events: 'registros de oração', bible_readings: 'leituras bíblicas',
  spiritual_goals: 'objetivos espirituais', journal_entries: 'entradas do diário', reminders: 'lembretes',
  app_settings: 'preferências', activity_log: 'histórico',
};

/** Tabelas que valem a pena mostrar no resumo. */
export const SUMMARY_TABLES: BackupTable[] = ['tasks', 'notes', 'prayer_requests', 'bible_readings', 'spiritual_goals', 'journal_entries'];

export function summarizeCounts(counts: BackupPayload['counts']): string {
  return SUMMARY_TABLES.map((t) => `${counts[t] ?? 0} ${TABLE_LABELS[t]}`).join(', ');
}

const s = (v: unknown) => (typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v));
const indent = (text: string, prefix = '    ') => text.split('\n').map((l) => (l ? prefix + l : l)).join('\n');
const section = (title: string) => `\n${'='.repeat(60)}\n${title}\n${'='.repeat(60)}\n`;

function tasksText(rows: BackupRow[], rules: BackupRow[]): string {
  if (!rows.length) return 'Nenhuma.\n';
  const ruleById = new Map(rules.map((r) => [r.id, r]));
  const sorted = [...rows].sort((a, b) => s(a.due_date || '9999').localeCompare(s(b.due_date || '9999')) || s(a.due_time).localeCompare(s(b.due_time)));
  const line = (t: BackupRow) => {
    const done = t.status === 'completed';
    const when = t.due_date ? `${formatDate(s(t.due_date))}${t.due_time ? ` ${s(t.due_time)}` : ''}` : 'sem data';
    const extras: string[] = [];
    if (t.priority === 'high' || t.priority === 'urgent') extras.push(`prioridade ${PRIORITY_LABELS[t.priority as Priority].toLowerCase()}`);
    const rule = t.recurrence_id ? ruleById.get(t.recurrence_id) : undefined;
    if (rule) {
      extras.push(describeRecurrence({ frequency: rule.frequency as Frequency, interval: Number(rule.interval) || 1, dayOfMonth: null, endsOn: null }).toLowerCase());
    }
    if (t.status === 'cancelled') extras.push('cancelada');
    const head = `[${done ? 'x' : ' '}] ${when} · ${KIND_LABELS[t.kind as TaskKind] ?? 'Tarefa'} · ${s(t.title)}${extras.length ? ` (${extras.join(', ')})` : ''}`;
    return t.description ? `${head}\n${indent(s(t.description))}` : head;
  };
  const open = sorted.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const closed = sorted.filter((t) => !open.includes(t));
  return [
    `Abertas (${open.length})`, ...open.map(line), '',
    `Concluídas ou canceladas (${closed.length})`, ...closed.map(line), '',
  ].join('\n');
}

function notesText(rows: BackupRow[]): string {
  if (!rows.length) return 'Nenhuma.\n';
  return [...rows]
    .sort((a, b) => s(b.updated_at).localeCompare(s(a.updated_at)))
    .map((n) => `--- ${s(n.title) || '(sem título)'} · atualizada em ${formatDateTime(s(n.updated_at))}\n${s(n.content)}\n`)
    .join('\n');
}

function prayersText(rows: BackupRow[], events: BackupRow[]): string {
  if (!rows.length) return 'Nenhum.\n';
  return rows.map((p) => {
    const prayed = events.filter((e) => e.prayer_id === p.id && e.kind === 'prayed');
    const last = prayed.map((e) => s(e.created_at)).sort().pop();
    const info = [PRAYER_STATUS_LABELS[p.status as PrayerStatus] ?? s(p.status)];
    if (p.answered_at) info.push(`respondida em ${formatDate(s(p.answered_at))}`);
    if (prayed.length) info.push(`orou ${prayed.length} vez(es), a última em ${formatDateTime(last!)}`);
    info.push(`desde ${formatDateTime(s(p.created_at))}`);
    const head = `• ${s(p.title)} (${info.join('; ')})`;
    return p.description ? `${head}\n${indent(s(p.description))}` : head;
  }).join('\n') + '\n';
}

function readingsText(rows: BackupRow[]): string {
  if (!rows.length) return 'Nenhuma.\n';
  return rows.map((r) => {
    const ref = readingReference({
      book: s(r.book), chapter: Number(r.chapter), verses: s(r.verses),
      chapterEnd: r.chapter_end == null ? null : Number(r.chapter_end), wholeBook: r.whole_book === 1,
    });
    const info: string[] = [];
    if (r.scheduled_date) info.push(`marcada para ${formatDate(s(r.scheduled_date))}`);
    if (r.read_at) info.push(`lida em ${formatDateTime(s(r.read_at))}`);
    const head = `[${r.read_at ? 'x' : ' '}] ${ref}${info.length ? ` (${info.join('; ')})` : ''}`;
    return r.reflection ? `${head}\n${indent(s(r.reflection))}` : head;
  }).join('\n') + '\n';
}

function goalsText(rows: BackupRow[]): string {
  if (!rows.length) return 'Nenhum.\n';
  return rows.map((g) => {
    const info = [GOAL_STATUS_LABELS[g.status as GoalStatus] ?? s(g.status)];
    if (g.target_date) info.push(`meta: ${formatDate(s(g.target_date))}`);
    const head = `• ${s(g.title)} (${info.join('; ')})`;
    return g.description ? `${head}\n${indent(s(g.description))}` : head;
  }).join('\n') + '\n';
}

function journalText(rows: BackupRow[]): string {
  if (!rows.length) return 'Nenhuma.\n';
  return [...rows]
    .sort((a, b) => s(b.entry_date).localeCompare(s(a.entry_date)))
    .map((j) => `--- ${formatDate(s(j.entry_date))}${j.title ? ` · ${s(j.title)}` : ''}\n${s(j.content)}\n`)
    .join('\n');
}

export function formatBackupText(payload: BackupPayload): string {
  const d = payload.data;
  const rows = (t: BackupTable) => d[t] ?? [];
  return [
    'MEU NORTE · BACKUP',
    `Gerado em: ${formatDateTime(payload.createdAt)}`,
    `Versão do app: ${payload.appVersion} · banco de dados versão ${payload.schemaVersion}`,
    `Conteúdo: ${summarizeCounts(payload.counts)}.`,
    '',
    'Para restaurar: abra o Meu Norte > Configurações > Backup e restauração > Importar backup,',
    'e escolha este arquivo. Não edite o bloco de dados no final, senão a importação é recusada.',
    section('TAREFAS E COMPROMISSOS'), tasksText(rows('tasks'), rows('recurrence_rules')),
    section('ANOTAÇÕES'), notesText(rows('notes')),
    section('PEDIDOS DE ORAÇÃO'), prayersText(rows('prayer_requests'), rows('prayer_events')),
    section('LEITURAS BÍBLICAS'), readingsText(rows('bible_readings')),
    section('OBJETIVOS ESPIRITUAIS'), goalsText(rows('spiritual_goals')),
    section('DIÁRIO'), journalText(rows('journal_entries')),
    section('DADOS PARA RESTAURAÇÃO (não edite)'),
    DATA_BEGIN,
    JSON.stringify(payload, null, 1),
    DATA_END,
    '',
  ].join('\n');
}

/** Lê o bloco de dados de um TXT do Meu Norte (ou um JSON puro) e confere a estrutura. */
export function parseBackupText(text: string): BackupPayload {
  const clean = text.replace(/^﻿/, '');
  const begin = clean.indexOf(DATA_BEGIN);
  const end = clean.indexOf(DATA_END, begin + 1);
  let json: string;
  if (begin >= 0 && end > begin) json = clean.slice(begin + DATA_BEGIN.length, end);
  else if (clean.trim().startsWith('{')) json = clean;
  else throw new Error('Este arquivo não é um backup do Meu Norte (o bloco de dados não foi encontrado).');

  let payload: BackupPayload;
  try {
    payload = JSON.parse(json);
  } catch {
    throw new Error('O bloco de dados do backup está danificado.');
  }
  if (!payload || payload.app !== BACKUP_APP_ID || typeof payload.data !== 'object' || payload.data === null) {
    throw new Error('Este arquivo não é um backup do Meu Norte.');
  }
  if (typeof payload.formatVersion !== 'number' || payload.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new Error('Este backup foi feito por uma versão mais nova do app. Atualize o Meu Norte e tente de novo.');
  }
  for (const [table, rows] of Object.entries(payload.data)) {
    if (!(BACKUP_TABLES as readonly string[]).includes(table)) throw new Error(`Tabela desconhecida no backup: ${table}.`);
    if (!Array.isArray(rows)) throw new Error(`Dados inválidos em ${table}.`);
  }
  return payload;
}
