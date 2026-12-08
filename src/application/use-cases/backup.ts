import {
  BACKUP_APP_ID, BACKUP_FORMAT_VERSION, BACKUP_TABLES, BackupPayload, BackupSettings, ImportMode, isBackupDue,
  isEmailConfigured, validateBackupSettings,
} from '../../domain/entities/Backup';
import { Clock, IBackupRepository, IBackupSettingsRepository, IEmailSender } from '../../domain/interfaces/repositories';
import { formatDateTime, toISODate, toTime } from '../../shared/utils/dates';
import { formatBackupText, parseBackupText, summarizeCounts } from '../services/backupText';

export interface BackupFile {
  fileName: string;
  text: string;
  payload: BackupPayload;
}

export interface BackupDeps {
  repo: IBackupRepository;
  settings: IBackupSettingsRepository;
  email: IEmailSender;
  clock: Clock;
  sha256(text: string): Promise<string>;
  /** Grava uma cópia no armazenamento do app (antes de substituir os dados). */
  saveLocalCopy(fileName: string, text: string): Promise<void>;
  appVersion: string;
  schemaVersion: number;
}

export class BackupService {
  constructor(private readonly deps: BackupDeps) {}

  loadSettings() {
    return this.deps.settings.load();
  }

  async updateSettings(changes: Partial<BackupSettings>): Promise<BackupSettings> {
    const next = validateBackupSettings({ ...(await this.deps.settings.load()), ...changes });
    await this.deps.settings.save(next);
    return next;
  }

  async createFile(): Promise<BackupFile> {
    const { repo, clock, sha256, appVersion, schemaVersion } = this.deps;
    const data = await repo.dump();
    const now = clock.now();
    const counts = Object.fromEntries(BACKUP_TABLES.map((t) => [t, data[t]?.length ?? 0]));
    const payload: BackupPayload = {
      app: BACKUP_APP_ID, formatVersion: BACKUP_FORMAT_VERSION, schemaVersion, appVersion,
      createdAt: now.toISOString(), counts, checksum: await sha256(JSON.stringify(data)), data,
    };
    const stamp = `${toISODate(now)}-${toTime(now).replace(':', '')}`;
    return { fileName: `meu-norte-backup-${stamp}.txt`, text: formatBackupText(payload), payload };
  }

  async markExported(): Promise<void> {
    await this.updateSettings({ lastExportAt: this.deps.clock.now().toISOString() });
  }

  /** Lê e confere um arquivo, sem gravar nada. */
  async readFile(text: string): Promise<BackupPayload> {
    const payload = parseBackupText(text);
    if (payload.checksum !== (await this.deps.sha256(JSON.stringify(payload.data)))) {
      throw new Error('O backup foi alterado ou está incompleto (a verificação não confere). Use o arquivo original.');
    }
    if (payload.schemaVersion > this.deps.schemaVersion) {
      throw new Error('Este backup foi feito por uma versão mais nova do app. Atualize o Meu Norte e tente de novo.');
    }
    return payload;
  }

  /**
   * Substituir apaga os dados atuais (antes, guarda uma cópia deles no aparelho);
   * mesclar mantém os dois, e em itens repetidos vence o editado por último.
   */
  async importPayload(payload: BackupPayload, mode: ImportMode): Promise<void> {
    if (mode === 'replace') {
      const current = await this.createFile();
      await this.deps.saveLocalCopy(current.fileName.replace('backup-', 'antes-de-importar-'), current.text);
    }
    try {
      await this.deps.repo.restore(payload.data, mode);
    } catch (error) {
      const message = (error as Error).message;
      if (/constraint|FOREIGN KEY|CHECK|NOT NULL|UNIQUE/i.test(message)) {
        throw new Error('O backup tem dados inválidos e nada foi alterado.');
      }
      throw error;
    }
  }

  /** Envia o backup pelo Apps Script configurado e registra o resultado. */
  async sendByEmail(): Promise<void> {
    const settings = await this.deps.settings.load();
    if (!isEmailConfigured(settings)) throw new Error('Configure o envio por e-mail primeiro.');
    const attemptAt = this.deps.clock.now().toISOString();
    await this.deps.settings.save({ ...settings, lastAttemptAt: attemptAt });
    try {
      const file = await this.createFile();
      await this.deps.email.send(settings, {
        subject: `Meu Norte · backup de ${formatDateTime(file.payload.createdAt)}`,
        body: [
          'Backup automático do Meu Norte.',
          '',
          `Conteúdo: ${summarizeCounts(file.payload.counts)}.`,
          '',
          'Para restaurar, salve o anexo no celular e use Configurações > Backup e restauração > Importar backup.',
        ].join('\n'),
        fileName: file.fileName,
        content: file.text,
      });
      await this.deps.settings.save({ ...(await this.deps.settings.load()), lastAttemptAt: attemptAt, lastSentAt: this.deps.clock.now().toISOString(), lastError: null });
    } catch (error) {
      await this.deps.settings.save({ ...(await this.deps.settings.load()), lastAttemptAt: attemptAt, lastError: (error as Error).message });
      throw error;
    }
  }

  /** Envio automático: só envia se o intervalo escolhido já passou. Devolve se enviou. */
  async runIfDue(): Promise<boolean> {
    const settings = await this.deps.settings.load();
    if (!isBackupDue(settings, this.deps.clock.now())) return false;
    try {
      await this.sendByEmail();
      return true;
    } catch {
      return false;
    }
  }
}
