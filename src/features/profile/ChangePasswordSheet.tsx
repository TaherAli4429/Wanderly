import { Lock } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonStatus } from '@/components/buttons/Button';
import { ToastBanner } from '@/components/common/ToastBanner';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/useAuthStore';
import { changePasswordSchema } from '@/utils/validation';

interface ChangePasswordSheetProps {
  visible: boolean;
  onClose: () => void;
  onPasswordChanged: (message: string) => void;
}

function ChangePasswordForm({
  onClose,
  onPasswordChanged,
}: Omit<ChangePasswordSheetProps, 'visible'>) {
  const { colors, spacing, icons } = useAppTheme();
  const changePassword = useAuthStore((s) => s.changePassword);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [status, setStatus] = useState<ButtonStatus>('idle');

  const handleSubmit = async () => {
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'currentPassword');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setServerError(null);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 700);
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setStatus('loading');

    const result = await changePassword(parsed.data);
    if (result.ok) {
      setStatus('success');
      setTimeout(() => {
        onPasswordChanged(result.message);
        onClose();
      }, 450);
    } else {
      setStatus('error');
      setServerError(result.message);
      setTimeout(() => setStatus('idle'), 900);
    }
  };

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title="Change Password"
      subtitle="Updating your password signs out existing sessions for security."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={status === 'loading'}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label="Update Password"
              variant="primary"
              shimmer
              morphOnLoad
              status={status}
              onPress={() => {
                void handleSubmit();
              }}
            />
          </View>
        </View>
      }
    >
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
          label="Current Password"
          value={currentPassword}
          onChangeText={(val) => {
            setCurrentPassword(val);
            if (fieldErrors.currentPassword) {
              setFieldErrors((p) => ({ ...p, currentPassword: '' }));
            }
          }}
          error={fieldErrors.currentPassword}
          isPassword
          leftIcon={
            <Lock size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />

        <FloatingInput
          label="New Password"
          value={newPassword}
          onChangeText={(val) => {
            setNewPassword(val);
            if (fieldErrors.newPassword) {
              setFieldErrors((p) => ({ ...p, newPassword: '' }));
            }
          }}
          error={fieldErrors.newPassword}
          isPassword
          leftIcon={
            <Lock size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />

        <FloatingInput
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={(val) => {
            setConfirmPassword(val);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
            }
          }}
          error={fieldErrors.confirmPassword}
          isPassword
          leftIcon={
            <Lock size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />
      </View>
    </BottomSheetModal>
  );
}

export function ChangePasswordSheet(props: ChangePasswordSheetProps) {
  if (!props.visible) return null;
  return <ChangePasswordForm {...props} />;
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
