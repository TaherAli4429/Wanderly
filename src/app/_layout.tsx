import {
  Fraunces_400Regular,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/useAppTheme';
import { hydrateAllStores } from '@/store/hydrateAllStores';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useAppTheme();
  const [storesReady, setStoresReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    Fraunces_400Regular,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });

  useEffect(() => {
    let active = true;
    hydrateAllStores().finally(() => {
      if (active) setStoresReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && storesReady) {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded, storesReady]);

  if ((!fontsLoaded && !fontError) || !storesReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SafeAreaProvider>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
            animationDuration: 260,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="(auth)" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="(admin)" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="destination/[id]"
            options={{ animation: 'fade_from_bottom', animationDuration: 300 }}
          />
          <Stack.Screen
            name="reviews/[id]"
            options={{ animation: 'slide_from_right', animationDuration: 260 }}
          />
          <Stack.Screen
            name="notifications"
            options={{ animation: 'slide_from_right', animationDuration: 260 }}
          />
          <Stack.Screen
            name="trips/[id]"
            options={{ animation: 'slide_from_right', animationDuration: 260 }}
          />
          <Stack.Screen
            name="admin/bookings"
            options={{ animation: 'slide_from_right', animationDuration: 260 }}
          />
          <Stack.Screen
            name="showcase"
            options={{ animation: 'fade_from_bottom', animationDuration: 260 }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
