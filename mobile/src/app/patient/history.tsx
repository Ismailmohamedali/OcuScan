import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ScanListItem } from '@/components/scan';
import { Banner, EmptyState, Screen } from '@/components/ui';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { Scan } from '@/lib/types';

export default function History() {
  const { t } = useI18n();
  const [scans, setScans] = useState<Scan[] | null>(null);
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

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      {error ? <Banner kind="error" text={error} /> : null}
      {scans && scans.length === 0 ? <EmptyState icon="time-outline" title={t('noScans')} /> : null}
      {scans?.map((scan) => (
        <ScanListItem key={scan.id} scan={scan} onPress={() => router.push(`/scan/${scan.id}`)} />
      ))}
    </Screen>
  );
}
