import { Check, X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface PasswordStrengthMeterProps {
  password: string;
}

function getStrength(password: string): { score: number; label: string } {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (password.length < 8) return { score: 1, label: 'Too short (8+ chars)' };
  if (score <= 1) return { score: 1, label: 'Weak' };
  if (score === 2) return { score: 2, label: 'Fair' };
  if (score === 3) return { score: 3, label: 'Good' };
  return { score: 4, label: 'Strong' };
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const { colors, radius, spacing, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const { score, label } = getStrength(password);
  const progress = useSharedValue(score / 4);

  useEffect(() => {
    const target = score / 4;
    if (reducedMotion) {
      progress.set(target);
      return;
    }
    progress.set(
      withTiming(target, {
        duration: motion.duration.normal,
        easing: motion.easing.standard,
      })
    );
  }, [motion.duration.normal, motion.easing.standard, progress, reducedMotion, score]);

  const barColor =
    score <= 1
      ? colors.error
      : score === 2
        ? colors.warning
        : score === 3
          ? colors.primary
          : colors.success;

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(0.02, progress.value) }],
    backgroundColor: barColor,
  }));

  if (!password) return null;

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
      style={[styles.container, { marginTop: spacing.xs }]}
    >
      <View
        style={[
          styles.track,
          { backgroundColor: colors.surfaceMuted, borderRadius: radius.full },
        ]}
      >
        <Animated.View style={[styles.fill, fillStyle, { borderRadius: radius.full }]} />
      </View>
      <AppText
        variant="caption"
        style={{
          color: barColor,
          marginLeft: spacing.sm,
          minWidth: 74,
          textAlign: 'right',
        }}
      >
        {label}
      </AppText>
    </Animated.View>
  );
}

interface PasswordMatchIndicatorProps {
  password: string;
  confirmPassword: string;
}

export function PasswordMatchIndicator({
  password,
  confirmPassword,
}: PasswordMatchIndicatorProps) {
  const { colors, spacing, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const hasConfirm = confirmPassword.length > 0;
  const matches = hasConfirm && password === confirmPassword;
  const scale = useSharedValue(hasConfirm ? 1 : 0);

  useEffect(() => {
    if (!hasConfirm) {
      scale.set(0);
      return;
    }
    if (reducedMotion) {
      scale.set(1);
      return;
    }
    scale.set(withSpring(1, motion.spring.snappy));
  }, [hasConfirm, matches, motion.spring.snappy, reducedMotion, scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!hasConfirm) return null;

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
      style={[styles.matchRow, { marginTop: spacing.xxs }]}
    >
      <Animated.View style={iconStyle}>
        {matches ? (
          <Check size={14} color={colors.success} strokeWidth={icons.strokeWidth} />
        ) : (
          <X size={14} color={colors.error} strokeWidth={icons.strokeWidth} />
        )}
      </Animated.View>
      <AppText
        variant="caption"
        color={matches ? 'success' : 'error'}
        style={{ marginLeft: 5 }}
      >
        {matches ? 'Passwords match' : 'Passwords do not match yet'}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    flex: 1,
    height: 5,
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: 5,
    transformOrigin: 'left center',
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4,
  },
});
