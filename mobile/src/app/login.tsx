import { Ionicons } from '@expo/vector-icons';
import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { Banner, Button, Card, Input, Screen } from '@/components/ui';
import { homeFor, useAuth } from '@/lib/auth';
import { colors, space } from '@/lib/theme';

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Redirect href={homeFor(user.role)} />;

  async function submit() {
    if (!email || !password) return setError('Enter your email and password.');
    setBusy(true);
    setError('');
    try {
      const u = await login(email, password);
      router.replace(homeFor(u.role));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={s.hero}>
          <View style={s.logo}><Ionicons name="eye" size={40} color="#fff" /></View>
          <Text style={s.brand}>OcuScan</Text>
          <Text style={s.tagline}>AI-assisted eye disease screening from retina images</Text>
        </View>
        {error ? <Banner kind="error" text={error} /> : null}
        <Card>
          <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••••" onSubmitEditing={submit} />
          <Button title="Log in" onPress={submit} loading={busy} />
        </Card>
        <Text style={s.footer}>
          New patient?{' '}
          <Link href="/register" style={s.link}>Create an account</Link>
        </Text>
        <Link href="/server" style={[s.link, s.server]}>Server settings</Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: space.xl, marginBottom: space.lg, gap: 6 },
  logo: { width: 76, height: 76, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  brand: { fontSize: 32, fontWeight: '800', color: colors.ink },
  tagline: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  footer: { textAlign: 'center', color: colors.muted, fontSize: 15 },
  link: { color: colors.primary, fontWeight: '700' },
  server: { textAlign: 'center', marginTop: space.lg, fontSize: 13, fontWeight: '500' },
});
