import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { JourneyLoader } from '@/components/brand/JourneyLoader';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';

interface BrandLoaderProps {
  size?: number;
  color?: string;
  caption?: string;
  style?: StyleProp<ViewStyle>;
}

export function BrandLoader({
  size = 28,
  color,
  caption,
  style,
}: BrandLoaderProps) {
  const { spacing } = useAppTheme();

  return (
    <View style={[styles.container, style]}>
      <JourneyLoader size={size} color={color} label={caption ?? 'Loading'} />
      {caption ? (
        <AppText variant="bodySm" color="secondary" style={{ marginTop: spacing.xs }}>
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
