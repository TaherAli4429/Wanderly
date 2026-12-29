import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { MeridianMark } from '@/components/brand/MeridianMark';
import { AppText } from '@/components/common/AppText';
import { APP_CONFIG } from '@/constants/app';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface AnimatedLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light' | 'photo';
  showWordmark?: boolean;
  showTagline?: boolean;
  animated?: boolean;
  replayKey?: number;
  style?: StyleProp<ViewStyle>;
}

const WORDMARK_LETTERS = APP_CONFIG.name.split('');

function WordmarkLetter({
  char,
  index,
  color,
  variant,
  animated,
  replayKey,
}: {
  char: string;
  index: number;
  color: string;
  variant: 'display' | 'h1' | 'h2';
  animated: boolean;
  replayKey: number;
}) {
  const { motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const progress = useSharedValue(animated && !reducedMotion ? 0 : 1);

  useEffect(() => {
    if (!animated || reducedMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withDelay(
        180 + index * 45,
        withSpring(1, motion.spring.gentle)
      )
    );
  }, [animated, index, motion.spring.gentle, progress, reducedMotion, replayKey]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 10 }],
  }));

  return (
    <Animated.View style={animStyle}>
      <AppText variant={variant} style={{ color }}>
        {char}
      </AppText>
    </Animated.View>
  );
}

export function AnimatedLogo({
  size = 'md',
  tone = 'auto',
  showWordmark = true,
  showTagline = false,
  animated = true,
  replayKey = 0,
  style,
}: AnimatedLogoProps) {
  const { colors, motion, spacing } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const taglineOpacity = useSharedValue(animated && !reducedMotion ? 0 : 1);

  useEffect(() => {
    if (!animated || reducedMotion) {
      taglineOpacity.set(1);
      return;
    }
    taglineOpacity.set(0);
    taglineOpacity.set(
      withDelay(
        520,
        withTiming(1, {
          duration: motion.duration.slow,
          easing: motion.easing.standard,
        })
      )
    );
  }, [animated, motion.duration.slow, motion.easing.standard, reducedMotion, replayKey, taglineOpacity]);

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  const markSize = size === 'sm' ? 40 : size === 'lg' ? 84 : 58;
  const wordmarkVariant = size === 'sm' ? 'h2' : size === 'lg' ? 'display' : 'h1';

  const inkColor =
    tone === 'photo'
      ? colors.onPhoto
      : tone === 'light'
        ? colors.navyAnchor
        : colors.textPrimary;

  const markColor =
    tone === 'photo'
      ? colors.onPhoto
      : tone === 'light'
        ? colors.primary
        : colors.primary;

  const accentColor = tone === 'photo' ? colors.onPhotoAccent : colors.accent;

  return (
    <View style={[styles.container, style]} accessible accessibilityLabel={APP_CONFIG.name}>
      <MeridianMark
        size={markSize}
        animated={animated}
        replayKey={replayKey}
        color={markColor}
        accentColor={accentColor}
      />

      {showWordmark ? (
        <View style={[styles.wordRow, { marginTop: size === 'sm' ? spacing.xs : spacing.sm }]}>
          {WORDMARK_LETTERS.map((char, idx) => (
            <WordmarkLetter
              key={`${char}_${idx}`}
              char={char}
              index={idx}
              color={inkColor}
              variant={wordmarkVariant}
              animated={animated}
              replayKey={replayKey}
            />
          ))}
        </View>
      ) : null}

      {showTagline ? (
        <Animated.View style={[taglineStyle, { marginTop: spacing.xxs }]}>
          <AppText
            variant="bodySm"
            style={{ color: tone === 'photo' ? colors.onPhotoMuted : colors.textSecondary, textAlign: 'center' }}
          >
            {APP_CONFIG.tagline}
          </AppText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
