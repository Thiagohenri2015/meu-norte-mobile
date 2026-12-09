import { readingReference } from '../../src/domain/entities/Spiritual';
import { testContainer } from '../helpers/container';

const task = (extra: object = {}) => ({
  kind: 'task' as const, title: 'Tarefa', description: '', priority: 'medium' as const, dueDate: null, dueTime: null, recurrence: null, ...extra,
});

describe('tarefas e agenda', () => {
  it('cria, edita, conclui e exclui', async () => {
    const { container: { tasks } } = await testContainer();
    const created = await tasks.save(task({ title: 'Pagar internet', dueDate: '2026-12-08' }));
    expect((await tasks.list('today')).map((t) => t.title)).toEqual(['Pagar internet']);
    await tasks.save(task({ title: 'Pagar internet e luz', dueDate: '2026-12-09' }), created.id);
    expect(await tasks.list('today')).toEqual([]);
    expect((await tasks.list('upcoming'))[0]?.title).toBe('Pagar internet e luz');
    await tasks.toggle(created.id);
    expect((await tasks.list('done')).map((t) => t.id)).toEqual([created.id]);
    await tasks.delete(created.id);
    expect(await tasks.get(created.id)).toBeNull();
  });

  it('separa atrasadas, sem data e hoje', async () => {
    const { container: { tasks } } = await testContainer('2026-12-08T15:00:00');
    await tasks.save(task({ title: 'Ontem', dueDate: '2026-12-07' }));
    await tasks.save(task({ title: 'Hoje cedo', dueDate: '2026-12-08', dueTime: '09:00' }));
    await tasks.save(task({ title: 'Hoje à noite', dueDate: '2026-12-08', dueTime: '20:00' }));
    await tasks.save(task({ title: 'Algum dia' }));
    expect((await tasks.list('overdue')).map((t) => t.title).sort()).toEqual(['Hoje cedo', 'Ontem']);
    expect((await tasks.list('nodate')).map((t) => t.title)).toEqual(['Algum dia']);
    const dash = await tasks.dashboard();
    expect(dash.today.map((t) => t.title)).toEqual(['Hoje à noite']);
    expect(dash.overdue).toHaveLength(2);
  });

  it('concluir uma recorrente cria a próxima; desfazer remove', async () => {
    const { container: { tasks } } = await testContainer();
    const weekly = await tasks.save(task({
      kind: 'appointment', title: 'Culto', dueDate: '2026-12-06', dueTime: '19:00',
      recurrence: { frequency: 'weekly', interval: 1, dayOfMonth: null, endsOn: null },
    }));
    await tasks.complete(weekly.id);
    const agenda = await tasks.agenda('2026-12-01', '2026-12-31');
    const real = agenda.filter((i) => !i.virtual);
    expect(real.map((i) => [i.date, i.task.status])).toEqual([['2026-12-06', 'completed'], ['2026-12-13', 'pending']]);
    // As semanas seguintes aparecem projetadas, sem duplicar a ocorrência real.
    expect(agenda.filter((i) => i.virtual).map((i) => i.date)).toEqual(['2026-12-20', '2026-12-27']);
    // Concluir de novo não duplica.
    expect(await tasks.complete(weekly.id)).toBeNull();

    await tasks.reopen(weekly.id);
    const after = await tasks.agenda('2026-12-01', '2026-12-31');
    expect(after.filter((i) => !i.virtual).map((i) => i.date)).toEqual(['2026-12-06']);
    expect(after.filter((i) => i.virtual).map((i) => i.date)).toEqual(['2026-12-13', '2026-12-20', '2026-12-27']);
  });

  it('remover a repetição apaga a regra', async () => {
    const { db, container: { tasks } } = await testContainer();
    const t = await tasks.save(task({ dueDate: '2026-12-08', recurrence: { frequency: 'daily', interval: 1, dayOfMonth: null, endsOn: null } }));
    expect(await db.all('SELECT id FROM recurrence_rules')).toHaveLength(1);
    await tasks.save(task({ dueDate: '2026-12-08' }), t.id);
    expect(await db.all('SELECT id FROM recurrence_rules')).toEqual([]);
  });
});

describe('anotações', () => {
  it('busca sem acentos e em qualquer ordem de palavras', async () => {
    const { container: { notes } } = await testContainer();
    await notes.save({ title: 'Ideias', content: 'Oração pela família na manhã' });
    await notes.save({ title: 'Mercado', content: 'arroz, feijão' });
    expect((await notes.list('manha oracao')).map((n) => n.title)).toEqual(['Ideias']);
    expect((await notes.list('100%')).length).toBe(0);
    expect(await notes.list('')).toHaveLength(2);
    await expect(notes.save({ title: ' ', content: '  ' })).rejects.toThrow('vazia');
  });

  it('editar uma anotação da captura a tira da caixa de entrada', async () => {
    const { container: { notes } } = await testContainer();
    const n = await notes.save({ title: 'Rápida', content: '', isInbox: true });
    expect((await notes.get(n.id))?.isInbox).toBe(true);
    await notes.save({ title: 'Rápida', content: 'revisada' }, n.id);
    expect((await notes.get(n.id))?.isInbox).toBe(false);
  });
});

describe('espiritual', () => {
  it('registra orações e a data da resposta', async () => {
    const { container: { spiritual } } = await testContainer();
    await spiritual.savePrayer({ title: 'Família', description: '', status: 'active' });
    const [p] = await spiritual.prayers();
    await spiritual.pray(p!.id);
    await spiritual.pray(p!.id);
    await spiritual.savePrayer({ title: 'Família', description: '', status: 'answered' }, p!.id);
    const updated = await spiritual.getPrayer(p!.id);
    expect(updated).toMatchObject({ prayedCount: 2, status: 'answered', answeredAt: '2026-12-08' });
  });

  it('leitura de intervalo de capítulos e do livro inteiro', async () => {
    const { container: { spiritual } } = await testContainer();
    const base = { verses: '', scheduledDate: null, readAt: null, reflection: '' };
    await spiritual.saveReading({ ...base, book: 'Gênesis', chapter: 1, chapterEnd: 3, wholeBook: false, verses: '1-5' });
    await spiritual.saveReading({ ...base, book: 'Rute', chapter: 7, chapterEnd: 9, wholeBook: true });
    await spiritual.saveReading({ ...base, book: 'Salmos', chapter: 23, chapterEnd: 23, wholeBook: false });
    const readings = await spiritual.readings();
    const genesis = readings.find((r) => r.book === 'Gênesis')!;
    const rute = readings.find((r) => r.book === 'Rute')!;
    const salmos = readings.find((r) => r.book === 'Salmos')!;
    // Intervalo descarta versículos; livro inteiro zera capítulos; início = fim vira capítulo único.
    expect(genesis).toMatchObject({ chapter: 1, chapterEnd: 3, wholeBook: false, verses: '' });
    expect(rute).toMatchObject({ chapter: 1, chapterEnd: null, wholeBook: true });
    expect(salmos).toMatchObject({ chapter: 23, chapterEnd: null, wholeBook: false });
    expect(readingReference(genesis)).toBe('Gênesis 1–3');
    expect(readingReference(rute)).toBe('Rute (livro inteiro)');
    expect(readingReference({ ...salmos, verses: '1-6' })).toBe('Salmos 23:1-6');
    await expect(spiritual.saveReading({ ...base, book: 'Atos', chapter: 5, chapterEnd: 2, wholeBook: false })).rejects.toThrow('depois do inicial');
    await expect(spiritual.saveReading({ ...base, book: 'Atos', chapter: 5, chapterEnd: 0, wholeBook: false })).rejects.toThrow('até qual capítulo');
  });

  it('leituras, objetivos e diário', async () => {
    const { container: { spiritual } } = await testContainer();
    await spiritual.saveReading({ book: 'Salmos', chapter: 23, chapterEnd: null, wholeBook: false, verses: '', scheduledDate: '2026-12-08', readAt: null, reflection: '' });
    const [r] = await spiritual.readings();
    await spiritual.toggleRead(r!.id);
    expect((await spiritual.getReading(r!.id))?.readAt).toBeTruthy();
    await expect(spiritual.saveReading({ book: 'Salmos', chapter: 0, chapterEnd: null, wholeBook: false, verses: '', scheduledDate: null, readAt: null, reflection: '' })).rejects.toThrow('Capítulo');
    await spiritual.saveGoal({ title: 'Ler a Bíblia', description: '', status: 'active', targetDate: '2027-12-31' });
    await spiritual.saveJournal({ entryDate: '2026-12-08', title: '', content: 'Dia abençoado' });
    expect(await spiritual.goals()).toHaveLength(1);
    expect((await spiritual.journal())[0]?.content).toBe('Dia abençoado');
  });
});
