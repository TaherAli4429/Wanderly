import { Clock, MapPin } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/buttons/Button';
import { Chip } from '@/components/cards/Chip';
import { AppText } from '@/components/common/AppText';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { ItineraryActivity } from '@/types';

interface ItineraryActivitySheetProps {
  visible: boolean;
  initialActivity?: ItineraryActivity | null;
  defaultDay?: number;
  onClose: () => void;
  onSave: (
    activity: Omit<ItineraryActivity, 'id'> & { id?: string }
  ) => Promise<void> | void;
}

const ACTIVITY_CATEGORIES: { id: ItineraryActivity['category']; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'dining', label: 'Dining' },
  { id: 'stay', label: 'Stay' },
  { id: 'transit', label: 'Transit' },
];

function ActivityFormContent({
  initialActivity,
  defaultDay = 1,
  onClose,
  onSave,
}: Omit<ItineraryActivitySheetProps, 'visible'>) {
  const { colors, spacing, icons } = useAppTheme();

  const [dayText, setDayText] = useState(String(initialActivity?.day ?? defaultDay));
  const [time, setTime] = useState(initialActivity?.time ?? '09:30');
  const [title, setTitle] = useState(initialActivity?.title ?? '');
  const [location, setLocation] = useState(initialActivity?.location ?? '');
  const [notes, setNotes] = useState(initialActivity?.notes ?? '');
  const [category, setCategory] = useState<ItineraryActivity['category']>(
    initialActivity?.category ?? 'explore'
  );
  const [error, setError] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || title.trim().length < 2) {
      setError('Please enter an activity title (at least 2 characters)');
      return;
    }
    const cleanTime = time.trim() || '09:00';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(cleanTime)) {
      setError('Time must be in 24-hour HH:MM format (e.g. 09:30)');
      return;
    }
    const dayNum = Math.max(1, Math.min(365, parseInt(dayText, 10) || 1));

    setError(undefined);
    setSaving(true);
    try {
      await onSave({
        id: initialActivity?.id,
        day: dayNum,
        time: cleanTime,
        title: title.trim(),
        location: location.trim() || 'City Center',
        category,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save activity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title={initialActivity ? 'Edit Activity' : 'Add Itinerary Stop'}
      subtitle="Organize your daily route along the Meridian timeline."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button label="Cancel" variant="outline" onPress={onClose} />
          </View>
          <View style={styles.flex}>
            <Button
              label={initialActivity ? 'Save Changes' : 'Add Stop'}
              variant="primary"
              status={saving ? 'loading' : 'idle'}
              disabled={saving}
              onPress={() => {
                void handleSave();
              }}
            />
          </View>
        </View>
      }
    >
      <AppText variant="label" style={{ marginBottom: spacing.xs }}>
        Activity Type
      </AppText>
      <View style={[styles.chipRow, { gap: spacing.xs, marginBottom: spacing.md }]}>
        {ACTIVITY_CATEGORIES.map((cat) => (
          <Chip
            key={cat.id}
            label={cat.label}
            selected={category === cat.id}
            onPress={() => setCategory(cat.id)}
          />
        ))}
      </View>

      <View style={{ gap: spacing.md }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <FloatingInput
              label="Day #"
              value={dayText}
              onChangeText={setDayText}
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.flex}>
            <FloatingInput
              label="Time (24h)"
              value={time}
              onChangeText={setTime}
              placeholder="09:30"
              leftIcon={
                <Clock size={icons.sizes.sm} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
              }
            />
          </View>
        </View>

        <FloatingInput
          label="Activity Title"
          value={title}
          onChangeText={(val) => {
            setTitle(val);
            if (error) setError(undefined);
          }}
          error={error}
          placeholder="e.g. Morning market & espresso walk"
        />

        <FloatingInput
          label="Neighborhood or Venue"
          value={location}
          onChangeText={setLocation}
          placeholder="e.g. Higashiyama Ward"
          leftIcon={
            <MapPin size={icons.sizes.sm} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />

        <FloatingInput
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Reservation details or packing reminder"
        />
      </View>
    </BottomSheetModal>
  );
}

export function ItineraryActivitySheet({
  visible,
  initialActivity,
  defaultDay,
  onClose,
  onSave,
}: ItineraryActivitySheetProps) {
  if (!visible) return null;
  return (
    <ActivityFormContent
      initialActivity={initialActivity}
      defaultDay={defaultDay}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  row: {
    flexDirection: 'row',
  },
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
