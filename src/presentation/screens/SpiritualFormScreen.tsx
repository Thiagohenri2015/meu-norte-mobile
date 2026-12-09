import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { BookCheck, CalendarDays, Flag, Trash2 } from 'lucide-react-native';
import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GOAL_STATUS_LABELS, GoalStatus, PRAYER_STATUS_LABELS, PrayerStatus } from '../../domain/entities/Spiritual';
import { formatDate, formatDateTime, toISODate } from '../../shared/utils/dates';
import {
  AppText, BareInput, Button, DateField, Divider, IconButton, InlineMessage, ListGroup, Screen, SegmentedControl, TextField,
} from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { radius, spacing } from '../theme/tokens';
import type { SpiritualSection } from './SpiritualScreen';

const PRAYER_OPTIONS = (Object.keys(PRAYER_STATUS_LABELS) as PrayerStatus[]).map((value) => ({ value, label: PRAYER_STATUS_LABELS[value] }));
/** Quanto ler: um capítulo, um intervalo de capítulos ou o livro inteiro. */
type ReadingScope = 'chapter' | 'range' | 'book';
const SCOPE_OPTIONS: { value: ReadingScope; label: string }[] = [
  { value: 'chapter', label: 'Capítulo' },
  { value: 'range', label: 'Intervalo' },
  { value: 'book', label: 'Livro inteiro' },
];
const digits = (v: string) => v.replace(/\D/g, '');

const GOAL_OPTIONS = (Object.keys(GOAL_STATUS_LABELS) as GoalStatus[]).map((value) => ({ value, label: GOAL_STATUS_LABELS[value] }));

/** Moldura comum: título, salvar no rodapé (ao alcance do polegar), excluir no cabeçalho. */
function FormShell({ title, isNew, error, savedMessage, onSave, onDelete, children }: {
  title: string; isNew: boolean; error: string; savedMessage: string; onSave(): Promise<void>; onDelete(): Promise<void>; children: ReactNode;
}) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await onSave();
      toast(savedMessage);
      router.back();
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!(await confirm({ title: 'Excluir este item?', message: 'Ele será apagado deste aparelho.', confirmLabel: 'Excluir', destructive: true }))) return;
    await onDelete();
    toast('Item excluído');
    router.back();
  };
  return (
    <Screen footer={<Button label="Salvar" onPress={() => void save()} loading={saving} style={{ flex: 1 }} />}>
      <Stack.Screen
        options={{
          title,
          headerRight: isNew ? undefined : () => <IconButton icon={Trash2} label="Excluir" tone="danger" onPress={() => void remove()} />,
        }}
      />
      {children}
      <InlineMessage text={failure || error} error />
    </Screen>
  );
}

/** Folha de escrita: título e texto sem caixas. */
function WritingSheet({ children }: { children: ReactNode }) {
  const { colors } = useApp();
  return <View style={[styles.sheet, { backgroundColor: colors.card }]}>{children}</View>;
}

function PrayerForm({ id }: { id?: string }) {
  const { container } = useApp();
  const s = container.spiritual;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<PrayerStatus>('active');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    void s.getPrayer(id).then((p) => {
      if (!p) return setError('Este pedido não existe mais.');
      setTitle(p.title); setDescription(p.description); setStatus(p.status);
      const parts = [`Desde ${formatDateTime(p.createdAt)}`];
      if (p.prayedCount) parts.push(`orou ${p.prayedCount} vez(es), a última em ${formatDateTime(p.lastPrayedAt!)}`);
      if (p.answeredAt) parts.push(`respondida em ${formatDate(p.answeredAt)}`);
      setInfo(parts.join(' · '));
    });
  }, [id, s]);
  return (
    <FormShell title={id ? 'Pedido de oração' : 'Novo pedido de oração'} isNew={!id} error={error} savedMessage="Pedido de oração salvo"
      onSave={() => s.savePrayer({ title, description, status }, id)} onDelete={() => s.deletePrayer(id!)}>
      <WritingSheet>
        <BareInput variant="title" label="Pelo que você está orando?" placeholder="Pelo que você está orando?" value={title} onChangeText={setTitle} maxLength={200} autoFocus={!id} multiline submitBehavior="blurAndSubmit" />
        <Divider />
        <BareInput label="Detalhes" placeholder="Detalhes (opcional)" value={description} onChangeText={setDescription} multiline style={{ minHeight: 96 }} />
      </WritingSheet>
      <SegmentedControl label="Situação" options={PRAYER_OPTIONS} value={status} onChange={setStatus} />
      {info ? <AppText variant="caption" muted>{info}</AppText> : null}
    </FormShell>
  );
}

function ReadingForm({ id }: { id?: string }) {
  const { container } = useApp();
  const s = container.spiritual;
  const today = toISODate(new Date());
  const [book, setBook] = useState('');
  const [scope, setScope] = useState<ReadingScope>('chapter');
  const [chapter, setChapter] = useState('');
  const [chapterEnd, setChapterEnd] = useState('');
  const [verses, setVerses] = useState('');
  const [date, setDate] = useState<string | null>(id ? null : today);
  const [readAt, setReadAt] = useState<string | null>(null);
  const [reflection, setReflection] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    void s.getReading(id).then((r) => {
      if (!r) return setError('Esta leitura não existe mais.');
      setBook(r.book); setChapter(String(r.chapter)); setVerses(r.verses);
      setScope(r.wholeBook ? 'book' : r.chapterEnd !== null ? 'range' : 'chapter');
      setChapterEnd(r.chapterEnd !== null ? String(r.chapterEnd) : ''); setDate(r.scheduledDate); setReadAt(r.readAt); setReflection(r.reflection);
    });
  }, [id, s]);
  return (
    <FormShell title={id ? 'Leitura' : 'Nova leitura'} isNew={!id} error={error} savedMessage="Leitura salva"
      onSave={() => s.saveReading({
        book,
        chapter: scope === 'book' ? 1 : Number(chapter) || 0,
        // No intervalo, o final vazio é tratado como "falta preencher" (0 → erro de validação).
        chapterEnd: scope === 'range' ? Number(chapterEnd) || 0 : null,
        wholeBook: scope === 'book',
        verses: scope === 'chapter' ? verses : '',
        scheduledDate: date, readAt, reflection,
      }, id)}
      onDelete={() => s.deleteReading(id!)}>
      <TextField label="Livro" value={book} onChangeText={setBook} placeholder="Ex.: Salmos" autoFocus={!id} />
      <SegmentedControl label="O que ler" options={SCOPE_OPTIONS} value={scope} onChange={setScope} />
      {scope === 'chapter' ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}><TextField label="Capítulo" value={chapter} onChangeText={(v) => setChapter(digits(v))} keyboardType="number-pad" maxLength={3} placeholder="23" /></View>
          <View style={{ flex: 1 }}><TextField label="Versículos (opcional)" value={verses} onChangeText={setVerses} placeholder="Ex.: 1-6" /></View>
        </View>
      ) : null}
      {scope === 'range' ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}><TextField label="Do capítulo" value={chapter} onChangeText={(v) => setChapter(digits(v))} keyboardType="number-pad" maxLength={3} placeholder="1" /></View>
          <View style={{ flex: 1 }}><TextField label="Até o capítulo" value={chapterEnd} onChangeText={(v) => setChapterEnd(digits(v))} keyboardType="number-pad" maxLength={3} placeholder="3" /></View>
        </View>
      ) : null}
      {scope === 'book' ? (
        <AppText variant="caption" muted>{book.trim() ? `Todo o livro de ${book.trim()}.` : 'Escreva o livro acima.'}</AppText>
      ) : null}
      <ListGroup inset={52}>
        <DateField label="Ler em" value={date} onChange={setDate} today={today} icon={CalendarDays} />
      </ListGroup>
      <Button
        kind={readAt ? 'secondary' : 'soft'}
        icon={BookCheck}
        label={readAt ? `Lida em ${formatDateTime(readAt)} · desmarcar` : 'Marcar como lida'}
        onPress={() => setReadAt(readAt ? null : new Date().toISOString())}
      />
      <TextField label="Reflexão (opcional)" value={reflection} onChangeText={setReflection} multiline placeholder="O que esta passagem falou com você?" />
    </FormShell>
  );
}

function GoalForm({ id }: { id?: string }) {
  const { container } = useApp();
  const s = container.spiritual;
  const today = toISODate(new Date());
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<GoalStatus>('active');
  const [target, setTarget] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    void s.getGoal(id).then((g) => {
      if (!g) return setError('Este objetivo não existe mais.');
      setTitle(g.title); setDescription(g.description); setStatus(g.status); setTarget(g.targetDate);
    });
  }, [id, s]);
  return (
    <FormShell title={id ? 'Objetivo' : 'Novo objetivo'} isNew={!id} error={error} savedMessage="Objetivo salvo"
      onSave={() => s.saveGoal({ title, description, status, targetDate: target }, id)} onDelete={() => s.deleteGoal(id!)}>
      <WritingSheet>
        <BareInput variant="title" label="Objetivo" placeholder="Ex.: Ler a Bíblia toda em 2027" value={title} onChangeText={setTitle} maxLength={200} autoFocus={!id} multiline submitBehavior="blurAndSubmit" />
        <Divider />
        <BareInput label="Como pretende alcançar" placeholder="Como pretende alcançar (opcional)" value={description} onChangeText={setDescription} multiline style={{ minHeight: 80 }} />
      </WritingSheet>
      <ListGroup inset={52}>
        <DateField label="Meta" value={target} onChange={setTarget} today={today} icon={Flag} />
      </ListGroup>
      <SegmentedControl label="Situação" options={GOAL_OPTIONS} value={status} onChange={setStatus} />
    </FormShell>
  );
}

function JournalForm({ id }: { id?: string }) {
  const { container } = useApp();
  const s = container.spiritual;
  const today = toISODate(new Date());
  const [date, setDate] = useState<string>(today);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    void s.getJournal(id).then((j) => {
      if (!j) return setError('Esta entrada não existe mais.');
      setDate(j.entryDate); setTitle(j.title); setContent(j.content);
    });
  }, [id, s]);
  return (
    <FormShell title={id ? 'Diário' : 'Nova entrada no diário'} isNew={!id} error={error} savedMessage="Entrada do diário salva"
      onSave={() => s.saveJournal({ entryDate: date, title, content }, id)} onDelete={() => s.deleteJournal(id!)}>
      <ListGroup inset={52}>
        <DateField label="Data" value={date} onChange={(d) => setDate(d ?? today)} today={today} optional={false} />
      </ListGroup>
      <WritingSheet>
        <BareInput variant="title" label="Título" placeholder="Título (opcional)" value={title} onChangeText={setTitle} maxLength={200} />
        <Divider />
        <BareInput label="Texto" placeholder="Escreva com calma…" value={content} onChangeText={setContent} multiline autoFocus={!id} style={{ minHeight: 260 }} />
      </WritingSheet>
    </FormShell>
  );
}

export function SpiritualFormScreen() {
  const { tipo, id } = useLocalSearchParams<{ tipo: SpiritualSection; id: string }>();
  const itemId = id === 'novo' ? undefined : id;
  switch (tipo) {
    case 'oracao': return <PrayerForm id={itemId} />;
    case 'leitura': return <ReadingForm id={itemId} />;
    case 'objetivo': return <GoalForm id={itemId} />;
    case 'diario': return <JournalForm id={itemId} />;
    default: return <Screen><InlineMessage text="Tela não encontrada." error /></Screen>;
  }
}

const styles = StyleSheet.create({
  sheet: { borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
});
