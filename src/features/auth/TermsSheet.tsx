import { ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { TERMS_AND_CONDITIONS } from '@/constants/app';
import { useAppTheme } from '@/hooks/useAppTheme';

interface TermsSheetProps {
  visible: boolean;
  onClose: () => void;
  onAccept: () => void;
}

export function TermsSheet({ visible, onClose, onAccept }: TermsSheetProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      showScrollProgress
      title={TERMS_AND_CONDITIONS.title}
      subtitle="Please review Wanderly preview policies before creating an account."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button label="Close" variant="outline" onPress={onClose} />
          </View>
          <View style={styles.flex}>
            <Button
              label="Accept"
              variant="primary"
              onPress={() => {
                onAccept();
                onClose();
              }}
            />
          </View>
        </View>
      }
    >
      <View
        style={[
          styles.summaryBox,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing.md,
          },
        ]}
      >
        <View style={styles.badgeRow}>
          <ShieldCheck
            size={icons.sizes.md}
            color={colors.primary}
            strokeWidth={icons.strokeWidth}
          />
          <AppText variant="label" color="brand" style={{ marginLeft: spacing.xs }}>
            Traveler Charter
          </AppText>
        </View>
        <AppText variant="body" color="primary" style={{ marginTop: spacing.xs }}>
          {TERMS_AND_CONDITIONS.body}
        </AppText>
      </View>

      <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
        {TERMS_AND_CONDITIONS.details.map((paragraph, idx) => (
          <View key={paragraph} style={styles.bulletRow}>
            <View
              style={[
                styles.bulletDot,
                { backgroundColor: idx === 0 ? colors.accent : colors.primary },
              ]}
            />
            <AppText variant="bodySmall" color="secondary" style={styles.flex}>
              {paragraph}
            </AppText>
          </View>
        ))}
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  summaryBox: {
    borderWidth: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    marginTop: 7,
    marginRight: 10,
  },
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
