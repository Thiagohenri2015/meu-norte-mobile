/** Tabelas do backup, na ordem em que podem ser gravadas sem quebrar as referências. */
export const BACKUP_TABLES = [
  'categories', 'recurrence_rules', 'tasks', 'notes', 'prayer_requests', 'prayer_events',
  'bible_readings', 'spiritual_goals', 'journal_entries', 'reminders', 'app_settings', 'activity_log',
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export type BackupRow = Record<string, string | number | null>;
export type BackupData = Partial<Record<BackupTable, BackupRow[]>>;

export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_APP_ID = 'meu-norte';

export interface BackupPayload {
  app: typeof BACKUP_APP_ID;
  formatVersion: number;
  schemaVersion: number;
  appVersion: string;
  createdAt: string;
  counts: Partial<Record<BackupTable, number>>;
  /** SHA-256 de `JSON.stringify(data)`: acusa arquivo corrompido ou editado. */
  checksum: string;
  data: BackupData;
}

export type ImportMode = 'replace' | 'merge';

/** Configurações que ficam só neste aparelho e não entram no backup. */
export const DEVICE_ONLY_SETTING_PREFIX = 'device.';

export const BACKUP_INTERVALS = [0, 1, 3, 7, 15, 30] as const;
export const INTERVAL_LABELS: Record<number, string> = { 0: 'Desligado', 1: 'Todo dia', 3: 'A cada 3 dias', 7: 'Toda semana', 15: 'A cada 15 dias', 30: 'Todo mês' };

export interface BackupSettings {
  /** Endereço do Google Apps Script que envia o e-mail. Vazio = não configurado. */
  scriptUrl: string;
  /** Senha combinada com o script. */
  token: string;
  /** 0 = envio automático desligado. */
  intervalDays: number;
  lastSentAt: string | null;
  lastAttemptAt: string | null;
  lastError: string | null;
  lastExportAt: string | null;
}

export const DEFAULT_BACKUP_SETTINGS: Readonly<BackupSettings> = {
  scriptUrl: '', token: '', intervalDays: 0, lastSentAt: null, lastAttemptAt: null, lastError: null, lastExportAt: null,
};

export function validateBackupSettings(settings: BackupSettings): BackupSettings {
  const scriptUrl = settings.scriptUrl.trim();
  if (scriptUrl && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(scriptUrl)) {
    throw new Error('O endereço deve ser o do Apps Script e terminar em /exec.');
  }
  if (!(BACKUP_INTERVALS as readonly number[]).includes(settings.intervalDays)) throw new Error('Intervalo inválido.');
  return { ...settings, scriptUrl, token: settings.token.trim() };
}

export const isEmailConfigured = (s: BackupSettings) => Boolean(s.scriptUrl && s.token);

const HOUR = 3_600_000;

/**
 * O envio automático está vencido? Uma folga de 2 horas evita que o horário "escorregue" a cada
 * envio; depois de uma falha, espera 1 hora antes de tentar de novo.
 */
export function isBackupDue(s: BackupSettings, now: Date): boolean {
  if (!s.intervalDays || !isEmailConfigured(s)) return false;
  if (s.lastAttemptAt && s.lastError && now.getTime() - Date.parse(s.lastAttemptAt) < HOUR) return false;
  if (!s.lastSentAt) return true;
  return now.getTime() - Date.parse(s.lastSentAt) >= s.intervalDays * 24 * HOUR - 2 * HOUR;
}
