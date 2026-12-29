import { useWindowDimensions } from 'react-native';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isCompact: boolean;
  isWide: boolean;
  isTablet: boolean;
  horizontalPadding: number;
  maxContentWidth: number;
  gridColumns: number;
  heroHeight: number;
  cardWidth: number;
}

export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();

  const isCompact = width <= 368;
  const isWide = width >= 420;
  const isTablet = width >= 720;
  const horizontalPadding = isCompact ? 16 : isTablet ? 32 : 20;
  const maxContentWidth = isTablet ? Math.min(width - horizontalPadding * 2, 580) : width;
  const gridColumns = width >= 680 ? 3 : 2;
  const heroHeight = Math.min(Math.max(Math.round(height * 0.34), 240), 340);
  const cardWidth = Math.min(Math.max(Math.round(width * 0.62), 210), 272);

  return {
    width,
    height,
    isCompact,
    isWide,
    isTablet,
    horizontalPadding,
    maxContentWidth,
    gridColumns,
    heroHeight,
    cardWidth,
  };
}
