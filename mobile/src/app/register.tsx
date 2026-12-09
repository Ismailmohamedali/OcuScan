import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Card, Input, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

export default function Register() {
  const { register } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', age: '', history: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (form.name.trim().length < 2) return setError(t('errName'));
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError(t('errEmail'));
    if (form.password.length < 8) return setError(t('errPasswordLen'));
    if (form.password !== form.confirm) return setError(t('errPasswordMatch'));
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
      <Title sub={t('joinSub')}>{t('joinTitle')}</Title>
      {error ? <Banner kind="error" text={error} /> : null}
      <Card>
        <Input label={t('fullName')} value={form.name} onChangeText={set('name')} />
        <Input label={t('email')} value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
        <Input label={t('password')} value={form.password} onChangeText={set('password')} secureTextEntry placeholder={t('passwordHint')} />
        <Input label={t('confirmPassword')} value={form.confirm} onChangeText={set('confirm')} secureTextEntry />
        <Input label={t('ageOptional')} value={form.age} onChangeText={(v) => set('age')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
        <Input label={t('historyOptional')} value={form.history} onChangeText={set('history')} multiline placeholder={t('historyPlaceholder')} />
        <Button title={t('createAccount')} onPress={submit} loading={busy} />
      </Card>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>
        {t('privacyNote')}
      </Text>
    </Screen>
  );
}
