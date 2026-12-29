import { ArrowRight } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { MeridianMark } from '@/components/brand/MeridianMark';
import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';

interface ConciergePromoBannerProps {
  onOpenPlanner: () => void;
}

function ConciergePromoBannerComponent({ onOpenPlanner }: ConciergePromoBannerProps) {
  const { colors, radius, shadows, spacing, icons } = useAppTheme();

  return (
    <View
      style={[
        styles.banner,
        shadows.md,
        {
          backgroundColor: colors.navyAnchor,
          borderRadius: radius.lg,
          padding: spacing.lg,
        },
      ]}
    >
      <View style={styles.watermark} pointerEvents="none">
        <MeridianMark
          size={104}
          color="rgba(250, 247, 242, 0.12)"
          accentColor={colors.onPhotoAccent}
        />
      </View>

      <AppText variant="h2" color="onPhoto" style={{ maxWidth: '88%' }}>
        Plan your next itinerary
      </AppText>
      <AppText
        variant="bodySmall"
        color="onPhotoMuted"
        style={{ marginTop: 4, maxWidth: '86%' }}
      >
        Dates, budgets, and daily stops in one place.
      </AppText>

      <View style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}>
        <Button
          label="Open Planner"
          fullWidth={false}
          variant="secondary"
          onPress={onOpenPlanner}
          rightIcon={
            <ArrowRight
              size={icons.sizes.sm}
              color={colors.textPrimary}
              strokeWidth={icons.strokeWidth}
            />
          }
        />
      </View>
    </View>
  );
}

export const ConciergePromoBanner = React.memo(ConciergePromoBannerComponent);

const styles = StyleSheet.create({
  banner: {
    position: 'relative',
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    right: -14,
    top: -12,
  },
});
