import { DATA_BEGIN, parseBackupText } from '../../src/application/services/backupText';
import { AppsScriptEmailSender } from '../../src/infrastructure/backup/AppsScriptEmailSender';
import { DEFAULT_BACKUP_SETTINGS } from '../../src/domain/entities/Backup';
import { testContainer } from '../helpers/container';

const SCRIPT = 'https://script.google.com/macros/s/abc123/exec';

async function withData() {
  const env = await testContainer();
  const { tasks, notes, spiritual } = env.container;
  await env.container.updatePreferences.execute({ userName: 'Thiago', theme: 'dark' });
  await tasks.save({
    kind: 'appointment', title: 'Culto', description: 'Levar a Bíblia', priority: 'high', dueDate: '2026-12-13', dueTime: '19:00',
    recurrence: { frequency: 'weekly', interval: 1, dayOfMonth: null, endsOn: null },
  });
  await notes.save({ title: 'Ideias', content: 'Linha 1\nLinha 2 com "aspas" e ção' });
  await spiritual.savePrayer({ title: 'Família', description: 'Saúde de todos', status: 'active' });
  const [p] = await spiritual.prayers();
  await spiritual.pray(p!.id);
  await spiritual.saveJournal({ entryDate: '2026-12-08', title: 'Gratidão', content: 'Dia bom' });
  return env;
}

describe('arquivo de backup', () => {
  it('é um texto legível com tudo o que foi escrito', async () => {
    const { container } = await withData();
    const file = await container.backup.createFile();
    expect(file.fileName).toBe('meu-norte-backup-2026-12-08-1200.txt');
    for (const text of ['TAREFAS E COMPROMISSOS', 'Culto', 'Levar a Bíblia', 'toda semana', 'ANOTAÇÕES', 'Linha 2 com "aspas" e ção',
      'PEDIDOS DE ORAÇÃO', 'Família', 'orou 1 vez', 'DIÁRIO', 'Gratidão', DATA_BEGIN]) {
      expect(file.text).toContain(text);
    }
  });

  it('restaura em uma instalação nova exatamente o que foi exportado', async () => {
    const source = await withData();
    const file = await source.container.backup.createFile();
    const target = await testContainer();
    const payload = await target.container.backup.readFile(file.text);
    await target.container.backup.importPayload(payload, 'replace');
    const strip = (data: object) => JSON.parse(JSON.stringify(data));
    expect(strip(await target.container.backup.createFile().then((f) => f.payload.data))).toEqual(strip(file.payload.data));
    expect(await target.container.getPreferences.execute()).toEqual({ userName: 'Thiago', theme: 'dark' });
    expect(target.copies).toHaveLength(1);
    expect(target.copies[0]!.fileName).toContain('antes-de-importar');
  });

  it('substituir troca os dados atuais; mesclar mantém os dois', async () => {
    const source = await withData();
    const file = await source.container.backup.createFile();
    const target = await testContainer();
    await target.container.notes.save({ title: 'Só no celular novo', content: '' });
    const payload = await target.container.backup.readFile(file.text);

    await target.container.backup.importPayload(payload, 'merge');
    expect((await target.container.notes.list()).map((n) => n.title).sort()).toEqual(['Ideias', 'Só no celular novo']);
    await target.container.backup.importPayload(payload, 'replace');
    expect((await target.container.notes.list()).map((n) => n.title)).toEqual(['Ideias']);
  });

  it('ao mesclar, vence a versão editada por último', async () => {
    const env = await withData();
    const file = await env.container.backup.createFile();
    const [note] = await env.container.notes.list();
    env.clock.advance(60_000);
    await env.container.notes.save({ title: 'Ideias (editada depois)', content: '' }, note!.id);
    await env.container.backup.importPayload(await env.container.backup.readFile(file.text), 'merge');
    expect((await env.container.notes.get(note!.id))?.title).toBe('Ideias (editada depois)');
  });

  it('recusa arquivo alterado, de outro app ou de versão mais nova', async () => {
    const { container } = await withData();
    const file = await container.backup.createFile();
    await expect(container.backup.readFile(file.text.replace('"Ideias"', '"Ideias!"'))).rejects.toThrow('alterado');
    await expect(container.backup.readFile('qualquer texto')).rejects.toThrow('não é um backup');
    const newer = { ...file.payload, schemaVersion: 99 };
    await expect(container.backup.readFile(JSON.stringify(newer))).rejects.toThrow('versão mais nova');
    expect(() => parseBackupText(JSON.stringify({ ...file.payload, data: { hackers: [] } }))).toThrow('desconhecida');
  });

  it('dados inválidos não deixam nada pela metade', async () => {
    const source = await withData();
    const file = await source.container.backup.createFile();
    const target = await testContainer();
    await target.container.notes.save({ title: 'Antiga', content: '' });
    const payload = await target.container.backup.readFile(file.text);
    const broken = { ...payload, data: { ...payload.data, tasks: [{ ...payload.data.tasks![0]!, priority: 'altissima' }] } };
    await expect(target.container.backup.importPayload(broken, 'replace')).rejects.toThrow('dados inválidos');
    expect((await target.container.notes.list()).map((n) => n.title)).toEqual(['Antiga']);
  });

  it('a configuração do e-mail fica no aparelho e não vai no backup', async () => {
    const env = await withData();
    await env.container.backup.updateSettings({ scriptUrl: SCRIPT, token: 'segredo' });
    const file = await env.container.backup.createFile();
    expect(file.text).not.toContain('segredo');
    await env.container.backup.importPayload(file.payload, 'replace');
    expect((await env.container.backup.loadSettings()).token).toBe('segredo');
  });
});

describe('envio por e-mail', () => {
  it('envia na hora e registra o resultado', async () => {
    const env = await withData();
    await expect(env.container.backup.sendByEmail()).rejects.toThrow('Configure');
    await env.container.backup.updateSettings({ scriptUrl: SCRIPT, token: 't' });
    await env.container.backup.sendByEmail();
    expect(env.sent).toHaveLength(1);
    expect(env.sent[0]!.content).toContain('Culto');
    expect((await env.container.backup.loadSettings()).lastSentAt).toBe(new Date('2026-12-08T12:00:00').toISOString());
  });

  it('envio automático respeita o intervalo e registra falhas', async () => {
    const env = await withData();
    await env.container.backup.updateSettings({ scriptUrl: SCRIPT, token: 't', intervalDays: 3 });
    expect(await env.container.backup.runIfDue()).toBe(true);
    env.clock.advance(24 * 3_600_000);
    expect(await env.container.backup.runIfDue()).toBe(false);
    env.clock.advance(2 * 24 * 3_600_000);
    env.email.fail = 'sem internet';
    expect(await env.container.backup.runIfDue()).toBe(false);
    expect((await env.container.backup.loadSettings()).lastError).toBe('sem internet');
    env.email.fail = '';
    env.clock.advance(2 * 3_600_000);
    expect(await env.container.backup.runIfDue()).toBe(true);
    expect(env.sent).toHaveLength(2);
    expect((await env.container.backup.loadSettings()).lastError).toBeNull();
  });

  it('o envio pelo Apps Script interpreta as respostas', async () => {
    const settings = { ...DEFAULT_BACKUP_SETTINGS, scriptUrl: SCRIPT, token: 't' };
    const message = { subject: 's', body: 'b', fileName: 'f.txt', content: 'c' };
    const reply = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
    await expect(new AppsScriptEmailSender(reply('{"ok":true}')).send(settings, message)).resolves.toBeUndefined();
    await expect(new AppsScriptEmailSender(reply('{"ok":false,"error":"Chave inválida."}')).send(settings, message)).rejects.toThrow('Chave inválida');
    await expect(new AppsScriptEmailSender(reply('<html>accounts.google.com</html>')).send(settings, message)).rejects.toThrow('Qualquer pessoa');
    const offline = (async () => { throw new TypeError('Network request failed'); }) as unknown as typeof fetch;
    await expect(new AppsScriptEmailSender(offline).send(settings, message)).rejects.toThrow('internet');
  });
});
