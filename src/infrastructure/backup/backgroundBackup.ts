/**
 * Envio automático do backup com o app fechado. O Android decide o momento exato (WorkManager),
 * então o horário é aproximado; o app também confere ao ser aberto.
 */
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { getAppContainer } from '../../config/appContainer';

export const BACKUP_TASK = 'meu-norte-email-backup';

// Precisa estar no escopo global, carregado antes de o app montar (importado em app/_layout).
TaskManager.defineTask(BACKUP_TASK, async () => {
  try {
    const container = await getAppContainer();
    await container.backup.runIfDue();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Liga ou desliga a verificação periódica (a cada ~6 horas; o envio respeita o intervalo escolhido). */
export async function syncBackgroundBackup(enabled: boolean): Promise<void> {
  try {
    const registered = await TaskManager.isTaskRegisteredAsync(BACKUP_TASK);
    if (enabled && !registered) {
      if ((await BackgroundTask.getStatusAsync()) !== BackgroundTask.BackgroundTaskStatus.Available) return;
      await BackgroundTask.registerTaskAsync(BACKUP_TASK, { minimumInterval: 6 * 60 });
    } else if (!enabled && registered) {
      await BackgroundTask.unregisterTaskAsync(BACKUP_TASK);
    }
  } catch {
    // Sem segundo plano, o envio continua acontecendo quando o app é aberto.
  }
}
