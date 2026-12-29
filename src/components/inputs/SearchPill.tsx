import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface SearchPillProps {
  value: string;
  onChangeText?: (text: string) => void;
  onSubmitEditing?: () => void;
  onPressPill?: () => void;
  onPressFilter?: () => void;
  onFocusChange?: (focused: boolean) => void;
  expanded?: boolean;
  hasActiveFilters?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  autoFocus?: boolean;
}

export function SearchPill({
  value,
  onChangeText,
  onSubmitEditing,
  onPressPill,
  onPressFilter,
  onFocusChange,
  expanded = false,
  hasActiveFilters = false,
  placeholder = 'Search destinations, countries, vibes...',
  readOnly = false,
  autoFocus = false,
}: SearchPillProps) {
  const { colors, radius, shadows, spacing, typography, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const [focused, setFocused] = useState(false);

  const isHighlighted = focused || expanded;
  const focusProgress = useSharedValue(isHighlighted ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      focusProgress.set(isHighlighted ? 1 : 0);
      return;
    }
    focusProgress.set(
      isHighlighted
        ? withSpring(1, motion.spring.snappy)
        : withTiming(0, { duration: motion.duration.fast })
    );
  }, [focusProgress, isHighlighted, motion.duration.fast, motion.spring.snappy, reducedMotion]);

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focusProgress.value,
      [0, 1],
      [colors.border, colors.borderFocus]
    ),
    borderWidth: focusProgress.value > 0.35 ? 1.5 : 1,
    transform: [{ scale: 1 + focusProgress.value * 0.014 }],
  }));

  const innerContent = (
    <Animated.View
      style={[
        styles.inputBox,
        shadows.sm,
        pillAnimatedStyle,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.full,
          paddingHorizontal: spacing.md,
        },
      ]}
    >
      <Search
        size={icons.sizes.md}
        color={isHighlighted ? colors.primary : colors.textMuted}
        strokeWidth={icons.strokeWidth}
      />

      {readOnly ? (
        <View style={[styles.readOnlyTextWrap, { marginLeft: spacing.sm }]}>
          <AppText
            variant="bodySmall"
            color={value ? 'primary' : 'muted'}
            numberOfLines={1}
          >
            {value || placeholder}
          </AppText>
        </View>
      ) : (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => {
            setFocused(true);
            onFocusChange?.(true);
          }}
          onBlur={() => {
            setFocused(false);
            onFocusChange?.(false);
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          autoFocus={autoFocus}
          selectionColor={colors.primary}
          accessibilityLabel={placeholder}
          style={[
            typography.bodySm,
            styles.textInput,
            {
              color: colors.textPrimary,
              marginLeft: spacing.sm,
            },
          ]}
        />
      )}

      {!readOnly && value.length > 0 && onChangeText ? (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clearButton}
        >
          <X
            size={icons.sizes.sm}
            color={colors.textMuted}
            strokeWidth={icons.strokeWidth}
          />
        </Pressable>
      ) : null}
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      {readOnly && onPressPill ? (
        <Pressable
          onPress={onPressPill}
          accessibilityRole="button"
          accessibilityLabel="Open destination search"
          style={styles.flex}
        >
          {innerContent}
        </Pressable>
      ) : (
        <View style={styles.flex}>{innerContent}</View>
      )}

      {onPressFilter ? (
        <Pressable
          onPress={onPressFilter}
          accessibilityRole="button"
          accessibilityLabel="Open destination filters"
          style={[
            styles.filterButton,
            shadows.sm,
            {
              marginLeft: spacing.sm,
              borderRadius: radius.full,
              backgroundColor: hasActiveFilters ? colors.primary : colors.navyAnchor,
            },
          ]}
        >
          <SlidersHorizontal
            size={icons.sizes.md}
            color={hasActiveFilters ? colors.onPrimary : colors.onPhoto}
            strokeWidth={icons.strokeWidth}
          />
          {hasActiveFilters ? (
            <View
              style={[
                styles.filterDot,
                {
                  backgroundColor: colors.accent,
                  borderColor: colors.surface,
                },
              ]}
            />
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
  inputBox: {
    height: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  readOnlyTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    height: 46,
    paddingVertical: 0,
  },
  clearButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
});
