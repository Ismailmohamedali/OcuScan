import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { RoleGate } from '@/components/RoleGate';
import { LabelPill, ProbabilityBars, ScanImage, StatusBadge } from '@/components/scan';
import { Banner, Button, Card, Input, Loading, Row, Screen, SectionLabel } from '@/components/ui';
import { api } from '@/lib/api';
import { eyeKey, formatDate, pct } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, labelColors, radius, space } from '@/lib/theme';
import type { Scan } from '@/lib/types';

export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, label: tr } = useI18n();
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
  }, [id, lang]);

  async function submit(decision: 'confirmed' | 'rejected') {
    if (!scan) return;
    if (decision === 'rejected' && !notes.trim()) return setError(t('rejectNeedsNote'));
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
        {scan.is_demo ? <Banner kind="warning" text={t('demoShort')} /> : null}

        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={s.patient}>{scan.patient.name}{scan.patient.age ? `, ${t('years', { n: scan.patient.age })}` : ''}</Text>
            <StatusBadge status={scan.status} />
          </Row>
          <Text style={s.muted}>{t(scan.scan_type === 'external' ? 'typeExternalShort' : 'typeFundusShort')} · {t(eyeKey(scan.eye))} · {formatDate(scan.created_at, lang)}</Text>
          <SectionLabel>{t('medicalHistory')}</SectionLabel>
          <Text style={s.body}>{scan.patient_medical_history || t('notProvided')}</Text>
          {scan.patient_notes ? (
            <>
              <SectionLabel>{t('patientNote')}</SectionLabel>
              <Text style={s.body}>{scan.patient_notes}</Text>
            </>
          ) : null}
        </Card>

        <Card><ScanImage scan={scan} /></Card>

        <SectionLabel>{t('aiResult')}</SectionLabel>
        <Card>
          <Row style={{ marginBottom: space.md }}>
            <LabelPill label={scan.predicted_label} />
            <Text style={s.muted}>{pct(scan.confidence)} · {scan.model_version}</Text>
          </Row>
          <ProbabilityBars probabilities={scan.probabilities} highlight={scan.predicted_label} />
        </Card>

        <SectionLabel>{t('yourDiagnosis')}</SectionLabel>
        <Card>
          <View style={s.choices}>
            {Object.keys(scan.probabilities).map((name) => {
              const active = label === name;
              const c = labelColors[name] ?? colors.primary;
              return (
                <Pressable key={name} onPress={() => setLabel(name)} style={[s.choice, active && { borderColor: c, backgroundColor: c + '14' }]}>
                  <Text style={[s.choiceText, active && { color: c }]}>{tr(name)}</Text>
                </Pressable>
              );
            })}
          </View>
          {label !== scan.predicted_label ? <Banner kind="warning" text={t('changingTo', { label: tr(label) })} /> : null}
          <Input label={t('notesForPatient')} value={notes} onChangeText={setNotes} multiline placeholder={t('notesPatientPlaceholder')} />
          {error ? <Banner kind="error" text={error} /> : null}
          <Button title={t('confirmDiagnosis')} icon="checkmark" onPress={() => submit('confirmed')} loading={busy === 'confirmed'} disabled={!!busy} />
          <View style={{ height: space.sm }} />
          <Button title={t('rejectScan')} icon="close" variant="outline" onPress={() => submit('rejected')} loading={busy === 'rejected'} disabled={!!busy} />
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
