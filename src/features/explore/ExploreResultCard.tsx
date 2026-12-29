import { MapPin, Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Destination } from '@/types';
import { formatCurrency, formatPricePerPerson, formatRating } from '@/utils/format';

interface ExploreResultCardProps {
  destination: Destination;
  saved: boolean;
  viewMode: 'grid' | 'list';
  width?: number;
  onPress: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function ExploreResultCardComponent({
  destination,
  saved,
  viewMode,
  width,
  onPress,
  onToggleSave,
}: ExploreResultCardProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  if (viewMode === 'list') {
    return (
      <BaseCard
        onPress={() => onPress(destination.id)}
        radiusKey="md"
        elevation="sm"
        style={{ padding: spacing.xs }}
        accessibilityLabel={`${destination.name}, ${destination.country}, ${formatPricePerPerson(destination.pricePerPerson)}`}
      >
        <View style={styles.listRow}>
          <AppImage
            uri={destination.imageUrl}
            blurhash={destination.blurhash}
            fallbackLabel={destination.name}
            sizePreset="thumb"
            style={[styles.listImage, { borderRadius: radius.sm }]}
          />

          <View style={[styles.listBody, { marginLeft: spacing.sm }]}>
            <View style={styles.listTop}>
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
              {destination.country} • {destination.category}
            </AppText>

            <View style={[styles.listBottom, { marginTop: spacing.xs }]}>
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

  return (
    <View style={{ width }}>
      <BaseCard
        onPress={() => onPress(destination.id)}
        radiusKey="md"
        elevation="sm"
        accessibilityLabel={`${destination.name}, ${destination.country}, ${formatPricePerPerson(destination.pricePerPerson)}`}
      >
        <View style={styles.gridPhotoWrap}>
          <AppImage
            uri={destination.imageUrl}
            blurhash={destination.blurhash}
            fallbackLabel={destination.name}
            sizePreset="card"
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.gridOverlayTop, { padding: spacing.xs }]}>
            <View
              style={[
                styles.ratingPill,
                {
                  backgroundColor: 'rgba(15, 31, 46, 0.68)',
                  borderRadius: radius.full,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                },
              ]}
            >
              <Star
                size={12}
                color={colors.star}
                fill={colors.star}
                strokeWidth={icons.strokeWidth}
              />
              <AppText variant="caption" color="onPhoto" style={{ marginLeft: 3 }}>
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

        <View style={{ padding: spacing.sm }}>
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

          <View style={[styles.gridFooter, { marginTop: spacing.xs }]}>
            <AppText variant="label" color="brand">
              {formatCurrency(destination.pricePerPerson)}
            </AppText>
            <AppText variant="caption" color="muted">
              {destination.durationLabel}
            </AppText>
          </View>
        </View>
      </BaseCard>
    </View>
  );
}

export const ExploreResultCard = React.memo(ExploreResultCardComponent);

const styles = StyleSheet.create({
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listImage: {
    width: 92,
    height: 92,
  },
  listBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  listTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridPhotoWrap: {
    height: 136,
    width: '100%',
    position: 'relative',
  },
  gridOverlayTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
