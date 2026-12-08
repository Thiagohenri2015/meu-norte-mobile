import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../hooks/AppProvider';
import { motion, radius, shadow, spacing } from '../theme/tokens';
import { Button, ButtonKind } from './Buttons';
import { AppText } from './Text';

/** Folha que sobe do rodapé: fica ao alcance do polegar e fecha tocando fora ou no "voltar". */
export function BottomSheet({ visible, onClose, title, children }: {
  visible: boolean; onClose(): void; title?: string; children: ReactNode;
}) {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? motion.normal : motion.fast,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => { if (finished && !visible) setMounted(false); });
  }, [visible, progress]);

  if (!mounted) return null;
  return (
    <Modal transparent visible onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent animationType="none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" accessibilityRole="button" />
      </Animated.View>
      <View style={styles.anchor} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, shadow.lg, {
            backgroundColor: colors.card,
            paddingBottom: insets.bottom + spacing.lg,
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [320, 0] }) }],
          }]}>
          <View style={[styles.handle, { backgroundColor: colors.fillStrong }]} />
          {title ? <AppText variant="heading" accessibilityRole="header">{title}</AppText> : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

export interface DialogAction<T> { label: string; value: T; kind?: ButtonKind }

/** Diálogo de confirmação no formato de folha inferior, com a ação principal mais perto do polegar. */
export function ConfirmationDialog<T>({ visible, title, message, actions, onResult }: {
  visible: boolean; title: string; message?: string; actions: DialogAction<T>[]; onResult(value: T | null): void;
}) {
  return (
    <BottomSheet visible={visible} onClose={() => onResult(null)} title={title}>
      {message ? <AppText muted style={{ marginTop: -spacing.xs }}>{message}</AppText> : null}
      <View style={styles.actions}>
        {actions.map((a) => (
          <Button key={a.label} label={a.label} kind={a.kind ?? 'secondary'} onPress={() => onResult(a.value)} />
        ))}
        <Button label="Cancelar" kind="ghost" onPress={() => onResult(null)} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  anchor: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.xl, paddingTop: spacing.sm, gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: spacing.xs },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
});
