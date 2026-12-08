import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ListPlus, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatDateTime } from '../../shared/utils/dates';
import { AppText, BareInput, Button, Divider, IconButton, InlineMessage, Screen } from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { radius, spacing } from '../theme/tokens';

/** Editor de anotação limpo, sem caixas: título e texto como numa folha. */
export function NoteFormScreen() {
  const { container, colors } = useApp();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'nova';
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    void container.notes.get(id).then((note) => {
      if (!note) { setError('Esta anotação não existe mais.'); return; }
      setTitle(note.title);
      setContent(note.content);
      setInfo(`Criada em ${formatDateTime(note.createdAt)} · editada em ${formatDateTime(note.updatedAt)}`);
    });
  }, [container, id, isNew]);

  async function save() {
    setSaving(true);
    try {
      await container.notes.save({ title, content }, isNew ? undefined : id);
      toast('Anotação salva');
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!(await confirm({ title: 'Excluir anotação?', message: 'Ela será apagada deste aparelho.', confirmLabel: 'Excluir', destructive: true }))) return;
    await container.notes.delete(id);
    toast('Anotação excluída');
    router.back();
  }

  const toTask = () => router.push({ pathname: '/tarefa/[id]', params: { id: 'nova', title: title || content.split('\n')[0] } });

  return (
    <Screen footer={<Button label="Salvar" onPress={() => void save()} loading={saving} style={{ flex: 1 }} />}>
      <Stack.Screen
        options={{
          title: isNew ? 'Nova anotação' : '',
          headerRight: isNew ? undefined : () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton icon={ListPlus} label="Transformar em tarefa" onPress={toTask} />
              <IconButton icon={Trash2} label="Excluir anotação" tone="danger" onPress={() => void remove()} />
            </View>
          ),
        }}
      />
      <InlineMessage text={error} error />
      <View style={[styles.sheet, { backgroundColor: colors.card }]}>
        <BareInput variant="title" label="Título" value={title} onChangeText={setTitle} placeholder="Título" maxLength={200} />
        <Divider />
        <BareInput
          label="Texto da anotação"
          value={content}
          onChangeText={setContent}
          placeholder="Comece a escrever…"
          multiline
          autoFocus={isNew}
          style={{ minHeight: 280 }}
        />
      </View>
      {info ? <AppText variant="caption" muted style={{ textAlign: 'center' }}>{info}</AppText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sheet: { borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
});
