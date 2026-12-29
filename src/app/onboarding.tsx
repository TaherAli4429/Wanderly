import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  SharedValue,
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MeridianMark } from '@/components/brand/MeridianMark';
import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { OnboardingSlide } from '@/features/onboarding/OnboardingSlide';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { ONBOARDING_SLIDES } from '@/mocks/onboarding';
import { usePreferencesStore } from '@/store/usePreferencesStore';

function JourneyDot({
  index,
  width,
  scrollX,
  accentColor,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  accentColor: string;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const scaleX = interpolate(scrollX.value, inputRange, [1, 2.8, 1], 'clamp');
    const backgroundColor = interpolateColor(scrollX.value, inputRange, [
      'rgba(250, 247, 242, 0.36)',
      accentColor,
      'rgba(250, 247, 242, 0.36)',
    ]);
    return {
      transform: [{ scaleX }],
      backgroundColor,
    };
  });

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

function JourneyBridge({
  index,
  width,
  scrollX,
  accentColor,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  accentColor: string;
}) {
  const fillStyle = useAnimatedStyle(() => {
    const start = index * width;
    const end = (index + 1) * width;
    const progress = interpolate(scrollX.value, [start, end], [0, 1], Extrapolation.CLAMP);
    return {
      transform: [{ scaleX: progress }],
      backgroundColor: accentColor,
    };
  });

  return (
    <View style={styles.journeyConnector}>
      <Animated.View style={[styles.journeyConnectorFill, fillStyle]} />
    </View>
  );
}

export default function OnboardingScreen() {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotionPreference();
  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollX = useSharedValue(0);
  const [currentIndex, setCurrentIndex] = useState(0);

  const isLastSlide = currentIndex === ONBOARDING_SLIDES.length - 1;

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, idx)));
  };

  const finishOnboarding = () => {
    completeOnboarding();
    router.replace('/(auth)/login');
  };

  const handleContinue = () => {
    if (isLastSlide) {
      finishOnboarding();
      return;
    }
    const nextIdx = currentIndex + 1;
    scrollRef.current?.scrollTo({ x: nextIdx * width, animated: true });
    setCurrentIndex(nextIdx);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.navyAnchor }]}>
      <StatusBar style="light" />
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
      >
        {ONBOARDING_SLIDES.map((slide, index) => (
          <OnboardingSlide
            key={slide.id}
            slide={slide}
            index={index}
            isActive={currentIndex === index}
            width={width}
            height={height}
            scrollX={scrollX}
          />
        ))}
      </Animated.ScrollView>

      {/* Top editorial bar */}
      <View
        style={[
          styles.topBar,
          {
            top: insets.top + spacing.sm,
            paddingHorizontal: spacing.xl,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <MeridianMark size={28} animated color={colors.onPhoto} accentColor={colors.onPhotoAccent} />
          <AppText
            variant="label"
            color="onPhoto"
            style={{ marginLeft: spacing.xs }}
          >
            WANDERLY
          </AppText>
        </View>

        <Pressable
          onPress={finishOnboarding}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          style={[
            styles.skipButton,
            {
              backgroundColor: 'rgba(11, 27, 43, 0.45)',
              borderColor: 'rgba(250, 247, 242, 0.28)',
              borderRadius: radius.full,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <AppText variant="caption" color="onPhoto">
            Skip
          </AppText>
        </Pressable>
      </View>

      {/* Bottom Stretching Journey Line Pagination + CTA */}
      <View
        style={[
          styles.bottomDock,
          {
            paddingHorizontal: spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
          },
        ]}
      >
        <View style={styles.journeyPagination}>
          <View style={styles.dotsRow}>
            {ONBOARDING_SLIDES.map((slide, index) => (
              <React.Fragment key={slide.id}>
                <JourneyDot
                  index={index}
                  width={width}
                  scrollX={scrollX}
                  accentColor={colors.onPhotoAccent}
                />
                {index < ONBOARDING_SLIDES.length - 1 ? (
                  <JourneyBridge
                    index={index}
                    width={width}
                    scrollX={scrollX}
                    accentColor={colors.onPhotoAccent}
                  />
                ) : null}
              </React.Fragment>
            ))}
          </View>
          <AppText variant="caption" color="onPhotoMuted">
            0{currentIndex + 1} / 0{ONBOARDING_SLIDES.length}
          </AppText>
        </View>

        <Animated.View
          key={isLastSlide ? 'cta_started' : 'cta_continue'}
          entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
          style={{ marginTop: height < 700 ? spacing.md : spacing.lg }}
        >
          <Button
            label={isLastSlide ? 'Get Started' : 'Continue'}
            size="lg"
            shimmer={isLastSlide}
            onPress={handleContinue}
            variant="primary"
            rightIcon={
              <ArrowRight
                size={icons.sizes.md}
                color={colors.onPrimary}
                strokeWidth={icons.strokeWidth}
              />
            }
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skipButton: {
    minHeight: 44,
    minWidth: 68,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  journeyPagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 6,
    borderRadius: 9999,
    marginHorizontal: 6,
  },
  journeyConnector: {
    width: 18,
    height: 2,
    borderRadius: 9999,
    overflow: 'hidden',
    backgroundColor: 'rgba(250, 247, 242, 0.25)',
    marginHorizontal: 6,
  },
  journeyConnectorFill: {
    flex: 1,
    transformOrigin: 'left center',
  },
});
