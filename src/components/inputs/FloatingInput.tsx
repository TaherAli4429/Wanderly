import * as Haptics from 'expo-haptics';
import { AlertCircle, Check } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  interpolate,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

const AnimatedLine = Animated.createAnimatedComponent(Line);

export type FloatingInputHandle = React.ComponentRef<typeof TextInput>;

interface FloatingInputProps extends Omit<TextInputProps, 'style'> {
  ref?: React.Ref<FloatingInputHandle>;
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  helperText?: string;
  isValid?: boolean;
  leftIcon?: React.ReactNode;
  isPassword?: boolean;
  onTogglePasswordVisibility?: (nextVisible: boolean) => void;
}

export function FloatingInput({
  ref,
  label,
  value,
  onChangeText,
  error,
  helperText,
  isValid = false,
  leftIcon,
  isPassword = false,
  onTogglePasswordVisibility,
  editable = true,
  placeholder,
  onFocus,
  onBlur,
  ...rest
}: FloatingInputProps) {
  const { colors, sizing, spacing, typography, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const hasContent = value.length > 0;
  const shouldFloat = isFocused || hasContent;

  const floatProgress = useSharedValue(shouldFloat ? 1 : 0);
  const focusProgress = useSharedValue(0);
  const errorProgress = useSharedValue(error ? 1 : 0);
  const shakeX = useSharedValue(0);
  const eyeScale = useSharedValue(1);
  const eyeSlashProgress = useSharedValue(isPassword ? 1 : 0);
  const validScale = useSharedValue(isValid && !error ? 1 : 0);

  useEffect(() => {
    const duration = reducedMotion ? 0 : motion.duration.fast;
    floatProgress.set(
      withTiming(shouldFloat ? 1 : 0, {
        duration,
        easing: motion.easing.standard,
      })
    );
  }, [floatProgress, motion.duration.fast, motion.easing.standard, reducedMotion, shouldFloat]);

  useEffect(() => {
    const duration = reducedMotion ? 0 : motion.duration.fast;
    focusProgress.set(withTiming(isFocused ? 1 : 0, { duration }));
  }, [focusProgress, isFocused, motion.duration.fast, reducedMotion]);

  useEffect(() => {
    const duration = reducedMotion ? 0 : motion.duration.fast;
    errorProgress.set(withTiming(error ? 1 : 0, { duration }));
    if (error && !reducedMotion) {
      shakeX.set(
        withSequence(
          withTiming(-6, { duration: 55 }),
          withTiming(6, { duration: 55 }),
          withTiming(-4, { duration: 50 }),
          withTiming(4, { duration: 50 }),
          withTiming(0, { duration: 45 })
        )
      );
    }
  }, [error, errorProgress, motion.duration.fast, reducedMotion, shakeX]);

  useEffect(() => {
    if (reducedMotion) {
      validScale.set(isValid && !error ? 1 : 0);
      return;
    }
    validScale.set(
      withSpring(isValid && !error ? 1 : 0, motion.spring.snappy)
    );
  }, [error, isValid, motion.spring.snappy, reducedMotion, validScale]);

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const borderColor =
      errorProgress.value > 0.5
        ? colors.error
        : interpolateColor(focusProgress.value, [0, 1], [colors.border, colors.borderFocus]);

    return {
      borderColor,
      borderWidth: focusProgress.value > 0.5 || errorProgress.value > 0.5 ? 1.5 : 1,
      transform: [{ translateX: shakeX.value }],
    };
  });

  const underlineStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: errorProgress.value }],
    opacity: errorProgress.value,
  }));

  const labelAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(floatProgress.value, [0, 1], [0, -13]) },
      { scale: interpolate(floatProgress.value, [0, 1], [1, 0.82]) },
    ],
  }));

  const eyeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: eyeScale.value }],
  }));

  const slashLength = 25.5;
  const eyeSlashAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: slashLength * (1 - eyeSlashProgress.value),
    strokeOpacity: eyeSlashProgress.value > 0.04 ? 1 : 0,
  }));

  const validTickStyle = useAnimatedStyle(() => ({
    opacity: validScale.value,
    transform: [{ scale: validScale.value }],
  }));

  const handleTogglePassword = () => {
    const next = !isPasswordVisible;
    setIsPasswordVisible(next);
    onTogglePasswordVisibility?.(next);
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    const targetSlash = next ? 0 : 1;
    if (reducedMotion) {
      eyeSlashProgress.set(targetSlash);
      return;
    }
    eyeSlashProgress.set(
      withTiming(targetSlash, {
        duration: motion.duration.fast,
        easing: motion.easing.standard,
      })
    );
    eyeScale.set(
      withSequence(
        withTiming(0.84, { duration: motion.duration.micro }),
        withSpring(1, motion.spring.snappy)
      )
    );
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.fieldContainer,
          containerAnimatedStyle,
          {
            minHeight: sizing.inputHeight,
            backgroundColor: editable ? colors.surface : colors.surfaceMuted,
            borderRadius: sizing.inputRadius,
            paddingHorizontal: spacing.md,
            opacity: editable ? 1 : 0.68,
          },
        ]}
      >
        {leftIcon ? (
          <View style={[styles.leftIcon, { marginRight: spacing.sm }]}>
            {leftIcon}
          </View>
        ) : null}

        <View style={styles.inputColumn}>
          <Animated.Text
            numberOfLines={1}
            pointerEvents="none"
            style={[
              styles.floatingLabel,
              typography.bodySm,
              labelAnimatedStyle,
              {
                color: error
                  ? colors.error
                  : isFocused
                    ? colors.primary
                    : colors.textMuted,
                fontFamily: shouldFloat
                  ? typography.caption.fontFamily
                  : typography.body.fontFamily,
              },
            ]}
          >
            {label}
          </Animated.Text>

          <TextInput
            ref={ref}
            value={value}
            onChangeText={onChangeText}
            editable={editable}
            secureTextEntry={isPassword && !isPasswordVisible}
            placeholder={isFocused && !hasContent ? placeholder : undefined}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            onFocus={(e) => {
              setIsFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            accessibilityLabel={label}
            style={[
              typography.body,
              styles.input,
              {
                color: colors.textPrimary,
                paddingTop: shouldFloat ? 14 : 0,
              },
            ]}
            {...rest}
          />
        </View>

        {!isPassword && isValid && !error ? (
          <Animated.View style={[styles.validBadge, validTickStyle]}>
            <Check size={icons.sizes.sm} color={colors.success} strokeWidth={icons.strokeWidth} />
          </Animated.View>
        ) : null}

        {isPassword ? (
          <Pressable
            onPress={handleTogglePassword}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isPasswordVisible ? `Hide ${label}` : `Show ${label}`}
            style={styles.eyeButton}
          >
            <Animated.View style={eyeAnimatedStyle}>
              <Svg width={icons.sizes.md} height={icons.sizes.md} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
                  stroke={isPasswordVisible ? colors.primary : colors.textSecondary}
                  strokeWidth={icons.strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Circle
                  cx="12"
                  cy="12"
                  r="3"
                  stroke={isPasswordVisible ? colors.primary : colors.textSecondary}
                  strokeWidth={icons.strokeWidth}
                />
                <AnimatedLine
                  x1="3"
                  y1="3"
                  x2="21"
                  y2="21"
                  stroke={colors.textSecondary}
                  strokeWidth={icons.strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${slashLength} ${slashLength}`}
                  animatedProps={eyeSlashAnimatedProps}
                />
              </Svg>
            </Animated.View>
          </Pressable>
        ) : null}

        {/* Animated Error Underline Wipe */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.errorUnderline,
            underlineStyle,
            { backgroundColor: colors.error },
          ]}
        />
      </Animated.View>

      {error ? (
        <Animated.View
          entering={reducedMotion ? undefined : FadeInDown.duration(motion.duration.fast)}
          style={[styles.feedbackRow, { marginTop: spacing.xxs }]}
          accessible
          accessibilityLiveRegion="polite"
        >
          <AlertCircle
            size={14}
            color={colors.error}
            strokeWidth={icons.strokeWidth}
          />
          <AppText
            variant="caption"
            color="error"
            style={[styles.feedbackText, { marginLeft: spacing.xxs }]}
          >
            {error}
          </AppText>
        </Animated.View>
      ) : helperText ? (
        <AppText
          variant="caption"
          color="muted"
          style={{ marginTop: spacing.xxs, marginLeft: spacing.xxs }}
        >
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  leftIcon: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputColumn: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 56,
    position: 'relative',
  },
  floatingLabel: {
    position: 'absolute',
    left: 0,
    transformOrigin: 'left center',
  },
  input: {
    minHeight: 54,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
  validBadge: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  errorUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4,
  },
  feedbackText: {
    flex: 1,
  },
});
