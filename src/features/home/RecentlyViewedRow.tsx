import { Star } from 'lucide-react-native';
import React, { useCallback } from 'react';
import { FlatList, ListRenderItemInfo, Platform, StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Destination } from '@/types';
import { formatRating } from '@/utils/format';

interface RecentlyViewedRowProps {
  items: Destination[];
  horizontalPadding: number;
  onSelect: (id: string) => void;
}

const CARD_WIDTH = 176;
const CARD_GAP = 12;
const ITEM_STEP = CARD_WIDTH + CARD_GAP;

function RecentlyViewedRowComponent({
  items,
  horizontalPadding,
  onSelect,
}: RecentlyViewedRowProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<Destination>) => (
      <BaseCard
        onPress={() => onSelect(item.id)}
        radiusKey="md"
        elevation="sm"
        style={[styles.pillCard, { padding: spacing.xs }]}
        accessibilityLabel={`Recently viewed ${item.name}`}
      >
        <AppImage
          uri={item.imageUrl}
          blurhash={item.blurhash}
          fallbackLabel={item.name}
          sizePreset="thumb"
          style={[styles.thumb, { borderRadius: radius.sm }]}
        />
        <View style={{ marginLeft: spacing.xs, flex: 1 }}>
          <AppText variant="label" numberOfLines={1}>
            {item.name}
          </AppText>
          <AppText variant="caption" color="muted" numberOfLines={1}>
            {item.country}
          </AppText>
          <View style={[styles.starRow, { marginTop: 2 }]}>
            <Star
              size={11}
              color={colors.star}
              fill={colors.star}
              strokeWidth={icons.strokeWidth}
            />
            <AppText variant="caption" style={{ marginLeft: 3 }}>
              {formatRating(item.rating)}
            </AppText>
          </View>
        </View>
      </BaseCard>
    ),
    [colors.star, icons.strokeWidth, onSelect, radius.sm, spacing.xs]
  );

  const keyExtractor = useCallback((item: Destination) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<Destination> | null | undefined, index: number) => ({
      length: ITEM_STEP,
      offset: ITEM_STEP * index,
      index,
    }),
    []
  );

  const Separator = useCallback(() => <View style={{ width: CARD_GAP }} />, []);

  if (items.length === 0) return null;

  return (
    <FlatList
      data={items}
      horizontal
      showsHorizontalScrollIndicator={false}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemLayout={getItemLayout}
      ItemSeparatorComponent={Separator}
      initialNumToRender={3}
      maxToRenderPerBatch={3}
      windowSize={3}
      removeClippedSubviews={Platform.OS === 'android'}
      contentContainerStyle={{ paddingHorizontal: horizontalPadding }}
    />
  );
}

export const RecentlyViewedRow = React.memo(RecentlyViewedRowComponent);

const styles = StyleSheet.create({
  pillCard: {
    width: CARD_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumb: {
    width: 52,
    height: 52,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
