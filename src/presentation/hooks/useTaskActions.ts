import { useCallback } from 'react';
import { LayoutAnimation } from 'react-native';
import { Task } from '../../domain/entities/Task';
import { useApp } from './AppProvider';
import { useFeedback } from './Feedback';

/** Anima a próxima mudança de layout da lista (itens entrando, saindo ou trocando de lugar). */
export function animateList() {
  LayoutAnimation.configureNext(LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
}

/** Concluir e reabrir tarefas com animação e "Desfazer", igual em todas as telas. */
export function useTaskActions(reload: () => Promise<void>) {
  const { container } = useApp();
  const { toast } = useFeedback();

  const toggle = useCallback(async (task: Task) => {
    const completing = task.status !== 'completed';
    try {
      await container.tasks.toggle(task.id);
      animateList();
      await reload();
      if (!completing) return;
      const noun = task.kind === 'appointment' ? 'Compromisso concluído' : 'Tarefa concluída';
      toast({
        message: task.recurrence ? `${noun}. A próxima já está na agenda.` : noun,
        action: {
          label: 'Desfazer',
          onPress: () => void container.tasks.toggle(task.id).then(() => { animateList(); return reload(); }),
        },
      });
    } catch (e) {
      toast({ message: (e as Error).message, tone: 'error' });
    }
  }, [container, reload, toast]);

  return { toggle };
}
