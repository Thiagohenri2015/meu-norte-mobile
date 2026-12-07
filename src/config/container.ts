/** Raiz de composição: único lugar que conhece as implementações concretas. */
import { GetPreferencesUseCase, UpdatePreferencesUseCase } from '../application/use-cases/preferences';
import { SettingsRepository } from '../infrastructure/database/repositories/SettingsRepository';
import { SqlDatabase } from '../infrastructure/database/SqlDatabase';

export function buildContainer(db: SqlDatabase, schemaVersion: number) {
  const settings = new SettingsRepository(db);
  return {
    schemaVersion,
    getPreferences: new GetPreferencesUseCase(settings),
    updatePreferences: new UpdatePreferencesUseCase(settings),
  };
}

export type Container = ReturnType<typeof buildContainer>;
