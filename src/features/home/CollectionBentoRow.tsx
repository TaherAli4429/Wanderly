import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback } from 'react';
import { FlatList, ListRenderItemInfo, Platform, StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { DestinationCategory, EditorialCollection } from '@/types';

interface CollectionBentoRowProps {
  collections: EditorialCollection[];
  horizontalPadding: number;
  onSelectCollection: (category: DestinationCategory) => void;
}

const CARD_WIDTH = 172;
const CARD_GAP = 12;
const ITEM_STEP = CARD_WIDTH + CARD_GAP;

function CollectionBentoRowComponent({
  collections,
  horizontalPadding,
  onSelectCollection,
}: CollectionBentoRowProps) {
  const { radius, spacing } = useAppTheme();

  const renderItem = useCallback(
    ({ item: col }: ListRenderItemInfo<EditorialCollection>) => (
      <BaseCard
        onPress={() => onSelectCollection(col.categoryFilter)}
        radiusKey="md"
        elevation="sm"
        style={styles.card}
        accessibilityLabel={`Collection ${col.title}`}
      >
        <AppImage
          uri={col.imageUrl}
          fallbackLabel={col.title}
          sizePreset="card"
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(11, 27, 43, 0.85)']}
          locations={[0.25, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.inner, { padding: spacing.md }]}>
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: 'rgba(250, 247, 242, 0.2)',
                borderRadius: radius.full,
                paddingHorizontal: spacing.xs,
                paddingVertical: 3,
              },
            ]}
          >
            <AppText variant="metadata" color="onPhoto">
              {col.countLabel}
            </AppText>
          </View>

          <AppText variant="h3" color="onPhoto" numberOfLines={2}>
            {col.title}
          </AppText>
        </View>
      </BaseCard>
    ),
    [onSelectCollection, radius.full, spacing.md, spacing.xs]
  );

  const keyExtractor = useCallback((item: EditorialCollection) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<EditorialCollection> | null | undefined, index: number) => ({
      length: ITEM_STEP,
      offset: ITEM_STEP * index,
      index,
    }),
    []
  );

  const Separator = useCallback(() => <View style={{ width: CARD_GAP }} />, []);

  return (
    <FlatList
      data={collections}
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

export const CollectionBentoRow = React.memo(CollectionBentoRowComponent);

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: 188,
    position: 'relative',
  },
  inner: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  countBadge: {
    alignSelf: 'flex-start',
  },
});
