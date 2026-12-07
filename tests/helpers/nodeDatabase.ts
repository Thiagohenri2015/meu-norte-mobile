/**
 * SQLite real para os testes, usando o módulo nativo do Node (22.5 ou superior) atrás da mesma
 * interface do app. Não é o driver `expo-sqlite`: confirme o comportamento também no aparelho.
 */
import { SerializedDatabase } from '../../src/infrastructure/database/SqlDatabase';

export function openTestDatabase(path = ':memory:') {
  // getBuiltinModule evita que o Jest tente resolver `node:sqlite` como pacote.
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');
  const native = new DatabaseSync(path);
  const db = new SerializedDatabase({
    exec: async (sql) => native.exec(sql),
    run: async (sql, params = []) => { native.prepare(sql).run(...params); },
    all: async <T>(sql: string, params: (string | number | null)[] = []) => native.prepare(sql).all(...params) as T[],
  });
  return { db, close: () => native.close() };
}
