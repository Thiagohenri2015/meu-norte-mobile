import { changePreferences, UserPreferences } from '../../domain/entities/UserPreferences';
import { ISettingsRepository } from '../../domain/interfaces/ISettingsRepository';

export class GetPreferencesUseCase {
  constructor(private readonly settings: ISettingsRepository) {}

  execute(): Promise<UserPreferences> {
    return this.settings.load();
  }
}

export class UpdatePreferencesUseCase {
  constructor(private readonly settings: ISettingsRepository) {}

  async execute(changes: Partial<UserPreferences>): Promise<UserPreferences> {
    const next = changePreferences(await this.settings.load(), changes);
    await this.settings.save(next);
    return next;
  }
}
