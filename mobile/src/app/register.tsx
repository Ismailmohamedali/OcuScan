import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Card, Input, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', age: '', history: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (form.name.trim().length < 2) return setError('Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Please enter a valid email.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError("Passwords don't match.");
    setBusy(true);
    setError('');
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        age: form.age ? Number(form.age) : undefined,
        medical_history: form.history.trim() || undefined,
      });
      router.replace('/patient');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title sub="Patients can sign up here. Doctor accounts are created by the admin.">Join OcuScan</Title>
      {error ? <Banner kind="error" text={error} /> : null}
      <Card>
        <Input label="Full name" value={form.name} onChangeText={set('name')} />
        <Input label="Email" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
        <Input label="Password" value={form.password} onChangeText={set('password')} secureTextEntry placeholder="At least 8 characters" />
        <Input label="Confirm password" value={form.confirm} onChangeText={set('confirm')} secureTextEntry />
        <Input label="Age (optional)" value={form.age} onChangeText={(t) => set('age')(t.replace(/\D/g, ''))} keyboardType="number-pad" />
        <Input label="Medical history (optional)" value={form.history} onChangeText={set('history')} multiline placeholder="e.g. Diabetes, high blood pressure…" />
        <Button title="Create account" onPress={submit} loading={busy} />
      </Card>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>
        Your data is only visible to you, the reviewing doctors and the system administrator.
      </Text>
    </Screen>
  );
}
