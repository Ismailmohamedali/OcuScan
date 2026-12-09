import { useState } from 'react';
import { Text, View } from 'react-native';

import { api, getServerUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

import { Banner, Button, Card, Input, LangToggle, Screen, SectionLabel, Title } from './ui';

export function ProfileView() {
  const { user, setUser, logout, switchAccount } = useAuth();
  const { t } = useI18n();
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
      setMsg({ kind: 'info', text: t('saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Title sub={`${user.email} · ${t(`role_${user.role}`)}`}>{user.name}</Title>
      {msg ? <Banner kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <Input label={t('fullName')} value={name} onChangeText={setName} />
        {isPatient ? (
          <>
            <Input label={t('age')} value={age} onChangeText={(v) => setAge(v.replace(/\D/g, ''))} keyboardType="number-pad" />
            <Input
              label={t('medicalHistory')}
              value={history}
              onChangeText={setHistory}
              multiline
              placeholder={t('historyLongPlaceholder')}
            />
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: -8, marginBottom: 12 }}>{t('historyVisible')}</Text>
          </>
        ) : null}
        <Button title={t('saveChanges')} onPress={save} loading={saving} />
      </Card>
      <SectionLabel>{t('language')}</SectionLabel>
      <LangToggle />
      <SectionLabel>{t('session')}</SectionLabel>
      <Button title={t('switchAccount')} variant="outline" icon="people-outline" onPress={switchAccount} />
      <View style={{ height: 8 }} />
      <Button title={t('logOut')} variant="ghost" icon="log-out-outline" onPress={logout} />
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 16 }}>{t('serverLabel', { url: getServerUrl() })}</Text>
    </Screen>
  );
}
