import React from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, useSafeAreaInsets } from 'react-native-safe-area-context';

import { StaggerView } from '@/components/animations/StaggerView';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useResponsive } from '@/utils/responsive';

interface ScreenWrapperProps {
  children: React.ReactNode;
  edges?: Edge[];
  scrollable?: boolean;
  keyboardAware?: boolean;
  padded?: boolean;
  surface?: 'background' | 'surface' | 'navy';
  staggerChildren?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function ScreenWrapper({
  children,
  edges = ['top', 'bottom'],
  scrollable = false,
  keyboardAware = false,
  padded = true,
  surface = 'background',
  staggerChildren = false,
  refreshing = false,
  onRefresh,
  style,
  contentContainerStyle,
}: ScreenWrapperProps) {
  const { colors, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();

  const backgroundColor =
    surface === 'surface'
      ? colors.surface
      : surface === 'navy'
        ? colors.navyAnchor
        : colors.background;

  const safeStyle: ViewStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };

  const wrappedChildren = staggerChildren ? (
    React.Children.map(children, (child, index) =>
      child ? (
        <StaggerView key={index} index={index}>
          {child}
        </StaggerView>
      ) : null
    )
  ) : (
    children
  );

  const innerContent = scrollable ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={keyboardAware ? 'on-drag' : 'none'}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary, colors.accent]}
          />
        ) : undefined
      }
      contentContainerStyle={[
        padded
          ? {
              paddingHorizontal: horizontalPadding,
              paddingTop: spacing.md,
              paddingBottom: spacing.xxl,
            }
          : undefined,
        contentContainerStyle,
      ]}
    >
      {wrappedChildren}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        padded ? { paddingHorizontal: horizontalPadding } : undefined,
        contentContainerStyle,
      ]}
    >
      {wrappedChildren}
    </View>
  );

  const nonScrollBody =
    keyboardAware && !scrollable && Platform.OS !== 'web' ? (
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.flex}>{innerContent}</View>
      </TouchableWithoutFeedback>
    ) : (
      innerContent
    );

  const body = keyboardAware ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {nonScrollBody}
    </KeyboardAvoidingView>
  ) : (
    innerContent
  );

  return <View style={[styles.flex, { backgroundColor }, safeStyle, style]}>{body}</View>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
