import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScanListItem } from '@/components/scan';
import { Banner, EmptyState, Screen, SectionLabel } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { colors, radius, space } from '@/lib/theme';
import type { Scan } from '@/lib/types';

export default function PatientHome() {
  const { user } = useAuth();
  const { t, isRTL } = useI18n();
  const [scans, setScans] = useState<Scan[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setScans(await api.myScans());
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pending = scans.filter((s) => s.status === 'pending').length;

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <Text style={s.hello}>{t('hello', { name: user?.name.split(' ')[0] ?? '' })}</Text>
      <Text style={s.helloSub}>{t('helloSub')}</Text>

      <Pressable onPress={() => router.push('/scan/new')} style={({ pressed }) => [s.cta, pressed && { opacity: 0.9 }]}>
        <View style={s.ctaIcon}><Ionicons name="scan" size={30} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.ctaTitle}>{t('newEyeScan')}</Text>
          <Text style={s.ctaText}>{t('newEyeScanSub')}</Text>
        </View>
        <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={22} color="#fff" />
      </Pressable>

      {error ? <Banner kind="error" text={error} /> : null}
      {pending > 0 ? <Banner text={t('pendingBanner', { n: pending })} icon="hourglass-outline" /> : null}

      <SectionLabel>{t('recentScans')}</SectionLabel>
      {scans.length === 0 ? (
        <EmptyState icon="eye-outline" title={t('noScans')} text={t('resultsAppear')} />
      ) : (
        scans.slice(0, 3).map((scan) => (
          <ScanListItem key={scan.id} scan={scan} onPress={() => router.push(`/scan/${scan.id}`)} />
        ))
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  hello: { fontSize: 26, fontWeight: '800', color: colors.ink },
  helloSub: { fontSize: 15, color: colors.muted, marginTop: 4, marginBottom: space.lg },
  cta: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.primary,
    borderRadius: radius.lg, padding: space.lg, marginBottom: space.lg,
  },
  ctaIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  ctaTitle: { color: '#fff', fontSize: 19, fontWeight: '700' },
  ctaText: { color: '#D6ECF2', fontSize: 14, marginTop: 2 },
});
