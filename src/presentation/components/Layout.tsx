import { useFocusEffect } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';
import { Children, Fragment, isValidElement, ReactNode, useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView, RefreshControl, ScrollView, StyleProp, StyleSheet, View, ViewInstance, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../hooks/AppProvider';
import { useFeedback } from '../hooks/Feedback';
import { radius, size, spacing } from '../theme/tokens';
import { AppText, TextTone, toneColor } from './Text';
import { Touchable } from './Touchable';

/**
 * Moldura de toda tela: rolagem, teclado, áreas seguras, botão + e barra de ação fixa.
 * - `title`: título grande dentro do conteúdo (telas das abas, que não têm cabeçalho nativo).
 * - `inTabs`: a tela fica acima da barra de abas e, sem cabeçalho nativo, começa abaixo da barra de status.
 * - `footer`: barra fixa no rodapé (ex.: Salvar), que sobe junto com o teclado.
 */
export function Screen({ children, title, subtitle, headerRight, inTabs, fab, footer, onRefresh, contentStyle }: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  inTabs?: boolean;
  fab?: ReactNode;
  footer?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const { setToastOffset } = useFeedback();
  const ref = useRef<ViewInstance>(null);
  const [top, setTop] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const bottomInset = inTabs ? 0 : insets.bottom;
  // Telas das abas não têm cabeçalho nativo: o conteúdo começa abaixo da barra de status.
  const underStatusBar = Boolean(title) || Boolean(inTabs);

  // O aviso flutuante aparece acima da barra de abas, do botão + e da barra de ação desta tela.
  const hasFab = Boolean(fab);
  const hasFooter = Boolean(footer);
  useFocusEffect(useCallback(() => {
    const base = inTabs ? size.tabBar + insets.bottom : insets.bottom;
    setToastOffset(base + (hasFab ? size.fab + spacing.xl : hasFooter ? size.actionBar : 0) + spacing.md);
  }, [inTabs, hasFab, hasFooter, insets.bottom, setToastOffset]));

  const refresh = onRefresh
    ? async () => { setRefreshing(true); try { await onRefresh(); } finally { setRefreshing(false); } }
    : undefined;

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        ref={ref}
        style={{ flex: 1 }}
        // O cálculo do teclado precisa da posição da tela na janela (abaixo do cabeçalho).
        onLayout={() => ref.current?.measureInWindow((_x, y) => setTop(y))}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} progressBackgroundColor={colors.card} /> : undefined}
        contentContainerStyle={[
          styles.content,
          { paddingTop: underStatusBar ? insets.top + spacing.lg : spacing.lg },
          { paddingBottom: (fab ? size.fab + spacing.xxxl : spacing.xxxl) + (footer ? 0 : bottomInset) },
          contentStyle,
        ]}>
        {title ? <ScreenHeader title={title} subtitle={subtitle} right={headerRight} /> : null}
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.divider, paddingBottom: bottomInset + spacing.md }]}>
          {footer}
        </View>
      ) : null}
      {fab ? <View style={[styles.fab, { bottom: bottomInset + spacing.lg }]}>{fab}</View> : null}
      {/* Nas abas não há cabeçalho: uma faixa da cor do fundo evita o conteúdo passar sob a barra de status. */}
      {underStatusBar ? <View pointerEvents="none" style={[styles.statusScrim, { height: insets.top, backgroundColor: colors.background }]} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Título grande da tela, com subtítulo discreto e ações à direita. */
export function ScreenHeader({ title, subtitle, right, overline }: { title: string; subtitle?: string; right?: ReactNode; overline?: string }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        {overline ? <AppText variant="item" muted>{overline}</AppText> : null}
        <AppText variant="title" accessibilityRole="header">{title}</AppText>
        {subtitle ? <AppText variant="caption" muted>{subtitle}</AppText> : null}
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

/** Seção da tela: título pequeno, ação opcional e conteúdo. */
export function Section({ title, tone = 'muted', right, children, style }: {
  title?: string; tone?: TextTone; right?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ gap: spacing.sm }, style]}>
      {title || right ? <SectionHeader title={title ?? ''} tone={tone} right={right} /> : null}
      {children}
    </View>
  );
}

export function SectionHeader({ title, tone = 'muted', right, count }: { title: string; tone?: TextTone; right?: ReactNode; count?: number }) {
  return (
    <View style={styles.sectionHeader}>
      <AppText variant="overline" tone={tone} accessibilityRole="header" style={{ flex: 1 }}>
        {title}{count !== undefined ? `  ·  ${count}` : ''}
      </AppText>
      {right}
    </View>
  );
}

/**
 * Agrupa linhas numa única superfície com divisórias finas,
 * em vez de um cartão para cada item.
 */
export function ListGroup({ children, inset = spacing.lg, style }: { children: ReactNode; inset?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  const items = Children.toArray(children).filter(isValidElement);
  if (items.length === 0) return null;
  return (
    <View style={[styles.group, { backgroundColor: colors.card }, style]}>
      {items.map((child, i) => (
        <Fragment key={child.key ?? i}>
          {i > 0 ? <View style={[styles.divider, { backgroundColor: colors.divider, marginLeft: inset }]} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

/** Superfície simples para conteúdo livre (formulários, resumos). */
export function Surface({ children, style, tone = 'card' }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'card' | 'primary' | 'warning' | 'success' }) {
  const { colors } = useApp();
  const bg = tone === 'primary' ? colors.primarySoft : tone === 'warning' ? colors.warningSoft : tone === 'success' ? colors.successSoft : colors.card;
  return <View style={[styles.surface, { backgroundColor: bg }, style]}>{children}</View>;
}

/** Linha de lista genérica: ícone, título, descrição, valor e seta. */
export function ListItem({ title, subtitle, icon: Icon, iconTone = 'muted', value, onPress, right, chevron, titleTone = 'default', accessibilityLabel }: {
  title: string; subtitle?: string; icon?: LucideIcon; iconTone?: TextTone; value?: string; onPress?: () => void;
  right?: ReactNode; chevron?: boolean; titleTone?: TextTone; accessibilityLabel?: string;
}) {
  const { colors } = useApp();
  const body = (
    <View style={styles.item}>
      {Icon ? (
        <View style={[styles.itemIcon, { backgroundColor: colors.fill }]}>
          <Icon color={toneColor(colors, iconTone)} size={18} strokeWidth={2} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="item" tone={titleTone} numberOfLines={2}>{title}</AppText>
        {subtitle ? <AppText variant="caption" muted numberOfLines={3}>{subtitle}</AppText> : null}
      </View>
      {value ? <AppText variant="caption" muted numberOfLines={1}>{value}</AppText> : null}
      {right}
      {chevron ? <ChevronRight color={colors.textFaint} size={18} /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Touchable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} scaleTo={0.985} pressedOpacity={0.7}>
      {body}
    </Touchable>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  return <View style={[styles.divider, { backgroundColor: colors.divider }, style]} />;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, gap: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: -spacing.sm },
  headerRight: { flexDirection: 'row', alignItems: 'center', marginTop: -spacing.xs, marginRight: -spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 24, paddingHorizontal: spacing.xs },
  group: { borderRadius: radius.md, overflow: 'hidden' },
  surface: { borderRadius: radius.md, padding: spacing.lg, gap: spacing.md },
  divider: { height: StyleSheet.hairlineWidth },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, minHeight: 56 },
  itemIcon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  footer: {
    flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  fab: { position: 'absolute', right: spacing.lg },
  statusScrim: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.94 },
});
