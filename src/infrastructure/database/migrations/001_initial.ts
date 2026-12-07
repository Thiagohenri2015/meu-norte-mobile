/** Esquema inicial. Depois de publicado, NÃO edite: crie uma nova migração. */
const AUDIT = 'created_at TEXT NOT NULL, updated_at TEXT NOT NULL';
const date = (column: string) => `${column} TEXT CHECK (${column} IS NULL OR ${column} GLOB '????-??-??')`;
const time = (column: string) => `${column} TEXT CHECK (${column} IS NULL OR ${column} GLOB '??:??')`;

export const sql = `
CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(trim(name)) > 0),
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'general' CHECK (scope IN ('general','spiritual')),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0,1)),
  ${AUDIT}
);

CREATE TABLE recurrence_rules (
  id TEXT PRIMARY KEY NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily','weekly','monthly','yearly')),
  interval INTEGER NOT NULL DEFAULT 1 CHECK (interval >= 1),
  weekdays TEXT,
  day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 31),
  ${date('ends_on')}
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL DEFAULT 'task' CHECK (kind IN ('task','appointment')),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','cancelled')),
  ${date('due_date')},
  ${time('due_time')},
  recurrence_id TEXT REFERENCES recurrence_rules(id) ON DELETE SET NULL,
  series_id TEXT,
  completed_at TEXT,
  ${AUDIT},
  CHECK (due_time IS NULL OR due_date IS NOT NULL)
);

CREATE TABLE notes (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  search_text TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  is_inbox INTEGER NOT NULL DEFAULT 0 CHECK (is_inbox IN (0,1)),
  ${AUDIT}
);

CREATE TABLE prayer_requests (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','answered','archived')),
  ${date('answered_at')},
  ${AUDIT},
  CHECK (status <> 'answered' OR answered_at IS NOT NULL)
);

CREATE TABLE prayer_events (
  id TEXT PRIMARY KEY NOT NULL,
  prayer_id TEXT NOT NULL REFERENCES prayer_requests(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('prayed','note','status_change')),
  content TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE bible_readings (
  id TEXT PRIMARY KEY NOT NULL,
  book TEXT NOT NULL,
  chapter INTEGER NOT NULL CHECK (chapter >= 1),
  verses TEXT NOT NULL DEFAULT '',
  ${date('scheduled_date')},
  read_at TEXT,
  reflection TEXT NOT NULL DEFAULT '',
  ${AUDIT}
);

CREATE TABLE spiritual_goals (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','achieved','archived')),
  ${date('target_date')},
  ${AUDIT}
);

CREATE TABLE journal_entries (
  id TEXT PRIMARY KEY NOT NULL,
  entry_date TEXT NOT NULL CHECK (entry_date GLOB '????-??-??'),
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  ${AUDIT}
);

CREATE TABLE reminders (
  id TEXT PRIMARY KEY NOT NULL,
  task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  prayer_id TEXT REFERENCES prayer_requests(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  offset_minutes INTEGER NOT NULL DEFAULT 0 CHECK (offset_minutes >= 0),
  remind_at TEXT,
  recurrence_id TEXT REFERENCES recurrence_rules(id) ON DELETE SET NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  ${AUDIT},
  CHECK (task_id IS NULL OR prayer_id IS NULL),
  CHECK (task_id IS NOT NULL OR prayer_id IS NOT NULL OR remind_at IS NOT NULL)
);

CREATE TABLE app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE activity_log (
  id TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX idx_tasks_status_date ON tasks(status, due_date);
CREATE INDEX idx_tasks_date_time ON tasks(due_date, due_time);
CREATE INDEX idx_tasks_category ON tasks(category_id);
CREATE INDEX idx_notes_inbox ON notes(is_inbox, updated_at);
CREATE INDEX idx_prayers_status ON prayer_requests(status);
CREATE INDEX idx_prayer_events ON prayer_events(prayer_id, created_at);
CREATE INDEX idx_readings_date ON bible_readings(scheduled_date);
CREATE INDEX idx_reminders_task ON reminders(task_id);
CREATE INDEX idx_reminders_prayer ON reminders(prayer_id);
CREATE INDEX idx_activity_created ON activity_log(created_at);
`;
