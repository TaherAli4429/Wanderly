import * as Haptics from 'expo-haptics';
import { Star } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Button, ButtonStatus } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { ToastBanner } from '@/components/common/ToastBanner';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useReviewStore } from '@/store/useReviewStore';
import { createReviewSchema } from '@/utils/validation';

interface WriteReviewSheetProps {
  visible: boolean;
  destinationId: string;
  destinationName: string;
  onClose: () => void;
  onSubmitted: () => void;
}

function AnimatedStarButton({
  star,
  active,
  onSelect,
}: {
  star: number;
  active: boolean;
  onSelect: () => void;
}) {
  const { colors, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(active ? 1 : 0.92);

  useEffect(() => {
    if (reducedMotion) {
      scale.set(1);
      return;
    }
    if (active) {
      scale.set(
        withSequence(
          withTiming(0.84, { duration: motion.duration.micro }),
          withSpring(1.14, motion.spring.bouncyLight),
          withSpring(1, motion.spring.snappy)
        )
      );
    } else {
      scale.set(withTiming(0.92, { duration: motion.duration.fast }));
    }
  }, [active, motion.duration.fast, motion.duration.micro, motion.spring.bouncyLight, motion.spring.snappy, reducedMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== 'web') {
          void Haptics.selectionAsync();
        }
        onSelect();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Rate ${star} out of 5 stars`}
      accessibilityState={{ selected: active }}
      style={styles.starTap}
    >
      <Animated.View style={animatedStyle}>
        <Star
          size={30}
          color={active ? colors.star : colors.borderStrong}
          fill={active ? colors.star : 'transparent'}
          strokeWidth={icons.strokeWidth}
        />
      </Animated.View>
    </Pressable>
  );
}

function WriteReviewForm({
  destinationId,
  destinationName,
  onClose,
  onSubmitted,
}: Omit<WriteReviewSheetProps, 'visible'>) {
  const { colors, radius, spacing } = useAppTheme();
  const submitReview = useReviewStore((s) => s.submitReview);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<ButtonStatus>('idle');

  const handleSubmit = async () => {
    const parsed = createReviewSchema.safeParse({ rating, title, comment });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'comment');
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      setSubmitStatus('error');
      setTimeout(() => setSubmitStatus('idle'), 700);
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitStatus('loading');
    try {
      await submitReview({
        destinationId,
        rating: parsed.data.rating,
        title: parsed.data.title,
        comment: parsed.data.comment,
      });
      setSubmitStatus('success');
      setTimeout(() => {
        onSubmitted();
        onClose();
      }, 520);
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'Unable to publish your review right now.'
      );
      setSubmitStatus('error');
      setTimeout(() => setSubmitStatus('idle'), 900);
    }
  };

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title={`Review ${destinationName}`}
      subtitle="Share candid highlights for fellow Wanderly travelers."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={submitStatus === 'loading'}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label="Publish Review"
              variant="primary"
              shimmer
              morphOnLoad
              status={submitStatus}
              onPress={() => {
                void handleSubmit();
              }}
            />
          </View>
        </View>
      }
    >
      <AppText variant="label">Your Rating ({rating}.0 / 5)</AppText>
      <View
        style={[
          styles.starsRow,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.md,
            paddingVertical: spacing.sm,
            marginTop: spacing.xs,
            marginBottom: spacing.md,
          },
        ]}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <AnimatedStarButton
            key={star}
            star={star}
            active={star <= rating}
            onSelect={() => setRating(star)}
          />
        ))}
      </View>

      <View style={{ gap: spacing.md }}>
        {serverError ? (
          <ToastBanner
            visible
            type="error"
            durationMs={0}
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        ) : null}

        <FloatingInput
          label="Headline"
          value={title}
          onChangeText={(val) => {
            setTitle(val);
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
          error={errors.title}
          placeholder="e.g. Unhurried sunrise walk along the coast"
        />

        <FloatingInput
          label="Your Experience"
          value={comment}
          onChangeText={(val) => {
            setComment(val);
            if (errors.comment) setErrors((p) => ({ ...p, comment: '' }));
          }}
          error={errors.comment}
          multiline
          placeholder="What stood out most about timing, stays, or local food?"
        />
      </View>
    </BottomSheetModal>
  );
}

export function WriteReviewSheet(props: WriteReviewSheetProps) {
  if (!props.visible) return null;
  return <WriteReviewForm {...props} />;
}

const styles = StyleSheet.create({
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  starTap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
