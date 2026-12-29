import { Image, ImageContentFit } from 'expo-image';
import React, { useMemo, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { RadiusKey } from '@/theme';

export type ImageSizePreset = 'thumb' | 'card' | 'hero' | 'original';

interface AppImageProps {
  uri: string;
  blurhash?: string;
  fallbackLabel?: string;
  contentFit?: ImageContentFit;
  aspectRatio?: number;
  radiusKey?: RadiusKey;
  sizePreset?: ImageSizePreset;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const SIZE_PARAMS: Record<Exclude<ImageSizePreset, 'original'>, { w: string; q: string }> = {
  thumb: { w: '240', q: '70' },
  card: { w: '600', q: '75' },
  hero: { w: '960', q: '80' },
};

export function optimizeImageUri(uri: string, preset: ImageSizePreset): string {
  if (!uri || preset === 'original') return uri;
  if (!uri.includes('images.unsplash.com')) return uri;

  const { w, q } = SIZE_PARAMS[preset];
  let next = uri;
  next = /([?&])w=\d+/.test(next)
    ? next.replace(/([?&])w=\d+/, `$1w=${w}`)
    : `${next}${next.includes('?') ? '&' : '?'}w=${w}`;
  next = /([?&])q=\d+/.test(next)
    ? next.replace(/([?&])q=\d+/, `$1q=${q}`)
    : `${next}&q=${q}`;
  return next;
}

function AppImageComponent({
  uri,
  blurhash,
  fallbackLabel,
  contentFit = 'cover',
  aspectRatio,
  radiusKey,
  sizePreset = 'card',
  style,
  accessibilityLabel,
}: AppImageProps) {
  const { colors, radius, icons } = useAppTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const optimizedUri = useMemo(() => optimizeImageUri(uri, sizePreset), [sizePreset, uri]);
  const hasError = failedUri === optimizedUri;

  const shapeStyle = useMemo<ViewStyle>(
    () => ({
      ...(aspectRatio ? { aspectRatio } : {}),
      ...(radiusKey ? { borderRadius: radius[radiusKey] } : {}),
    }),
    [aspectRatio, radius, radiusKey]
  );

  const source = useMemo(() => ({ uri: optimizedUri }), [optimizedUri]);
  const placeholder = useMemo(
    () => (blurhash ? { blurhash } : undefined),
    [blurhash]
  );

  if (hasError || !optimizedUri) {
    return (
      <View
        style={[
          styles.fallback,
          { backgroundColor: colors.navyAnchor },
          shapeStyle,
          style,
        ]}
        accessible={Boolean(accessibilityLabel ?? fallbackLabel)}
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel ?? fallbackLabel ?? 'Travel destination artwork'}
      >
        <Svg width={56} height={56} viewBox="0 0 68 68" fill="none">
          <Circle cx="34" cy="34" r="24" stroke="rgba(250,247,242,0.22)" strokeWidth={icons.strokeWidth} />
          <Path
            d="M12 46L26 31L36 41L44 33L56 46"
            stroke="rgba(250,247,242,0.5)"
            strokeWidth={icons.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="46" cy="22" r="3.5" fill={colors.accent} />
        </Svg>
        {fallbackLabel ? (
          <AppText
            variant="caption"
            numberOfLines={1}
            style={[styles.fallbackText, { color: 'rgba(250,247,242,0.85)' }]}
          >
            {fallbackLabel}
          </AppText>
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={[styles.wrapper, { backgroundColor: colors.surfaceMuted }, shapeStyle, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <Image
        source={source}
        recyclingKey={optimizedUri}
        placeholder={placeholder}
        contentFit={contentFit}
        transition={140}
        cachePolicy="memory-disk"
        style={StyleSheet.absoluteFill}
        onError={() => setFailedUri(optimizedUri)}
      />
    </View>
  );
}

export const AppImage = React.memo(AppImageComponent);

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 12,
  },
  fallbackText: {
    marginTop: 8,
    textAlign: 'center',
  },
});
