import { SqlDatabase, SqlValue } from '../SqlDatabase';

type Value = string | number | boolean | null;
/** Campo da entidade → coluna. Campos booleanos viram 0/1. */
export type Columns<T> = { [K in keyof T]: string };

/** CRUD simples de uma tabela com chave `id`, convertendo camelCase ↔ colunas. */
export class Table<T extends { id: string }> {
  private readonly entries: [keyof T, string][];

  constructor(
    private readonly db: SqlDatabase,
    readonly name: string,
    columns: Columns<T>,
    private readonly booleans: (keyof T)[] = [],
  ) {
    this.entries = Object.entries(columns) as [keyof T, string][];
  }

  toEntity(row: Record<string, SqlValue>): T {
    const entity = {} as Record<keyof T, Value>;
    for (const [field, column] of this.entries) {
      const value = row[column] ?? null;
      entity[field] = this.booleans.includes(field) ? value === 1 : value;
    }
    return entity as T;
  }

  async find(where = '1 = 1', params: SqlValue[] = [], order = 'rowid'): Promise<T[]> {
    const rows = await this.db.all<Record<string, SqlValue>>(`SELECT * FROM ${this.name} WHERE ${where} ORDER BY ${order}`, params);
    return rows.map((r) => this.toEntity(r));
  }

  async get(id: string): Promise<T | null> {
    const [row] = await this.find('id = ?', [id]);
    return row ?? null;
  }

  async save(entity: T): Promise<void> {
    const columns = this.entries.map(([, c]) => c);
    const values = this.entries.map(([field]) => {
      const v = entity[field] as Value;
      return typeof v === 'boolean' ? (v ? 1 : 0) : v;
    });
    const updates = columns.filter((c) => c !== 'id' && c !== 'created_at').map((c) => `${c} = excluded.${c}`);
    await this.db.run(
      `INSERT INTO ${this.name} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})
       ON CONFLICT (id) DO UPDATE SET ${updates.join(', ')}`,
      values);
  }

  async delete(id: string): Promise<void> {
    await this.db.run(`DELETE FROM ${this.name} WHERE id = ?`, [id]);
  }
}
