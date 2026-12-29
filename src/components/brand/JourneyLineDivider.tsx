import React from 'react';

import { JourneyLine } from '@/components/brand/JourneyLine';

interface JourneyLineDividerProps {
  label?: string;
}

export function JourneyLineDivider({ label }: JourneyLineDividerProps) {
  return <JourneyLine orientation="horizontal" label={label} animated />;
}
