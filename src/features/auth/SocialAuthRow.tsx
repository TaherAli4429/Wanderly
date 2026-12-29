import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

export type SocialProvider = 'Google' | 'Apple' | 'Facebook';

interface SocialAuthRowProps {
  onSelectProvider: (provider: SocialProvider) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function SocialButton({
  index,
  provider,
  onPress,
  icon,
}: {
  index: number;
  provider: SocialProvider;
  onPress: () => void;
  icon: React.ReactNode;
}) {
  const { colors, radius, shadows, spacing, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);
  const rippleScale = useSharedValue(0.4);
  const rippleOpacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(index * 70)
              .duration(motion.duration.normal)
              .springify()
              .damping(motion.spring.bouncyLight.damping)
              .stiffness(motion.spring.bouncyLight.stiffness)
      }
      style={{ flex: 1 }}
    >
      <AnimatedPressable
        onPress={() => {
          if (Platform.OS !== 'web') {
            void Haptics.selectionAsync();
          }
          onPress();
        }}
        onPressIn={() => {
          if (!reducedMotion) {
            scale.set(withTiming(0.95, { duration: motion.duration.micro }));
            rippleScale.set(
              withSequence(
                withTiming(0.4, { duration: 0 }),
                withTiming(1.45, { duration: motion.duration.normal })
              )
            );
            rippleOpacity.set(
              withSequence(
                withTiming(0.28, { duration: 0 }),
                withTiming(0, { duration: motion.duration.normal })
              )
            );
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            scale.set(withSpring(1, motion.spring.snappy));
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={`Continue with ${provider}`}
        style={[
          styles.button,
          colors.mode === 'light' ? shadows.sm : shadows.none,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.sm,
            overflow: 'hidden',
          },
          animatedStyle,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            rippleStyle,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radius.md,
            },
          ]}
        />
        {icon}
        <AppText variant="caption" color="primary" style={{ marginLeft: 8 }}>
          {provider}
        </AppText>
      </AnimatedPressable>
    </Animated.View>
  );
}

export function SocialAuthRow({ onSelectProvider }: SocialAuthRowProps) {
  const { colors, spacing } = useAppTheme();

  return (
    <View>
      <View style={[styles.dividerRow, { marginBottom: spacing.md }]}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <AppText
          variant="metadata"
          color="muted"
          style={{ marginHorizontal: spacing.sm }}
        >
          OR CONTINUE WITH
        </AppText>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      <View style={[styles.row, { gap: spacing.sm }]}>
        <SocialButton
          index={0}
          provider="Google"
          onPress={() => onSelectProvider('Google')}
          icon={
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M21.8 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.48Z"
                fill="#4285F4"
              />
              <Path
                d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
                fill="#34A853"
              />
              <Path
                d="M6.3 13.75a6 6 0 0 1 0-3.5V7.61H2.89a10 10 0 0 0 0 8.78l3.41-2.64Z"
                fill="#FBBC05"
              />
              <Path
                d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.02 14.74 2 12 2a10 10 0 0 0-9.11 5.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
                fill="#EA4335"
              />
            </Svg>
          }
        />

        <SocialButton
          index={1}
          provider="Apple"
          onPress={() => onSelectProvider('Apple')}
          icon={
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M16.36 12.82c0-2.16 1.76-3.2 1.84-3.25-1-1.46-2.56-1.66-3.11-1.68-1.31-.13-2.58.78-3.25.78-.68 0-1.71-.76-2.82-.74-1.44.02-2.78.84-3.52 2.13-1.52 2.63-.39 6.51 1.07 8.63.72 1.04 1.57 2.2 2.69 2.16 1.09-.04 1.5-.7 2.81-.7 1.3 0 1.67.7 2.81.68 1.17-.02 1.91-1.05 2.62-2.09.84-1.21 1.18-2.39 1.2-2.45-.03-.01-2.34-.9-2.34-3.49Zm-2.15-6.37c.59-.72.99-1.71.88-2.71-.85.04-1.89.57-2.5 1.28-.54.63-1.02 1.65-.9 2.62.95.07 1.93-.48 2.52-1.19Z"
                fill={colors.textPrimary}
              />
            </Svg>
          }
        />

        <SocialButton
          index={2}
          provider="Facebook"
          onPress={() => onSelectProvider('Facebook')}
          icon={
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z"
                fill="#1877F2"
              />
            </Svg>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
