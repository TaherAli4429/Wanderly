import { Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Destination } from '@/types';
import { formatCurrency, formatRating } from '@/utils/format';

interface RecommendedRowCardProps {
  destination: Destination;
  saved: boolean;
  onPress: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function RecommendedRowCardComponent({
  destination,
  saved,
  onPress,
  onToggleSave,
}: RecommendedRowCardProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  return (
    <BaseCard
      onPress={() => onPress(destination.id)}
      radiusKey="md"
      elevation="sm"
      style={{ padding: spacing.xs }}
      accessibilityLabel={`Recommended: ${destination.name}, ${destination.country}`}
    >
      <View style={styles.row}>
        <AppImage
          uri={destination.imageUrl}
          blurhash={destination.blurhash}
          fallbackLabel={destination.name}
          sizePreset="thumb"
          style={[styles.thumb, { borderRadius: radius.sm }]}
        />

        <View style={[styles.body, { marginLeft: spacing.sm }]}>
          <View style={styles.topMeta}>
            <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
              {destination.name}
            </AppText>
            <HeartButton
              saved={saved}
              onToggle={() => onToggleSave(destination.id)}
              destinationName={destination.name}
              size="sm"
              translucent={false}
            />
          </View>

          <AppText variant="caption" color="secondary" numberOfLines={1}>
            {destination.country} • {destination.durationLabel}
          </AppText>

          <View style={[styles.bottomRow, { marginTop: spacing.xs }]}>
            <View style={styles.ratingRow}>
              <Star
                size={13}
                color={colors.star}
                fill={colors.star}
                strokeWidth={icons.strokeWidth}
              />
              <AppText variant="caption" style={{ marginLeft: 4 }}>
                {formatRating(destination.rating)} ({destination.reviewsCount})
              </AppText>
            </View>

            <AppText variant="label" color="brand">
              {formatCurrency(destination.pricePerPerson)}
            </AppText>
          </View>
        </View>
      </View>
    </BaseCard>
  );
}

export const RecommendedRowCard = React.memo(RecommendedRowCardComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumb: {
    width: 88,
    height: 92,
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
