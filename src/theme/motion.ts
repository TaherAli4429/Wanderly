import { Easing } from 'react-native-reanimated';

export const motion = {
  duration: {
    micro: 90,
    fast: 150,
    normal: 240,
    slow: 360,
    cinematic: 520,
    ambient: 800,
  },
  easingPoints: {
    standard: [0.2, 0, 0, 1] as const,
    emphasized: [0.3, 0, 0, 1] as const,
    decelerate: [0, 0, 0.2, 1] as const,
    accelerate: [0.4, 0, 1, 1] as const,
  },
  easing: {
    standard: Easing.bezier(0.2, 0, 0, 1),
    emphasized: Easing.bezier(0.3, 0, 0, 1),
    decelerate: Easing.bezier(0, 0, 0.2, 1),
    accelerate: Easing.bezier(0.4, 0, 1, 1),
  },
  spring: {
    gentle: { damping: 22, stiffness: 170, mass: 1 },
    snappy: { damping: 20, stiffness: 280, mass: 0.85 },
    bouncyLight: { damping: 14, stiffness: 220, mass: 0.85 },
  },
} as const;
