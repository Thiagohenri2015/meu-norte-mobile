import { useLocalSearchParams, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { BookOpen, Check, CircleCheck, Feather, HandHeart, Target } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BibleReading, GOAL_STATUS_LABELS, PRAYER_STATUS_LABELS, PrayerSummary, SpiritualGoal } from '../../domain/entities/Spiritual';
import { formatDate, formatDateTime, relativeDay, toISODate } from '../../shared/utils/dates';
import { firstLine } from '../../shared/utils/text';
import {
  AppText, Badge, Checkbox, DateBadge, EmptyState, Fab, InlineMessage, ListGroup, ListItem, Loading, Screen, Section,
  SegmentedControl, Touchable,
} from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { useFocusData } from '../hooks/useFocusData';
import { animateList } from '../hooks/useTaskActions';
import { radius, spacing, type } from '../theme/tokens';

export type SpiritualSection = 'oracao' | 'leitura' | 'objetivo' | 'diario';
const SECTIONS: { value: SpiritualSection; label: string }[] = [
  { value: 'oracao', label: 'Orações' }, { value: 'leitura', label: 'Leituras' },
  { value: 'objetivo', label: 'Objetivos' }, { value: 'diario', label: 'Diário' },
];
const NEW_LABEL: Record<SpiritualSection, string> = {
  oracao: 'Novo pedido de oração', leitura: 'Nova leitura', objetivo: 'Novo objetivo', diario: 'Nova entrada no diário',
};
const EMPTY: Record<SpiritualSection, { icon: LucideIcon; title: string; text: string; action: string }> = {
  oracao: { icon: HandHeart, title: 'Nenhum pedido de oração', text: 'Anote por quem e pelo que você está orando e acompanhe as respostas.', action: 'Adicionar pedido' },
  leitura: { icon: BookOpen, title: 'Nenhuma leitura planejada', text: 'Planeje capítulos para ler e registre suas reflexões.', action: 'Planejar leitura' },
  objetivo: { icon: Target, title: 'Nenhum objetivo ainda', text: 'Defina metas para sua vida espiritual, como ler a Bíblia toda.', action: 'Criar objetivo' },
  diario: { icon: Feather, title: 'Diário em branco', text: 'Um espaço tranquilo para registrar o que Deus tem falado com você.', action: 'Escrever hoje' },
};

export function SpiritualScreen() {
  const { container } = useApp();
  const { toast } = useFeedback();
  const router = useRouter();
  const params = useLocalSearchParams<{ secao?: SpiritualSection }>();
  const [section, setSection] = useState<SpiritualSection>(params.secao ?? 'oracao');
  // Atalhos do Início trocam a seção mesmo com a aba já aberta.
  useEffect(() => { if (params.secao) setSection(params.secao); }, [params.secao]);
  const s = container.spiritual;
  const { data, error, reload } = useFocusData(async () => {
    const overview = await s.overview();
    switch (section) {
      case 'oracao': return { overview, kind: 'oracao' as const, items: await s.prayers() };
      case 'leitura': return { overview, kind: 'leitura' as const, items: await s.readings() };
      case 'objetivo': return { overview, kind: 'objetivo' as const, items: await s.goals() };
      case 'diario': return { overview, kind: 'diario' as const, items: await s.journal() };
    }
  }, [section]);
  const today = toISODate(new Date());
  const open = (id: string) => router.push({ pathname: '/espiritual-item/[tipo]/[id]', params: { tipo: section, id } });
  const current = data && data.kind === section ? data : null;

  const pray = async (p: PrayerSummary) => {
    await s.pray(p.id);
    await reload();
    toast(`Oração registrada · ${p.prayedCount + 1}× por "${firstLine(p.title, 30)}"`);
  };
  const toggleRead = async (r: BibleReading) => {
    await s.toggleRead(r.id);
    animateList();
    await reload();
    if (!r.readAt) toast('Leitura concluída');
  };

  const overview = data?.overview;
  const subtitle = overview
    ? overview.activePrayers
      ? `${overview.activePrayers} ${overview.activePrayers === 1 ? 'pedido ativo' : 'pedidos ativos'} · ${overview.prayedToday ? `orou por ${overview.prayedToday} hoje` : 'nenhuma oração registrada hoje'}`
      : 'Oração, leitura e reflexão'
    : undefined;

  return (
    <Screen inTabs title="Espiritual" subtitle={subtitle} onRefresh={reload} fab={<Fab label={NEW_LABEL[section]} onPress={() => open('novo')} />}>
      <SegmentedControl options={SECTIONS} value={section} onChange={(v) => { animateList(); setSection(v); }} />
      <InlineMessage text={error} error />
      {!current ? <Loading /> : null}
      {current && current.items.length === 0 ? (
        <EmptyState icon={EMPTY[section].icon} title={EMPTY[section].title} text={EMPTY[section].text} actionLabel={EMPTY[section].action} onAction={() => open('novo')} />
      ) : null}

      {current?.kind === 'oracao' ? <Prayers items={current.items} today={today} onOpen={open} onPray={(p) => void pray(p)} /> : null}
      {current?.kind === 'leitura' ? <Readings items={current.items} today={today} onOpen={open} onToggle={(r) => void toggleRead(r)} /> : null}
      {current?.kind === 'objetivo' ? <Goals items={current.items} onOpen={open} /> : null}
      {current?.kind === 'diario' && current.items.length ? (
        <ListGroup inset={76}>
          {current.items.map((j) => (
            <Touchable key={j.id} onPress={() => open(j.id)} accessibilityRole="button" accessibilityLabel={`${j.title || firstLine(j.content)}, ${formatDate(j.entryDate)}`} scaleTo={0.985} pressedOpacity={0.7} style={styles.journal}>
              <DateBadge date={j.entryDate} highlight={j.entryDate === today} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="item" numberOfLines={1}>{j.title || firstLine(j.content) || 'Sem título'}</AppText>
                <AppText variant="caption" muted numberOfLines={2}>{j.title ? firstLine(j.content, 140) : relativeDay(j.entryDate, today)}</AppText>
              </View>
            </Touchable>
          ))}
        </ListGroup>
      ) : null}
    </Screen>
  );
}

function Prayers({ items, today, onOpen, onPray }: { items: PrayerSummary[]; today: string; onOpen(id: string): void; onPray(p: PrayerSummary): void }) {
  const active = items.filter((p) => p.status === 'active');
  const others = items.filter((p) => p.status !== 'active');
  const row = (p: PrayerSummary) => {
    const prayedToday = Boolean(p.lastPrayedAt && toISODate(new Date(p.lastPrayedAt)) === today);
    const meta = p.prayedCount
      ? `Orou ${p.prayedCount}× · última ${relativeDay(toISODate(new Date(p.lastPrayedAt!)), today).toLowerCase()}`
      : 'Ainda sem oração registrada';
    return (
      <View key={p.id} style={styles.prayer}>
        <Touchable onPress={() => onOpen(p.id)} accessibilityRole="button" accessibilityLabel={`${p.title}, ${PRAYER_STATUS_LABELS[p.status]}, ${meta}`} scaleTo={0.99} pressedOpacity={0.6} style={{ flex: 1, gap: 3, paddingVertical: spacing.md }}>
          <AppText variant="item" numberOfLines={2}>{p.title}</AppText>
          <AppText variant="caption" muted>{meta}</AppText>
          {p.status !== 'active' ? (
            <Badge label={PRAYER_STATUS_LABELS[p.status]} tone={p.status === 'answered' ? 'success' : 'neutral'} icon={p.status === 'answered' ? CircleCheck : undefined} />
          ) : null}
        </Touchable>
        {p.status === 'active' ? <PrayButton prayedToday={prayedToday} title={p.title} onPress={() => onPray(p)} /> : null}
      </View>
    );
  };
  return (
    <>
      {active.length ? <Section title={`Orando · ${active.length}`}><ListGroup>{active.map(row)}</ListGroup></Section> : null}
      {others.length ? <Section title="Respondidos e pausados"><ListGroup>{others.map(row)}</ListGroup></Section> : null}
    </>
  );
}

/** "Orei": registra a oração; depois de orar hoje mostra um sinal discreto, mas continua disponível. */
function PrayButton({ prayedToday, title, onPress }: { prayedToday: boolean; title: string; onPress(): void }) {
  const { colors } = useApp();
  const Icon = prayedToday ? Check : HandHeart;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Registrar que orei por ${title}`}
      accessibilityHint={prayedToday ? 'Você já orou hoje. Toque para registrar outra vez.' : undefined}
      scaleTo={0.9}
      style={[styles.pray, { backgroundColor: prayedToday ? colors.successSoft : colors.primarySoft }]}>
      <Icon color={prayedToday ? colors.successText : colors.primaryText} size={16} strokeWidth={2.4} />
      <Text style={[type.caption, { fontWeight: '700', color: prayedToday ? colors.successText : colors.primaryText }]}>{prayedToday ? 'Hoje' : 'Orei'}</Text>
    </Touchable>
  );
}

function Readings({ items, today, onOpen, onToggle }: { items: BibleReading[]; today: string; onOpen(id: string): void; onToggle(r: BibleReading): void }) {
  const { colors } = useApp();
  const toRead = items.filter((r) => !r.readAt);
  const read = items.filter((r) => r.readAt);
  const row = (r: BibleReading) => {
    const name = `${r.book} ${r.chapter}${r.verses ? `:${r.verses}` : ''}`;
    const late = !r.readAt && r.scheduledDate !== null && r.scheduledDate < today;
    const meta = r.readAt ? `Lida em ${formatDateTime(r.readAt)}` : r.scheduledDate ? `Para ${relativeDay(r.scheduledDate, today).toLowerCase()}` : 'Sem data';
    return (
      <View key={r.id} style={styles.reading}>
        <Checkbox checked={Boolean(r.readAt)} onPress={() => onToggle(r)} label={`Marcar ${name} como ${r.readAt ? 'não lida' : 'lida'}`} tone="primary" />
        <Touchable onPress={() => onOpen(r.id)} accessibilityRole="button" accessibilityLabel={`${name}, ${late ? 'atrasada, ' : ''}${meta}`} scaleTo={0.99} pressedOpacity={0.6} style={{ flex: 1, gap: 3, paddingVertical: spacing.md }}>
          <Text style={[type.item, { color: r.readAt ? colors.textMuted : colors.text, textDecorationLine: r.readAt ? 'line-through' : 'none' }]}>{name}</Text>
          <Text style={[type.caption, { color: late ? colors.warningText : colors.textMuted, fontWeight: late ? '600' : '400' }]}>{late ? `Atrasada · ${meta}` : meta}</Text>
        </Touchable>
      </View>
    );
  };
  return (
    <>
      {toRead.length ? <Section title={`Para ler · ${toRead.length}`}><ListGroup inset={52}>{toRead.map(row)}</ListGroup></Section> : null}
      {read.length ? <Section title="Lidas"><ListGroup inset={52}>{read.map(row)}</ListGroup></Section> : null}
    </>
  );
}

function Goals({ items, onOpen }: { items: SpiritualGoal[]; onOpen(id: string): void }) {
  return (
    <ListGroup inset={62}>
      {items.map((g) => (
        <ListItem
          key={g.id}
          icon={g.status === 'achieved' ? CircleCheck : Target}
          iconTone={g.status === 'achieved' ? 'success' : g.status === 'active' ? 'primary' : 'muted'}
          title={g.title}
          subtitle={`${GOAL_STATUS_LABELS[g.status]}${g.targetDate ? ` · meta ${formatDate(g.targetDate)}` : ''}`}
          chevron
          onPress={() => onOpen(g.id)}
        />
      ))}
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  prayer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  pray: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radius.full, paddingHorizontal: spacing.md, minHeight: 36, minWidth: 72, justifyContent: 'center' },
  reading: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: spacing.xs, paddingRight: spacing.lg },
  journal: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
