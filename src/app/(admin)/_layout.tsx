import { Redirect, Tabs, router } from 'expo-router';
import React, { useState } from 'react';

import { ConfirmSheet } from '@/components/modals/ConfirmSheet';
import { AdminTabBar } from '@/components/navigation/AdminTabBar';
import { useAuthStore } from '@/store/useAuthStore';

export default function AdminLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!user?.isAdmin) {
    return <Redirect href="/(tabs)" />;
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    setLogoutVisible(false);
    router.replace('/(auth)/login');
  };

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <AdminTabBar
            {...props}
            onLogoutPress={() => setLogoutVisible(true)}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
        <Tabs.Screen name="bookings" options={{ title: 'Bookings' }} />
        <Tabs.Screen name="payments" options={{ title: 'Payments' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>

      <ConfirmSheet
        visible={logoutVisible}
        onClose={() => setLogoutVisible(false)}
        title="Log Out"
        message="Log out of your Wanderly Admin session?"
        confirmLabel="Log Out"
        destructive
        isLoading={loggingOut}
        onConfirm={() => {
          void handleConfirmLogout();
        }}
      />
    </>
  );
}
