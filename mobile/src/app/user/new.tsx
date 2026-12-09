import { router } from 'expo-router';
import { useState } from 'react';

import { RoleGate } from '@/components/RoleGate';
import { Banner, Button, Card, Input, Screen, SectionLabel, Segmented } from '@/components/ui';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { Role } from '@/lib/types';

export default function NewUser() {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [role, setRole] = useState<Role>('doctor');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (form.password.length < 8) return setError(t('errPasswordLen'));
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
        <SectionLabel>{t('role')}</SectionLabel>
        <Segmented value={role} onChange={setRole} options={[{ value: 'doctor', label: t('role_doctor') }, { value: 'patient', label: t('role_patient') }, { value: 'admin', label: t('role_admin') }]} />
        <Card>
          <Input label={t('fullName')} value={form.name} onChangeText={set('name')} placeholder={role === 'doctor' ? t('doctorPlaceholder') : ''} />
          <Input label={t('email')} value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" />
          <Input label={t('tempPassword')} value={form.password} onChangeText={set('password')} secureTextEntry placeholder={t('passwordHint')} />
          <Button title={t('createAccount')} onPress={submit} loading={busy} />
        </Card>
      </Screen>
    </RoleGate>
  );
}
