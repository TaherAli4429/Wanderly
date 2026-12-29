import { MapPin, Star, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeInDown,
  FadeOut,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { Destination } from '@/types';
import { formatPricePerPerson, formatRating } from '@/utils/format';

interface WishlistCardProps {
  destination: Destination;
  index: number;
  onPress: () => void;
  onRemove: () => void;
}

function WishlistCardComponent({
  destination,
  index,
  onPress,
  onRemove,
}: WishlistCardProps) {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const translateX = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .onUpdate((event) => {
      if (event.translationX < 0) {
        translateX.set(Math.max(event.translationX, -110));
      }
    })
    .onEnd((event) => {
      if (event.translationX < -78 || event.velocityX < -600) {
        translateX.set(
          withTiming(-280, { duration: 180 }, () => {
            runOnJS(onRemove)();
          })
        );
      } else {
        translateX.set(withSpring(0, motion.spring.snappy));
      }
    });

  const cardSwipeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const entering = reducedMotion
    ? undefined
    : FadeInDown.delay(Math.min(index, 5) * 45).duration(240);
  const exiting = reducedMotion ? undefined : FadeOut.duration(180);
  const layout = reducedMotion ? undefined : LinearTransition.springify();

  return (
    <Animated.View entering={entering} exiting={exiting} layout={layout} style={styles.wrap}>
      {/* Background Remove Action Reveal */}
      <View
        style={[
          styles.deleteBackdrop,
          {
            backgroundColor: colors.errorSoft,
            borderRadius: radius.md,
            paddingRight: spacing.lg,
          },
        ]}
      >
        <Trash2 size={icons.sizes.md} color={colors.error} strokeWidth={icons.strokeWidth} />
        <AppText variant="caption" color="error" style={{ marginLeft: 6 }}>
          Remove
        </AppText>
      </View>

      <GestureDetector gesture={panGesture}>
        <Animated.View style={cardSwipeStyle}>
          <BaseCard
            onPress={onPress}
            radiusKey="md"
            elevation="sm"
            style={{ padding: spacing.sm }}
            accessibilityLabel={`Saved destination ${destination.name}, ${destination.country}`}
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
                <View style={styles.topRow}>
                  <AppText variant="metadata" color="accent" numberOfLines={1} style={{ flex: 1 }}>
                    {destination.category}
                  </AppText>
                  <View style={styles.actionsRow}>
                    <Pressable
                      onPress={onRemove}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${destination.name} from wishlist`}
                      style={styles.removeBtn}
                    >
                      <Trash2
                        size={16}
                        color={colors.textMuted}
                        strokeWidth={icons.strokeWidth}
                      />
                    </Pressable>
                    <HeartButton
                      saved
                      onToggle={onRemove}
                      destinationName={destination.name}
                      size="sm"
                      translucent={false}
                    />
                  </View>
                </View>

                <AppText variant="h3" numberOfLines={1}>
                  {destination.name}
                </AppText>

                <View style={[styles.locRow, { marginTop: 2 }]}>
                  <MapPin size={13} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                  <AppText variant="caption" color="secondary" numberOfLines={1} style={{ marginLeft: 4 }}>
                    {destination.country}
                  </AppText>
                </View>

                <View style={[styles.bottomRow, { marginTop: spacing.xs }]}>
                  <View style={styles.ratingRow}>
                    <Star
                      size={13}
                      color={colors.star}
                      fill={colors.star}
                      strokeWidth={icons.strokeWidth}
                    />
                    <AppText variant="caption" style={{ marginLeft: 4 }}>
                      {formatRating(destination.rating)}
                    </AppText>
                  </View>

                  <AppText variant="label" color="brand">
                    {formatPricePerPerson(destination.pricePerPerson)}
                  </AppText>
                </View>
              </View>
            </View>
          </BaseCard>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

export const WishlistCard = React.memo(WishlistCardComponent);

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  deleteBackdrop: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumb: {
    width: 96,
    height: 108,
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
