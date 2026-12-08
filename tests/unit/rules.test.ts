import { DEFAULT_BACKUP_SETTINGS, isBackupDue, validateBackupSettings } from '../../src/domain/entities/Backup';
import { nextOccurrence, occurrencesBetween, Recurrence } from '../../src/domain/entities/Recurrence';
import { isOverdue, validateTaskInput } from '../../src/domain/entities/Task';
import { addMonths, isISODate, monthGrid, relativeDay, startOfWeek } from '../../src/shared/utils/dates';
import { normalizeSearch } from '../../src/shared/utils/text';

const rule = (frequency: Recurrence['frequency'], interval = 1, extra: Partial<Recurrence> = {}): Recurrence =>
  ({ frequency, interval, dayOfMonth: null, endsOn: null, ...extra });

describe('datas', () => {
  it('validam o formato e o dia real', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('26-2-1')).toBe(false);
  });
  it('dia 31 cai no último dia em meses menores', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
  });
  it('a grade do mês começa no domingo', () => {
    const grid = monthGrid('2026-12-08');
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe('2026-11-29');
    expect(startOfWeek('2026-12-08')).toBe('2026-12-06');
  });
  it('dia relativo', () => {
    expect(relativeDay('2026-12-08', '2026-12-08')).toBe('Hoje');
    expect(relativeDay('2026-12-09', '2026-12-08')).toBe('Amanhã');
    expect(relativeDay('2026-12-15', '2026-12-08')).toBe('Ter, 15 dez');
    expect(relativeDay('2027-01-05', '2026-12-08')).toBe('Ter, 5 jan 2027');
  });
  it('busca ignora acentos e maiúsculas', () => {
    expect(normalizeSearch('  Oração da Manhã ')).toBe('oracao da manha');
  });
});

describe('repetição', () => {
  it('calcula a próxima data', () => {
    expect(nextOccurrence('2026-12-08', rule('daily', 2))).toBe('2026-12-10');
    expect(nextOccurrence('2026-12-08', rule('weekly'))).toBe('2026-12-15');
    expect(nextOccurrence('2026-12-08', rule('yearly'))).toBe('2027-12-08');
  });
  it('mensal no dia 31 volta ao dia 31 depois de fevereiro', () => {
    const monthly = rule('monthly', 1, { dayOfMonth: 31 });
    expect(nextOccurrence('2027-01-31', monthly)).toBe('2027-02-28');
    expect(nextOccurrence('2027-02-28', monthly)).toBe('2027-03-31');
  });
  it('respeita a data final', () => {
    expect(nextOccurrence('2026-12-08', rule('weekly', 1, { endsOn: '2026-12-10' }))).toBeNull();
    expect(occurrencesBetween('2026-12-01', rule('weekly'), '2026-12-05', '2026-12-31'))
      .toEqual(['2026-12-08', '2026-12-15', '2026-12-22', '2026-12-29']);
  });
});

describe('tarefas', () => {
  const base = { kind: 'task' as const, title: ' Pagar ', description: '', priority: 'medium' as const, dueDate: null, dueTime: null, recurrence: null };
  it('validam os campos', () => {
    expect(validateTaskInput(base).title).toBe('Pagar');
    expect(() => validateTaskInput({ ...base, title: '  ' })).toThrow('título');
    expect(() => validateTaskInput({ ...base, dueTime: '10:00' })).toThrow('data');
    expect(() => validateTaskInput({ ...base, recurrence: rule('daily') })).toThrow('primeira vez');
    expect(() => validateTaskInput({ ...base, dueDate: '2026-12-08', dueTime: '25:00' })).toThrow('Horário');
  });
  it('atraso considera data e horário', () => {
    const t = { status: 'pending' as const, dueDate: '2026-12-08', dueTime: '09:00' };
    expect(isOverdue(t, '2026-12-08', '10:00')).toBe(true);
    expect(isOverdue(t, '2026-12-08', '08:00')).toBe(false);
    expect(isOverdue({ ...t, dueTime: null }, '2026-12-08', '23:00')).toBe(false);
    expect(isOverdue({ ...t, status: 'completed' as const }, '2026-12-09', '00:00')).toBe(false);
  });
});

describe('backup automático', () => {
  const configured = { ...DEFAULT_BACKUP_SETTINGS, scriptUrl: 'https://script.google.com/macros/s/abc/exec', token: 'x', intervalDays: 7 };
  const now = new Date('2026-12-08T12:00:00Z');
  it('só envia quando o intervalo passou', () => {
    expect(isBackupDue({ ...configured, intervalDays: 0 }, now)).toBe(false);
    expect(isBackupDue({ ...configured, scriptUrl: '' }, now)).toBe(false);
    expect(isBackupDue(configured, now)).toBe(true);
    expect(isBackupDue({ ...configured, lastSentAt: '2026-12-03T12:00:00Z' }, now)).toBe(false);
    expect(isBackupDue({ ...configured, lastSentAt: '2026-12-01T13:00:00Z' }, now)).toBe(true);
  });
  it('depois de uma falha espera 1 hora', () => {
    expect(isBackupDue({ ...configured, lastAttemptAt: '2026-12-08T11:30:00Z', lastError: 'sem internet' }, now)).toBe(false);
    expect(isBackupDue({ ...configured, lastAttemptAt: '2026-12-08T10:30:00Z', lastError: 'sem internet' }, now)).toBe(true);
  });
  it('aceita só o endereço do Apps Script', () => {
    expect(() => validateBackupSettings({ ...configured, scriptUrl: 'https://exemplo.com/exec' })).toThrow('Apps Script');
    expect(validateBackupSettings({ ...configured, scriptUrl: ' https://script.google.com/macros/s/AKfy-123_x/exec ' }).scriptUrl)
      .toBe('https://script.google.com/macros/s/AKfy-123_x/exec');
  });
});
