import { sql as initial } from './001_initial';

export interface Migration {
  version: number;
  sql: string;
}

/** Em ordem crescente. Acrescente novas no fim. */
export const MIGRATIONS: readonly Migration[] = [{ version: 1, sql: initial }];
