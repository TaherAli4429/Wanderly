import { KeyRound, Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonStatus } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { ToastBanner } from '@/components/common/ToastBanner';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/useAuthStore';
import { forgotPasswordSchema } from '@/utils/validation';

interface ForgotPasswordSheetProps {
  visible: boolean;
  initialEmail: string;
  onClose: () => void;
}

function ForgotPasswordForm({
  initialEmail,
  onClose,
}: {
  initialEmail: string;
  onClose: () => void;
}) {
  const { colors, radius, spacing, icons } = useAppTheme();
  const forgotPassword = useAuthStore((s) => s.forgotPassword);

  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | undefined>(undefined);
  const [sendStatus, setSendStatus] = useState<ButtonStatus>('idle');
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [previewCode, setPreviewCode] = useState<string | undefined>(undefined);

  const handleSend = async () => {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter a valid email address');
      setSendStatus('error');
      setTimeout(() => setSendStatus('idle'), 700);
      return;
    }

    setError(undefined);
    setSendStatus('loading');
    const res = await forgotPassword(parsed.data.email);

    if (res.ok) {
      setSendStatus('success');
      setResultMessage(res.message);
      setPreviewCode(res.previewNotice);
    } else {
      setSendStatus('error');
      setError(res.message);
      setTimeout(() => setSendStatus('idle'), 900);
    }
  };

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title="Reset Password"
      subtitle="Enter your registered email address to generate reset instructions."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={sendStatus === 'loading'}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label={resultMessage ? 'Done' : 'Send Reset Link'}
              variant="primary"
              shimmer={!resultMessage}
              morphOnLoad
              status={resultMessage ? 'success' : sendStatus}
              onPress={resultMessage ? onClose : handleSend}
            />
          </View>
        </View>
      }
    >
      <View
        style={[
          styles.infoBanner,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.md,
            padding: spacing.md,
            marginBottom: spacing.md,
          },
        ]}
      >
        <KeyRound size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
        <AppText variant="bodySmall" color="secondary" style={{ flex: 1, marginLeft: spacing.sm }}>
          {email.trim().length > 0
            ? `Requesting password reset for ${email.trim()}. Tap Send Reset Link to generate instructions.`
            : 'Please enter your registered email address to request reset instructions.'}
        </AppText>
      </View>

      <FloatingInput
        label="Email Address"
        value={email}
        onChangeText={(val) => {
          setEmail(val);
          if (error) setError(undefined);
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={handleSend}
        placeholder="name@example.com"
        leftIcon={
          <Mail size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
        }
      />

      {resultMessage ? (
        <View style={{ marginTop: spacing.md }}>
          <ToastBanner
            visible
            type="success"
            durationMs={0}
            message={previewCode ? `${resultMessage} (${previewCode})` : resultMessage}
            onDismiss={() => setResultMessage(null)}
          />
        </View>
      ) : null}
    </BottomSheetModal>
  );
}

export function ForgotPasswordSheet({
  visible,
  initialEmail,
  onClose,
}: ForgotPasswordSheetProps) {
  if (!visible) return null;
  return <ForgotPasswordForm initialEmail={initialEmail} onClose={onClose} />;
}

const styles = StyleSheet.create({
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
