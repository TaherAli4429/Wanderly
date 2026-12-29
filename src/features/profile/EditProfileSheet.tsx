import { Mail, MapPin, User as UserIcon } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonStatus } from '@/components/buttons/Button';
import { ToastBanner } from '@/components/common/ToastBanner';
import { FloatingInput } from '@/components/inputs/FloatingInput';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/useAuthStore';
import { User } from '@/types';
import { editProfileSchema } from '@/utils/validation';

interface EditProfileSheetProps {
  visible: boolean;
  user: User | null;
  onClose: () => void;
  onSaved: () => void;
}

function EditProfileForm({
  user,
  onClose,
  onSaved,
}: Omit<EditProfileSheetProps, 'visible'>) {
  const { colors, spacing, icons } = useAppTheme();
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [homeCity, setHomeCity] = useState(user?.homeCity ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<ButtonStatus>('idle');

  const handleSave = async () => {
    const parsed = editProfileSchema.safeParse({ fullName, email, homeCity, bio });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'fullName');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 700);
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setSaveStatus('loading');
    const ok = await updateProfile({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      homeCity: parsed.data.homeCity,
      bio: parsed.data.bio,
    });
    if (ok) {
      setSaveStatus('success');
      setTimeout(() => {
        onSaved();
        onClose();
      }, 450);
    } else {
      const apiError =
        useAuthStore.getState().errorMessage ?? 'Unable to update your profile.';
      setServerError(apiError);
      if (apiError.toLowerCase().includes('email')) {
        setFieldErrors((prev) => ({ ...prev, email: apiError }));
      }
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 900);
    }
  };

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title="Edit Profile"
      subtitle="Updates are synced to your Wanderly account."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={saveStatus === 'loading'}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label="Save Changes"
              variant="primary"
              shimmer
              morphOnLoad
              status={saveStatus}
              onPress={() => {
                void handleSave();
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
          label="Full Name"
          value={fullName}
          onChangeText={(val) => {
            setFullName(val);
            if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: '' }));
          }}
          error={fieldErrors.fullName}
          autoCapitalize="words"
          leftIcon={
            <UserIcon size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />

        <FloatingInput
          label="Email Address"
          value={email}
          onChangeText={(val) => {
            setEmail(val);
            if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
          }}
          error={fieldErrors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          leftIcon={
            <Mail size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />

        <FloatingInput
          label="Home City"
          value={homeCity}
          onChangeText={setHomeCity}
          placeholder="e.g. San Francisco"
          leftIcon={
            <MapPin size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
          }
        />

        <FloatingInput
          label="Traveler Bio"
          value={bio}
          onChangeText={setBio}
          error={fieldErrors.bio}
          placeholder="Favorite travel rhythm or style"
        />
      </View>
    </BottomSheetModal>
  );
}

export function EditProfileSheet(props: EditProfileSheetProps) {
  if (!props.visible) return null;
  return <EditProfileForm {...props} />;
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
