import { BibleReading, JournalEntry, PrayerRequest, PrayerSummary, SpiritualGoal } from '../../../domain/entities/Spiritual';
import { ISpiritualRepository } from '../../../domain/interfaces/repositories';
import { SqlDatabase, SqlValue } from '../SqlDatabase';
import { Table } from './Table';

const AUDIT = { createdAt: 'created_at', updatedAt: 'updated_at' } as const;

export class SpiritualRepository implements ISpiritualRepository {
  private readonly prayerTable: Table<PrayerRequest>;
  private readonly readingTable: Table<BibleReading>;
  private readonly goalTable: Table<SpiritualGoal>;
  private readonly journalTable: Table<JournalEntry>;

  constructor(private readonly db: SqlDatabase) {
    this.prayerTable = new Table<PrayerRequest>(db, 'prayer_requests', {
      id: 'id', title: 'title', description: 'description', status: 'status', answeredAt: 'answered_at', ...AUDIT,
    });
    this.readingTable = new Table<BibleReading>(db, 'bible_readings', {
      id: 'id', book: 'book', chapter: 'chapter', chapterEnd: 'chapter_end', wholeBook: 'whole_book', verses: 'verses',
      scheduledDate: 'scheduled_date', readAt: 'read_at', reflection: 'reflection', ...AUDIT,
    }, ['wholeBook']);
    this.goalTable = new Table<SpiritualGoal>(db, 'spiritual_goals', {
      id: 'id', title: 'title', description: 'description', status: 'status', targetDate: 'target_date', ...AUDIT,
    });
    this.journalTable = new Table<JournalEntry>(db, 'journal_entries', {
      id: 'id', entryDate: 'entry_date', title: 'title', content: 'content', ...AUDIT,
    });
  }

  private async prayerSummaries(where: string, params: SqlValue[]): Promise<PrayerSummary[]> {
    const rows = await this.db.all<Record<string, SqlValue>>(
      `SELECT p.*,
         (SELECT COUNT(*) FROM prayer_events e WHERE e.prayer_id = p.id AND e.kind = 'prayed') AS prayed_count,
         (SELECT MAX(e.created_at) FROM prayer_events e WHERE e.prayer_id = p.id AND e.kind = 'prayed') AS last_prayed_at
       FROM prayer_requests p WHERE ${where}
       ORDER BY CASE p.status WHEN 'active' THEN 0 WHEN 'answered' THEN 1 ELSE 2 END, p.updated_at DESC`,
      params);
    return rows.map((r) => ({
      ...this.prayerTable.toEntity(r),
      prayedCount: Number(r.prayed_count ?? 0),
      lastPrayedAt: (r.last_prayed_at as string | null) ?? null,
    }));
  }

  prayers() { return this.prayerSummaries('1 = 1', []); }
  async getPrayer(id: string) { return (await this.prayerSummaries('p.id = ?', [id]))[0] ?? null; }
  savePrayer(p: PrayerRequest) { return this.prayerTable.save(p); }
  deletePrayer(id: string) { return this.prayerTable.delete(id); }
  async addPrayerEvent(e: { id: string; prayerId: string; kind: string; content: string; createdAt: string }) {
    await this.db.run('INSERT INTO prayer_events (id, prayer_id, kind, content, created_at) VALUES (?, ?, ?, ?, ?)',
      [e.id, e.prayerId, e.kind, e.content, e.createdAt]);
  }

  /** Não lidas primeiro (pela data marcada), depois as lidas mais recentes. */
  readings() {
    return this.readingTable.find('1 = 1', [],
      "read_at IS NOT NULL, CASE WHEN read_at IS NULL THEN coalesce(scheduled_date, '9999') END, read_at DESC, created_at");
  }
  getReading(id: string) { return this.readingTable.get(id); }
  saveReading(r: BibleReading) { return this.readingTable.save(r); }
  deleteReading(id: string) { return this.readingTable.delete(id); }

  goals() {
    return this.goalTable.find('1 = 1', [],
      "CASE status WHEN 'active' THEN 0 WHEN 'achieved' THEN 1 ELSE 2 END, coalesce(target_date, '9999'), created_at");
  }
  getGoal(id: string) { return this.goalTable.get(id); }
  saveGoal(g: SpiritualGoal) { return this.goalTable.save(g); }
  deleteGoal(id: string) { return this.goalTable.delete(id); }

  journal() { return this.journalTable.find('1 = 1', [], 'entry_date DESC, created_at DESC'); }
  getJournal(id: string) { return this.journalTable.get(id); }
  saveJournal(j: JournalEntry) { return this.journalTable.save(j); }
  deleteJournal(id: string) { return this.journalTable.delete(id); }
}
