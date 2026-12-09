import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/lib/auth';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <AppStack />
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

function AppStack() {
  const { t } = useI18n();
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.ink, fontWeight: '700' },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        contentStyle: { backgroundColor: colors.bg },
        headerBackTitle: t('back'),
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ title: t('createAccount') }} />
      <Stack.Screen name="server" options={{ title: t('serverSettings') }} />
      <Stack.Screen name="patient" options={{ headerShown: false }} />
      <Stack.Screen name="doctor" options={{ headerShown: false }} />
      <Stack.Screen name="admin" options={{ headerShown: false }} />
      <Stack.Screen name="scan/new" options={{ title: t('newScan') }} />
      <Stack.Screen name="scan/[id]" options={{ title: t('scanResult') }} />
      <Stack.Screen name="review/[id]" options={{ title: t('reviewScan') }} />
      <Stack.Screen name="user/new" options={{ title: t('addUser') }} />
    </Stack>
  );
}
