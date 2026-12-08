import { Note, NoteInput, validateNoteInput } from '../../domain/entities/Note';
import { Clock, INoteRepository } from '../../domain/interfaces/repositories';

export class NoteService {
  constructor(private readonly repo: INoteRepository, private readonly clock: Clock, private readonly newId: () => string) {}

  list(search = '') {
    return this.repo.find(search);
  }

  get(id: string) {
    return this.repo.get(id);
  }

  /** Editar uma anotação da captura rápida a tira da caixa de entrada. */
  async save(input: NoteInput, id?: string): Promise<Note> {
    const valid = validateNoteInput(input);
    const now = this.clock.now().toISOString();
    const current = id ? await this.repo.get(id) : null;
    if (id && !current) throw new Error('Esta anotação não existe mais.');
    const note: Note = current
      ? { ...current, title: valid.title, content: valid.content, isInbox: valid.isInbox ?? false, updatedAt: now }
      : { id: this.newId(), title: valid.title, content: valid.content, isInbox: valid.isInbox ?? false, createdAt: now, updatedAt: now };
    await this.repo.save(note);
    return note;
  }

  delete(id: string) {
    return this.repo.delete(id);
  }
}
