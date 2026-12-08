import { Note } from '../../../domain/entities/Note';
import { INoteRepository } from '../../../domain/interfaces/repositories';
import { normalizeSearch } from '../../../shared/utils/text';
import { SqlDatabase } from '../SqlDatabase';
import { Table } from './Table';

type NoteRow = Note & { searchText: string };

export class NoteRepository implements INoteRepository {
  private readonly table: Table<NoteRow>;

  constructor(db: SqlDatabase) {
    this.table = new Table<NoteRow>(db, 'notes', {
      id: 'id', title: 'title', content: 'content', searchText: 'search_text', isInbox: 'is_inbox',
      createdAt: 'created_at', updatedAt: 'updated_at',
    }, ['isInbox']);
  }

  async find(search = ''): Promise<Note[]> {
    const words = normalizeSearch(search).split(/\s+/).filter(Boolean);
    // Cada palavra precisa aparecer; os curingas do LIKE digitados pelo usuário são escapados.
    const where = words.map(() => "search_text LIKE ? ESCAPE '\\'").join(' AND ') || '1 = 1';
    const params = words.map((w) => `%${w.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const rows = await this.table.find(where, params, 'is_inbox DESC, updated_at DESC');
    return rows.map(strip);
  }

  async get(id: string): Promise<Note | null> {
    const row = await this.table.get(id);
    return row ? strip(row) : null;
  }

  save(note: Note): Promise<void> {
    return this.table.save({ ...note, searchText: normalizeSearch(`${note.title}\n${note.content}`) });
  }

  delete(id: string): Promise<void> {
    return this.table.delete(id);
  }
}

function strip({ searchText: _, ...note }: NoteRow): Note {
  return note;
}
