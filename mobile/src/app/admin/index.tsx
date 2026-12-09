import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner, Card, Loading, Screen, SectionLabel } from '@/components/ui';
import { api } from '@/lib/api';
import { pct } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, labelColors, space } from '@/lib/theme';
import type { Stats } from '@/lib/types';

function Stat({ label, value, color = colors.primary }: { label: string; value: number | string; color?: string }) {
  return (
    <View style={s.stat}>
      <Text style={[s.statValue, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

export default function Dashboard() {
  const { t, label } = useI18n();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setStats(await api.stats()); setError(''); } catch (e) { setError((e as Error).message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!stats) return error ? <Screen><Banner kind="error" text={error} /></Screen> : <Loading />;
  const models = Object.values(stats.models);
  const classes = Array.from(new Set(models.flatMap((m) => m.classes)));

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <SectionLabel>{t('users')}</SectionLabel>
      <View style={s.grid}>
        <Stat label={t('patients')} value={stats.users_by_role.patient ?? 0} />
        <Stat label={t('doctors')} value={stats.users_by_role.doctor ?? 0} />
        <Stat label={t('admins')} value={stats.users_by_role.admin ?? 0} />
      </View>

      <SectionLabel>{t('scans')}</SectionLabel>
      <View style={s.grid}>
        <Stat label={t('total')} value={stats.scans_total} />
        <Stat label={t('pending')} value={stats.scans_by_status.pending ?? 0} color={colors.warning} />
        <Stat label={t('reviewed')} value={(stats.scans_by_status.confirmed ?? 0) + (stats.scans_by_status.rejected ?? 0)} color={colors.success} />
      </View>

      <SectionLabel>{t('distribution')}</SectionLabel>
      <Card>
        {classes.map((c) => {
          const n = stats.scans_by_label[c] ?? 0;
          const share = stats.scans_total ? n / stats.scans_total : 0;
          return (
            <View key={c} style={{ marginBottom: 10 }}>
              <View style={s.rowBetween}><Text style={s.label}>{label(c)}</Text><Text style={s.label}>{n}</Text></View>
              <View style={s.track}><View style={[s.fill, { width: `${share * 100}%`, backgroundColor: labelColors[c] }]} /></View>
            </View>
          );
        })}
      </Card>

      <SectionLabel>{t('aiModel')}</SectionLabel>
      {models.map((m) => (
        <Card key={m.task}>
          <Text style={[s.label, { fontWeight: '700', marginBottom: 6 }]}>
            {t(m.task === 'external' ? 'typeExternal' : 'typeFundus')} · {stats.scans_by_type[m.task] ?? 0}
          </Text>
          {m.mode === 'demo' ? <Banner kind="warning" text={t('demoModelBanner')} /> : null}
          <Text style={s.label}>{t('version', { v: m.version })}</Text>
          {m.test_metrics ? (
            <Text style={[s.label, { marginTop: 6 }]}>
              {t('metrics', { a: pct(m.test_metrics.accuracy), f: pct(m.test_metrics.macro_f1), auc: m.test_metrics.macro_auc?.toFixed(3) ?? '-' })}
            </Text>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', gap: space.sm, marginBottom: space.md },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: space.md, borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 13, color: colors.muted, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { fontSize: 14, color: colors.ink },
  track: { height: 8, backgroundColor: '#EDF2F5', borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8 },
});
