import { Redirect } from 'expo-router';
import React from 'react';

import { useAuthStore } from '@/store/useAuthStore';

export default function LegacyAdminBookingsRedirect() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAdmin = useAuthStore((s) => Boolean(s.user?.isAdmin));

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }
  return <Redirect href={isAdmin ? '/(admin)/payments' : '/(tabs)'} />;
}
