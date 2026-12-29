import { MapPin, Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Destination } from '@/types';
import { formatCurrency, formatRating } from '@/utils/format';

interface PopularCardProps {
  destination: Destination;
  saved: boolean;
  width?: number;
  onPress: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function PopularCardComponent({
  destination,
  saved,
  width = 196,
  onPress,
  onToggleSave,
}: PopularCardProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  return (
    <BaseCard
      onPress={() => onPress(destination.id)}
      radiusKey="md"
      elevation="sm"
      style={{ width }}
      accessibilityLabel={`${destination.name}, ${destination.country}`}
    >
      <View style={styles.photoBox}>
        <AppImage
          uri={destination.imageUrl}
          blurhash={destination.blurhash}
          fallbackLabel={destination.name}
          sizePreset="card"
          style={[
            StyleSheet.absoluteFill,
            { margin: spacing.xs, borderRadius: radius.sm },
          ]}
        />
        <View style={[styles.heartPos, { top: spacing.sm, right: spacing.sm }]}>
          <HeartButton
            saved={saved}
            onToggle={() => onToggleSave(destination.id)}
            destinationName={destination.name}
            size="sm"
          />
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.sm, paddingBottom: spacing.sm, paddingTop: 2 }}>
        <AppText variant="h3" numberOfLines={1}>
          {destination.name}
        </AppText>

        <View style={[styles.locationRow, { marginTop: 2 }]}>
          <MapPin size={12} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          <AppText
            variant="caption"
            color="secondary"
            numberOfLines={1}
            style={{ marginLeft: 4, flex: 1 }}
          >
            {destination.country}
          </AppText>
        </View>

        <View style={[styles.metaRow, { marginTop: spacing.xs }]}>
          <AppText variant="label" color="brand">
            {formatCurrency(destination.pricePerPerson)}
          </AppText>

          <View style={styles.ratingInline}>
            <Star
              size={12}
              color={colors.star}
              fill={colors.star}
              strokeWidth={icons.strokeWidth}
            />
            <AppText variant="caption" style={{ marginLeft: 3 }}>
              {formatRating(destination.rating)}
            </AppText>
          </View>
        </View>
      </View>
    </BaseCard>
  );
}

export const PopularCard = React.memo(PopularCardComponent);

const styles = StyleSheet.create({
  photoBox: {
    height: 132,
    width: '100%',
    position: 'relative',
  },
  heartPos: {
    position: 'absolute',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
