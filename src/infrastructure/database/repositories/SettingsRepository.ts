import { DEFAULT_PREFERENCES, isThemeChoice, UserPreferences } from '../../../domain/entities/UserPreferences';
import { ISettingsRepository } from '../../../domain/interfaces/ISettingsRepository';
import { SqlDatabase } from '../SqlDatabase';

/** Cada preferência é uma linha de `app_settings`, com o valor em JSON. */
export class SettingsRepository implements ISettingsRepository {
  constructor(private readonly db: SqlDatabase, private readonly now: () => Date = () => new Date()) {}

  async load(): Promise<UserPreferences> {
    const rows = await this.db.all<{ key: string; value: string }>('SELECT key, value FROM app_settings');
    const stored = new Map(rows.map((r) => [r.key, parse(r.value)]));
    const userName = stored.get('userName');
    const theme = stored.get('theme');
    return {
      userName: typeof userName === 'string' ? userName : DEFAULT_PREFERENCES.userName,
      theme: isThemeChoice(theme) ? theme : DEFAULT_PREFERENCES.theme,
    };
  }

  async save(preferences: UserPreferences): Promise<void> {
    const updatedAt = this.now().toISOString();
    await this.db.transaction(async (tx) => {
      for (const [key, value] of Object.entries(preferences)) {
        await tx.run(
          `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          [key, JSON.stringify(value), updatedAt]);
      }
    });
  }
}

function parse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}
