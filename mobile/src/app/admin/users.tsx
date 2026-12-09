import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Badge, Banner, Button, Card, Row, Screen, Segmented } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors, space } from '@/lib/theme';
import type { Role, User } from '@/lib/types';

const roleColor: Record<Role, string> = { patient: colors.primary, doctor: colors.success, admin: colors.warning };

export default function Users() {
  const { user: me } = useAuth();
  const [filter, setFilter] = useState<'all' | Role>('all');
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try { setUsers(await api.users(filter === 'all' ? undefined : filter)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [filter]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function toggleActive(u: User) {
    setBusyId(u.id);
    try { await api.updateUser(u.id, { is_active: !u.is_active }); await load(); } catch (e) { setError((e as Error).message); }
    setBusyId(null);
  }

  return (
    <Screen>
      <Button title="Add doctor / user" icon="person-add-outline" onPress={() => router.push('/user/new')} style={{ marginBottom: space.md }} />
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[{ value: 'all', label: 'All' }, { value: 'patient', label: 'Patients' }, { value: 'doctor', label: 'Doctors' }, { value: 'admin', label: 'Admins' }]}
      />
      {error ? <Banner kind="error" text={error} /> : null}
      {users.map((u) => (
        <Card key={u.id} style={!u.is_active && { opacity: 0.6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{u.name}{u.id === me?.id ? ' (you)' : ''}</Text>
              <Text style={s.email}>{u.email}</Text>
            </View>
            <Badge text={u.role} color={roleColor[u.role]} bg={roleColor[u.role] + '1A'} />
          </Row>
          {u.id !== me?.id ? (
            <Button
              title={u.is_active ? 'Disable account' : 'Re-enable account'}
              variant={u.is_active ? 'ghost' : 'outline'}
              onPress={() => toggleActive(u)}
              loading={busyId === u.id}
              style={{ marginTop: space.sm, height: 40 }}
            />
          ) : null}
          {!u.is_active ? <Text style={s.disabled}>Disabled — can't log in. Medical records are kept.</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  email: { fontSize: 13, color: colors.muted, marginTop: 2 },
  disabled: { fontSize: 12, color: colors.danger, marginTop: 4 },
});
