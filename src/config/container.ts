/** Raiz de composição: único lugar que conhece as implementações concretas. */
import { BackupService } from '../application/use-cases/backup';
import { NoteService } from '../application/use-cases/notes';
import { GetPreferencesUseCase, UpdatePreferencesUseCase } from '../application/use-cases/preferences';
import { SpiritualService } from '../application/use-cases/spiritual';
import { TaskService } from '../application/use-cases/tasks';
import { Clock, IEmailSender } from '../domain/interfaces/repositories';
import { BackupRepository, BackupSettingsRepository } from '../infrastructure/database/repositories/BackupRepository';
import { NoteRepository } from '../infrastructure/database/repositories/NoteRepository';
import { SettingsRepository } from '../infrastructure/database/repositories/SettingsRepository';
import { SpiritualRepository } from '../infrastructure/database/repositories/SpiritualRepository';
import { TaskRepository } from '../infrastructure/database/repositories/TaskRepository';
import { SqlDatabase } from '../infrastructure/database/SqlDatabase';

/** O que depende do aparelho (ou do ambiente de teste). */
export interface Platform {
  newId(): string;
  sha256(text: string): Promise<string>;
  email: IEmailSender;
  saveLocalCopy(fileName: string, text: string): Promise<void>;
  appVersion: string;
  clock?: Clock;
}

export function buildContainer(db: SqlDatabase, schemaVersion: number, platform: Platform) {
  const clock: Clock = platform.clock ?? { now: () => new Date() };
  const settings = new SettingsRepository(db);
  return {
    schemaVersion,
    getPreferences: new GetPreferencesUseCase(settings),
    updatePreferences: new UpdatePreferencesUseCase(settings),
    tasks: new TaskService(new TaskRepository(db), clock, platform.newId),
    notes: new NoteService(new NoteRepository(db), clock, platform.newId),
    spiritual: new SpiritualService(new SpiritualRepository(db), clock, platform.newId),
    backup: new BackupService({
      repo: new BackupRepository(db),
      settings: new BackupSettingsRepository(db, () => clock.now()),
      email: platform.email,
      clock,
      sha256: platform.sha256,
      saveLocalCopy: platform.saveLocalCopy,
      appVersion: platform.appVersion,
      schemaVersion,
    }),
  };
}

export type Container = ReturnType<typeof buildContainer>;
