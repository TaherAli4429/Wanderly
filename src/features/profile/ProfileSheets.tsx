import { router } from 'expo-router';
import { Monitor, Moon, Sun } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { APP_CONFIG, TERMS_AND_CONDITIONS } from '@/constants/app';
import { ChangePasswordSheet } from '@/features/profile/ChangePasswordSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useDestinationStore } from '@/store/useDestinationStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { NotificationSettings, ThemePreference } from '@/types';

export function PreferencesSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors, radius, spacing, icons } = useAppTheme();
  const themePreference = usePreferencesStore((s) => s.themePreference);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);
  const resetOnboarding = usePreferencesStore((s) => s.resetOnboarding);

  const modes: { id: ThemePreference; label: string; Icon: typeof Sun }[] = [
    { id: 'system', label: 'System', Icon: Monitor },
    { id: 'light', label: 'Light', Icon: Sun },
    { id: 'dark', label: 'Dark', Icon: Moon },
  ];

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Preferences"
      footer={<Button label="Done" variant="primary" onPress={onClose} />}
    >
      <AppText variant="label" style={{ marginBottom: spacing.xs }}>
        Color Theme
      </AppText>
      <View style={{ gap: spacing.xs }}>
        {modes.map(({ id, label, Icon }) => {
          const selected = themePreference === id;
          return (
            <Pressable
              key={id}
              onPress={() => setThemePreference(id)}
              accessibilityRole="radio"
              accessibilityLabel={`Select ${label} theme`}
              accessibilityState={{ checked: selected }}
              style={[
                styles.optionRow,
                {
                  backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted,
                  borderColor: selected ? colors.primary : colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                },
              ]}
            >
              <Icon
                size={icons.sizes.md}
                color={selected ? colors.primary : colors.textSecondary}
                strokeWidth={icons.strokeWidth}
              />
              <AppText
                variant="label"
                color={selected ? 'brand' : 'primary'}
                style={{ marginLeft: spacing.sm, flex: 1 }}
              >
                {label}
              </AppText>
              <View
                style={[
                  styles.radioDot,
                  {
                    borderColor: selected ? colors.primary : colors.borderStrong,
                    backgroundColor: selected ? colors.primary : 'transparent',
                  },
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <Button
          label="Replay Editorial Onboarding"
          variant="outline"
          onPress={() => {
            resetOnboarding();
            onClose();
            router.push('/onboarding');
          }}
        />
      </View>
    </BottomSheetModal>
  );
}

export function NotificationSettingsSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors, radius, spacing } = useAppTheme();
  const settings = usePreferencesStore((s) => s.notificationSettings);
  const toggleSetting = usePreferencesStore((s) => s.toggleNotificationSetting);

  const items: {
    key: keyof NotificationSettings;
    title: string;
  }[] = [
    { key: 'tripReminders', title: 'Trip Reminders' },
    { key: 'wishlistAlerts', title: 'Wishlist Updates' },
    { key: 'editorialPicks', title: 'Recommendations' },
    { key: 'promotionalOffers', title: 'Offers' },
  ];

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Notification Settings"
      footer={<Button label="Done" variant="primary" onPress={onClose} />}
    >
      <View style={{ gap: spacing.sm }}>
        {items.map((item) => (
          <View
            key={item.key}
            style={[
              styles.switchRow,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              },
            ]}
          >
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              <AppText variant="body" weight="semibold">
                {item.title}
              </AppText>
            </View>
            <Switch
              value={settings[item.key]}
              onValueChange={() => toggleSetting(item.key)}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.textInverse}
              accessibilityLabel={item.title}
            />
          </View>
        ))}
      </View>
    </BottomSheetModal>
  );
}

export function PrivacySecuritySheet({
  visible,
  onClose,
  onClearedHistory,
}: {
  visible: boolean;
  onClose: () => void;
  onClearedHistory: () => void;
}) {
  const { spacing } = useAppTheme();
  const clearRecentSearches = useDestinationStore((s) => s.clearRecentSearches);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  return (
    <>
      <BottomSheetModal
        visible={visible && !changePasswordOpen}
        onClose={onClose}
        title="Privacy & Security"
        footer={<Button label="Close" variant="primary" onPress={onClose} />}
      >
        <View style={{ gap: spacing.sm }}>
          <Button
            label="Change Password"
            variant="secondary"
            onPress={() => setChangePasswordOpen(true)}
          />
          <Button
            label="Clear Recent Search History"
            variant="outline"
            onPress={() => {
              clearRecentSearches();
              onClearedHistory();
              onClose();
            }}
          />
        </View>
      </BottomSheetModal>

      <ChangePasswordSheet
        visible={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onPasswordChanged={() => {
          setChangePasswordOpen(false);
          onClose();
          router.replace('/(auth)/login');
        }}
      />
    </>
  );
}

export function SupportAboutSheet({
  visible,
  mode,
  onClose,
}: {
  visible: boolean;
  mode: 'support' | 'about';
  onClose: () => void;
}) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={mode === 'support' ? 'Help & Support' : `About ${APP_CONFIG.name}`}
      subtitle={mode === 'about' ? `Version ${APP_CONFIG.version}` : undefined}
      footer={<Button label="Close" variant="primary" onPress={onClose} />}
    >
      <View
        style={[
          styles.infoBox,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing.md,
            gap: spacing.xs,
          },
        ]}
      >
        {mode === 'support' ? (
          <AppText variant="bodySmall" color="secondary">
            Account, destinations, saved places, trips, notifications, and reviews sync with the Wanderly API. Theme settings stay on this device. Bookings and payments are not connected.
          </AppText>
        ) : (
          <AppText variant="bodySmall" color="secondary">
            {TERMS_AND_CONDITIONS.body}
          </AppText>
        )}
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  optionRow: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 999,
    borderWidth: 2,
  },
  switchRow: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoBox: {
    borderWidth: 1,
  },
});
