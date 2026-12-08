import { randomUUID } from 'expo-crypto';
import { CircleAlert, CircleCheck, FileDown, FileUp, KeyRound, Send, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { summarizeCounts } from '../../application/services/backupText';
import { BACKUP_INTERVALS, BackupPayload, BackupSettings, INTERVAL_LABELS, isEmailConfigured } from '../../domain/entities/Backup';
import { appsScriptCode } from '../../infrastructure/backup/appsScriptCode';
import { syncBackgroundBackup } from '../../infrastructure/backup/backgroundBackup';
import { composeBackupEmail, pickBackupFile, shareBackupFile } from '../../infrastructure/backup/backupFiles';
import { daysBetween, formatDateTime, toISODate } from '../../shared/utils/dates';
import { AppText, Banner, Button, Chips, ListGroup, ListItem, Loading, Screen, Section, Surface, TextField } from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { useFocusData } from '../hooks/useFocusData';
import { spacing, type } from '../theme/tokens';

const INTERVAL_OPTIONS = BACKUP_INTERVALS.map((value) => ({ value: value as number, label: INTERVAL_LABELS[value]! }));

const STEPS = [
  'Toque em "Compartilhar código do script" e envie o texto para você mesmo (e-mail, WhatsApp, Drive...).',
  'No computador (ou no navegador do celular, em modo computador), abra script.google.com com a conta Google que vai receber os backups e crie um "Novo projeto".',
  'Apague o que estiver no editor, cole o código e salve.',
  'Selecione a função "testar" e toque em Executar. Autorize o acesso quando o Google pedir (em "Avançado", escolha continuar).',
  'Toque em Implantar > Nova implantação > tipo "App da Web". Executar como: Eu. Quem pode acessar: Qualquer pessoa. Implante.',
  'Copie o "URL do app da Web" (termina em /exec), cole abaixo e toque em "Salvar e testar".',
];

type Busy = '' | 'send' | 'export' | 'import' | 'test' | 'other';

export function BackupScreen() {
  const { container, reloadPreferences, colors } = useApp();
  const { toast, choose, confirm } = useFeedback();
  const backup = container.backup;
  const { data: settings, reload } = useFocusData(() => backup.loadSettings());
  const [busy, setBusy] = useState<Busy>('');
  const [url, setUrl] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  const ok = (message: string) => toast({ message, duration: message.length > 60 ? 6000 : undefined });

  async function run(kind: Busy, work: () => Promise<void>) {
    setBusy(kind);
    try {
      await work();
    } catch (e) {
      toast({ message: (e as Error).message, tone: 'error', duration: 6000 });
    } finally {
      setBusy('');
      void reload();
    }
  }

  const sendNow = () => run('send', async () => {
    const current = await backup.loadSettings();
    if (isEmailConfigured(current)) {
      await backup.sendByEmail();
      ok('Backup enviado para o seu e-mail.');
      return;
    }
    // Sem o script: abre o app de e-mail com o arquivo anexado.
    const file = await backup.createFile();
    const opened = await composeBackupEmail(file.fileName, file.text, `Meu Norte · backup de ${formatDateTime(file.payload.createdAt)}`,
      `Conteúdo: ${summarizeCounts(file.payload.counts)}.`);
    if (!opened) await shareBackupFile(file.fileName, file.text);
    await backup.markExported();
    ok('Escolha o destinatário e toque em enviar. Para enviar sozinho, configure o envio automático abaixo.');
  });

  const exportFile = () => run('export', async () => {
    const file = await backup.createFile();
    await shareBackupFile(file.fileName, file.text);
    await backup.markExported();
    ok(`Arquivo ${file.fileName} gerado. Guarde-o fora do celular (Drive, e-mail, computador).`);
  });

  const importFile = () => run('import', async () => {
    const text = await pickBackupFile();
    if (!text) return;
    const payload = await backup.readFile(text);
    await askMode(payload);
  });

  async function askMode(payload: BackupPayload) {
    const mode = await choose({
      title: 'Importar backup',
      message: `Backup de ${formatDateTime(payload.createdAt)} (app ${payload.appVersion}).\n${summarizeCounts(payload.counts)}.\n\n`
        + 'Substituir: deixa tudo igual ao backup (ideal depois de reinstalar).\nMesclar: junta o backup com o que já existe.',
      actions: [
        { label: 'Substituir tudo', value: 'replace', kind: 'danger' },
        { label: 'Mesclar com os dados atuais', value: 'merge', kind: 'secondary' },
      ],
    });
    if (!mode) return;
    if (mode === 'replace' && !(await confirm({
      title: 'Substituir tudo?',
      message: 'Os dados atuais deste aparelho serão trocados pelos do backup. Uma cópia de segurança fica guardada no app.',
      confirmLabel: 'Substituir',
      destructive: true,
    }))) return;
    await backup.importPayload(payload, mode);
    await reloadPreferences();
    ok(mode === 'replace'
      ? 'Backup restaurado. Uma cópia dos dados anteriores ficou guardada no app.'
      : 'Backup mesclado com os dados atuais.');
  }

  async function update(changes: Partial<BackupSettings>) {
    const next = await backup.updateSettings(changes);
    await syncBackgroundBackup(next.intervalDays > 0 && isEmailConfigured(next));
    await reload();
    return next;
  }

  const setInterval = (intervalDays: number) => run('other', async () => {
    const current = await backup.loadSettings();
    if (intervalDays > 0 && !isEmailConfigured(current)) {
      setShowSetup(true);
      throw new Error('Para enviar sozinho, configure primeiro o envio por e-mail (logo abaixo).');
    }
    await update({ intervalDays });
    ok(intervalDays ? `Envio automático: ${INTERVAL_LABELS[intervalDays]!.toLowerCase()}.` : 'Envio automático desligado.');
  });

  async function ensureToken(): Promise<string> {
    const current = await backup.loadSettings();
    if (current.token) return current.token;
    return (await update({ token: randomUUID().replace(/-/g, '') })).token;
  }

  const shareCode = () => run('other', async () => {
    const value = await ensureToken();
    await Share.share({ title: 'Código do script do Meu Norte', message: appsScriptCode(value) });
  });

  const saveAndTest = () => run('test', async () => {
    if (token !== null) await update({ token: token.replace(/[^\w-]/g, '') });
    await ensureToken();
    await update({ scriptUrl: url ?? settings?.scriptUrl ?? '' });
    setUrl(null);
    setToken(null);
    await backup.sendByEmail();
    ok('Tudo certo! O backup de teste foi enviado. Confira seu e-mail (e a caixa de spam).');
  });

  const removeConfig = async () => {
    if (!(await confirm({ title: 'Remover configuração?', message: 'O envio automático será desligado.', confirmLabel: 'Remover', destructive: true }))) return;
    await run('other', async () => {
      await update({ scriptUrl: '', token: '', intervalDays: 0 });
      setUrl(null);
      setToken(null);
      ok('Configuração removida.');
    });
  };

  if (!settings) return <Screen><Loading /></Screen>;
  const configured = isEmailConfigured(settings);
  const last = [settings.lastSentAt, settings.lastExportAt].filter(Boolean).sort().pop() ?? null;
  const stale = !last || daysBetween(toISODate(new Date(last)), toISODate(new Date())) > 7;
  const spinner = (kind: Busy) => (busy === kind ? <ActivityIndicator color={colors.primary} /> : undefined);

  return (
    <Screen>
      {/* Situação atual, em uma frase. */}
      <Banner
        icon={stale ? CircleAlert : CircleCheck}
        tone={stale ? 'warning' : 'success'}
        title={last ? (stale ? 'Backup desatualizado' : 'Backup em dia') : 'Nenhum backup ainda'}
        text={[
          settings.lastSentAt ? `Último envio por e-mail: ${formatDateTime(settings.lastSentAt)}.` : '',
          settings.lastExportAt ? `Último arquivo gerado: ${formatDateTime(settings.lastExportAt)}.` : '',
          settings.intervalDays && configured ? `Envio automático: ${INTERVAL_LABELS[settings.intervalDays]!.toLowerCase()}.` : '',
          !last ? 'Os dados ficam só neste aparelho. Faça um backup para não perder nada.' : '',
        ].filter(Boolean).join('\n')}
      />
      {settings.lastError ? (
        <Banner tone="danger" title="O último envio automático falhou" text={`${formatDateTime(settings.lastAttemptAt ?? '')}: ${settings.lastError}`} />
      ) : null}

      <Section title="Fazer backup agora">
        <ListGroup inset={62}>
          <ListItem
            icon={Send}
            iconTone="primary"
            title="Enviar por e-mail agora"
            subtitle={configured ? 'Vai direto para o seu e-mail.' : 'Abre o app de e-mail com o arquivo anexado.'}
            right={spinner('send')}
            onPress={busy ? undefined : () => void sendNow()}
          />
          <ListItem
            icon={FileDown}
            iconTone="primary"
            title="Salvar ou compartilhar arquivo"
            subtitle="Texto organizado (.txt) que você pode ler e que também serve para restaurar. Não é criptografado: guarde em local seguro."
            right={spinner('export')}
            onPress={busy ? undefined : () => void exportFile()}
          />
        </ListGroup>
      </Section>

      <Section title="Restaurar">
        <ListGroup inset={62}>
          <ListItem
            icon={FileUp}
            iconTone="primary"
            title="Importar backup"
            subtitle="Escolha o .txt do e-mail ou do arquivo salvo. Use depois de reinstalar o app ou ao trocar de celular."
            right={spinner('import')}
            onPress={busy ? undefined : () => void importFile()}
          />
        </ListGroup>
      </Section>

      <Section title="Envio automático por e-mail">
        <Chips options={INTERVAL_OPTIONS} value={settings.intervalDays} onChange={(v) => void setInterval(v)} wrap />
        <AppText variant="caption" muted style={{ paddingHorizontal: spacing.xs }}>
          {configured
            ? 'O backup é enviado sozinho, mesmo com o app fechado. O Android decide o momento exato; se atrasar, o envio acontece quando você abrir o app. Precisa de internet.'
            : 'Para enviar sozinho, configure o envio por e-mail abaixo (uma vez só, cerca de 5 minutos).'}
        </AppText>
      </Section>

      <Section title={configured ? 'E-mail configurado' : 'Configurar envio por e-mail'}>
        <Surface>
          <AppText variant="caption" muted>
            Um pequeno script gratuito na sua conta Google recebe o backup e manda o e-mail para você. Nenhum outro serviço é usado.
          </AppText>
          {!showSetup && configured ? (
            <Button kind="secondary" label="Ver ou alterar configuração" onPress={() => setShowSetup(true)} />
          ) : (
            <>
              <View style={{ gap: spacing.md }}>
                {STEPS.map((step, i) => (
                  <View key={step} style={styles.step}>
                    <View style={[styles.stepNumber, { backgroundColor: colors.primarySoft }]}>
                      <Text style={[type.caption, { color: colors.primaryText, fontWeight: '700' }]}>{i + 1}</Text>
                    </View>
                    <AppText variant="caption" style={{ flex: 1 }}>{step}</AppText>
                  </View>
                ))}
              </View>
              <Button kind="soft" icon={Share2} label="Compartilhar código do script" onPress={() => void shareCode()} />
              <TextField
                label="URL do app da Web"
                value={url ?? settings.scriptUrl}
                onChangeText={setUrl}
                placeholder="https://script.google.com/macros/s/.../exec"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <Button label="Salvar e testar" onPress={() => void saveAndTest()} loading={busy === 'test'} disabled={Boolean(busy) || !(url ?? settings.scriptUrl)} />
              <TextField
                label="Chave"
                hint="Igual à CHAVE do script; é criada sozinha ao compartilhar o código. Se reinstalar o app, cole de novo o URL e esta mesma chave."
                value={token ?? settings.token}
                onChangeText={setToken}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {configured ? <Button kind="danger" icon={KeyRound} label="Remover configuração" onPress={() => void removeConfig()} /> : null}
            </>
          )}
        </Surface>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepNumber: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
});
