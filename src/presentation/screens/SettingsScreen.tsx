import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Database, HardDriveDownload, Info, Moon, ShieldCheck, Smartphone, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { ThemeChoice } from '../../domain/entities/UserPreferences';
import { formatDateTime } from '../../shared/utils/dates';
import { ListGroup, ListItem, Option, Screen, Section, SegmentedControl, Surface, TextField } from '../components/ui';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { useFocusData } from '../hooks/useFocusData';

const THEMES: Option<ThemeChoice>[] = [
  { value: 'system', label: 'Automático', icon: Smartphone },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
];

export function SettingsScreen() {
  const { preferences, savePreferences, container } = useApp();
  const { toast } = useFeedback();
  const router = useRouter();
  const [name, setName] = useState(preferences.userName);
  const { data: backup } = useFocusData(() => container.backup.loadSettings());

  async function save(changes: Parameters<typeof savePreferences>[0], message: string) {
    try {
      await savePreferences(changes);
      toast(message);
    } catch (error) {
      toast({ message: (error as Error).message, tone: 'error' });
    }
  }

  const last = [backup?.lastSentAt, backup?.lastExportAt].filter(Boolean).sort().pop();
  const backupStatus = !backup ? undefined
    : last ? `Último backup: ${formatDateTime(last)}${backup.intervalDays ? ' · envio automático ligado' : ''}`
      : 'Nenhum backup feito ainda';

  return (
    <Screen>
      <Section title="Perfil">
        <Surface>
          <TextField
            label="Como quer ser chamado"
            value={name}
            onChangeText={setName}
            onEndEditing={() => { if (name.trim() !== preferences.userName) void save({ userName: name }, 'Nome salvo'); }}
            maxLength={40}
            placeholder="Seu nome"
            returnKeyType="done"
            hint="Aparece na saudação do Início."
          />
        </Surface>
      </Section>

      <Section title="Aparência">
        <SegmentedControl
          label="Tema"
          options={THEMES}
          value={preferences.theme}
          onChange={(theme) => void save({ theme }, 'Tema alterado')}
        />
      </Section>

      <Section title="Seus dados">
        <ListGroup inset={62}>
          <ListItem
            icon={HardDriveDownload}
            iconTone="primary"
            title="Backup e restauração"
            subtitle={backupStatus}
            chevron
            onPress={() => router.push('/configuracoes/backup')}
          />
          <ListItem
            icon={ShieldCheck}
            title="Privacidade"
            subtitle="Seus dados ficam somente neste aparelho. Instalar uma versão nova por cima mantém tudo; desinstalar apaga, então faça backup antes."
          />
        </ListGroup>
      </Section>

      <Section title="Sobre">
        <ListGroup inset={62}>
          <ListItem icon={Info} title="Versão do app" value={`Meu Norte ${Constants.expoConfig?.version ?? ''}`} />
          <ListItem icon={Database} title="Banco de dados" value={`versão ${container.schemaVersion}`} />
        </ListGroup>
      </Section>
    </Screen>
  );
}
