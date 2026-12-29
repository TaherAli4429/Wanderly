import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { Compass, Heart, Home, Map, User } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useWishlistStore } from '@/store/useWishlistStore';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

interface TabItemProps {
  routeKey: string;
  routeName: string;
  label: string;
  focused: boolean;
  badgeCount?: number;
  onPress: () => void;
  onLongPress: () => void;
}

function TabItem({
  routeName,
  label,
  focused,
  badgeCount = 0,
  onPress,
  onLongPress,
}: TabItemProps) {
  const { colors, icons, motion, radius } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);
  const badgeScale = useSharedValue(1);
  const focusProgress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      focusProgress.set(focused ? 1 : 0);
      return;
    }
    focusProgress.set(withSpring(focused ? 1 : 0, motion.spring.snappy));
  }, [focusProgress, focused, motion.spring.snappy, reducedMotion]);

  useEffect(() => {
    if (badgeCount > 0 && !reducedMotion) {
      badgeScale.set(
        withSequence(
          withTiming(1.25, { duration: motion.duration.micro }),
          withSpring(1, motion.spring.bouncyLight)
        )
      );
    }
  }, [badgeCount, badgeScale, motion.duration.micro, motion.spring.bouncyLight, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const outlineLayerStyle = useAnimatedStyle(() => ({
    opacity: 1 - focusProgress.value * 0.85,
    transform: [{ scale: 1 - focusProgress.value * 0.08 }],
  }));

  const filledLayerStyle = useAnimatedStyle(() => ({
    opacity: focusProgress.value,
    transform: [
      { translateY: -focusProgress.value * 1.5 },
      { scale: 0.86 + focusProgress.value * 0.22 },
    ],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: focusProgress.value,
    transform: [{ scale: 0.65 + focusProgress.value * 0.35 }],
  }));

  const activeColor = routeName === 'saved' ? colors.accent : colors.primary;
  const activeSoft = routeName === 'saved' ? colors.accentSoft : colors.primarySoft;

  const renderIcon = (isFilledLayer: boolean) => {
    const props = {
      size: icons.sizes.md,
      color: isFilledLayer ? activeColor : colors.textMuted,
      fill: isFilledLayer ? activeColor : 'transparent',
      strokeWidth: icons.strokeWidth,
    };
    switch (routeName) {
      case 'explore':
        return (
          <Compass
            size={icons.sizes.md}
            color={isFilledLayer ? activeColor : colors.textMuted}
            fill={isFilledLayer ? activeSoft : 'transparent'}
            strokeWidth={icons.strokeWidth}
          />
        );
      case 'saved':
        return <Heart {...props} />;
      case 'trips':
        return (
          <Map
            size={icons.sizes.md}
            color={isFilledLayer ? activeColor : colors.textMuted}
            fill={isFilledLayer ? activeSoft : 'transparent'}
            strokeWidth={icons.strokeWidth}
          />
        );
      case 'profile':
        return (
          <User
            size={icons.sizes.md}
            color={isFilledLayer ? activeColor : colors.textMuted}
            fill={isFilledLayer ? activeSoft : 'transparent'}
            strokeWidth={icons.strokeWidth}
          />
        );
      case 'index':
      default:
        return (
          <Home
            size={icons.sizes.md}
            color={isFilledLayer ? activeColor : colors.textMuted}
            fill={isFilledLayer ? activeSoft : 'transparent'}
            strokeWidth={icons.strokeWidth}
          />
        );
    }
  };

  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== 'web') {
          void Haptics.selectionAsync();
        }
        if (!reducedMotion) {
          scale.set(
            withSequence(
              withSpring(0.9, motion.spring.snappy),
              withSpring(1, motion.spring.bouncyLight)
            )
          );
        }
        onPress();
      }}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badgeCount > 0 ? `${label}, ${badgeCount} saved` : label}
      style={styles.tabPressable}
    >
      <Animated.View style={[styles.tabInner, animatedStyle]}>
        <View style={styles.iconWrap}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.iconHalo,
              haloStyle,
              {
                backgroundColor: activeSoft,
                borderRadius: radius.full,
              },
            ]}
          />
          <Animated.View style={outlineLayerStyle}>{renderIcon(false)}</Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.centerIcon, filledLayerStyle]}>
            {renderIcon(true)}
          </Animated.View>
          {badgeCount > 0 ? (
            <Animated.View
              style={[
                styles.badge,
                badgeAnimatedStyle,
                {
                  backgroundColor: colors.accent,
                  borderColor: colors.surface,
                  borderRadius: radius.full,
                },
              ]}
            >
              <AppText variant="caption" weight="semibold" style={{ color: colors.textInverse }}>
                {badgeCount > 9 ? '9+' : String(badgeCount)}
              </AppText>
            </Animated.View>
          ) : null}
        </View>

        <AppText
          variant="caption"
          weight={focused ? 'semibold' : 'medium'}
          numberOfLines={1}
          style={{
            color: focused ? colors.primary : colors.textMuted,
            opacity: focused ? 1 : 0.85,
            marginTop: 4,
          }}
        >
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

export function EditorialTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets: tabInsets,
}: BottomTabBarProps) {
  const { colors, shadows, sizing, spacing, radius, motion } = useAppTheme();
  const safeInsets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotionPreference();
  const savedCount = useWishlistStore((s) => s.savedIds.length);

  const tabCount = Math.max(1, state.routes.length);
  const horizontalInset = spacing.xs;
  const tabSlotWidth = (width - horizontalInset * 2) / tabCount;
  const indicatorWidth = Math.min(44, Math.max(24, tabSlotWidth * 0.48));
  const indicatorOffset = (tabSlotWidth - indicatorWidth) / 2;

  const indicatorX = useSharedValue(horizontalInset + state.index * tabSlotWidth + indicatorOffset);

  useEffect(() => {
    const target = horizontalInset + state.index * tabSlotWidth + indicatorOffset;
    if (reducedMotion) {
      indicatorX.set(target);
      return;
    }
    indicatorX.set(withSpring(target, motion.spring.snappy));
  }, [horizontalInset, indicatorOffset, indicatorX, motion.spring.snappy, reducedMotion, state.index, tabSlotWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const labelMap: Record<string, string> = {
    index: 'Home',
    explore: 'Explore',
    saved: 'Saved',
    trips: 'Trips',
    profile: 'Profile',
  };

  const bottomInset = Math.max(tabInsets?.bottom ?? safeInsets.bottom, spacing.xs);

  return (
    <View
      style={[
        styles.bar,
        shadows.lg,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: bottomInset,
          minHeight: sizing.tabBarHeight + bottomInset,
          paddingHorizontal: horizontalInset,
        },
      ]}
    >
      {/* Sliding Meridian Journey Pill Indicator */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.slidingPill,
          indicatorStyle,
          {
            width: indicatorWidth,
            backgroundColor: colors.accent,
            borderRadius: radius.full,
          },
        ]}
      />

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? labelMap[route.name] ?? route.name;

        return (
          <TabItem
            key={route.key}
            routeKey={route.key}
            routeName={route.name}
            label={label}
            focused={focused}
            badgeCount={route.name === 'saved' ? savedCount : 0}
            onPress={() => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            }}
            onLongPress={() => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    position: 'relative',
  },
  slidingPill: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 3,
  },
  tabPressable: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  iconWrap: {
    position: 'relative',
    width: 34,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconHalo: {
    position: 'absolute',
    width: 34,
    height: 28,
  },
  centerIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
});
