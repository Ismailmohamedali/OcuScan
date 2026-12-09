import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { Scan } from '@/lib/types';

import { ScanListItem } from './scan';
import { Banner, EmptyState, Screen, Title } from './ui';

export function DoctorList({ mode }: { mode: 'pending' | 'reviewed' }) {
  const { t } = useI18n();
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setScans(mode === 'pending' ? await api.doctorScans('pending') : await api.doctorScans('', true));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, [mode]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      {mode === 'pending' && scans ? (
        <Title sub={t('queueSub')}>{t('waiting', { n: scans.length })}</Title>
      ) : null}
      {error ? <Banner kind="error" text={error} /> : null}
      {scans?.length === 0 ? (
        <EmptyState
          icon={mode === 'pending' ? 'checkmark-circle-outline' : 'document-text-outline'}
          title={mode === 'pending' ? t('allCaughtUp') : t('noReviews')}
        />
      ) : null}
      {scans?.map((scan) => (
        <ScanListItem key={scan.id} scan={scan} showPatient onPress={() => router.push(`/review/${scan.id}`)} />
      ))}
    </Screen>
  );
}
