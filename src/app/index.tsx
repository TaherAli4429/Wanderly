import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmbientHorizon } from '@/components/animations/AmbientHorizon';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { JourneyLine } from '@/components/brand/JourneyLine';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { APP_CONFIG, AUTH_HERO_IMAGES } from '@/constants/app';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export default function SplashScreen() {
  const { colors, radius, spacing, motion, icons } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotionPreference();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAdmin = useAuthStore((s) => Boolean(s.user?.isAdmin));
  const hasCompletedOnboarding = usePreferencesStore((s) => s.hasCompletedOnboarding);
  const hasNavigatedRef = useRef(false);

  const bgScale = useSharedValue(1);
  const footerOpacity = useSharedValue(reducedMotion ? 1 : 0);

  const navigateNext = useCallback(() => {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;

    if (isAuthenticated) {
      router.replace(isAdmin ? '/(admin)' : '/(tabs)');
    } else if (hasCompletedOnboarding) {
      router.replace('/(auth)/login');
    } else {
      router.replace('/onboarding');
    }
  }, [hasCompletedOnboarding, isAdmin, isAuthenticated]);

  useEffect(() => {
    if (!reducedMotion) {
      bgScale.set(
        withTiming(1.1, {
          duration: 3400,
          easing: motion.easing.decelerate,
        })
      );
      footerOpacity.set(
        withDelay(
          740,
          withTiming(1, {
            duration: motion.duration.normal,
            easing: motion.easing.standard,
          })
        )
      );
    }

    const timer = setTimeout(navigateNext, 2200);
    return () => clearTimeout(timer);
  }, [
    bgScale,
    footerOpacity,
    motion.duration.normal,
    motion.easing.decelerate,
    motion.easing.standard,
    navigateNext,
    reducedMotion,
  ]);

  const bgStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bgScale.value }],
  }));

  const footerStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.navyAnchor,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, spacing.xl),
          paddingHorizontal: spacing.xl,
        },
      ]}
    >
      <StatusBar style="light" />

      {/* Cinematic Ken-Burns Photography Backdrop */}
      <Animated.View style={[StyleSheet.absoluteFill, bgStyle]} pointerEvents="none">
        <AppImage
          uri={AUTH_HERO_IMAGES.login}
          fallbackLabel={APP_CONFIG.name}
          style={[StyleSheet.absoluteFill, { opacity: 0.28 }]}
        />
      </Animated.View>

      <LinearGradient
        colors={['rgba(11, 27, 43, 0.72)', 'rgba(11, 27, 43, 0.88)', colors.navyAnchor]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <AmbientHorizon active />

      {/* Architectural Compass Rings */}
      <View style={styles.meridianRuleWrap} pointerEvents="none">
        <View
          style={[
            styles.meridianRule,
            { borderColor: 'rgba(250, 247, 242, 0.1)', borderRadius: radius.full },
          ]}
        />
        <View
          style={[
            styles.meridianRuleInner,
            { borderColor: 'rgba(250, 247, 242, 0.06)', borderRadius: radius.full },
          ]}
        />
      </View>

      <View style={styles.centerContent}>
        <AnimatedLogo
          size="lg"
          tone="photo"
          showWordmark
          showTagline
          animated
        />
        <View style={{ width: 156, marginTop: spacing.md }}>
          <JourneyLine animated />
        </View>
      </View>

      <Animated.View style={[styles.footer, footerStyle]}>
        <Pressable
          onPress={navigateNext}
          accessibilityRole="button"
          accessibilityLabel="Continue into Wanderly"
          style={[
            styles.continuePill,
            {
              borderRadius: radius.full,
              borderColor: 'rgba(250, 247, 242, 0.28)',
              backgroundColor: 'rgba(250, 247, 242, 0.1)',
              paddingHorizontal: spacing.lg,
            },
          ]}
        >
          <AppText variant="button" color="onPhoto" style={{ marginRight: spacing.xs }}>
            Enter Journal
          </AppText>
          <ArrowRight size={icons.sizes.sm} color={colors.onPhotoAccent} strokeWidth={icons.strokeWidth} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  meridianRuleWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meridianRule: {
    width: 310,
    height: 310,
    borderWidth: 1,
  },
  meridianRuleInner: {
    position: 'absolute',
    width: 440,
    height: 440,
    borderWidth: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
  },
  continuePill: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
