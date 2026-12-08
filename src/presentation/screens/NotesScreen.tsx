import { useRouter } from 'expo-router';
import { NotebookPen, SearchX } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Note } from '../../domain/entities/Note';
import { relativeDay, toISODate } from '../../shared/utils/dates';
import { firstLine } from '../../shared/utils/text';
import { AppText, Dot, EmptyState, Fab, InlineMessage, ListGroup, Loading, Screen, SearchInput, Section, Touchable } from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFocusData } from '../hooks/useFocusData';
import { spacing } from '../theme/tokens';

export function NotesScreen() {
  const { container } = useApp();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const { data, error } = useFocusData(() => container.notes.list(search), [search]);
  const today = toISODate(new Date());
  const open = (id: string) => router.push({ pathname: '/anotacao/[id]', params: { id } });

  // Capturas ainda não revisadas ficam numa "caixa de entrada" no topo.
  const inbox = search ? [] : data?.filter((n) => n.isInbox) ?? [];
  const others = search ? data ?? [] : data?.filter((n) => !n.isInbox) ?? [];

  return (
    <Screen fab={<Fab label="Nova anotação" onPress={() => open('nova')} />}>
      <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar nas anotações" />
      <InlineMessage text={error} error />
      {!data ? <Loading /> : null}
      {data?.length === 0 ? (
        search
          ? <EmptyState icon={SearchX} title="Nada encontrado" text={`Nenhuma anotação com "${search}".`} />
          : <EmptyState icon={NotebookPen} title="Nenhuma anotação ainda" text="Ideias, listas e lembretes: tudo o que você escrever fica aqui." actionLabel="Escrever anotação" onAction={() => open('nova')} />
      ) : null}

      {inbox.length ? (
        <Section title={`Da captura rápida · ${inbox.length}`} tone="primary">
          <ListGroup>{inbox.map((n) => <NoteRow key={n.id} note={n} today={today} inbox onPress={() => open(n.id)} />)}</ListGroup>
        </Section>
      ) : null}

      {others.length ? (
        <Section title={search ? `${others.length} ${others.length === 1 ? 'resultado' : 'resultados'}` : inbox.length ? 'Anotações' : undefined}>
          <ListGroup>{others.map((n) => <NoteRow key={n.id} note={n} today={today} onPress={() => open(n.id)} />)}</ListGroup>
        </Section>
      ) : null}
    </Screen>
  );
}

function NoteRow({ note, today, inbox, onPress }: { note: Note; today: string; inbox?: boolean; onPress(): void }) {
  const { colors } = useApp();
  const title = note.title || firstLine(note.content) || 'Sem título';
  const preview = note.title ? firstLine(note.content, 120) : '';
  const date = relativeDay(toISODate(new Date(note.updatedAt)), today);
  return (
    <Touchable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, editada ${date.toLowerCase()}`} scaleTo={0.985} pressedOpacity={0.7} style={styles.row}>
      <View style={styles.titleLine}>
        {inbox ? <Dot color={colors.primary} size={8} /> : null}
        <AppText variant="item" numberOfLines={1} style={{ flex: 1 }}>{title}</AppText>
        <AppText variant="caption" muted>{date}</AppText>
      </View>
      {preview ? <AppText variant="caption" muted numberOfLines={2}>{preview}</AppText> : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 3 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
