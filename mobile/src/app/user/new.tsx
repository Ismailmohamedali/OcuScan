import { router } from 'expo-router';
import { useState } from 'react';

import { RoleGate } from '@/components/RoleGate';
import { Banner, Button, Card, Input, Screen, SectionLabel, Segmented } from '@/components/ui';
import { api } from '@/lib/api';
import type { Role } from '@/lib/types';

export default function NewUser() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [role, setRole] = useState<Role>('doctor');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    setError('');
    try {
      await api.createUser({ ...form, name: form.name.trim(), email: form.email.trim(), role });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGate role="admin">
      <Screen>
        {error ? <Banner kind="error" text={error} /> : null}
        <SectionLabel>Role</SectionLabel>
        <Segmented value={role} onChange={setRole} options={[{ value: 'doctor', label: 'Doctor' }, { value: 'patient', label: 'Patient' }, { value: 'admin', label: 'Admin' }]} />
        <Card>
          <Input label="Full name" value={form.name} onChangeText={set('name')} placeholder={role === 'doctor' ? 'Dr. …' : ''} />
          <Input label="Email" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
          <Input label="Temporary password" value={form.password} onChangeText={set('password')} secureTextEntry placeholder="At least 8 characters" />
          <Button title="Create account" onPress={submit} loading={busy} />
        </Card>
      </Screen>
    </RoleGate>
  );
}
