import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';

import { type Key, useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import type { Role } from '@/lib/types';

import { RoleGate } from './RoleGate';

type TabDef = { name: string; title: Key; icon: keyof typeof Ionicons.glyphMap };

export function TabsFor({ role, tabs }: { role: Role; tabs: TabDef[] }) {
  const { t } = useI18n();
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
        {tabs.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: t(tab.title),
              tabBarIcon: ({ color, size }) => <Ionicons name={tab.icon} color={String(color)} size={size} />,
            }}
          />
        ))}
      </Tabs>
    </RoleGate>
  );
}
