import { Migration } from './migrations';
import { SqlDatabase } from './SqlDatabase';

/**
 * Aplica, em ordem e uma única vez, as migrações pendentes. Cada uma é atômica junto com a
 * nova versão. Devolve a versão final do esquema.
 */
export async function migrate(db: SqlDatabase, migrations: readonly Migration[]): Promise<number> {
  await db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const [row] = await db.all<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = migrations[migrations.length - 1]?.version ?? 0;
  // Instalar um APK antigo por cima não pode mexer em um banco mais novo.
  if (current > latest) throw new Error('Os dados foram criados por uma versão mais nova do aplicativo. Atualize o app.');

  for (const migration of migrations.filter((m) => m.version > current)) {
    await db.transaction(async (tx) => {
      await tx.exec(migration.sql);
      await tx.exec(`PRAGMA user_version = ${Math.trunc(migration.version)}`);
    });
  }
  return latest;
}
