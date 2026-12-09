import { useState } from 'react';
import { Text } from 'react-native';

import { api, getServerUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

import { Banner, Button, Card, Input, Screen, SectionLabel, Title } from './ui';

export function ProfileView() {
  const { user, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [age, setAge] = useState(user?.age ? String(user.age) : '');
  const [history, setHistory] = useState(user?.medical_history ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  if (!user) return null;
  const isPatient = user.role === 'patient';

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const updated = await api.updateMe({
        name: name.trim(),
        ...(isPatient ? { age: age ? Number(age) : null, medical_history: history.trim() || null } : {}),
      });
      setUser(updated);
      setMsg({ kind: 'info', text: 'Saved.' });
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Title sub={`${user.email} · ${user.role}`}>{user.name}</Title>
      {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <Input label="Full name" value={name} onChangeText={setName} />
        {isPatient ? (
          <>
            <Input label="Age" value={age} onChangeText={(t) => setAge(t.replace(/\D/g, ''))} keyboardType="number-pad" />
            <Input
              label="Medical history"
              value={history}
              onChangeText={setHistory}
              multiline
              placeholder="e.g. Diabetes for 8 years, high blood pressure, previous eye surgery…"
            />
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: -8, marginBottom: 12 }}>
              Your doctor sees this when reviewing your scans.
            </Text>
          </>
        ) : null}
        <Button title="Save changes" onPress={save} loading={saving} />
      </Card>
      <SectionLabel>Session</SectionLabel>
      <Button title="Log out" variant="outline" icon="log-out-outline" onPress={logout} />
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 16 }}>Server: {getServerUrl()}</Text>
    </Screen>
  );
}
