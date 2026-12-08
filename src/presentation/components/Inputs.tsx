import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import type { LucideIcon } from 'lucide-react-native';
import { CalendarDays, Clock, Search, X } from 'lucide-react-native';
import { forwardRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputInstance, TextInputProps, View } from 'react-native';
import { formatDate, parseISODate, relativeDay, toISODate, toTime } from '../../shared/utils/dates';
import { useApp } from '../hooks/AppProvider';
import { radius, shadow, size, spacing, type } from '../theme/tokens';
import { AppText } from './Text';
import { Touchable } from './Touchable';

/** Campo de texto com rótulo, preenchimento suave e destaque ao focar. */
export const TextField = forwardRef<TextInputInstance, TextInputProps & { label: string; hint?: string }>(function TextField(
  { label, hint, style, onFocus, onBlur, ...props }, ref,
) {
  const { colors } = useApp();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="caption" muted style={{ fontWeight: '600' }}>{label}</AppText>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={label}
        accessibilityHint={hint}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        {...props}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[styles.input, type.body, {
          color: colors.text,
          backgroundColor: colors.fill,
          borderColor: focused ? colors.primary : 'transparent',
        }, props.multiline ? styles.multiline : null, style]}
      />
      {hint ? <AppText variant="caption" muted>{hint}</AppText> : null}
    </View>
  );
});

/** Campo sem moldura, para títulos e textos longos (editor de anotação, título de tarefa). */
export const BareInput = forwardRef<TextInputInstance, TextInputProps & { variant?: 'title' | 'body'; label: string }>(function BareInput(
  { variant = 'body', label, style, ...props }, ref,
) {
  const { colors } = useApp();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.textFaint}
      selectionColor={colors.primary}
      cursorColor={colors.primary}
      accessibilityLabel={label}
      {...props}
      style={[
        variant === 'title' ? [type.heading, { fontSize: 22, lineHeight: 28 }] : [type.body, { fontSize: 16, lineHeight: 24 }],
        { color: colors.text, paddingVertical: spacing.xs, textAlignVertical: props.multiline ? 'top' : 'center' },
        style,
      ]}
    />
  );
});

/** Busca com ícone e botão de limpar. */
export function SearchInput({ value, onChangeText, placeholder }: { value: string; onChangeText(text: string): void; placeholder: string }) {
  const { colors } = useApp();
  return (
    <View style={[styles.search, { backgroundColor: colors.fill }]}>
      <Search color={colors.textMuted} size={18} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        returnKeyType="search"
        accessibilityLabel="Buscar"
        style={[type.body, { flex: 1, color: colors.text, minHeight: size.touch - 4 }]}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityLabel="Limpar busca" hitSlop={10}>
          <X color={colors.textMuted} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface Option<T> { value: T; label: string; icon?: LucideIcon }

/** Controle segmentado: poucas opções exclusivas, sempre visíveis. */
export function SegmentedControl<T extends string | number>({ options, value, onChange, label }: {
  options: readonly Option<T>[]; value: NoInfer<T>; onChange(value: NoInfer<T>): void; label?: string;
}) {
  const { colors } = useApp();
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <AppText variant="caption" muted style={{ fontWeight: '600' }}>{label}</AppText> : null}
      <View style={[styles.segmented, { backgroundColor: colors.fill }]} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const selected = o.value === value;
          const Icon = o.icon;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={o.label}
              style={[styles.segment, selected && [shadow.sm, { backgroundColor: colors.card }]]}>
              {Icon ? <Icon color={selected ? colors.primaryText : colors.textMuted} size={16} strokeWidth={2.2} /> : null}
              <Text numberOfLines={1} style={[type.caption, { fontWeight: selected ? '700' : '500', color: selected ? colors.text : colors.textMuted }]}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Opções em pílulas (escolha única). Use `wrap` para quebrar linha em vez de rolar. */
export function Chips<T extends string | number>({ options, value, onChange, label, wrap }: {
  options: readonly Option<T>[]; value: NoInfer<T>; onChange(value: NoInfer<T>): void; label?: string; wrap?: boolean;
}) {
  const { colors } = useApp();
  const items = options.map((o) => {
    const selected = o.value === value;
    const Icon = o.icon;
    return (
      <Touchable
        key={String(o.value)}
        onPress={() => onChange(o.value)}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={o.label}
        scaleTo={0.95}
        style={[styles.chip, { backgroundColor: selected ? colors.primarySoft : colors.fill, borderColor: selected ? colors.primary : 'transparent' }]}>
        {Icon ? <Icon color={selected ? colors.primaryText : colors.textMuted} size={16} strokeWidth={2.2} /> : null}
        <Text style={[type.caption, { color: selected ? colors.primaryText : colors.text, fontWeight: selected ? '700' : '500' }]}>{o.label}</Text>
      </Touchable>
    );
  });
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <AppText variant="caption" muted style={{ fontWeight: '600' }}>{label}</AppText> : null}
      {wrap
        ? <View style={[styles.chipRow, { flexWrap: 'wrap' }]} accessibilityRole="radiogroup">{items}</View>
        : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} accessibilityRole="radiogroup"
            style={{ marginHorizontal: -spacing.lg }}>
            <View style={{ width: spacing.lg - spacing.sm }} />
            {items}
            <View style={{ width: spacing.lg - spacing.sm }} />
          </ScrollView>
        )}
    </View>
  );
}

/** Linha de formulário tocável (ícone, rótulo, valor, limpar). Fica dentro de um ListGroup. */
export function PickerRow({ icon: Icon, label, value, placeholder, onPress, onClear }: {
  icon: LucideIcon; label: string; value: string | null; placeholder: string; onPress(): void; onClear?: () => void;
}) {
  const { colors } = useApp();
  return (
    <View style={styles.pickerRow}>
      <Touchable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        scaleTo={0.99}
        pressedOpacity={0.7}
        style={styles.pickerMain}>
        <Icon color={value ? colors.primaryText : colors.textMuted} size={20} strokeWidth={2} />
        <AppText variant="caption" muted style={{ width: 72 }}>{label}</AppText>
        <AppText variant="item" tone={value ? 'default' : 'faint'} style={{ flex: 1 }} numberOfLines={1}>{value ?? placeholder}</AppText>
      </Touchable>
      {onClear ? (
        <Pressable onPress={onClear} accessibilityLabel={`Limpar ${label}`} hitSlop={8} style={styles.clear}>
          <X color={colors.textMuted} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function openDatePicker(current: string | null, today: string, onPick: (value: string) => void) {
  DateTimePickerAndroid.open({
    value: parseISODate(current ?? today),
    mode: 'date',
    onChange: (event, date) => { if (event.type === 'set' && date) onPick(toISODate(date)); },
  });
}

export function openTimePicker(current: string | null, onPick: (value: string) => void) {
  const base = new Date();
  if (current) base.setHours(Number(current.slice(0, 2)), Number(current.slice(3, 5)), 0, 0);
  else base.setMinutes(0, 0, 0);
  DateTimePickerAndroid.open({
    value: base,
    mode: 'time',
    is24Hour: true,
    onChange: (event, date) => { if (event.type === 'set' && date) onPick(toTime(date)); },
  });
}

export function DateField({ label, value, onChange, today, optional = true, icon = CalendarDays }: {
  label: string; value: string | null; onChange(value: string | null): void; today: string; optional?: boolean; icon?: LucideIcon;
}) {
  return (
    <PickerRow
      icon={icon}
      label={label}
      value={value ? `${relativeDay(value, today)} · ${formatDate(value)}` : null}
      placeholder="Sem data"
      onPress={() => openDatePicker(value, today, onChange)}
      onClear={value && optional ? () => onChange(null) : undefined}
    />
  );
}

export function TimeField({ label, value, onChange }: { label: string; value: string | null; onChange(value: string | null): void }) {
  return (
    <PickerRow
      icon={Clock}
      label={label}
      value={value}
      placeholder="Sem horário"
      onPress={() => openTimePicker(value, onChange)}
      onClear={value ? () => onChange(null) : undefined}
    />
  );
}

const styles = StyleSheet.create({
  input: { minHeight: size.touch, borderRadius: radius.sm, borderWidth: 1.5, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  multiline: { minHeight: 112, textAlignVertical: 'top', paddingTop: spacing.md },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, paddingHorizontal: spacing.md },
  segmented: { flexDirection: 'row', borderRadius: radius.sm + 2, padding: 3, gap: 3 },
  segment: {
    flex: 1, minHeight: 38, borderRadius: radius.sm, flexDirection: 'row', gap: spacing.xs,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs,
  },
  chipRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    minHeight: 38, paddingHorizontal: spacing.md, borderRadius: radius.full, borderWidth: 1,
    flexDirection: 'row', gap: spacing.xs, alignItems: 'center', justifyContent: 'center',
  },
  pickerRow: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.sm },
  pickerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 54, paddingLeft: spacing.lg },
  clear: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
