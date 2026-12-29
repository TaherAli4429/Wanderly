import { Banknote, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonStatus } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useBookingStore } from '@/store/useBookingStore';
import { Booking, Destination, Trip } from '@/types';
import { formatCurrency, formatDateRange } from '@/utils/format';

interface CodCheckoutSheetProps {
  visible: boolean;
  trip?: Trip;
  destination?: Destination;
  onClose: () => void;
  onConfirmed?: (booking: Booking) => void;
}

function CodCheckoutForm({
  trip,
  destination,
  onClose,
  onConfirmed,
}: Omit<CodCheckoutSheetProps, 'visible'>) {
  const { colors, radius, spacing, icons } = useAppTheme();
  const createBooking = useBookingStore((s) => s.createBooking);

  const destId = trip?.destinationId ?? destination?.id ?? '';
  const destName = trip?.destinationName ?? destination?.name ?? 'Trip';
  const country = trip?.country ?? destination?.country ?? '';
  const title = trip?.title ?? `${destName} Escape`;
  const startDate = trip?.startDate ?? '2027-05-12';
  const endDate = trip?.endDate ?? '2027-05-17';
  const travelers = trip?.travelers ?? 2;
  const pricePerPerson = destination?.pricePerPerson ?? 0;
  const totalAmount =
    pricePerPerson > 0 ? pricePerPerson * travelers : trip?.budgetTotal ?? 0;

  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ButtonStatus>('idle');

  const handleConfirm = async () => {
    setError(null);
    if (!destId) {
      setError('This trip is missing a linked destination.');
      return;
    }

    setStatus('loading');
    try {
      const booking = await createBooking({
        destinationId: destId,
        tripId: trip?.id,
        title,
        startDate,
        endDate,
        travelers,
        paymentMethod: 'cash_on_delivery',
        notes: notes.trim() || undefined,
      });
      setStatus('success');
      onConfirmed?.(booking);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to confirm booking right now.'
      );
      setStatus('error');
      setTimeout(() => setStatus('idle'), 900);
    }
  };

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title="Checkout"
      subtitle="Cash on Delivery"
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button label="Cancel" variant="outline" size="md" onPress={onClose} />
          </View>
          <View style={styles.flex}>
            <Button
              label="Confirm Booking"
              variant="primary"
              size="md"
              status={status}
              morphOnLoad
              disabled={status === 'loading'}
              onPress={() => {
                void handleConfirm();
              }}
            />
          </View>
        </View>
      }
    >
      <View style={{ gap: spacing.md }}>
        {/* Trip Summary */}
        <View
          style={[
            styles.box,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
              gap: spacing.xs,
            },
          ]}
        >
          <AppText variant="h3">{title}</AppText>
          <AppText variant="bodySm" color="secondary">
            {destName}
            {country ? `, ${country}` : ''} • {formatDateRange(startDate, endDate)}
          </AppText>
          <View style={[styles.amountRow, { marginTop: spacing.xs, paddingTop: spacing.xs, borderTopColor: colors.border }]}>
            <AppText variant="bodySm" color="secondary">
              {travelers} {travelers === 1 ? 'traveler' : 'travelers'}
              {pricePerPerson > 0 ? ` × ${formatCurrency(pricePerPerson)}` : ''}
            </AppText>
            <AppText variant="price" color="brand">
              {formatCurrency(totalAmount)}
            </AppText>
          </View>
        </View>

        {/* Selected Payment Method: Cash on Delivery */}
        <View
          style={[
            styles.methodBox,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primary,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <View style={styles.methodLeft}>
            <Banknote size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <AppText variant="body" weight="semibold">
                Cash on Delivery
              </AppText>
              <AppText variant="caption" color="secondary">
                No online payment required. Pay cash after trip completion.
              </AppText>
            </View>
          </View>
          <CheckCircle2 size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
        </View>

        <View style={styles.statusNotice}>
          <Badge label="Payment Pending" variant="warning" size="sm" />
          <View style={styles.secureNote}>
            <ShieldCheck size={14} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="muted" style={{ marginLeft: 4 }}>
              Admin confirms cash received
            </AppText>
          </View>
        </View>

        <FloatingInput
          label="Notes (Optional)"
          value={notes}
          onChangeText={(val) => {
            setNotes(val);
            if (error) setError(null);
          }}
          placeholder="Pickup or payment note"
          error={error ?? undefined}
        />
      </View>
    </BottomSheetModal>
  );
}

export function CodCheckoutSheet({
  visible,
  trip,
  destination,
  onClose,
  onConfirmed,
}: CodCheckoutSheetProps) {
  if (!visible) return null;
  return (
    <CodCheckoutForm
      trip={trip}
      destination={destination}
      onClose={onClose}
      onConfirmed={onConfirmed}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
  },
  amountRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  methodBox: {
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  methodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  statusNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
