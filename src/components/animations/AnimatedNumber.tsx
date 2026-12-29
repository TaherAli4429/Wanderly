import React, { useEffect, useState } from 'react';
import { StyleProp, TextStyle } from 'react-native';

import { AppText, TextColorRole } from '@/components/common/AppText';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { TypographyVariant } from '@/theme';
import { formatCurrency, formatIndianNumber } from '@/utils/format';

interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatAsCurrency?: boolean;
  durationMs?: number;
  variant?: TypographyVariant;
  color?: TextColorRole;
  style?: StyleProp<TextStyle>;
}

export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatAsCurrency = false,
  durationMs = 520,
  variant = 'h2',
  color = 'primary',
  style,
}: AnimatedNumberProps) {
  const reducedMotion = useReducedMotionPreference();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reducedMotion || durationMs <= 0) {
      return;
    }

    let rafId = 0;
    const start = Date.now();

    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, reducedMotion, value]);

  const currentVal = reducedMotion || durationMs <= 0 ? value : display;
  const formatted = formatAsCurrency
    ? formatCurrency(currentVal)
    : decimals > 0
      ? currentVal.toFixed(decimals)
      : formatIndianNumber(currentVal);

  return (
    <AppText variant={variant} color={color} style={style}>
      {prefix}
      {formatted}
      {suffix}
    </AppText>
  );
}
