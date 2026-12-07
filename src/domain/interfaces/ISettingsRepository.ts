import { UserPreferences } from '../entities/UserPreferences';

export interface ISettingsRepository {
  load(): Promise<UserPreferences>;
  save(preferences: UserPreferences): Promise<void>;
}
