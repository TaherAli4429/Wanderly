import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import {
  Banknote,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  User,
} from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

type BottomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0] & {
  onLogoutPress: () => void;
};

const LABEL_MAP: Record<string, string> = {
  index: 'Dashboard',
  bookings: 'Bookings',
  payments: 'Payments',
  profile: 'Profile',
};

function renderTabIcon(routeName: string, color: string, size: number, strokeWidth: number) {
  switch (routeName) {
    case 'bookings':
      return <ClipboardList size={size} color={color} strokeWidth={strokeWidth} />;
    case 'payments':
      return <Banknote size={size} color={color} strokeWidth={strokeWidth} />;
    case 'profile':
      return <User size={size} color={color} strokeWidth={strokeWidth} />;
    case 'index':
    default:
      return <LayoutDashboard size={size} color={color} strokeWidth={strokeWidth} />;
  }
}

export function AdminTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets: tabInsets,
  onLogoutPress,
}: BottomTabBarProps) {
  const { colors, icons, motion, radius, shadows, sizing, spacing } = useAppTheme();
  const safeInsets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotionPreference();

  // 4 screen tabs + 1 dedicated Logout action item = 5 equal slots
  const totalSlots = state.routes.length + 1;
  const horizontalInset = spacing.xs;
  const slotWidth = (width - horizontalInset * 2) / totalSlots;
  const indicatorWidth = Math.min(44, Math.max(24, slotWidth * 0.48));
  const indicatorOffset = (slotWidth - indicatorWidth) / 2;

  const indicatorX = useSharedValue(
    horizontalInset + state.index * slotWidth + indicatorOffset
  );

  useEffect(() => {
    const target = horizontalInset + state.index * slotWidth + indicatorOffset;
    indicatorX.set(
      reducedMotion ? target : withSpring(target, motion.spring.snappy)
    );
  }, [
    horizontalInset,
    indicatorOffset,
    indicatorX,
    motion.spring.snappy,
    reducedMotion,
    slotWidth,
    state.index,
  ]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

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
      <Animated.View
        pointerEvents="none"
        style={[
          styles.slidingPill,
          indicatorStyle,
          {
            width: indicatorWidth,
            backgroundColor: colors.primary,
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
            : options.title ?? LABEL_MAP[route.name] ?? route.name;

        return (
          <Pressable
            key={route.key}
            onPress={() => {
              if (Platform.OS !== 'web') {
                void Haptics.selectionAsync();
              }
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            style={styles.tabPressable}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: focused ? colors.primarySoft : 'transparent',
                  borderRadius: radius.full,
                },
              ]}
            >
              {renderTabIcon(
                route.name,
                focused ? colors.primary : colors.textMuted,
                icons.sizes.md,
                icons.strokeWidth
              )}
            </View>
            <AppText
              variant="caption"
              weight={focused ? 'semibold' : 'medium'}
              numberOfLines={1}
              style={{
                color: focused ? colors.primary : colors.textMuted,
                marginTop: 3,
              }}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}

      <Pressable
        onPress={() => {
          if (Platform.OS !== 'web') {
            void Haptics.selectionAsync();
          }
          onLogoutPress();
        }}
        accessibilityRole="button"
        accessibilityLabel="Logout"
        style={styles.tabPressable}
      >
        <View style={styles.iconWrap}>
          <LogOut
            size={icons.sizes.md}
            color={colors.error}
            strokeWidth={icons.strokeWidth}
          />
        </View>
        <AppText
          variant="caption"
          weight="medium"
          numberOfLines={1}
          style={{ color: colors.error, marginTop: 3 }}
        >
          Logout
        </AppText>
      </Pressable>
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
  iconWrap: {
    width: 36,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
