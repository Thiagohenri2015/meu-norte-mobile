import { BACKUP_TABLES, BackupData, BackupRow, BackupSettings, BackupTable, DEFAULT_BACKUP_SETTINGS, DEVICE_ONLY_SETTING_PREFIX, ImportMode } from '../../../domain/entities/Backup';
import { IBackupRepository, IBackupSettingsRepository } from '../../../domain/interfaces/repositories';
import { SqlDatabase, SqlExecutor, SqlValue } from '../SqlDatabase';

const DEVICE_LIKE = `${DEVICE_ONLY_SETTING_PREFIX}%`;

interface ColumnInfo { name: string; pk: number }

/** Exporta e restaura as tabelas de forma genérica, só pelas colunas que existem no banco atual. */
export class BackupRepository implements IBackupRepository {
  constructor(private readonly db: SqlDatabase) {}

  async dump(): Promise<BackupData> {
    const data: BackupData = {};
    for (const table of BACKUP_TABLES) {
      const where = table === 'app_settings' ? 'WHERE key NOT LIKE ?' : '';
      data[table] = await this.db.all<BackupRow>(`SELECT * FROM ${table} ${where} ORDER BY rowid`, where ? [DEVICE_LIKE] : []);
    }
    return data;
  }

  async restore(data: BackupData, mode: ImportMode): Promise<void> {
    await this.db.transaction(async (tx) => {
      if (mode === 'replace') {
        for (const table of [...BACKUP_TABLES].reverse()) {
          if (table === 'app_settings') await tx.run('DELETE FROM app_settings WHERE key NOT LIKE ?', [DEVICE_LIKE]);
          else await tx.run(`DELETE FROM ${table}`);
        }
      }
      for (const table of BACKUP_TABLES) {
        const rows = data[table];
        if (rows?.length) await insertRows(tx, table, rows, mode);
      }
      // Confere as referências depois de tudo gravado.
      const broken = await tx.all('PRAGMA foreign_key_check');
      if (broken.length) throw new Error('O arquivo tem registros que apontam para itens inexistentes.');
    });
  }
}

async function insertRows(tx: SqlExecutor, table: BackupTable, rows: BackupRow[], mode: ImportMode) {
  const info = await tx.all<ColumnInfo>(`PRAGMA table_info(${table})`);
  const known = new Set(info.map((c) => c.name));
  const pk = info.find((c) => c.pk === 1)?.name ?? 'id';
  const hasUpdatedAt = known.has('updated_at');

  for (const row of rows) {
    if (!row || typeof row !== 'object') throw new Error(`Registro inválido em ${table}.`);
    if (table === 'app_settings' && String(row.key).startsWith(DEVICE_ONLY_SETTING_PREFIX)) continue;
    // Colunas que não existem mais (ou ainda não existem) neste banco são ignoradas.
    const columns = Object.keys(row).filter((c) => known.has(c));
    if (!columns.includes(pk)) throw new Error(`Registro sem identificação em ${table}.`);
    const values = columns.map((c) => {
      const v = row[c];
      if (v !== null && typeof v !== 'string' && typeof v !== 'number') throw new Error(`Valor inválido em ${table}.${c}.`);
      return v as SqlValue;
    });

    let conflict = 'ON CONFLICT DO NOTHING';
    if (mode === 'merge' && hasUpdatedAt) {
      const sets = columns.filter((c) => c !== pk && c !== 'created_at').map((c) => `${c} = excluded.${c}`);
      // Vence o registro editado por último.
      if (sets.length) conflict = `ON CONFLICT (${pk}) DO UPDATE SET ${sets.join(', ')} WHERE excluded.updated_at > ${table}.updated_at`;
    }
    await tx.run(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) ${conflict}`, values);
  }
}

const SETTINGS_KEY = `${DEVICE_ONLY_SETTING_PREFIX}backup`;

/** Configuração do backup por e-mail: fica só no aparelho (não vai dentro do próprio backup). */
export class BackupSettingsRepository implements IBackupSettingsRepository {
  constructor(private readonly db: SqlDatabase, private readonly now: () => Date = () => new Date()) {}

  async load(): Promise<BackupSettings> {
    const [row] = await this.db.all<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [SETTINGS_KEY]);
    let stored: Partial<BackupSettings> = {};
    try {
      stored = row ? JSON.parse(row.value) : {};
    } catch {
      stored = {};
    }
    const result = { ...DEFAULT_BACKUP_SETTINGS };
    for (const key of Object.keys(DEFAULT_BACKUP_SETTINGS) as (keyof BackupSettings)[]) {
      const value = stored[key];
      if (value !== undefined && (value === null || typeof value === typeof DEFAULT_BACKUP_SETTINGS[key] || DEFAULT_BACKUP_SETTINGS[key] === null)) {
        (result as Record<string, unknown>)[key] = value;
      }
    }
    return result;
  }

  async save(settings: BackupSettings): Promise<void> {
    await this.db.run(
      `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [SETTINGS_KEY, JSON.stringify(settings), this.now().toISOString()]);
  }
}
