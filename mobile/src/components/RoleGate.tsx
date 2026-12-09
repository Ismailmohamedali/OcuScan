import { Redirect } from 'expo-router';
import { ReactNode } from 'react';

import { homeFor, useAuth } from '@/lib/auth';
import type { Role } from '@/lib/types';

import { Loading } from './ui';

export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  if (user.role !== role) return <Redirect href={homeFor(user.role)} />;
  return <>{children}</>;
}
