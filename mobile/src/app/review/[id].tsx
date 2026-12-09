import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { RoleGate } from '@/components/RoleGate';
import { LabelPill, ProbabilityBars, ScanImage, StatusBadge } from '@/components/scan';
import { Banner, Button, Card, Input, Loading, Row, Screen, SectionLabel } from '@/components/ui';
import { api } from '@/lib/api';
import { eyeLabel, formatDate, pct } from '@/lib/format';
import { colors, labelColors, radius, space } from '@/lib/theme';
import type { Scan } from '@/lib/types';

export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [scan, setScan] = useState<Scan | null>(null);
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'' | 'confirmed' | 'rejected'>('');

  useEffect(() => {
    api.doctorScan(Number(id)).then((s) => {
      setScan(s);
      setLabel(s.final_label ?? s.predicted_label);
      setNotes(s.doctor_notes ?? '');
    }).catch((e) => setError(e.message));
  }, [id]);

  async function submit(decision: 'confirmed' | 'rejected') {
    if (!scan) return;
    if (decision === 'rejected' && !notes.trim()) return setError('Please write a note explaining why (the patient will see it).');
    setBusy(decision);
    setError('');
    try {
      await api.review(scan.id, { decision, final_label: decision === 'confirmed' ? label : undefined, notes: notes.trim() || undefined });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  if (error && !scan) return <Screen><Banner kind="error" text={error} /></Screen>;
  if (!scan) return <Loading />;

  return (
    <RoleGate role="doctor">
      <Screen>
        {scan.is_demo ? <Banner kind="warning" text="DEMO MODE — AI output is simulated." /> : null}

        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={s.patient}>{scan.patient.name}{scan.patient.age ? `, ${scan.patient.age} y` : ''}</Text>
            <StatusBadge status={scan.status} />
          </Row>
          <Text style={s.muted}>{eyeLabel(scan.eye)} · {formatDate(scan.created_at)}</Text>
          <SectionLabel>Medical history</SectionLabel>
          <Text style={s.body}>{scan.patient_medical_history || 'Not provided.'}</Text>
          {scan.patient_notes ? (
            <>
              <SectionLabel>Patient's note</SectionLabel>
              <Text style={s.body}>{scan.patient_notes}</Text>
            </>
          ) : null}
        </Card>

        <Card><ScanImage scan={scan} /></Card>

        <SectionLabel>AI result</SectionLabel>
        <Card>
          <Row style={{ marginBottom: space.md }}>
            <LabelPill label={scan.predicted_label} />
            <Text style={s.muted}>{pct(scan.confidence)} · {scan.model_version}</Text>
          </Row>
          <ProbabilityBars probabilities={scan.probabilities} highlight={scan.predicted_label} />
        </Card>

        <SectionLabel>Your diagnosis</SectionLabel>
        <Card>
          <View style={s.choices}>
            {Object.keys(scan.probabilities).map((name) => {
              const active = label === name;
              const c = labelColors[name] ?? colors.primary;
              return (
                <Pressable key={name} onPress={() => setLabel(name)} style={[s.choice, active && { borderColor: c, backgroundColor: c + '14' }]}>
                  <Text style={[s.choiceText, active && { color: c }]}>{name}</Text>
                </Pressable>
              );
            })}
          </View>
          {label !== scan.predicted_label ? <Banner kind="warning" text={`You're changing the AI result to “${label}”.`} /> : null}
          <Input label="Notes for the patient" value={notes} onChangeText={setNotes} multiline placeholder="Findings, advice, follow-up…" />
          {error ? <Banner kind="error" text={error} /> : null}
          <Button title="Confirm diagnosis" icon="checkmark" onPress={() => submit('confirmed')} loading={busy === 'confirmed'} disabled={!!busy} />
          <View style={{ height: space.sm }} />
          <Button title="Reject scan (bad image / retake)" icon="close" variant="outline" onPress={() => submit('rejected')} loading={busy === 'rejected'} disabled={!!busy} />
        </Card>
      </Screen>
    </RoleGate>
  );
}

const s = StyleSheet.create({
  patient: { fontSize: 18, fontWeight: '700', color: colors.ink, flex: 1 },
  muted: { color: colors.muted, fontSize: 13, marginTop: 4 },
  body: { fontSize: 15, color: colors.ink, lineHeight: 22 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: space.md },
  choice: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border },
  choiceText: { fontWeight: '600', color: colors.muted },
});
