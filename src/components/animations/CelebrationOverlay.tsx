import LottieView from 'lottie-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import confettiAnimation from '../../assets/animations/confetti.json';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface CelebrationOverlayProps {
  visible: boolean;
  onFinish?: () => void;
}

export function CelebrationOverlay({ visible, onFinish }: CelebrationOverlayProps) {
  const reducedMotion = useReducedMotionPreference();

  if (!visible || reducedMotion) return null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="none">
      <LottieView
        source={confettiAnimation}
        autoPlay
        loop={false}
        onAnimationFinish={onFinish}
        style={styles.lottie}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottie: {
    width: 320,
    height: 320,
  },
});
