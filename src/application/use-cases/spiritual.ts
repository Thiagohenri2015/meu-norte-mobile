import {
  BibleReading, GoalInput, JournalEntry, JournalInput, PrayerInput, PrayerRequest, ReadingInput, SpiritualGoal,
  validateGoal, validateJournal, validatePrayer, validateReading,
} from '../../domain/entities/Spiritual';
import { Clock, ISpiritualRepository } from '../../domain/interfaces/repositories';
import { toISODate } from '../../shared/utils/dates';

export interface SpiritualOverview {
  activePrayers: number;
  /** Pedidos ativos com oração registrada hoje. */
  prayedToday: number;
  /** Leitura não feita com a data mais próxima (atrasadas primeiro). */
  nextReading: BibleReading | null;
}

export class SpiritualService {
  constructor(private readonly repo: ISpiritualRepository, private readonly clock: Clock, private readonly newId: () => string) {}

  private stamp() {
    return this.clock.now().toISOString();
  }

  /** Cria (sem `id`) ou atualiza mantendo a data de criação. */
  private async upsert<T extends { id: string; createdAt: string; updatedAt: string }>(
    id: string | undefined, load: (id: string) => Promise<T | null>, values: Omit<T, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<T> {
    const now = this.stamp();
    const current = id ? await load(id) : null;
    if (id && !current) throw new Error('Este item não existe mais.');
    return { ...(current ?? { id: this.newId(), createdAt: now }), ...values, updatedAt: now } as T;
  }

  /** Resumo para o Início e o topo da área espiritual. */
  async overview(): Promise<SpiritualOverview> {
    const today = toISODate(this.clock.now());
    const [prayers, readings] = await Promise.all([this.repo.prayers(), this.repo.readings()]);
    const active = prayers.filter((p) => p.status === 'active');
    const prayedToday = active.filter((p) => p.lastPrayedAt && toISODate(new Date(p.lastPrayedAt)) === today).length;
    const nextReading = readings
      .filter((r) => !r.readAt && r.scheduledDate !== null)
      .sort((a, b) => (a.scheduledDate! < b.scheduledDate! ? -1 : 1))[0] ?? null;
    return { activePrayers: active.length, prayedToday, nextReading };
  }

  // Orações
  prayers() { return this.repo.prayers(); }
  getPrayer(id: string) { return this.repo.getPrayer(id); }
  deletePrayer(id: string) { return this.repo.deletePrayer(id); }

  async savePrayer(input: PrayerInput, id?: string): Promise<void> {
    const valid = validatePrayer(input);
    const current = id ? await this.repo.getPrayer(id) : null;
    const answeredAt = valid.status === 'answered' ? current?.answeredAt ?? toISODate(this.clock.now()) : null;
    const prayer = await this.upsert<PrayerRequest>(id, (i) => this.repo.getPrayer(i), { ...valid, answeredAt });
    await this.repo.savePrayer({
      id: prayer.id, title: prayer.title, description: prayer.description, status: prayer.status,
      answeredAt: prayer.answeredAt, createdAt: prayer.createdAt, updatedAt: prayer.updatedAt,
    });
    if (current && current.status !== valid.status) {
      await this.repo.addPrayerEvent({ id: this.newId(), prayerId: prayer.id, kind: 'status_change', content: valid.status, createdAt: this.stamp() });
    }
  }

  /** Registra "orei hoje". */
  async pray(id: string): Promise<void> {
    await this.repo.addPrayerEvent({ id: this.newId(), prayerId: id, kind: 'prayed', content: '', createdAt: this.stamp() });
  }

  // Leituras
  readings() { return this.repo.readings(); }
  getReading(id: string) { return this.repo.getReading(id); }
  deleteReading(id: string) { return this.repo.deleteReading(id); }
  async saveReading(input: ReadingInput, id?: string): Promise<void> {
    await this.repo.saveReading(await this.upsert<BibleReading>(id, (i) => this.repo.getReading(i), validateReading(input)));
  }
  async toggleRead(id: string): Promise<void> {
    const reading = await this.repo.getReading(id);
    if (!reading) return;
    await this.repo.saveReading({ ...reading, readAt: reading.readAt ? null : this.stamp(), updatedAt: this.stamp() });
  }

  // Objetivos
  goals() { return this.repo.goals(); }
  getGoal(id: string) { return this.repo.getGoal(id); }
  deleteGoal(id: string) { return this.repo.deleteGoal(id); }
  async saveGoal(input: GoalInput, id?: string): Promise<void> {
    await this.repo.saveGoal(await this.upsert<SpiritualGoal>(id, (i) => this.repo.getGoal(i), validateGoal(input)));
  }

  // Diário
  journal() { return this.repo.journal(); }
  getJournal(id: string) { return this.repo.getJournal(id); }
  deleteJournal(id: string) { return this.repo.deleteJournal(id); }
  async saveJournal(input: JournalInput, id?: string): Promise<void> {
    await this.repo.saveJournal(await this.upsert<JournalEntry>(id, (i) => this.repo.getJournal(i), validateJournal(input)));
  }
}
