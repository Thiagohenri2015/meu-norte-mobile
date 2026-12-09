import { sql as initial } from './001_initial';
import { sql as readingRange } from './002_reading_range';

export interface Migration {
  version: number;
  sql: string;
}

/** Em ordem crescente. Acrescente novas no fim. */
export const MIGRATIONS: readonly Migration[] = [
  { version: 1, sql: initial },
  { version: 2, sql: readingRange },
];
