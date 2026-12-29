import {
  Compass,
  Landmark,
  MapPin,
  Mountain,
  Palmtree,
  Sparkles,
  Tent,
  Waves,
} from 'lucide-react-native';
import React from 'react';

import { useAppTheme } from '@/hooks/useAppTheme';
import { DestinationCategory } from '@/types';

interface CategoryIconProps {
  category: DestinationCategory;
  color?: string;
  size?: number;
}

export function CategoryIcon({ category, color, size }: CategoryIconProps) {
  const { colors, icons } = useAppTheme();
  const iconColor = color ?? colors.primary;
  const iconSize = size ?? icons.sizes.sm;
  const strokeWidth = icons.strokeWidth;

  switch (category) {
    case 'Beaches':
      return <Waves size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'Mountains':
      return <Mountain size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'Cities':
      return <MapPin size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'Adventure':
      return <Compass size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'Cultural':
      return <Landmark size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'Resorts':
      return <Palmtree size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'Camping':
      return <Tent size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
    case 'All':
    default:
      return <Sparkles size={iconSize} color={iconColor} strokeWidth={strokeWidth} />;
  }
}
