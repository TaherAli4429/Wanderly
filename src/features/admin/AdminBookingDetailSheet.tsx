import { Banknote, Calendar, CheckCircle2, Clock, Mail, MapPin, User, Users } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AdminBooking } from '@/types';
import { formatCurrency, formatDateRange, formatDisplayDate } from '@/utils/format';

interface AdminBookingDetailSheetProps {
  booking: AdminBooking | null;
  onClose: () => void;
  onRequestConfirmCash: (booking: AdminBooking) => void;
}

export function AdminBookingDetailSheet({
  booking,
  onClose,
  onRequestConfirmCash,
}: AdminBookingDetailSheetProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  if (!booking) return null;

  const isPaid = booking.paymentStatus === 'paid';
  const isCompleted = booking.bookingStatus === 'completed';
  const canConfirmCash = isCompleted && !isPaid;

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title={booking.tripTitle}
      subtitle={`Booking ID: ${booking.bookingReference}`}
      footer={
        canConfirmCash ? (
          <View style={[styles.footerColumn, { gap: spacing.xs }]}>
            <Button
              label="Confirm Cash Received"
              variant="primary"
              size="md"
              fullWidth
              onPress={() => {
                onClose();
                onRequestConfirmCash(booking);
              }}
            />
            <Button label="Close" variant="outline" size="md" fullWidth onPress={onClose} />
          </View>
        ) : (
          <Button label="Close" variant="outline" size="md" fullWidth onPress={onClose} />
        )
      }
    >
      <View style={{ gap: spacing.md }}>
        {/* Status Badges */}
        <View style={[styles.badgesRow, { gap: spacing.xs }]}>
          <Badge
            label={isPaid ? 'PAID' : 'PENDING'}
            variant={isPaid ? 'success' : 'warning'}
            size="md"
          />
          <Badge
            label={
              booking.bookingStatus === 'completed'
                ? 'Trip Completed'
                : booking.bookingStatus === 'cancelled'
                  ? 'Cancelled'
                  : 'Confirmed'
            }
            variant={booking.bookingStatus === 'completed' ? 'primary' : 'neutral'}
            size="md"
          />
          <Badge label="Cash on Delivery" variant="neutral" size="md" />
        </View>

        {/* Customer Info */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
              gap: spacing.xs,
            },
          ]}
        >
          <View style={styles.infoRow}>
            <User size={15} color={colors.primary} strokeWidth={icons.strokeWidth} />
            <AppText variant="bodySm" weight="semibold" style={{ marginLeft: 8 }}>
              {booking.customerName}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <Mail size={15} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="secondary" style={{ marginLeft: 8 }}>
              {booking.customerEmail}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <MapPin size={15} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="secondary" style={{ marginLeft: 8 }}>
              {booking.destinationName}, {booking.country}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <Calendar size={15} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="secondary" style={{ marginLeft: 8 }}>
              {formatDateRange(booking.startDate, booking.endDate)}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <Users size={15} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="secondary" style={{ marginLeft: 8 }}>
              {booking.travelers} {booking.travelers === 1 ? 'traveller' : 'travellers'}
            </AppText>
          </View>
        </View>

        {/* Payment Breakdown */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
              gap: spacing.xs,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.infoRow}>
              <Banknote size={16} color={colors.primary} strokeWidth={icons.strokeWidth} />
              <AppText variant="bodySm" weight="semibold" style={{ marginLeft: 6 }}>
                Total Amount
              </AppText>
            </View>
            <AppText variant="price" color="brand">
              {formatCurrency(booking.totalAmount)}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <Clock size={14} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="muted" style={{ marginLeft: 6 }}>
              Booked {formatDisplayDate(booking.createdAt)}
            </AppText>
          </View>

          {booking.completedAt ? (
            <View style={styles.infoRow}>
              <CheckCircle2 size={14} color={colors.primary} strokeWidth={icons.strokeWidth} />
              <AppText variant="caption" color="secondary" style={{ marginLeft: 6 }}>
                Completed {formatDisplayDate(booking.completedAt)}
              </AppText>
            </View>
          ) : (
            <AppText variant="caption" color="warning">
              Cash confirmation unlocks once the customer completes the trip.
            </AppText>
          )}

          {booking.cashReceivedAt ? (
            <View style={styles.infoRow}>
              <CheckCircle2 size={14} color={colors.success} strokeWidth={icons.strokeWidth} />
              <AppText variant="caption" color="success" style={{ marginLeft: 6 }}>
                Cash received {formatDisplayDate(booking.cashReceivedAt)}
              </AppText>
            </View>
          ) : null}

          {booking.notes ? (
            <AppText variant="caption" color="secondary" style={{ marginTop: 4 }}>
              Note: {booking.notes}
            </AppText>
          ) : null}
        </View>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  card: {
    borderWidth: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerColumn: {
    flexDirection: 'column',
  },
});
