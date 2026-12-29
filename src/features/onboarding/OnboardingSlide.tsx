import { LinearGradient } from 'expo-linear-gradient';
import { MapPin } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { OnboardingSlideData } from '@/types';

interface OnboardingSlideProps {
  slide: OnboardingSlideData;
  index: number;
  isActive: boolean;
  width: number;
  height: number;
  scrollX: SharedValue<number>;
}

function WordRevealToken({
  word,
  wordIndex,
  isActive,
  compact,
}: {
  word: string;
  wordIndex: number;
  isActive: boolean;
  compact: boolean;
}) {
  const { motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const reveal = useSharedValue(reducedMotion || isActive ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      reveal.set(1);
      return;
    }
    if (isActive) {
      reveal.set(0);
      reveal.set(
        withDelay(
          wordIndex * 65,
          withSpring(1, motion.spring.gentle)
        )
      );
    } else {
      reveal.set(0.35);
    }
  }, [isActive, motion.spring.gentle, reducedMotion, reveal, wordIndex]);

  const wordStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ translateY: (1 - reveal.value) * 14 }],
  }));

  return (
    <Animated.View style={[wordStyle, { marginRight: compact ? 8 : 10 }]}>
      <AppText variant={compact ? 'h1' : 'display'} color="onPhoto">
        {word}
      </AppText>
    </Animated.View>
  );
}

export function OnboardingSlide({
  slide,
  index,
  isActive,
  width,
  height,
  scrollX,
}: OnboardingSlideProps) {
  const { colors, radius, spacing, icons } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const isCompactHeight = height < 700;
  const words = slide.title.split(' ');

  const imageParallaxStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const translateX = interpolate(
      scrollX.value,
      inputRange,
      [-width * 0.18, 0, width * 0.18],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      scrollX.value,
      inputRange,
      [1.1, 1.0, 1.1],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.65, 1, 0.65],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ translateX }, { scale }],
    };
  });

  const copyStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.2, 1, 0.2],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      scrollX.value,
      inputRange,
      [24, 0, 24],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ translateY }],
    };
  });

  return (
    <View style={[styles.page, { width, height }]}>
      <Animated.View style={[styles.imageLayer, imageParallaxStyle]}>
        <AppImage
          uri={slide.imageUrl}
          fallbackLabel={slide.locationCaption}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <LinearGradient
        colors={['rgba(7, 19, 30, 0.35)', 'rgba(7, 19, 30, 0.1)', 'rgba(7, 19, 30, 0.85)']}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

        <Animated.View
          style={[
            styles.copyContainer,
            copyStyle,
            {
              paddingHorizontal: spacing.xl,
              paddingBottom: isCompactHeight ? 142 : 172,
            },
          ]}
        >
        <View
          style={[
            styles.locationPill,
            {
              backgroundColor: 'rgba(250, 247, 242, 0.16)',
              borderColor: 'rgba(250, 247, 242, 0.32)',
              borderRadius: radius.full,
              paddingHorizontal: spacing.sm,
              paddingVertical: 6,
            },
          ]}
        >
          <MapPin
            size={icons.sizes.sm}
            color={colors.onPhoto}
            strokeWidth={icons.strokeWidth}
          />
          <AppText
            variant="caption"
            color="onPhoto"
            style={{ marginLeft: 6 }}
          >
            {slide.locationCaption}
          </AppText>
        </View>

        <AppText
          variant="label"
          color="onPhotoAccent"
          style={{ marginTop: spacing.md }}
        >
          {slide.eyebrow}
        </AppText>

        <View style={[styles.headlineWords, { marginTop: spacing.xs }]}>
          {words.map((word, wordIndex) => (
            <WordRevealToken
              key={`${slide.id}_${wordIndex}`}
              word={word}
              wordIndex={wordIndex}
              isActive={isActive}
              compact={isCompactHeight}
            />
          ))}
        </View>

        <AppText
          variant={isCompactHeight ? 'body' : 'bodyLg'}
          color="onPhotoMuted"
          style={{ marginTop: spacing.sm }}
        >
          {slide.subtitle}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  imageLayer: {
    ...StyleSheet.absoluteFill,
  },
  copyContainer: {
    zIndex: 2,
    alignItems: 'flex-start',
  },
  headlineWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
});
