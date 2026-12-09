import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api } from '@/lib/api';
import type { Scan } from '@/lib/types';

import { ScanListItem } from './scan';
import { Banner, EmptyState, Screen, Title } from './ui';

/** pending = the queue (oldest first); reviewed = scans this doctor already reviewed */
export function DoctorList({ mode }: { mode: 'pending' | 'reviewed' }) {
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
        <Title sub="Oldest first. Check the AI result and confirm or correct it.">{`${scans.length} waiting`}</Title>
      ) : null}
      {error ? <Banner kind="error" text={error} /> : null}
      {scans?.length === 0 ? (
        <EmptyState
          icon={mode === 'pending' ? 'checkmark-circle-outline' : 'document-text-outline'}
          title={mode === 'pending' ? 'All caught up!' : 'No reviews yet'}
        />
      ) : null}
      {scans?.map((scan) => (
        <ScanListItem key={scan.id} scan={scan} showPatient onPress={() => router.push(`/review/${scan.id}`)} />
      ))}
    </Screen>
  );
}
