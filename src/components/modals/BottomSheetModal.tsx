import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  showScrollProgress?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxHeightRatio?: number;
}

export function BottomSheetModal({
  visible,
  onClose,
  title,
  subtitle,
  showScrollProgress = false,
  children,
  footer,
  maxHeightRatio = 0.86,
}: BottomSheetModalProps) {
  const { colors, radius, shadows, spacing, icons, motion, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotionPreference();

  const translateY = useSharedValue(480);
  const backdropOpacity = useSharedValue(0);
  const scrollProgress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scrollProgress.set(0);
      if (reducedMotion) {
        translateY.set(0);
        backdropOpacity.set(1);
      } else {
        translateY.set(420);
        backdropOpacity.set(0);
        backdropOpacity.set(withTiming(1, { duration: motion.duration.fast }));
        translateY.set(withSpring(0, motion.spring.snappy));
      }
    }
  }, [backdropOpacity, motion.duration.fast, motion.spring.snappy, reducedMotion, scrollProgress, translateY, visible]);

  const dismiss = () => {
    if (reducedMotion) {
      onClose();
      return;
    }
    backdropOpacity.set(withTiming(0, { duration: motion.duration.fast }));
    translateY.set(
      withTiming(520, { duration: motion.duration.fast }, () => {
        runOnJS(onClose)();
      })
    );
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationY > 0) {
        translateY.set(event.translationY);
      }
    })
    .onEnd((event) => {
      if (event.translationY > 96 || event.velocityY > 650) {
        backdropOpacity.set(withTiming(0, { duration: motion.duration.fast }));
        translateY.set(
          withTiming(520, { duration: motion.duration.fast }, () => {
            runOnJS(onClose)();
          })
        );
      } else {
        translateY.set(withSpring(0, motion.spring.snappy));
      }
    });

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const progressBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(0.08, scrollProgress.value) }],
  }));

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!showScrollProgress) return;
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const maxOffset = Math.max(1, contentSize.height - layoutMeasurement.height);
    const ratio = Math.min(1, Math.max(0, contentOffset.y / maxOffset));
    scrollProgress.set(ratio);
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
            <BlurView
              intensity={18}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
            />
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={dismiss}
              accessibilityRole="button"
              accessibilityLabel="Dismiss sheet"
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.sheet,
              shadows.xl,
              sheetAnimatedStyle,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius.lg,
                borderTopRightRadius: radius.lg,
                borderColor: colors.border,
                maxHeight: `${Math.round(maxHeightRatio * 100)}%`,
                paddingBottom: Math.max(insets.bottom, spacing.md),
              },
            ]}
          >
            <GestureDetector gesture={panGesture}>
              <View style={[styles.handleArea, { paddingHorizontal: spacing.lg }]}>
                <View
                  style={[
                    styles.handleBar,
                    { backgroundColor: colors.borderStrong, borderRadius: radius.full },
                  ]}
                />
                {title ? (
                  <View style={[styles.headerRow, { marginTop: spacing.sm }]}>
                    <View style={{ flex: 1, paddingRight: spacing.sm }}>
                      <AppText variant="h2">{title}</AppText>
                      {subtitle ? (
                        <AppText
                          variant="bodySm"
                          color="secondary"
                          style={{ marginTop: 2 }}
                        >
                          {subtitle}
                        </AppText>
                      ) : null}
                    </View>
                    <Pressable
                      onPress={dismiss}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Close dialog"
                      style={[
                        styles.closeButton,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderRadius: radius.full,
                        },
                      ]}
                    >
                      <X
                        size={icons.sizes.md}
                        color={colors.textPrimary}
                        strokeWidth={icons.strokeWidth}
                      />
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </GestureDetector>

            {showScrollProgress ? (
              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    progressBarStyle,
                    { backgroundColor: colors.primary },
                  ]}
                />
              </View>
            ) : null}

            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              contentContainerStyle={{
                paddingHorizontal: spacing.lg,
                paddingTop: spacing.sm,
                paddingBottom: spacing.md,
              }}
            >
              {children}
            </ScrollView>

            {footer ? (
              <View
                style={[
                  styles.footer,
                  {
                    borderTopColor: colors.border,
                    paddingHorizontal: spacing.lg,
                    paddingTop: spacing.sm,
                  },
                ]}
              >
                {footer}
              </View>
            ) : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    width: '100%',
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  handleArea: {
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 2,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: 2,
    width: '100%',
    transformOrigin: 'left center',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
