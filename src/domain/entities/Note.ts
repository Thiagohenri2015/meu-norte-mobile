export interface Note {
  id: string;
  title: string;
  content: string;
  /** Veio da captura rápida e ainda não foi revisada. */
  isInbox: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NoteInput = Pick<Note, 'title' | 'content'> & { isInbox?: boolean };

export function validateNoteInput(input: NoteInput): NoteInput {
  const title = input.title.trim();
  const content = input.content.replace(/\s+$/, '');
  if (!title && !content.trim()) throw new Error('A anotação está vazia.');
  if (title.length > 200) throw new Error('O título pode ter até 200 caracteres.');
  return { ...input, title, content };
}
