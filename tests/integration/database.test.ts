import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UpdatePreferencesUseCase } from '../../src/application/use-cases/preferences';
import { migrate } from '../../src/infrastructure/database/migrate';
import { MIGRATIONS } from '../../src/infrastructure/database/migrations';
import { SettingsRepository } from '../../src/infrastructure/database/repositories/SettingsRepository';
import { openTestDatabase } from '../helpers/nodeDatabase';

const NOW = '2026-12-07T12:00:00.000Z';
/** Versão atual do esquema; os testes simulam uma migração futura logo depois dela. */
const LATEST = MIGRATIONS[MIGRATIONS.length - 1]!.version;

async function fresh() {
  const database = openTestDatabase();
  await migrate(database.db, MIGRATIONS);
  return database;
}

const insertTask = (id: string, extra = '', values = '') =>
  `INSERT INTO tasks (id, title, created_at, updated_at${extra}) VALUES ('${id}', 'Teste', '${NOW}', '${NOW}'${values})`;

describe('migrações', () => {
  it('criam todas as tabelas do modelo', async () => {
    const { db } = await fresh();
    const rows = await db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
    expect(rows.map((r) => r.name)).toEqual([
      'activity_log', 'app_settings', 'bible_readings', 'categories', 'journal_entries', 'notes',
      'prayer_events', 'prayer_requests', 'recurrence_rules', 'reminders', 'spiritual_goals', 'tasks',
    ]);
  });

  it('podem rodar de novo sem apagar dados (atualização do app)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mn-'));
    const path = join(dir, 'app.db');
    const first = openTestDatabase(path);
    await migrate(first.db, MIGRATIONS);
    await first.db.run(insertTask('t1'));
    first.close();

    const second = openTestDatabase(path);
    const next = [...MIGRATIONS, { version: LATEST + 1, sql: "ALTER TABLE tasks ADD COLUMN extra TEXT NOT NULL DEFAULT ''" }];
    expect(await migrate(second.db, next)).toBe(LATEST + 1);
    expect(await second.db.all('SELECT id, extra FROM tasks')).toEqual([{ id: 't1', extra: '' }]);
    second.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it('uma migração com erro não deixa nada pela metade', async () => {
    const { db } = await fresh();
    const broken = [...MIGRATIONS, { version: LATEST + 1, sql: 'CREATE TABLE parcial (id TEXT); SELECT * FROM nao_existe;' }];
    await expect(migrate(db, broken)).rejects.toThrow('nao_existe');
    expect(await db.all("SELECT name FROM sqlite_master WHERE name = 'parcial'")).toEqual([]);
    expect(await db.all('PRAGMA user_version')).toEqual([{ user_version: LATEST }]);
  });

  it('recusam um banco criado por versão mais nova', async () => {
    const { db } = await fresh();
    await db.exec('PRAGMA user_version = 99');
    await expect(migrate(db, MIGRATIONS)).rejects.toThrow('versão mais nova');
  });
});

describe('regras do esquema', () => {
  it('aplicam as restrições de domínio', async () => {
    const { db } = await fresh();
    await expect(db.run(insertTask('a', ', priority', ", 'altissima'"))).rejects.toThrow('CHECK');
    await expect(db.run(insertTask('b', ', due_time', ", '10:00'"))).rejects.toThrow('CHECK');
    await expect(db.run(insertTask('c', ', category_id', ", 'inexistente'"))).rejects.toThrow('FOREIGN KEY');
    await expect(db.run(
      `INSERT INTO prayer_requests (id, title, status, created_at, updated_at) VALUES ('p', 'x', 'answered', '${NOW}', '${NOW}')`,
    )).rejects.toThrow('CHECK');
  });

  it('excluir uma tarefa apaga os lembretes; excluir categoria preserva a tarefa', async () => {
    const { db } = await fresh();
    await db.run(`INSERT INTO categories (id, name, color, icon, created_at, updated_at) VALUES ('c1', 'Casa', '#000', 'home', '${NOW}', '${NOW}')`);
    await db.run(insertTask('t1', ', category_id', ", 'c1'"));
    await db.run(`INSERT INTO reminders (id, task_id, created_at, updated_at) VALUES ('r1', 't1', '${NOW}', '${NOW}')`);
    await db.run("DELETE FROM categories WHERE id = 'c1'");
    expect(await db.all('SELECT category_id FROM tasks')).toEqual([{ category_id: null }]);
    await db.run("DELETE FROM tasks WHERE id = 't1'");
    expect(await db.all('SELECT id FROM reminders')).toEqual([]);
  });

  it('parâmetros não são interpretados como SQL', async () => {
    const { db } = await fresh();
    const text = "'; DROP TABLE tasks; -- ção";
    expect(await db.all('SELECT ? AS v', [text])).toEqual([{ v: text }]);
  });
});

describe('fila de operações', () => {
  it('escrita de fora não entra no meio de uma transação desfeita', async () => {
    const { db } = await fresh();
    const failing = db.transaction(async (tx) => {
      await tx.run(insertTask('dentro'));
      await new Promise((done) => setTimeout(done, 10));
      throw new Error('cancelar');
    });
    const outside = db.run(insertTask('fora'));
    await expect(failing).rejects.toThrow('cancelar');
    await outside;
    expect(await db.all('SELECT id FROM tasks')).toEqual([{ id: 'fora' }]);
  });
});

describe('preferências', () => {
  it('são salvas no SQLite e relidas; valores inválidos são recusados', async () => {
    const { db } = await fresh();
    const repository = new SettingsRepository(db);
    expect(await repository.load()).toEqual({ userName: '', theme: 'system' });
    const update = new UpdatePreferencesUseCase(repository);
    await update.execute({ userName: '  Ana  ', theme: 'dark' });
    expect(await new SettingsRepository(db).load()).toEqual({ userName: 'Ana', theme: 'dark' });
    await expect(update.execute({ theme: 'roxo' as never })).rejects.toThrow('Tema inválido');
  });
});
