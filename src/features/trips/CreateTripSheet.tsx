import { Calendar, MapPin, Users } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Button, ButtonStatus } from '@/components/buttons/Button';
import { Chip } from '@/components/cards/Chip';
import { AppText } from '@/components/common/AppText';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useDestinationStore } from '@/store/useDestinationStore';
import { useTripStore } from '@/store/useTripStore';
import { Destination, Trip } from '@/types';
import {
  DEFAULT_CURRENCY_SYMBOL,
  formatCurrency,
  formatPricePerPerson,
} from '@/utils/format';

interface CreateTripSheetProps {
  visible: boolean;
  preselectedDestination?: Destination;
  onClose: () => void;
  onCreated?: (trip: Trip) => void;
}

function CreateTripForm({
  preselectedDestination,
  onClose,
  onCreated,
}: Omit<CreateTripSheetProps, 'visible'>) {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const destinations = useDestinationStore((s) => s.destinations);
  const createTrip = useTripStore((s) => s.createTrip);

  const initialDest = preselectedDestination ?? destinations[0];

  const [step, setStep] = useState<1 | 2 | 3>(preselectedDestination ? 2 : 1);
  const [selectedDestId, setSelectedDestId] = useState(initialDest?.id ?? '');
  const [title, setTitle] = useState(initialDest ? `${initialDest.name} Escape` : '');
  const [startDate, setStartDate] = useState('2027-05-12');
  const [endDate, setEndDate] = useState('2027-05-17');
  const [travelers, setTravelers] = useState(2);
  const [budgetText, setBudgetText] = useState(
    initialDest ? String(initialDest.pricePerPerson * 2) : '1200'
  );
  const [error, setError] = useState<string | undefined>(undefined);
  const [submitStatus, setSubmitStatus] = useState<ButtonStatus>('idle');

  const progress = useSharedValue(step / 3);

  useEffect(() => {
    const target = step / 3;
    if (reducedMotion) {
      progress.set(target);
      return;
    }
    progress.set(
      withTiming(target, {
        duration: motion.duration.normal,
        easing: motion.easing.standard,
      })
    );
  }, [motion.duration.normal, motion.easing.standard, progress, reducedMotion, step]);

  const progressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  const chosenDest =
    destinations.find((d) => d.id === selectedDestId) ?? initialDest;

  const handleSelectDest = (dest: Destination) => {
    setSelectedDestId(dest.id);
    setTitle(`${dest.name} Escape`);
    setBudgetText(String(dest.pricePerPerson * travelers));
  };

  const handleNextOrCreate = async () => {
    setError(undefined);
    if (!chosenDest) {
      setError('Destinations are still loading. Please try again in a moment.');
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!title.trim()) {
        setError('Please give your trip a title');
        return;
      }
      const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!isoDateRegex.test(startDate.trim()) || !isoDateRegex.test(endDate.trim())) {
        setError('Please use YYYY-MM-DD format for start and end dates');
        return;
      }
      if (endDate.trim() < startDate.trim()) {
        setError('End date cannot be earlier than start date');
        return;
      }
      setStep(3);
      return;
    }

    const parsedBudget = Number(budgetText.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      setError('Please enter a valid estimated budget');
      return;
    }

    setSubmitStatus('loading');
    try {
      const created = await createTrip({
        destination: chosenDest,
        title,
        startDate: startDate.trim(),
        endDate: endDate.trim(),
        travelers,
        budgetTotal: parsedBudget,
      });
      setSubmitStatus('success');
      onClose();
      onCreated?.(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create trip right now.'
      );
      setSubmitStatus('error');
      setTimeout(() => setSubmitStatus('idle'), 900);
    }
  };

  const stepLabels = ['Destination', 'Dates & Party', 'Budget'];

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title="Plan a New Trip"
      subtitle={`Step ${step} of 3 • ${stepLabels[step - 1]}`}
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              label={step === 1 ? 'Cancel' : 'Back'}
              variant="outline"
              size="md"
              onPress={() => {
                if (step === 1) onClose();
                else setStep((prev) => (prev === 3 ? 2 : 1));
              }}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label={step === 3 ? 'Create Trip' : 'Continue'}
              variant="primary"
              size="md"
              status={step === 3 ? submitStatus : 'idle'}
              morphOnLoad={step === 3}
              disabled={!chosenDest || submitStatus === 'loading'}
              onPress={() => {
                void handleNextOrCreate();
              }}
            />
          </View>
        </View>
      }
    >
      {/* Animated Stepper Progress Bar */}
      <View
        style={[
          styles.stepTrack,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.full,
            marginBottom: spacing.md,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.stepFill,
            progressStyle,
            { backgroundColor: colors.primary, borderRadius: radius.full },
          ]}
        />
      </View>

      {step === 1 ? (
        <Animated.View entering={reducedMotion ? undefined : FadeInRight.duration(motion.duration.normal)}>
          <AppText variant="label" color="muted">
            SELECT DESTINATION
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: spacing.xs,
              paddingVertical: spacing.sm,
            }}
          >
            {destinations.map((dest) => (
              <Chip
                key={dest.id}
                label={dest.name}
                selected={chosenDest ? dest.id === chosenDest.id : false}
                onPress={() => handleSelectDest(dest)}
                icon={
                  <MapPin
                    size={14}
                    color={dest.id === chosenDest.id ? colors.onPhoto : colors.primary}
                    strokeWidth={icons.strokeWidth}
                  />
                }
              />
            ))}
          </ScrollView>

          <View
            style={[
              styles.destPreview,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.sm,
                padding: spacing.md,
                marginTop: spacing.xs,
              },
            ]}
          >
            <AppText variant="h3">
              {chosenDest.name}, {chosenDest.country}
            </AppText>
            <AppText variant="bodySm" color="secondary" style={{ marginTop: 4 }}>
              {chosenDest.tagline}
            </AppText>
            <AppText variant="caption" color="brand" style={{ marginTop: spacing.xs }}>
              Recommended {chosenDest.durationLabel} • From {formatPricePerPerson(chosenDest.pricePerPerson)}
            </AppText>
          </View>
        </Animated.View>
      ) : null}

      {step === 2 ? (
        <Animated.View
          entering={reducedMotion ? undefined : FadeInRight.duration(motion.duration.normal)}
          style={{ gap: spacing.md }}
        >
          <FloatingInput
            label="Trip Title"
            value={title}
            onChangeText={(val) => {
              setTitle(val);
              if (error) setError(undefined);
            }}
            error={error}
            placeholder="e.g. Kyoto Autumn Escape"
          />

          <View style={[styles.datesRow, { gap: spacing.sm }]}>
            <View style={styles.flex}>
              <FloatingInput
                label="Start Date"
                value={startDate}
                onChangeText={setStartDate}
                placeholder="YYYY-MM-DD"
                leftIcon={
                  <Calendar size={icons.sizes.sm} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                }
              />
            </View>
            <View style={styles.flex}>
              <FloatingInput
                label="End Date"
                value={endDate}
                onChangeText={setEndDate}
                placeholder="YYYY-MM-DD"
                leftIcon={
                  <Calendar size={icons.sizes.sm} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                }
              />
            </View>
          </View>

          <View
            style={[
              styles.stepperBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.sm,
                padding: spacing.md,
              },
            ]}
          >
            <View style={styles.stepperLeft}>
              <Users size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
              <View style={{ marginLeft: spacing.sm }}>
                <AppText variant="bodySm" weight="semibold">
                  Travelers
                </AppText>
                <AppText variant="caption" color="secondary">
                  {travelers} {travelers === 1 ? 'person' : 'people'}
                </AppText>
              </View>
            </View>

            <View style={[styles.stepperControls, { gap: spacing.xs }]}>
              <Pressable
                onPress={() => {
                  const next = Math.max(1, travelers - 1);
                  setTravelers(next);
                  setBudgetText(String(chosenDest.pricePerPerson * next));
                }}
                accessibilityRole="button"
                accessibilityLabel="Decrease travelers"
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <AppText variant="h3">-</AppText>
              </Pressable>
              <AppText variant="body" weight="semibold" style={{ minWidth: 24, textAlign: 'center' }}>
                {travelers}
              </AppText>
              <Pressable
                onPress={() => {
                  const next = Math.min(12, travelers + 1);
                  setTravelers(next);
                  setBudgetText(String(chosenDest.pricePerPerson * next));
                }}
                accessibilityRole="button"
                accessibilityLabel="Increase travelers"
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <AppText variant="h3">+</AppText>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      ) : null}

      {step === 3 ? (
        <Animated.View
          entering={reducedMotion ? undefined : FadeInRight.duration(motion.duration.normal)}
          style={{ gap: spacing.md }}
        >
          <FloatingInput
            label="Estimated Budget (INR)"
            value={budgetText}
            onChangeText={(val) => {
              setBudgetText(val);
              if (error) setError(undefined);
            }}
            keyboardType="numeric"
            placeholder="e.g. 25000"
            helperText={
              chosenDest
                ? `Suggested: ${formatCurrency(chosenDest.pricePerPerson * travelers)} for ${travelers} traveler${travelers === 1 ? '' : 's'} to ${chosenDest.name}`
                : 'Enter your total estimated budget in INR.'
            }
            error={error}
            leftIcon={
              <AppText variant="body" weight="semibold" color="primary">
                {DEFAULT_CURRENCY_SYMBOL}
              </AppText>
            }
          />
        </Animated.View>
      ) : null}
    </BottomSheetModal>
  );
}

export function CreateTripSheet({
  visible,
  preselectedDestination,
  onClose,
  onCreated,
}: CreateTripSheetProps) {
  if (!visible) return null;
  return (
    <CreateTripForm
      preselectedDestination={preselectedDestination}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}

const styles = StyleSheet.create({
  stepTrack: {
    height: 4,
    width: '100%',
    overflow: 'hidden',
  },
  stepFill: {
    height: 4,
    width: '100%',
    transformOrigin: 'left center',
  },
  destPreview: {
    borderWidth: 1,
  },
  datesRow: {
    flexDirection: 'row',
  },
  stepperBox: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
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
