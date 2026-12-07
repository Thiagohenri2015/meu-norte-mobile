/** Porta de acesso ao SQLite. Os valores vão sempre separados do SQL (?). */
export type SqlValue = string | number | null;

export interface SqlExecutor {
  /** Script sem parâmetros (migrações). Nunca use com dados do usuário. */
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
}

export interface SqlDatabase extends SqlExecutor {
  /** Dentro de `work`, use somente o executor recebido. */
  transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T>;
}

/**
 * Coloca as operações em fila sobre UMA conexão. Assim, nada de fora entra no meio de uma
 * transação e o `PRAGMA foreign_keys` continua valendo dentro dela.
 */
export class SerializedDatabase implements SqlDatabase {
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly connection: SqlExecutor) {}

  exec(sql: string): Promise<void> {
    return this.enqueue(() => this.connection.exec(sql));
  }

  run(sql: string, params: SqlValue[] = []): Promise<void> {
    return this.enqueue(() => this.connection.run(sql, params));
  }

  all<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    return this.enqueue(() => this.connection.all<T>(sql, params));
  }

  transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T> {
    return this.enqueue(async () => {
      await this.connection.exec('BEGIN IMMEDIATE');
      try {
        const result = await work(this.connection);
        await this.connection.exec('COMMIT');
        return result;
      } catch (error) {
        await this.connection.exec('ROLLBACK');
        throw error;
      }
    });
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = this.tail.then(task);
    // A falha de uma operação não trava as próximas.
    this.tail = result.catch(() => undefined);
    return result;
  }
}
