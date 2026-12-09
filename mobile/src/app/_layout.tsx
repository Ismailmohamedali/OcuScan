import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.primary,
            headerTitleStyle: { color: colors.ink, fontWeight: '700' },
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.bg },
            contentStyle: { backgroundColor: colors.bg },
            headerBackTitle: 'Back',
          }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="register" options={{ title: 'Create account' }} />
          <Stack.Screen name="server" options={{ title: 'Server settings' }} />
          <Stack.Screen name="patient" options={{ headerShown: false }} />
          <Stack.Screen name="doctor" options={{ headerShown: false }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
          <Stack.Screen name="scan/new" options={{ title: 'New scan' }} />
          <Stack.Screen name="scan/[id]" options={{ title: 'Scan result' }} />
          <Stack.Screen name="review/[id]" options={{ title: 'Review scan' }} />
          <Stack.Screen name="user/new" options={{ title: 'Add user' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
