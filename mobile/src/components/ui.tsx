import { Ionicons } from '@expo/vector-icons';
import { type ComponentRef, forwardRef, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text,
  TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useI18n } from '@/lib/i18n';
import { colors, radius, space } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

export function Screen({ children, refreshing, onRefresh, padded = true }: {
  children: ReactNode; refreshing?: boolean; onRefresh?: () => void; padded?: boolean;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={[padded && styles.screenPad, styles.screenContent]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View style={{ marginBottom: space.md }}>
      <Text style={styles.title}>{children}</Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style }: {
  title: string; onPress: () => void; variant?: 'primary' | 'outline' | 'danger' | 'ghost';
  icon?: IconName; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.btn, v.box, (disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}>
      {loading ? <ActivityIndicator color={v.text.color} /> : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={v.text.color} /> : null}
          <Text style={[styles.btnText, v.text]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonVariants = {
  primary: { box: { backgroundColor: colors.primary }, text: { color: '#fff' } },
  outline: { box: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#fff' }, text: { color: colors.primary } },
  danger: { box: { backgroundColor: colors.danger }, text: { color: '#fff' } },
  ghost: { box: { backgroundColor: 'transparent' }, text: { color: colors.primary } },
};

export const Input = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { label: string; error?: string }>(function Input({ label, error, ...props }, ref) {
  return (
    <View style={{ marginBottom: space.md }}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor="#9AAAB3"
        style={[styles.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, error && { borderColor: colors.danger }]}
        {...props}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
});

export function Badge({ text, color, bg }: { text: string; color: string; bg: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

export function Banner({ text, kind = 'info', icon }: { text: string; kind?: 'info' | 'warning' | 'error'; icon?: IconName }) {
  const map = {
    info: { bg: colors.primarySoft, fg: colors.primaryDark, i: 'information-circle' as IconName },
    warning: { bg: colors.warningSoft, fg: colors.warning, i: 'warning' as IconName },
    error: { bg: colors.dangerSoft, fg: colors.danger, i: 'alert-circle' as IconName },
  }[kind];
  return (
    <View style={[styles.banner, { backgroundColor: map.bg }]}>
      <Ionicons name={icon ?? map.i} size={18} color={map.fg} />
      <Text style={[styles.bannerText, { color: map.fg }]}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
}

export function EmptyState({ icon, title, text }: { icon: IconName; title: string; text?: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={44} color={colors.border} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? <Text style={styles.emptyText}>{text}</Text> : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm }, style]}>{children}</View>;
}

export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segItem, value === o.value && styles.segActive]}>
          <Text style={[styles.segText, value === o.value && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <Segmented
      value={lang}
      onChange={setLang}
      options={[{ value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }]}
    />
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  screenPad: { padding: space.md },
  screenContent: { paddingBottom: space.xl, maxWidth: 720, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: colors.card, borderRadius: radius.md, padding: space.md, marginBottom: space.md,
    borderWidth: 1, borderColor: colors.border,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4 },
  section: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: space.sm, marginTop: space.sm },
  btn: { height: 50, borderRadius: radius.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: space.md },
  btnText: { fontSize: 16, fontWeight: '600' },
  inputLabel: { fontSize: 14, fontWeight: '600', color: colors.ink, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, backgroundColor: '#fff', color: colors.ink },
  fieldError: { color: colors.danger, fontSize: 13, marginTop: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  banner: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: radius.sm, marginBottom: space.md, alignItems: 'flex-start' },
  bannerText: { flex: 1, fontSize: 14, lineHeight: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, backgroundColor: colors.bg },
  empty: { alignItems: 'center', padding: space.xl, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.ink, marginTop: 6 },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  segment: { flexDirection: 'row', backgroundColor: colors.primarySoft, borderRadius: radius.sm, padding: 4, marginBottom: space.md },
  segItem: { flex: 1, paddingVertical: 10, borderRadius: 6, alignItems: 'center' },
  segActive: { backgroundColor: colors.primary },
  segText: { fontWeight: '600', color: colors.primaryDark },
});
