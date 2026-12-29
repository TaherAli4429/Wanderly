import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Heart,
  HelpCircle,
  Info,
  Link2,
  LogOut,
  Map,
  MessageSquare,
  Moon,
  Pencil,
  Shield,
  Sliders,
  Sun,
  User as UserIcon,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber } from '@/components/animations/AnimatedNumber';
import { StaggerView } from '@/components/animations/StaggerView';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { Avatar } from '@/components/common/Avatar';
import { Badge } from '@/components/common/Badge';
import { ToastBanner, ToastType } from '@/components/common/ToastBanner';
import { ConfirmSheet } from '@/components/modals/ConfirmSheet';
import { EditProfileSheet } from '@/features/profile/EditProfileSheet';
import {
  NotificationSettingsSheet,
  PreferencesSheet,
  PrivacySecuritySheet,
  SupportAboutSheet,
} from '@/features/profile/ProfileSheets';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useTripStore } from '@/store/useTripStore';
import { useWishlistStore } from '@/store/useWishlistStore';
import { useResponsive } from '@/utils/responsive';

export default function ProfileScreen() {
  const { colors, radius, spacing, icons, motion, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const savedCount = useWishlistStore((s) => s.savedIds.length);
  const tripsCount = useTripStore((s) => s.trips.length);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);

  const [editVisible, setEditVisible] = useState(false);
  const [prefsVisible, setPrefsVisible] = useState(false);
  const [notifSettingsVisible, setNotifSettingsVisible] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [supportMode, setSupportMode] = useState<'support' | 'about' | null>(null);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const avatarScale = useSharedValue(reducedMotion ? 1 : 0.86);

  useEffect(() => {
    if (!reducedMotion) {
      avatarScale.set(withSpring(1, motion.spring.bouncyLight));
    }
  }, [avatarScale, motion.spring.bouncyLight, reducedMotion]);

  const avatarAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: avatarScale.value }],
  }));

  const displayName = user?.fullName || 'Wanderly Traveler';
  const displayEmail = user?.email || 'Not signed in';
  const reviewsCount = user?.reviewsCount ?? 0;

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    setLogoutVisible(false);
    router.replace('/(auth)/login');
  };

  const openReviews = () => {
    router.push({ pathname: '/reviews/[id]', params: { id: 'dest_1' } });
  };

  const toggleDarkTheme = (nextDark: boolean) => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    setThemePreference(nextDark ? 'dark' : 'light');
  };

  const menuGroups: {
    groupTitle: string;
    items: {
      id: string;
      label: string;
      Icon: typeof UserIcon;
      comingSoon?: boolean;
      onPress: () => void;
    }[];
  }[] = [
    {
      groupTitle: 'TRAVEL JOURNAL',
      items: [
        {
          id: 'my_trips',
          label: 'My Trips',
          Icon: Map,
          onPress: () => router.push('/(tabs)/trips'),
        },
        {
          id: 'saved_places',
          label: 'Saved Destinations',
          Icon: Heart,
          onPress: () => router.push('/(tabs)/saved'),
        },
        {
          id: 'reviews',
          label: 'Reviews',
          Icon: MessageSquare,
          onPress: openReviews,
        },
      ],
    },
    {
      groupTitle: 'ACCOUNT',
      items: [
        {
          id: 'personal',
          label: 'Personal Information',
          Icon: UserIcon,
          onPress: () => setEditVisible(true),
        },
        {
          id: 'prefs',
          label: 'Preferences',
          Icon: Sliders,
          onPress: () => setPrefsVisible(true),
        },
        {
          id: 'notif',
          label: 'Notification Settings',
          Icon: Bell,
          onPress: () => setNotifSettingsVisible(true),
        },
        {
          id: 'linked',
          label: 'Connected Accounts',
          Icon: Link2,
          comingSoon: true,
          onPress: () =>
            setToast({
              visible: true,
              message: 'Not connected yet.',
              type: 'info',
            }),
        },
      ],
    },
    {
      groupTitle: 'SUPPORT',
      items: [
        {
          id: 'privacy',
          label: 'Privacy & Security',
          Icon: Shield,
          onPress: () => setPrivacyVisible(true),
        },
        {
          id: 'support',
          label: 'Help & Support',
          Icon: HelpCircle,
          onPress: () => setSupportMode('support'),
        },
        {
          id: 'about',
          label: 'About Wanderly',
          Icon: Info,
          onPress: () => setSupportMode('about'),
        },
      ],
    },
  ];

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
        <View>
          <AppText variant="h1">Profile</AppText>
        </View>

        {toast.visible ? (
          <ToastBanner
            visible={toast.visible}
            message={toast.message}
            type={toast.type}
            onDismiss={() => setToast((p) => ({ ...p, visible: false }))}
          />
        ) : null}

        {/* Editorial Profile Hero Card */}
        <BaseCard radiusKey="md" elevation="md" style={{ padding: spacing.lg }}>
          <View style={styles.profileTop}>
            <Pressable
              onPress={() => setEditVisible(true)}
              onPressIn={() => {
                if (!reducedMotion) avatarScale.set(withTiming(0.94, { duration: motion.duration.micro }));
              }}
              onPressOut={() => {
                if (!reducedMotion) avatarScale.set(withSpring(1, motion.spring.snappy));
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit profile photo or details"
            >
              <Animated.View style={[styles.avatarWrap, avatarAnimStyle]}>
                <Avatar uri={user?.profileImage} name={displayName} size={78} />
                <View
                  style={[
                    styles.editBadge,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.surface,
                      borderRadius: radius.full,
                    },
                  ]}
                >
                  <Pencil size={13} color={colors.onPrimary} strokeWidth={icons.strokeWidth} />
                </View>
              </Animated.View>
            </Pressable>

            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <AppText variant="h2" numberOfLines={1}>
                {displayName}
              </AppText>
              <AppText variant="bodySmall" color="secondary" numberOfLines={1}>
                {displayEmail}
              </AppText>
              {user?.homeCity ? (
                <AppText variant="caption" color="brand" style={{ marginTop: 4 }}>
                  Based in {user.homeCity}
                </AppText>
              ) : null}
            </View>
          </View>

          {user?.bio ? (
            <AppText variant="bodySmall" color="secondary" style={{ marginTop: spacing.md }}>
              {user.bio}
            </AppText>
          ) : null}

          {/* Live Animated Travel Stats */}
          <View
            style={[
              styles.statsRow,
              {
                marginTop: spacing.lg,
                paddingTop: spacing.md,
                borderTopColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() => router.push('/(tabs)/trips')}
              accessibilityRole="button"
              accessibilityLabel={`${tripsCount} trips`}
              style={styles.statCell}
            >
              <AnimatedNumber value={tripsCount} variant="h2" color="brand" />
              <AppText variant="caption" color="secondary">
                My Trips
              </AppText>
            </Pressable>

            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => router.push('/(tabs)/saved')}
              accessibilityRole="button"
              accessibilityLabel={`${savedCount} saved destinations`}
              style={styles.statCell}
            >
              <AnimatedNumber value={savedCount} variant="h2" color="brand" />
              <AppText variant="caption" color="secondary">
                Saved Places
              </AppText>
            </Pressable>

            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={openReviews}
              accessibilityRole="button"
              accessibilityLabel={`${reviewsCount} reviews`}
              style={styles.statCell}
            >
              <AnimatedNumber value={reviewsCount} variant="h2" color="brand" />
              <AppText variant="caption" color="secondary">
                Reviews
              </AppText>
            </Pressable>
          </View>
        </BaseCard>

        {/* Quick Persisted Appearance Toggle */}
        <StaggerView index={1}>
          <AppText variant="label" color="muted" style={{ marginBottom: spacing.xs }}>
            APPEARANCE
          </AppText>
          <BaseCard radiusKey="md" elevation="sm" style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
            <View style={styles.themeRow}>
              <View
                style={[
                  styles.menuIconBox,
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
        </StaggerView>

        {/* Settings Groups */}
        {menuGroups.map((group, groupIndex) => (
          <StaggerView key={group.groupTitle} index={groupIndex + 2}>
            <AppText variant="label" color="muted" style={{ marginBottom: spacing.xs }}>
              {group.groupTitle}
            </AppText>
            <BaseCard radiusKey="md" elevation="sm">
              {group.items.map((item, idx) => {
                const Icon = item.Icon;
                const isLast = idx === group.items.length - 1;
                return (
                  <Pressable
                    key={item.id}
                    onPress={item.onPress}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    style={[
                      styles.menuItem,
                      {
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                        borderBottomColor: colors.border,
                        borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.menuIconBox,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderRadius: radius.sm,
                        },
                      ]}
                    >
                      <Icon
                        size={icons.sizes.md}
                        color={colors.primary}
                        strokeWidth={icons.strokeWidth}
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: spacing.sm }}>
                      <View style={styles.labelWithBadge}>
                        <AppText variant="body" weight="semibold">
                          {item.label}
                        </AppText>
                        {item.comingSoon ? (
                          <Badge label="Coming Soon" size="sm" variant="neutral" style={{ marginLeft: 8 }} />
                        ) : null}
                      </View>
                    </View>
                    <ChevronRight
                      size={icons.sizes.md}
                      color={colors.textMuted}
                      strokeWidth={icons.strokeWidth}
                    />
                  </Pressable>
                );
              })}
            </BaseCard>
          </StaggerView>
        ))}

        {/* Logout Action */}
        <Pressable
          onPress={() => setLogoutVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Log Out of Wanderly"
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

      <EditProfileSheet
        visible={editVisible}
        user={user}
        onClose={() => setEditVisible(false)}
        onSaved={() =>
          setToast({
            visible: true,
            message: 'Profile updated locally.',
            type: 'success',
          })
        }
      />

      <PreferencesSheet visible={prefsVisible} onClose={() => setPrefsVisible(false)} />
      <NotificationSettingsSheet
        visible={notifSettingsVisible}
        onClose={() => setNotifSettingsVisible(false)}
      />
      <PrivacySecuritySheet
        visible={privacyVisible}
        onClose={() => setPrivacyVisible(false)}
        onClearedHistory={() =>
          setToast({
            visible: true,
            message: 'Recent search history cleared.',
            type: 'info',
          })
        }
      />
      <SupportAboutSheet
        visible={Boolean(supportMode)}
        mode={supportMode ?? 'about'}
        onClose={() => setSupportMode(null)}
      />
      <ConfirmSheet
        visible={logoutVisible}
        onClose={() => setLogoutVisible(false)}
        title="Log Out"
        message="Log out of Wanderly?"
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
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCell: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  themeRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItem: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  logoutBtn: {
    minHeight: 52,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
