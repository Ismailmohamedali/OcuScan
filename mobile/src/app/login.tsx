import { Ionicons } from '@expo/vector-icons';
import { Link, Redirect, router } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Badge, Banner, Button, Card, Input, LangToggle, Screen, SectionLabel } from '@/components/ui';
import { homeFor, type SavedAccount, useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { colors, radius, space } from '@/lib/theme';

export default function Login() {
  const { user, login, accounts, continueAs, forgetAccount } = useAuth();
  const { t, isRTL } = useI18n();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Redirect href={homeFor(user.role)} />;

  async function submit() {
    if (!email || !password) return setError(t('enterEmailPassword'));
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

  async function choose(account: SavedAccount) {
    setError('');
    if (account.token) {
      setOpening(account.email);
      const u = await continueAs(account);
      setOpening(null);
      if (u) return router.replace(homeFor(u.role));
      setError(t('sessionExpired'));
    }
    setEmail(account.email);
    setPassword('');
    passwordRef.current?.focus();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <LangToggle />
        <View style={s.hero}>
          <View style={s.logo}><Ionicons name="eye" size={40} color="#fff" /></View>
          <Text style={s.brand}>{t('appName')}</Text>
          <Text style={s.tagline}>{t('tagline')}</Text>
        </View>
        {error ? <Banner kind="error" text={error} /> : null}
        {accounts.length ? (
          <>
            <SectionLabel>{t('savedAccounts')}</SectionLabel>
            {accounts.map((a) => (
              <Pressable key={a.email} onPress={() => choose(a)} style={({ pressed }) => [s.account, pressed && { opacity: 0.85 }]}>
                <View style={s.avatar}><Text style={s.avatarText}>{a.name.trim().charAt(0).toUpperCase()}</Text></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.accName} numberOfLines={1}>{a.name}</Text>
                  <Text style={s.accEmail} numberOfLines={1}>{a.email}</Text>
                  <Text style={s.accHint}>{a.token ? t('tapToContinue') : t('needsPassword')}</Text>
                </View>
                <Badge text={t(`role_${a.role}`)} color={colors.primary} bg={colors.primarySoft} />
                {opening === a.email ? null : (
                  <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.muted} />
                )}
                <Pressable onPress={() => forgetAccount(a.email)} hitSlop={10} accessibilityLabel={t('removeAccount')}>
                  <Ionicons name="close-circle" size={20} color={colors.border} />
                </Pressable>
              </Pressable>
            ))}
            <SectionLabel>{t('orUseAnother')}</SectionLabel>
          </>
        ) : null}
        <Card>
          <Input label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
          <Input ref={passwordRef} label={t('password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" placeholder="••••••••" onSubmitEditing={submit} />
          <Button title={t('logIn')} onPress={submit} loading={busy} />
        </Card>
        <Text style={s.footer}>
          {t('newPatient')}{' '}
          <Link href="/register" style={s.link}>{t('createAnAccount')}</Link>
        </Text>
        <Link href="/server" style={[s.link, s.server]}>{t('serverSettings')}</Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: space.lg, marginBottom: space.lg, gap: 6 },
  logo: { width: 76, height: 76, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  brand: { fontSize: 32, fontWeight: '800', color: colors.ink },
  tagline: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  footer: { textAlign: 'center', color: colors.muted, fontSize: 15 },
  link: { color: colors.primary, fontWeight: '700' },
  server: { textAlign: 'center', marginTop: space.lg, fontSize: 13, fontWeight: '500' },
  account: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.card, padding: 12,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: space.sm,
  },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  accName: { fontSize: 16, fontWeight: '700', color: colors.ink },
  accEmail: { fontSize: 13, color: colors.muted },
  accHint: { fontSize: 12, color: colors.primary },
});
