import { useRouter } from 'expo-router';
import { BookOpen, CalendarCheck, HandHeart, HardDriveDownload, NotebookPen, Plus, Settings, Sparkles } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AgendaItem } from '../../application/use-cases/tasks';
import { daysBetween, formatDateTime, relativeDay, toISODate } from '../../shared/utils/dates';
import { greeting, longDate } from '../../shared/utils/greeting';
import {
  AppText, Banner, Button, DateBadge, EmptyState, IconButton, ListGroup, ListItem, Loading, ProgressBar, Screen,
  ScreenHeader, Section, TaskItem, TextLink, Touchable,
} from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFocusData } from '../hooks/useFocusData';
import { useTaskActions } from '../hooks/useTaskActions';
import { radius, spacing } from '../theme/tokens';

export function HomeScreen() {
  const { preferences, container, colors } = useApp();
  const router = useRouter();
  const { data, reload } = useFocusData(async () => {
    const [dashboard, backup, spiritual] = await Promise.all([
      container.tasks.dashboard(), container.backup.loadSettings(), container.spiritual.overview(),
    ]);
    return { dashboard, backup, spiritual, now: new Date() };
  });
  const { toggle } = useTaskActions(reload);
  const now = data?.now ?? new Date();
  const today = toISODate(now);
  const openTask = (id: string) => router.push({ pathname: '/tarefa/[id]', params: { id } });

  const lastBackup = [data?.backup.lastSentAt, data?.backup.lastExportAt].filter(Boolean).sort().pop() ?? null;
  const backupStale = data && (!lastBackup || daysBetween(toISODate(new Date(lastBackup)), today) > 7);

  const todayList = data?.dashboard.today ?? [];
  const overdue = data?.dashboard.overdue ?? [];
  const doneCount = todayList.filter((t) => t.status === 'completed').length;

  return (
    <Screen inTabs onRefresh={reload}>
      <ScreenHeader
        overline={greeting(now, preferences.userName)}
        title={longDate(now)}
        right={
          <>
            <IconButton icon={NotebookPen} label="Anotações" onPress={() => router.push('/anotacoes')} />
            <IconButton icon={Settings} label="Configurações" onPress={() => router.push('/configuracoes')} />
          </>
        }
      />

      {data ? <DaySummary total={todayList.length} done={doneCount} overdue={overdue.length} /> : <Loading />}

      {/* Atalho para a captura: o jeito mais rápido de registrar algo. */}
      <Touchable
        onPress={() => router.push('/captura')}
        accessibilityRole="button"
        accessibilityLabel="Capturar uma ideia, tarefa ou oração"
        scaleTo={0.98}
        style={[styles.capture, { backgroundColor: colors.card }]}>
        <View style={[styles.captureIcon, { backgroundColor: colors.primarySoft }]}>
          <Plus color={colors.primaryText} size={18} strokeWidth={2.6} />
        </View>
        <AppText tone="faint" style={{ flex: 1 }}>Capturar uma ideia, tarefa ou oração…</AppText>
      </Touchable>

      {backupStale ? (
        <Banner
          icon={HardDriveDownload}
          title={lastBackup ? 'Faz tempo desde o último backup' : 'Você ainda não fez backup'}
          text={lastBackup ? `O último foi em ${formatDateTime(lastBackup)}. Seus dados ficam só neste aparelho.` : 'Seus dados ficam só neste aparelho. Um backup evita perder tudo.'}
          action={<Button label="Fazer backup" kind="secondary" small onPress={() => router.push('/configuracoes/backup')} />}
        />
      ) : null}

      {overdue.length ? (
        <Section title={`Atrasadas · ${overdue.length}`} tone="warning">
          <ListGroup inset={52}>
            {overdue.map((t) => <TaskItem key={t.id} task={t} today={today} onPress={() => openTask(t.id)} onToggle={() => void toggle(t)} />)}
          </ListGroup>
        </Section>
      ) : null}

      <Section title="Hoje" right={<TextLink label="Ver agenda" onPress={() => router.push('/calendario')} />}>
        {data && todayList.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card }]}>
            <EmptyState
              compact
              title="Dia livre"
              text="Nada marcado para hoje. Planeje algo ou aproveite o descanso."
              actionLabel="Adicionar tarefa"
              onAction={() => router.push({ pathname: '/tarefa/[id]', params: { id: 'nova', date: today } })}
            />
          </View>
        ) : (
          <ListGroup inset={52}>
            {todayList.map((t) => <TaskItem key={t.id} task={t} today={today} showDate={false} onPress={() => openTask(t.id)} onToggle={() => void toggle(t)} />)}
          </ListGroup>
        )}
      </Section>

      {data?.dashboard.nextAppointments.length ? (
        <Section title="Próximos compromissos">
          <ListGroup inset={76}>
            {data.dashboard.nextAppointments.map((i) => <AppointmentRow key={i.key} item={i} today={today} onPress={() => openTask(i.task.id)} />)}
          </ListGroup>
        </Section>
      ) : null}

      {data ? (
        <Section title="Espiritual" right={<TextLink label="Abrir" onPress={() => router.push('/espiritual')} />}>
          <ListGroup inset={62}>
            <ListItem
              icon={HandHeart}
              iconTone="primary"
              title="Pedidos de oração"
              subtitle={data.spiritual.activePrayers
                ? `${data.spiritual.activePrayers} ${data.spiritual.activePrayers === 1 ? 'ativo' : 'ativos'} · ${data.spiritual.prayedToday ? `orou por ${data.spiritual.prayedToday} hoje` : 'nenhuma oração registrada hoje'}`
                : 'Nenhum pedido ativo'}
              chevron
              onPress={() => router.push({ pathname: '/espiritual', params: { secao: 'oracao' } })}
            />
            <ListItem
              icon={BookOpen}
              iconTone="primary"
              title={data.spiritual.nextReading
                ? `${data.spiritual.nextReading.book} ${data.spiritual.nextReading.chapter}${data.spiritual.nextReading.verses ? `:${data.spiritual.nextReading.verses}` : ''}`
                : 'Leitura bíblica'}
              subtitle={data.spiritual.nextReading
                ? `Próxima leitura · ${relativeDay(data.spiritual.nextReading.scheduledDate!, today).toLowerCase()}`
                : 'Nenhuma leitura planejada'}
              titleTone={data.spiritual.nextReading && data.spiritual.nextReading.scheduledDate! < today ? 'warning' : 'default'}
              chevron
              onPress={() => router.push({ pathname: '/espiritual', params: { secao: 'leitura' } })}
            />
          </ListGroup>
        </Section>
      ) : null}
    </Screen>
  );
}

/** Resumo do dia em linguagem natural, com progresso das conclusões. */
function DaySummary({ total, done, overdue }: { total: number; done: number; overdue: number }) {
  const { colors } = useApp();
  if (total === 0 && overdue === 0) {
    return (
      <View style={styles.summaryRow}>
        <Sparkles color={colors.warning} size={18} />
        <AppText muted>Tudo em dia. Nenhuma pendência para hoje.</AppText>
      </View>
    );
  }
  const left = total - done;
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.summaryRow}>
        <CalendarCheck color={done === total && total > 0 ? colors.success : colors.primary} size={18} />
        <AppText muted style={{ flex: 1 }}>
          {total === 0 ? 'Nada marcado para hoje' : left === 0 ? `Você concluiu tudo de hoje (${total})` : `${left} de ${total} ${total === 1 ? 'item' : 'itens'} para hoje`}
          {overdue ? <AppText tone="warning" style={{ fontWeight: '600' }}>{`  ·  ${overdue} ${overdue === 1 ? 'atrasada' : 'atrasadas'}`}</AppText> : null}
        </AppText>
      </View>
      {total > 0 ? <ProgressBar value={done / total} label={`${done} de ${total} concluídos hoje`} /> : null}
    </View>
  );
}

function AppointmentRow({ item, today, onPress }: { item: AgendaItem; today: string; onPress(): void }) {
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.task.title}, ${relativeDay(item.date, today)}${item.task.dueTime ? ` às ${item.task.dueTime}` : ''}`}
      scaleTo={0.985}
      pressedOpacity={0.7}
      style={styles.appointment}>
      <DateBadge date={item.date} highlight={item.date === today} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="item" numberOfLines={2}>{item.task.title}</AppText>
        <AppText variant="caption" muted>
          {relativeDay(item.date, today)}{item.task.dueTime ? ` · ${item.task.dueTime}` : ' · dia todo'}
        </AppText>
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  capture: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.md, padding: spacing.md, minHeight: 56 },
  captureIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { borderRadius: radius.md },
  appointment: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
