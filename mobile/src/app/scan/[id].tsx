import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LabelPill, ProbabilityBars, ScanImage, StatusBadge } from '@/components/scan';
import { Banner, Button, Card, Loading, Row, Screen, SectionLabel } from '@/components/ui';
import { api } from '@/lib/api';
import { eyeLabel, formatDate, pct } from '@/lib/format';
import { colors, space } from '@/lib/theme';
import type { Scan } from '@/lib/types';

const urgencyText: Record<string, { text: string; kind: 'info' | 'warning' }> = {
  routine: { text: 'Routine follow-up recommended', kind: 'info' },
  soon: { text: 'Please see an eye doctor soon', kind: 'warning' },
};

export default function ScanResult() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [scan, setScan] = useState<Scan | null>(null);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    api.scan(Number(id)).then(setScan).catch((e) => setError(e.message));
  }, [id]));

  if (error) return <Screen><Banner kind="error" text={error} /></Screen>;
  if (!scan) return <Loading />;

  const label = scan.final_label ?? scan.predicted_label;
  const doctorChanged = scan.final_label && scan.final_label !== scan.predicted_label;
  const urgency = urgencyText[scan.info.urgency] ?? urgencyText.soon;

  return (
    <Screen>
      <Stack.Screen options={{ title: `${eyeLabel(scan.eye)} · #${scan.id}` }} />
      {scan.is_demo ? (
        <Banner kind="warning" text="DEMO MODE — the trained model isn't installed on the server yet, so this result is not real." />
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
          <Text style={s.muted}>{formatDate(scan.created_at)}</Text>
          <StatusBadge status={scan.status} />
        </Row>
        <Text style={s.resultLabel}>{scan.status === 'confirmed' ? 'Diagnosis (doctor reviewed)' : 'AI screening result'}</Text>
        <LabelPill label={label} />
        <Text style={s.summary}>{scan.info.summary}</Text>
        {scan.status !== 'rejected' ? <Text style={s.conf}>AI confidence: {pct(scan.confidence)}</Text> : null}
      </Card>

      {scan.status === 'rejected' ? (
        <Banner kind="error" text="A doctor rejected this scan (for example the image quality was too low). Please read the doctor's note and upload a new image." />
      ) : (
        <Banner kind={urgency.kind} text={`${urgency.text}. ${scan.info.recommendation}`} icon="medkit-outline" />
      )}

      {scan.doctor_notes || scan.doctor ? (
        <Card style={{ borderColor: colors.primary }}>
          <Row style={{ marginBottom: 6 }}>
            <Ionicons name="person-circle-outline" size={22} color={colors.primary} />
            <Text style={s.cardTitle}>{scan.doctor?.name ?? 'Doctor'}</Text>
          </Row>
          {doctorChanged ? <Text style={s.body}>Changed the AI result from “{scan.predicted_label}” to “{scan.final_label}”.</Text> : null}
          <Text style={s.body}>{scan.doctor_notes || 'No notes.'}</Text>
        </Card>
      ) : scan.status === 'pending' ? (
        <Banner text="A doctor will review this result. You'll see their notes here." icon="hourglass-outline" />
      ) : null}

      <SectionLabel>Image</SectionLabel>
      <Card><ScanImage scan={scan} /></Card>

      <SectionLabel>AI probabilities</SectionLabel>
      <Card><ProbabilityBars probabilities={scan.probabilities} highlight={scan.predicted_label} /></Card>

      {scan.info.prevention.length ? (
        <>
          <SectionLabel>Advice</SectionLabel>
          <Card>
            {scan.info.prevention.map((tip) => (
              <Row key={tip} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} style={{ marginTop: 1 }} />
                <Text style={[s.body, { flex: 1 }]}>{tip}</Text>
              </Row>
            ))}
          </Card>
        </>
      ) : null}

      <Text style={s.disclaimer}>{scan.disclaimer}</Text>
      <Button title="Back to home" variant="ghost" onPress={() => router.dismissTo('/patient')} />
    </Screen>
  );
}

const s = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 13 },
  resultLabel: { fontSize: 13, color: colors.muted, marginBottom: 8, fontWeight: '600' },
  summary: { fontSize: 16, color: colors.ink, marginTop: 12, lineHeight: 22 },
  conf: { fontSize: 14, color: colors.muted, marginTop: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, color: colors.ink, lineHeight: 22 },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', marginVertical: space.md, lineHeight: 18 },
});
