import { createHash, randomUUID } from 'node:crypto';
import { buildContainer } from '../../src/config/container';
import { EmailMessage } from '../../src/domain/interfaces/repositories';
import { migrate } from '../../src/infrastructure/database/migrate';
import { MIGRATIONS } from '../../src/infrastructure/database/migrations';
import { openTestDatabase } from './nodeDatabase';

/** Relógio controlável pelos testes. */
export function fakeClock(start: string) {
  let current = new Date(start);
  return {
    now: () => new Date(current),
    set: (iso: string) => { current = new Date(iso); },
    advance: (ms: number) => { current = new Date(current.getTime() + ms); },
  };
}

export async function testContainer(start = '2026-12-08T12:00:00') {
  const database = openTestDatabase();
  const schemaVersion = await migrate(database.db, MIGRATIONS);
  const clock = fakeClock(start);
  const sent: EmailMessage[] = [];
  const copies: { fileName: string; text: string }[] = [];
  const email = { fail: '', send: async (_: unknown, m: EmailMessage) => { if (email.fail) throw new Error(email.fail); sent.push(m); } };
  const container = buildContainer(database.db, schemaVersion, {
    newId: randomUUID,
    sha256: async (text) => createHash('sha256').update(text).digest('hex'),
    email,
    saveLocalCopy: async (fileName, text) => { copies.push({ fileName, text }); },
    appVersion: '1.0.0',
    clock,
  });
  return { ...database, container, clock, sent, copies, email };
}
