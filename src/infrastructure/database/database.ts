import { openDatabaseAsync } from 'expo-sqlite';
import { migrate } from './migrate';
import { MIGRATIONS } from './migrations';
import { SerializedDatabase, SqlDatabase } from './SqlDatabase';

const FILE = 'meu-norte.db';

/** Abre o banco do aparelho (expo-sqlite) e aplica as migrações pendentes. */
export async function openAppDatabase(): Promise<{ db: SqlDatabase; schemaVersion: number }> {
  const native = await openDatabaseAsync(FILE);
  const db = new SerializedDatabase({
    exec: (sql) => native.execAsync(sql),
    run: async (sql, params = []) => { await native.runAsync(sql, params); },
    all: <T>(sql: string, params: (string | number | null)[] = []) => native.getAllAsync<T>(sql, params),
  });
  return { db, schemaVersion: await migrate(db, MIGRATIONS) };
}
