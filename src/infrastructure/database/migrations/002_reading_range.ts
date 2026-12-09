/**
 * Leitura bíblica de um intervalo de capítulos (ex.: Gênesis 1–3) ou do livro inteiro.
 * Só acrescenta colunas: as leituras existentes continuam sendo de um capítulo.
 */
export const sql = `
ALTER TABLE bible_readings ADD COLUMN chapter_end INTEGER CHECK (chapter_end IS NULL OR chapter_end >= 1);
ALTER TABLE bible_readings ADD COLUMN whole_book INTEGER NOT NULL DEFAULT 0 CHECK (whole_book IN (0, 1));
`;
