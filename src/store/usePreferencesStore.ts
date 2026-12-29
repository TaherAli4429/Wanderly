import { create } from 'zustand';

import { preferencesStorage } from '@/services/storage/preferencesStorage';
import { PREFERENCE_STORAGE_KEYS } from '@/services/storage/storageKeys';
import { NotificationSettings, ThemePreference } from '@/types';

const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  tripReminders: true,
  wishlistAlerts: true,
  editorialPicks: true,
  promotionalOffers: false,
};

interface PreferencesState {
  themePreference: ThemePreference;
  hasCompletedOnboarding: boolean;
  notificationSettings: NotificationSettings;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setThemePreference: (mode: ThemePreference) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  toggleNotificationSetting: (key: keyof NotificationSettings) => void;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  themePreference: 'system',
  hasCompletedOnboarding: false,
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
  isHydrated: false,

  hydrate: async () => {
    const [themeRaw, onboardingRaw, notifSettings] = await Promise.all([
      preferencesStorage.getString(PREFERENCE_STORAGE_KEYS.themePreference),
      preferencesStorage.getString(PREFERENCE_STORAGE_KEYS.hasCompletedOnboarding),
      preferencesStorage.getJson<NotificationSettings>(
        PREFERENCE_STORAGE_KEYS.notificationSettings
      ),
    ]);

    const themePreference: ThemePreference =
      themeRaw === 'light' || themeRaw === 'dark' || themeRaw === 'system'
        ? themeRaw
        : 'system';

    set({
      themePreference,
      hasCompletedOnboarding: onboardingRaw === 'true',
      notificationSettings: notifSettings ?? DEFAULT_NOTIFICATION_SETTINGS,
      isHydrated: true,
    });
  },

  setThemePreference: (mode) => {
    set({ themePreference: mode });
    void preferencesStorage.setString(PREFERENCE_STORAGE_KEYS.themePreference, mode);
  },

  completeOnboarding: () => {
    set({ hasCompletedOnboarding: true });
    void preferencesStorage.setString(PREFERENCE_STORAGE_KEYS.hasCompletedOnboarding, 'true');
  },

  resetOnboarding: () => {
    set({ hasCompletedOnboarding: false });
    void preferencesStorage.setString(PREFERENCE_STORAGE_KEYS.hasCompletedOnboarding, 'false');
  },

  toggleNotificationSetting: (key) => {
    const next: NotificationSettings = {
      ...get().notificationSettings,
      [key]: !get().notificationSettings[key],
    };
    set({ notificationSettings: next });
    void preferencesStorage.setJson(PREFERENCE_STORAGE_KEYS.notificationSettings, next);
  },
}));
