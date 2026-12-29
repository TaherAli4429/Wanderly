import { Maximize2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { IconButton } from '@/components/common/IconButton';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface GalleryHeroProps {
  galleryUrls: string[];
  blurhash: string;
  destinationName: string;
  heroHeight: number;
  scrollY: SharedValue<number>;
}

function ZoomableSlide({
  uri,
  blurhash,
  destinationName,
  width,
  height,
}: {
  uri: string;
  blurhash: string;
  destinationName: string;
  width: number;
  height: number;
}) {
  const { motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.set(Math.max(1, Math.min(3, savedScale.value * e.scale)));
    })
    .onEnd(() => {
      if (scale.value < 1.15) {
        scale.set(reducedMotion ? 1 : withSpring(1, motion.spring.snappy));
        savedScale.set(1);
      } else {
        savedScale.set(scale.value);
      }
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const next = savedScale.value > 1.2 ? 1 : 2.1;
      savedScale.set(next);
      scale.set(reducedMotion ? next : withSpring(next, motion.spring.snappy));
    });

  const gesture = Gesture.Race(pinch, doubleTap);

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ width, height: height * 0.72 }, zoomStyle]}>
        <AppImage
          uri={uri}
          blurhash={blurhash}
          fallbackLabel={destinationName}
          contentFit="contain"
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </GestureDetector>
  );
}

export function GalleryHero({
  galleryUrls,
  blurhash,
  destinationName,
  heroHeight,
  scrollY,
}: GalleryHeroProps) {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotionPreference();

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomVisible, setZoomVisible] = useState(false);

  const expandProgress = useSharedValue(reducedMotion ? 1 : 0);
  const photos = galleryUrls.length > 0 ? galleryUrls : [''];

  useEffect(() => {
    if (reducedMotion) {
      expandProgress.set(1);
      return;
    }
    expandProgress.set(0);
    expandProgress.set(withSpring(1, motion.spring.gentle));
  }, [expandProgress, motion.spring.gentle, reducedMotion]);

  const sharedEntryStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandProgress.value, [0, 0.35, 1], [0.4, 0.9, 1], Extrapolation.CLAMP),
    borderRadius: interpolate(expandProgress.value, [0, 1], [24, 0], Extrapolation.CLAMP),
    transform: [
      { scale: interpolate(expandProgress.value, [0, 1], [0.94, 1], Extrapolation.CLAMP) },
    ],
  }));

  const parallaxStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    const translateY = interpolate(
      scrollY.value,
      [-120, 0, heroHeight],
      [-50, 0, heroHeight * 0.38],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      scrollY.value,
      [-140, 0, 120],
      [1.18, 1, 1],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY }, { scale }],
    };
  });

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.max(0, Math.min(photos.length - 1, idx)));
  };

  return (
    <>
      <Animated.View style={[styles.container, sharedEntryStyle, { height: heroHeight }]}>
        <Animated.View style={[StyleSheet.absoluteFill, parallaxStyle]}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleMomentumEnd}
            bounces={false}
          >
            {photos.map((uri, idx) => (
              <Pressable
                key={`${uri}_${idx}`}
                onPress={() => setZoomVisible(true)}
                accessibilityRole="button"
                accessibilityLabel={`Inspect fullscreen gallery photo ${idx + 1} of ${photos.length}`}
                style={{ width, height: heroHeight }}
              >
                <AppImage
                  uri={uri}
                  blurhash={blurhash}
                  fallbackLabel={destinationName}
                  style={StyleSheet.absoluteFill}
                />
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        <Svg
          pointerEvents="none"
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id="detailScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.scrimDark} stopOpacity="0.45" />
              <Stop offset="0.35" stopColor={colors.scrimDark} stopOpacity="0" />
              <Stop offset="0.72" stopColor={colors.scrimDark} stopOpacity="0.2" />
              <Stop offset="1" stopColor={colors.scrimDark} stopOpacity="0.72" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#detailScrim)" />
        </Svg>

        {/* Gallery Indicator + Tap-to-Zoom Pill */}
        <View
          style={[
            styles.pagerBar,
            {
              bottom: spacing.lg + 18,
              paddingHorizontal: spacing.lg,
            },
          ]}
        >
          <View style={styles.dots} pointerEvents="none">
            {photos.length > 1
              ? photos.map((uri, idx) => (
                  <View
                    key={`dot_${uri}_${idx}`}
                    style={[
                      styles.dot,
                      {
                        width: idx === activeIndex ? 22 : 6,
                        backgroundColor:
                          idx === activeIndex ? colors.onPhoto : 'rgba(250, 247, 242, 0.45)',
                        borderRadius: radius.full,
                      },
                    ]}
                  />
                ))
              : null}
          </View>

          <Pressable
            onPress={() => setZoomVisible(true)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Open zoomable gallery viewer"
            style={[
              styles.counterBadge,
              {
                backgroundColor: 'rgba(11, 27, 43, 0.7)',
                borderRadius: radius.full,
                paddingHorizontal: spacing.sm,
                paddingVertical: 5,
              },
            ]}
          >
            <Maximize2 size={12} color={colors.onPhoto} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="onPhoto" style={{ marginLeft: 5 }}>
              {activeIndex + 1} / {photos.length}
            </AppText>
          </Pressable>
        </View>
      </Animated.View>

      {/* Full-Screen Zoomable Gallery Modal */}
      <Modal
        visible={zoomVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setZoomVisible(false)}
      >
        <GestureHandlerRootView style={[styles.lightboxBackdrop, { backgroundColor: colors.scrimDark }]}>
          <Animated.View
            style={[
              styles.lightboxHeader,
              {
                paddingTop: insets.top + spacing.sm,
                paddingHorizontal: spacing.lg,
              },
            ]}
          >
            <View>
              <AppText variant="label" color="onPhotoAccent">
                PINCH OR DOUBLE-TAP TO ZOOM
              </AppText>
              <AppText variant="h3" color="onPhoto">
                {destinationName} ({activeIndex + 1} / {photos.length})
              </AppText>
            </View>
            <IconButton
              variant="translucent"
              onPress={() => setZoomVisible(false)}
              accessibilityLabel="Close gallery zoom"
            >
              <X size={icons.sizes.md} color={colors.onPhoto} strokeWidth={icons.strokeWidth} />
            </IconButton>
          </Animated.View>

          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: activeIndex * width, y: 0 }}
            onMomentumScrollEnd={handleMomentumEnd}
            contentContainerStyle={styles.lightboxPager}
          >
            {photos.map((uri, idx) => (
              <ZoomableSlide
                key={`zoom_${uri}_${idx}`}
                uri={uri}
                blurhash={blurhash}
                destinationName={destinationName}
                width={width}
                height={height}
              />
            ))}
          </ScrollView>
        </GestureHandlerRootView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  pagerBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 5,
  },
  counterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lightboxBackdrop: {
    flex: 1,
    justifyContent: 'center',
  },
  lightboxHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lightboxPager: {
    alignItems: 'center',
  },
});
