import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/usePreferencesStore';
import { AppTheme, darkTheme, lightTheme } from '@/theme';

export function useAppTheme(): AppTheme {
  const systemScheme = useColorScheme();
  const themePreference = usePreferencesStore((state) => state.themePreference);

  const isDark =
    themePreference === 'dark' ||
    (themePreference === 'system' && systemScheme === 'dark');

  return isDark ? darkTheme : lightTheme;
}
