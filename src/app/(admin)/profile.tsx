import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { LogOut, Moon, ShieldCheck, Sun } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { Avatar } from '@/components/common/Avatar';
import { Badge } from '@/components/common/Badge';
import { ConfirmSheet } from '@/components/modals/ConfirmSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBookingStore } from '@/store/useBookingStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { formatCurrency } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

export default function AdminProfileScreen() {
  const { colors, radius, spacing, icons, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const stats = useBookingStore((s) => s.adminStats);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);

  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const toggleDarkTheme = (nextDark: boolean) => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    setThemePreference(nextDark ? 'dark' : 'light');
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    setLogoutVisible(false);
    router.replace('/(auth)/login');
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: horizontalPadding,
          paddingBottom: spacing.xxl,
          gap: spacing.lg,
        }}
      >
        <AppText variant="h1">Profile</AppText>

        <BaseCard radiusKey="md" elevation="md" style={{ padding: spacing.lg, gap: spacing.md }}>
          <View style={styles.topRow}>
            <Avatar uri={user?.profileImage} name={user?.fullName ?? 'Admin'} size={64} />
            <View style={{ flex: 1, marginLeft: spacing.md, gap: 4 }}>
              <AppText variant="h2" numberOfLines={1}>
                {user?.fullName ?? 'Administrator'}
              </AppText>
              <AppText variant="bodySm" color="secondary" numberOfLines={1}>
                {user?.email ?? ''}
              </AppText>
              <Badge
                label="Administrator"
                variant="primary"
                size="sm"
                icon={<ShieldCheck size={12} color={colors.primary} strokeWidth={icons.strokeWidth} />}
              />
            </View>
          </View>

          <View
            style={[
              styles.statsRow,
              { paddingTop: spacing.md, borderTopColor: colors.border },
            ]}
          >
            <View style={styles.statCell}>
              <AppText variant="h2" color="brand">
                {stats?.totalBookings ?? 0}
              </AppText>
              <AppText variant="caption" color="secondary">
                Bookings
              </AppText>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.statCell}>
              <AppText variant="h2" style={{ color: colors.warning }}>
                {stats?.pendingCodPayments ?? 0}
              </AppText>
              <AppText variant="caption" color="secondary">
                Pending
              </AppText>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.statCell}>
              <AppText variant="h3" style={{ color: colors.success }} numberOfLines={1}>
                {formatCurrency(stats?.totalCashCollected ?? 0)}
              </AppText>
              <AppText variant="caption" color="secondary">
                Collected
              </AppText>
            </View>
          </View>
        </BaseCard>

        <BaseCard radiusKey="md" elevation="sm" style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
          <View style={styles.themeRow}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: colors.surfaceMuted, borderRadius: radius.sm },
              ]}
            >
              {isDark ? (
                <Moon size={icons.sizes.md} color={colors.star} strokeWidth={icons.strokeWidth} />
              ) : (
                <Sun size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
              )}
            </View>
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <AppText variant="body" weight="semibold">
                Dark Theme
              </AppText>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleDarkTheme}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.textInverse}
              accessibilityLabel="Toggle dark theme"
            />
          </View>
        </BaseCard>

        <Pressable
          onPress={() => setLogoutVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Log Out of Wanderly Admin"
          style={[
            styles.logoutBtn,
            {
              backgroundColor: colors.errorSoft,
              borderColor: colors.error,
              borderRadius: radius.md,
            },
          ]}
        >
          <LogOut size={icons.sizes.md} color={colors.error} strokeWidth={icons.strokeWidth} />
          <AppText variant="label" color="error" style={{ marginLeft: spacing.xs }}>
            Log Out
          </AppText>
        </Pressable>
      </ScrollView>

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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  themeRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtn: {
    minHeight: 52,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
