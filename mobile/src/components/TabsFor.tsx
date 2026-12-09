import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';

import { colors } from '@/lib/theme';
import type { Role } from '@/lib/types';

import { RoleGate } from './RoleGate';

type TabDef = { name: string; title: string; icon: keyof typeof Ionicons.glyphMap };

export function TabsFor({ role, tabs }: { role: Role; tabs: TabDef[] }) {
  return (
    <RoleGate role={role}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '700', color: colors.ink },
          sceneStyle: { backgroundColor: colors.bg },
        }}>
        {tabs.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{
              title: t.title,
              tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} color={String(color)} size={size} />,
            }}
          />
        ))}
      </Tabs>
    </RoleGate>
  );
}
