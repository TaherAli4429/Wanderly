import { useEffect } from 'react';

interface CelebrationOverlayProps {
  visible: boolean;
  onFinish?: () => void;
}

/**
 * Web platform shim avoiding lottie-react-native's optional @lottiefiles/dotlottie-react
 * peer dependency while keeping native Android/iOS Lottie confetti unchanged.
 */
export function CelebrationOverlay({ visible, onFinish }: CelebrationOverlayProps) {
  useEffect(() => {
    if (!visible || !onFinish) return;
    const timer = setTimeout(onFinish, 600);
    return () => clearTimeout(timer);
  }, [visible, onFinish]);

  return null;
}
