import { ArrowUpRight, Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Destination } from '@/types';
import { formatCurrency, formatRating } from '@/utils/format';

interface FeaturedSpotlightCardProps {
  destination: Destination;
  saved: boolean;
  onPress: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function FeaturedSpotlightCardComponent({
  destination,
  saved,
  onPress,
  onToggleSave,
}: FeaturedSpotlightCardProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  return (
    <BaseCard
      onPress={() => onPress(destination.id)}
      radiusKey="md"
      elevation="md"
      muted
      accessibilityLabel={`Featured: ${destination.name}, ${destination.country}`}
    >
      <View style={styles.mediaBox}>
        <AppImage
          uri={destination.imageUrl}
          blurhash={destination.blurhash}
          fallbackLabel={destination.name}
          sizePreset="card"
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.topOverlay, { padding: spacing.md }]}>
          <View
            style={[
              styles.ratingBox,
              {
                backgroundColor: 'rgba(11, 27, 43, 0.68)',
                borderRadius: radius.full,
                paddingHorizontal: spacing.sm,
                paddingVertical: 5,
              },
            ]}
          >
            <Star
              size={13}
              color={colors.star}
              fill={colors.star}
              strokeWidth={icons.strokeWidth}
            />
            <AppText variant="caption" color="onPhoto" style={{ marginLeft: 4 }}>
              {formatRating(destination.rating)}
            </AppText>
          </View>
          <HeartButton
            saved={saved}
            onToggle={() => onToggleSave(destination.id)}
            destinationName={destination.name}
            size="sm"
          />
        </View>
      </View>

      <View style={{ padding: spacing.md }}>
        <AppText variant="h2" numberOfLines={1}>
          {destination.name}, {destination.country}
        </AppText>
        <AppText
          variant="bodySmall"
          color="secondary"
          numberOfLines={1}
          style={{ marginTop: 2 }}
        >
          {destination.tagline}
        </AppText>

        <View
          style={[
            styles.bottomStrip,
            {
              marginTop: spacing.sm,
              paddingTop: spacing.sm,
              borderTopColor: colors.border,
            },
          ]}
        >
          <AppText variant="price" color="brand">
            {formatCurrency(destination.pricePerPerson)}
            <AppText variant="caption" color="muted">
              {' '}/ person
            </AppText>
          </AppText>

          <View
            style={[
              styles.readCta,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.full,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <AppText variant="label" color="primary">
              View Guide
            </AppText>
            <ArrowUpRight
              size={icons.sizes.sm}
              color={colors.primary}
              strokeWidth={icons.strokeWidth}
              style={{ marginLeft: 4 }}
            />
          </View>
        </View>
      </View>
    </BaseCard>
  );
}

export const FeaturedSpotlightCard = React.memo(FeaturedSpotlightCardComponent);

const styles = StyleSheet.create({
  mediaBox: {
    height: 176,
    width: '100%',
    position: 'relative',
  },
  topOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomStrip: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  readCta: {
    minHeight: 36,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
