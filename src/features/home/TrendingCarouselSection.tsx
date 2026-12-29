import { useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { TrendingHeroCard } from '@/features/home/TrendingHeroCard';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { Destination } from '@/types';

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList<Destination>);

interface TrendingCarouselSectionProps {
  items: Destination[];
  savedSet: Set<string>;
  cardWidth: number;
  horizontalPadding: number;
  onSelect: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function TrendingCarouselSectionComponent({
  items,
  savedSet,
  cardWidth,
  horizontalPadding,
  onSelect,
  onToggleSave,
}: TrendingCarouselSectionProps) {
  const { colors, radius, spacing } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const listRef = useRef<React.ComponentRef<typeof FlatList<Destination>>>(null);
  const scrollX = useSharedValue(0);
  const [activeSlide, setActiveSlide] = useState(0);

  const gap = spacing.md;
  const stepWidth = cardWidth + gap;

  // Auto-advance only while Home tab is focused; state stays isolated inside this component.
  useFocusEffect(
    useCallback(() => {
      if (reducedMotion || items.length <= 1) return;
      const timer = setInterval(() => {
        setActiveSlide((prev) => {
          const next = (prev + 1) % items.length;
          listRef.current?.scrollToOffset({
            offset: next * stepWidth,
            animated: true,
          });
          return next;
        });
      }, 6000);
      return () => clearInterval(timer);
    }, [items.length, reducedMotion, stepWidth])
  );

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(e.nativeEvent.contentOffset.x / stepWidth);
      setActiveSlide(Math.max(0, Math.min(items.length - 1, idx)));
    },
    [items.length, stepWidth]
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Destination>) => (
      <TrendingHeroCard
        destination={item}
        saved={savedSet.has(item.id)}
        index={index}
        width={cardWidth}
        stepWidth={stepWidth}
        scrollX={scrollX}
        onPress={onSelect}
        onToggleSave={onToggleSave}
      />
    ),
    [cardWidth, onSelect, onToggleSave, savedSet, scrollX, stepWidth]
  );

  const keyExtractor = useCallback((item: Destination) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<Destination> | null | undefined, index: number) => ({
      length: stepWidth,
      offset: stepWidth * index,
      index,
    }),
    [stepWidth]
  );

  const Separator = useCallback(() => <View style={{ width: gap }} />, [gap]);

  if (items.length === 0) return null;

  return (
    <View>
      <AnimatedFlatList
        ref={listRef}
        data={items}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={stepWidth}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        ItemSeparatorComponent={Separator}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
        }}
      />

      <View
        style={[
          styles.dotsRow,
          { paddingHorizontal: horizontalPadding, marginTop: spacing.sm },
        ]}
      >
        {items.map((dest, idx) => (
          <View
            key={dest.id}
            style={[
              styles.dot,
              {
                width: idx === activeSlide ? 20 : 6,
                backgroundColor:
                  idx === activeSlide ? colors.accent : colors.borderStrong,
                borderRadius: radius.full,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

export const TrendingCarouselSection = React.memo(TrendingCarouselSectionComponent);

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
  },
});
