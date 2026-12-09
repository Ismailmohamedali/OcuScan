import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner, Card, Loading, Screen, SectionLabel } from '@/components/ui';
import { api } from '@/lib/api';
import { pct } from '@/lib/format';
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
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setStats(await api.stats()); setError(''); } catch (e) { setError((e as Error).message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!stats) return error ? <Screen><Banner kind="error" text={error} /></Screen> : <Loading />;
  const m = stats.model;

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <SectionLabel>Users</SectionLabel>
      <View style={s.grid}>
        <Stat label="Patients" value={stats.users_by_role.patient ?? 0} />
        <Stat label="Doctors" value={stats.users_by_role.doctor ?? 0} />
        <Stat label="Admins" value={stats.users_by_role.admin ?? 0} />
      </View>

      <SectionLabel>Scans</SectionLabel>
      <View style={s.grid}>
        <Stat label="Total" value={stats.scans_total} />
        <Stat label="Pending" value={stats.scans_by_status.pending ?? 0} color={colors.warning} />
        <Stat label="Reviewed" value={(stats.scans_by_status.confirmed ?? 0) + (stats.scans_by_status.rejected ?? 0)} color={colors.success} />
      </View>

      <SectionLabel>AI results distribution</SectionLabel>
      <Card>
        {m.classes.map((c) => {
          const n = stats.scans_by_label[c] ?? 0;
          const share = stats.scans_total ? n / stats.scans_total : 0;
          return (
            <View key={c} style={{ marginBottom: 10 }}>
              <View style={s.rowBetween}><Text style={s.label}>{c}</Text><Text style={s.label}>{n}</Text></View>
              <View style={s.track}><View style={[s.fill, { width: `${share * 100}%`, backgroundColor: labelColors[c] }]} /></View>
            </View>
          );
        })}
      </Card>

      <SectionLabel>AI model</SectionLabel>
      <Card>
        {m.mode === 'demo' ? (
          <Banner kind="warning" text="Running in DEMO mode. Put ocuscan_model.keras + model_meta.json in backend/models and restart the server." />
        ) : null}
        <Text style={s.label}>Version: {m.version}</Text>
        {m.test_metrics ? (
          <Text style={[s.label, { marginTop: 6 }]}>
            Test accuracy {pct(m.test_metrics.accuracy)} · Macro F1 {pct(m.test_metrics.macro_f1)} · AUC {m.test_metrics.macro_auc?.toFixed(3)}
          </Text>
        ) : null}
      </Card>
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
