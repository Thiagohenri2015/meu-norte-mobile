import { CircleAlert, CircleCheck, Info } from 'lucide-react-native';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { ConfirmationDialog, DialogAction } from '../components/BottomSheet';
import { motion, radius, shadow, spacing, type } from '../theme/tokens';
import { useApp } from './AppProvider';

export interface ToastOptions {
  message: string;
  tone?: 'success' | 'error' | 'info';
  /** Ação curta, como "Desfazer" ou "Ver". */
  action?: { label: string; onPress(): void };
  duration?: number;
}

interface DialogRequest {
  title: string;
  message?: string;
  actions: DialogAction<string>[];
  resolve(value: string | null): void;
}

interface FeedbackValue {
  toast(options: ToastOptions | string): void;
  /** Pede confirmação. Resolve `true` se confirmado. */
  confirm(options: { title: string; message?: string; confirmLabel: string; destructive?: boolean }): Promise<boolean>;
  /** Oferece várias opções. Resolve com o valor escolhido ou `null` se cancelado. */
  choose<T extends string>(options: { title: string; message?: string; actions: DialogAction<T>[] }): Promise<T | null>;
  /** Distância do aviso até o rodapé (cada tela informa a sua, por causa da barra de abas e do botão +). */
  setToastOffset(offset: number): void;
}

const FeedbackContext = createContext<FeedbackValue | null>(null);

export function useFeedback(): FeedbackValue {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback precisa estar dentro de FeedbackProvider.');
  return value;
}

/** Avisos flutuantes (toast) e diálogos de confirmação do app inteiro. */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<(ToastOptions & { id: number }) | null>(null);
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [offset, setOffset] = useState(96);
  const counter = useRef(0);

  const toast = useCallback((options: ToastOptions | string) => {
    const value = typeof options === 'string' ? { message: options } : options;
    counter.current += 1;
    setCurrent({ ...value, id: counter.current });
    AccessibilityInfo.announceForAccessibility(value.message);
  }, []);

  const choose = useCallback(<T extends string>(options: { title: string; message?: string; actions: DialogAction<T>[] }) =>
    new Promise<T | null>((resolve) => {
      setDialog({ ...options, resolve: resolve as (value: string | null) => void });
      setDialogVisible(true);
    }), []);

  const confirm = useCallback(async (options: { title: string; message?: string; confirmLabel: string; destructive?: boolean }) =>
    (await choose({
      title: options.title,
      message: options.message,
      actions: [{ label: options.confirmLabel, value: 'ok', kind: options.destructive ? 'danger' : 'primary' }],
    })) === 'ok', [choose]);

  const value = useMemo<FeedbackValue>(() => ({ toast, confirm, choose, setToastOffset: setOffset }), [toast, confirm, choose]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {current ? <Toast key={current.id} toast={current} offset={offset} onDone={() => setCurrent(null)} /> : null}
      {dialog ? (
        <ConfirmationDialog
          visible={dialogVisible}
          title={dialog.title}
          message={dialog.message}
          actions={dialog.actions}
          onResult={(result) => { setDialogVisible(false); dialog.resolve(result); }}
        />
      ) : null}
    </FeedbackContext.Provider>
  );
}

function Toast({ toast, offset, onDone }: { toast: ToastOptions; offset: number; onDone(): void }) {
  const { colors } = useApp();
  const progress = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, { toValue: 0, duration: motion.fast, useNativeDriver: true }).start(() => onDone());
  }, [progress, onDone]);

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: motion.normal, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
    const timer = setTimeout(close, toast.duration ?? (toast.action ? 5000 : 2800));
    return () => clearTimeout(timer);
  }, [progress, close, toast]);

  const Icon = toast.tone === 'error' ? CircleAlert : toast.tone === 'info' ? Info : CircleCheck;
  const iconColor = toast.tone === 'error' ? colors.inverseDanger : toast.tone === 'info' ? colors.onInverse : colors.inverseSuccess;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, {
        bottom: offset,
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
      }]}>
      <View style={[styles.toast, shadow.lg, { backgroundColor: colors.inverse }]} accessibilityLiveRegion="polite">
        <Icon color={iconColor} size={20} />
        <Text style={[type.body, { color: colors.onInverse, flex: 1 }]}>{toast.message}</Text>
        {toast.action ? (
          <Pressable
            onPress={() => { toast.action!.onPress(); close(); }}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[type.label, { color: colors.inversePrimary }]}>{toast.action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.md,
    paddingVertical: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.md, minHeight: 52,
  },
  action: { paddingHorizontal: spacing.sm, minHeight: 36, justifyContent: 'center' },
});
