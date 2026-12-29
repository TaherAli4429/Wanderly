import { Image } from 'expo-image';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getInitials } from '@/utils/format';

interface AvatarProps {
  uri?: string;
  name: string;
  size?: number;
}

function AvatarComponent({ uri, name, size = 44 }: AvatarProps) {
  const { colors } = useAppTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const failed = Boolean(uri && failedUri === uri);

  const initials = useMemo(() => getInitials(name), [name]);
  const source = useMemo(() => (uri ? { uri } : undefined), [uri]);

  if (!uri || failed || !source) {
    return (
      <View
        style={[
          styles.fallback,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primarySoft,
            borderColor: colors.border,
          },
        ]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${name} avatar`}
      >
        <AppText variant={size >= 64 ? 'h2' : 'label'} color="brand">
          {initials}
        </AppText>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.imageWrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: colors.border,
          backgroundColor: colors.surfaceMuted,
        },
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name} profile photo`}
    >
      <Image
        source={source}
        recyclingKey={uri}
        contentFit="cover"
        transition={140}
        cachePolicy="memory-disk"
        style={StyleSheet.absoluteFill}
        onError={() => setFailedUri(uri ?? null)}
      />
    </View>
  );
}

export const Avatar = React.memo(AvatarComponent);

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  imageWrap: {
    overflow: 'hidden',
    borderWidth: 1.5,
  },
});
