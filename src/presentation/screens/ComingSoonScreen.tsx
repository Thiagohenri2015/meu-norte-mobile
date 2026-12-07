import { AppText, Card, Screen } from '../components/ui';

/** Área ainda não implementada: informa a fase, sem botões ou dados de mentira. */
export function ComingSoonScreen({ phase, description }: { phase: number; description: string }) {
  return (
    <Screen>
      <Card title={`Disponível na Fase ${phase}`}>
        <AppText muted>{description}</AppText>
      </Card>
    </Screen>
  );
}
