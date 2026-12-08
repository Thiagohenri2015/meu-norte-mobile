import { useFocusEffect, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { CalendarClock, CircleCheck, HandHeart, NotebookPen, Sparkles } from 'lucide-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInputInstance, View } from 'react-native';
import { analyzeCapture, CaptureKind } from '../../application/services/captureParser';
import {
  AppText, BareInput, Button, Chips, DateField, ListGroup, Option, Screen, Section, TimeField, Touchable,
} from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { radius, spacing } from '../theme/tokens';

const KIND_INFO: Record<CaptureKind, { label: string; icon: LucideIcon; placeholder: string; destination: string; saved: string; article: string }> = {
  note: { label: 'Anotação', icon: NotebookPen, placeholder: 'O que está na sua cabeça?', destination: 'Vai para Anotações', saved: 'Anotação salva', article: 'uma anotação' },
  task: { label: 'Tarefa', icon: CircleCheck, placeholder: 'Ex.: Pagar a conta de luz amanhã', destination: 'Vai para Tarefas', saved: 'Tarefa salva', article: 'uma tarefa' },
  appointment: { label: 'Compromisso', icon: CalendarClock, placeholder: 'Ex.: Dentista sexta às 14h', destination: 'Vai para a Agenda', saved: 'Compromisso salvo na agenda', article: 'um compromisso' },
  prayer: { label: 'Oração', icon: HandHeart, placeholder: 'Ex.: Saúde da minha mãe', destination: 'Vai para Espiritual · Orações', saved: 'Pedido de oração salvo', article: 'um pedido de oração' },
};
const KINDS: Option<CaptureKind>[] = (Object.keys(KIND_INFO) as CaptureKind[]).map((value) => ({ value, label: KIND_INFO[value].label, icon: KIND_INFO[value].icon }));

/**
 * Captura rápida: escreva primeiro, classifique depois.
 * O texto é analisado para sugerir o tipo e encontrar data e hora ("amanhã às 9h").
 */
export function CaptureScreen() {
  const { container, colors } = useApp();
  const { toast } = useFeedback();
  const router = useRouter();
  const input = useRef<TextInputInstance>(null);
  const today = container.tasks.today();
  const [kind, setKind] = useState<CaptureKind>('note');
  const [kindTouched, setKindTouched] = useState(false);
  const [text, setText] = useState('');
  // undefined = usar o que foi reconhecido no texto; null = sem data/hora escolhido pelo usuário.
  const [dateOverride, setDateOverride] = useState<string | null | undefined>(undefined);
  const [timeOverride, setTimeOverride] = useState<string | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  // Ao abrir a aba, o teclado já aparece.
  useFocusEffect(useCallback(() => {
    const timer = setTimeout(() => input.current?.focus(), 250);
    return () => clearTimeout(timer);
  }, []));

  const analysis = useMemo(() => analyzeCapture(text, today), [text, today]);
  const scheduled = kind === 'task' || kind === 'appointment';
  const date = dateOverride !== undefined ? dateOverride : analysis.date ?? (kind === 'appointment' ? today : null);
  const time = date ? (timeOverride !== undefined ? timeOverride : analysis.time) : null;
  const title = scheduled ? analysis.title : text.trim().split('\n')[0] ?? '';
  const suggestion = !kindTouched && analysis.suggestion && analysis.suggestion !== kind ? analysis.suggestion : null;

  const chooseKind = (value: CaptureKind) => { setKind(value); setKindTouched(true); };

  function reset() {
    setText('');
    setDateOverride(undefined);
    setTimeOverride(undefined);
    setKindTouched(false);
  }

  async function save() {
    const value = text.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      let open: () => void;
      if (kind === 'note') {
        const [first, ...rest] = value.split('\n');
        // Texto curto vira título; texto longo fica todo no conteúdo.
        const short = rest.length === 0 && (first ?? '').length <= 80;
        const note = await container.notes.save({ title: short ? first ?? '' : '', content: short ? '' : value, isInbox: true });
        open = () => router.push({ pathname: '/anotacao/[id]', params: { id: note.id } });
      } else if (kind === 'prayer') {
        const [first, ...rest] = value.split('\n');
        await container.spiritual.savePrayer({ title: first ?? '', description: rest.join('\n').trim(), status: 'active' });
        open = () => router.push({ pathname: '/espiritual', params: { secao: 'oracao' } });
      } else {
        const task = await container.tasks.save({
          kind, title: title || value, description: value.includes('\n') ? value.split('\n').slice(1).join('\n').trim() : '',
          priority: 'medium', dueDate: date, dueTime: time, recurrence: null,
        });
        open = () => router.push({ pathname: '/tarefa/[id]', params: { id: task.id } });
      }
      toast({ message: KIND_INFO[kind].saved, action: { label: 'Ver', onPress: () => open() } });
      reset();
    } catch (e) {
      toast({ message: (e as Error).message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  function moreDetails() {
    router.push({
      pathname: '/tarefa/[id]',
      params: { id: 'nova', kind, title: title || text.trim(), ...(date ? { date } : {}), ...(time ? { time } : {}) },
    });
    reset();
  }

  const info = KIND_INFO[kind];
  const KindIcon = info.icon;

  return (
    <Screen
      inTabs
      title="Capturar"
      subtitle="Registre agora, organize depois."
      footer={
        <>
          {scheduled ? <Button label="Mais detalhes" kind="secondary" onPress={moreDetails} disabled={!text.trim()} /> : null}
          <Button label={`Salvar ${info.label.toLowerCase()}`} onPress={() => void save()} disabled={!text.trim()} loading={saving} style={{ flex: 1 }} />
        </>
      }>
      <View style={[styles.editor, { backgroundColor: colors.card }]}>
        <BareInput
          ref={input}
          label="Texto da captura"
          value={text}
          onChangeText={(t) => { setText(t); if (!t) { setDateOverride(undefined); setTimeOverride(undefined); } }}
          placeholder={info.placeholder}
          multiline
          submitBehavior={kind === 'note' ? 'newline' : 'submit'}
          returnKeyType={kind === 'note' ? 'default' : 'done'}
          onSubmitEditing={() => void save()}
          style={styles.editorInput}
        />
      </View>

      <View style={{ gap: spacing.md }}>
        <Chips label="Isto é" options={KINDS} value={kind} onChange={chooseKind} wrap />
        {suggestion ? (
          <Touchable
            onPress={() => chooseKind(suggestion)}
            accessibilityRole="button"
            accessibilityLabel={`Sugestão: transformar em ${KIND_INFO[suggestion].article}`}
            scaleTo={0.97}
            style={[styles.suggestion, { backgroundColor: colors.primarySoft }]}>
            <Sparkles color={colors.primaryText} size={16} />
            <AppText variant="caption" tone="primary" style={{ flex: 1, fontWeight: '600' }}>
              Parece {KIND_INFO[suggestion].article}. Tocar para usar.
            </AppText>
          </Touchable>
        ) : null}
      </View>

      {text.trim() ? (
        <Section title="Prévia">
          <ListGroup inset={spacing.lg}>
            <View style={styles.preview}>
              <View style={[styles.previewIcon, { backgroundColor: colors.primarySoft }]}>
                <KindIcon color={colors.primaryText} size={18} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="item" numberOfLines={3}>{title || text.trim()}</AppText>
                <AppText variant="caption" muted>{info.label} · {info.destination}</AppText>
              </View>
            </View>
            {scheduled ? (
              <DateField
                label="Data"
                value={date}
                onChange={setDateOverride}
                today={today}
                optional={kind === 'task'}
              />
            ) : null}
            {scheduled && date ? <TimeField label="Horário" value={time} onChange={setTimeOverride} /> : null}
          </ListGroup>
          {scheduled && (analysis.date || analysis.time) && dateOverride === undefined ? (
            <AppText variant="caption" muted style={{ paddingHorizontal: spacing.xs }}>
              Data e horário reconhecidos no texto. Toque para alterar.
            </AppText>
          ) : null}
        </Section>
      ) : (
        <AppText variant="caption" muted style={{ paddingHorizontal: spacing.xs }}>
          Dica: escreva naturalmente, como "reunião sexta às 15h" ou "pagar boleto dia 10". O Meu Norte reconhece a data e sugere o tipo.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  editor: { borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  editorInput: { minHeight: 120, fontSize: 18, lineHeight: 26 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.sm, paddingHorizontal: spacing.md, minHeight: 44 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  previewIcon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
