import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';

interface ConfirmSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
}

export function ConfirmSheet({
  visible,
  onClose,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  isLoading = false,
  onConfirm,
}: ConfirmSheetProps) {
  const { spacing } = useAppTheme();
  const stackVertically = confirmLabel.length > 14 || cancelLabel.length > 14;

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        stackVertically ? (
          <View style={[styles.actionsColumn, { gap: spacing.xs }]}>
            <Button
              label={confirmLabel}
              variant={destructive ? 'destructive' : 'primary'}
              isLoading={isLoading}
              fullWidth
              onPress={onConfirm}
            />
            <Button
              label={cancelLabel}
              variant="outline"
              fullWidth
              onPress={onClose}
              disabled={isLoading}
            />
          </View>
        ) : (
          <View style={[styles.actions, { gap: spacing.sm }]}>
            <View style={styles.flex}>
              <Button label={cancelLabel} variant="outline" onPress={onClose} disabled={isLoading} />
            </View>
            <View style={styles.flex}>
              <Button
                label={confirmLabel}
                variant={destructive ? 'destructive' : 'primary'}
                isLoading={isLoading}
                onPress={onConfirm}
              />
            </View>
          </View>
        )
      }
    >
      <AppText variant="body" color="secondary" style={{ paddingBottom: spacing.sm }}>
        {message}
      </AppText>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
  },
  actionsColumn: {
    flexDirection: 'column',
  },
  flex: {
    flex: 1,
  },
});
