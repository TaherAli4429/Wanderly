import { zodResolver } from '@hookform/resolvers/zod';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertCircle, ArrowLeft, Lock, Mail, User } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CelebrationOverlay } from '@/components/animations/CelebrationOverlay';
import { StaggerView } from '@/components/animations/StaggerView';
import { Button, ButtonStatus } from '@/components/buttons/Button';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { IconButton } from '@/components/common/IconButton';
import { ToastBanner, ToastType } from '@/components/common/ToastBanner';
import { Checkbox } from '@/components/inputs/Checkbox';
import { FloatingInput, FloatingInputHandle } from '@/components/inputs/FloatingInput';
import { AUTH_HERO_IMAGES } from '@/constants/app';
import {
  PasswordMatchIndicator,
  PasswordStrengthMeter,
} from '@/features/auth/PasswordStrengthMeter';
import { TermsSheet } from '@/features/auth/TermsSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useAuthStore } from '@/store/useAuthStore';
import { useResponsive } from '@/utils/responsive';
import { LEGACY_EMAIL_REGEX, RegisterFormValues, registerSchema } from '@/utils/validation';

const REGISTER_WORDS = ['Create', 'Account'];

export default function RegisterScreen() {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, height, isTablet, maxContentWidth } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const registerUser = useAuthStore((s) => s.register);
  const clearError = useAuthStore((s) => s.clearError);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const emailRef = useRef<FloatingInputHandle>(null);
  const passwordRef = useRef<FloatingInputHandle>(null);
  const confirmPasswordRef = useRef<FloatingInputHandle>(null);

  const scrollToFocused = (targetY: number) => {
    if (height < 800) {
      scrollRef.current?.scrollTo({ y: targetY, animated: true });
    }
  };

  const [buttonStatus, setButtonStatus] = useState<ButtonStatus>('idle');
  const [termsVisible, setTermsVisible] = useState(false);
  const [termsShakeCount, setTermsShakeCount] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: false,
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const watchedName = useWatch({ control, name: 'fullName' }) ?? '';
  const watchedEmail = useWatch({ control, name: 'email' }) ?? '';
  const watchedPassword = useWatch({ control, name: 'password' }) ?? '';
  const watchedConfirmPassword = useWatch({ control, name: 'confirmPassword' }) ?? '';

  const isNameValid = watchedName.trim().length >= 2;
  const isEmailValid = LEGACY_EMAIL_REGEX.test(watchedEmail.trim());

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/login');
    }
  };

  const onInvalid = () => {
    if (!getValues('agreeToTerms')) {
      setTermsShakeCount((c) => c + 1);
    }
  };

  const onSubmit = async (values: RegisterFormValues) => {
    Keyboard.dismiss();
    clearError();
    setButtonStatus('loading');

    const ok = await registerUser({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
      confirmPassword: values.confirmPassword,
      termsAccepted: values.agreeToTerms,
      termsVersion: '1.0',
    });

    if (ok) {
      setButtonStatus('success');
      setShowCelebration(true);
      const currentUser = useAuthStore.getState().user;
      setToast({
        visible: true,
        message: `Account created successfully! Welcome, ${currentUser?.fullName ?? 'Traveler'}!`,
        type: 'success',
      });
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 900);
    } else {
      setButtonStatus('error');
      setToast({
        visible: true,
        message:
          useAuthStore.getState().errorMessage ??
          'Registration failed. Please check your details.',
        type: 'error',
      });
      setTimeout(() => setButtonStatus('idle'), 1200);
    }
  };

  const heroHeight = Math.min(Math.max(Math.round(height * 0.23), 152), 240);

  const scrollContent = (
    <Animated.ScrollView
      ref={scrollRef}
      bounces={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: Math.max(insets.bottom, spacing.xl),
      }}
    >
            {/* Editorial Photo Header */}
            <View style={[styles.hero, { height: heroHeight, backgroundColor: colors.navyAnchor }]}>
              <AppImage
                uri={AUTH_HERO_IMAGES.register}
                fallbackLabel="Wanderly Atolls"
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={['rgba(11, 27, 43, 0.35)', 'rgba(11, 27, 43, 0.74)']}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View
                style={[
                  styles.heroContent,
                  {
                    paddingTop: insets.top + spacing.xs,
                    paddingHorizontal: horizontalPadding,
                    paddingBottom: spacing.xxl,
                  },
                ]}
              >
                <IconButton
                  variant="translucent"
                  onPress={handleBack}
                  accessibilityLabel="Go back to login"
                >
                  <ArrowLeft
                    size={icons.sizes.md}
                    color={colors.onPhoto}
                    strokeWidth={icons.strokeWidth}
                  />
                </IconButton>

                <View>
                  <View style={styles.headlineWords}>
                    {REGISTER_WORDS.map((word, idx) => (
                      <Animated.View
                        key={word}
                        entering={
                          reducedMotion
                            ? undefined
                            : FadeInDown.delay(idx * 90)
                                .duration(motion.duration.slow)
                                .springify()
                                .damping(motion.spring.gentle.damping)
                        }
                        style={{ marginRight: 10 }}
                      >
                        <AppText variant={height < 700 ? 'h1' : 'display'} color="onPhoto">
                          {word}
                        </AppText>
                      </Animated.View>
                    ))}
                  </View>
                  <AppText
                    variant="bodySm"
                    color="onPhotoMuted"
                    style={{ marginTop: 4 }}
                  >
                    Start planning your next adventure.
                  </AppText>
                </View>
              </View>
            </View>

            {/* Form Sheet */}
            <Animated.View
              entering={
                reducedMotion
                  ? undefined
                  : FadeInDown.duration(motion.duration.slow)
                      .springify()
                      .damping(motion.spring.gentle.damping)
              }
              style={[
                styles.sheetBody,
                {
                  backgroundColor: colors.background,
                  borderTopLeftRadius: radius.md,
                  borderTopRightRadius: radius.md,
                  paddingHorizontal: horizontalPadding,
                  paddingTop: spacing.xl,
                  maxWidth: isTablet ? maxContentWidth : undefined,
                  width: '100%',
                  alignSelf: 'center',
                },
              ]}
            >
              {toast.visible ? (
                <View style={{ marginBottom: spacing.md }}>
                  <ToastBanner
                    visible={toast.visible}
                    message={toast.message}
                    type={toast.type}
                    onDismiss={() => setToast((prev) => ({ ...prev, visible: false }))}
                  />
                </View>
              ) : null}

              <View style={{ gap: spacing.md }}>
                <StaggerView index={0}>
                  <Controller
                    control={control}
                    name="fullName"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        label="Full Name"
                        placeholder="John Doe"
                        value={value}
                        onChangeText={onChange}
                        onFocus={() => scrollToFocused(24)}
                        onBlur={onBlur}
                        error={errors.fullName?.message}
                        isValid={isNameValid}
                        autoCapitalize="words"
                        autoComplete="name"
                        textContentType="name"
                        returnKeyType="next"
                        onSubmitEditing={() => emailRef.current?.focus()}
                        leftIcon={
                          <User
                            size={icons.sizes.md}
                            color={colors.textMuted}
                            strokeWidth={icons.strokeWidth}
                          />
                        }
                      />
                    )}
                  />
                </StaggerView>

                <StaggerView index={1}>
                  <Controller
                    control={control}
                    name="email"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        ref={emailRef}
                        label="Email Address"
                        placeholder="name@example.com"
                        value={value}
                        onChangeText={onChange}
                        onFocus={() => scrollToFocused(92)}
                        onBlur={onBlur}
                        error={errors.email?.message}
                        isValid={isEmailValid}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        textContentType="emailAddress"
                        returnKeyType="next"
                        onSubmitEditing={() => passwordRef.current?.focus()}
                        leftIcon={
                          <Mail
                            size={icons.sizes.md}
                            color={colors.textMuted}
                            strokeWidth={icons.strokeWidth}
                          />
                        }
                      />
                    )}
                  />
                </StaggerView>

                <StaggerView index={2}>
                  <Controller
                    control={control}
                    name="password"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <View>
                        <FloatingInput
                          ref={passwordRef}
                          label="Password"
                          placeholder="At least 8 characters"
                          value={value}
                          onChangeText={onChange}
                          onFocus={() => scrollToFocused(168)}
                          onBlur={onBlur}
                          error={errors.password?.message}
                          isPassword
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoComplete="new-password"
                          textContentType="newPassword"
                          returnKeyType="next"
                          onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                          leftIcon={
                            <Lock
                              size={icons.sizes.md}
                              color={colors.textMuted}
                              strokeWidth={icons.strokeWidth}
                            />
                          }
                        />
                        <PasswordStrengthMeter password={watchedPassword} />
                      </View>
                    )}
                  />
                </StaggerView>

                <StaggerView index={3}>
                  <Controller
                    control={control}
                    name="confirmPassword"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <View>
                        <FloatingInput
                          ref={confirmPasswordRef}
                          label="Confirm Password"
                          placeholder="Re-enter your password"
                          value={value}
                          onChangeText={onChange}
                          onFocus={() => scrollToFocused(248)}
                          onBlur={onBlur}
                          error={errors.confirmPassword?.message}
                          isPassword
                          autoCapitalize="none"
                          autoCorrect={false}
                          textContentType="newPassword"
                          returnKeyType="done"
                          onSubmitEditing={() => {
                            void handleSubmit(onSubmit, onInvalid)();
                          }}
                          leftIcon={
                            <Lock
                              size={icons.sizes.md}
                              color={colors.textMuted}
                              strokeWidth={icons.strokeWidth}
                            />
                          }
                        />
                        {!errors.confirmPassword?.message ? (
                          <PasswordMatchIndicator
                            password={watchedPassword}
                            confirmPassword={watchedConfirmPassword}
                          />
                        ) : null}
                      </View>
                    )}
                  />
                </StaggerView>
              </View>

              {/* Terms & Conditions Checkbox + Scroll-Progress Bottom Sheet */}
              <StaggerView index={4} style={{ marginTop: spacing.md }}>
                <Controller
                  control={control}
                  name="agreeToTerms"
                  render={({ field: { onChange, value } }) => (
                    <Checkbox
                      checked={value}
                      onChange={(next) => {
                        onChange(next);
                        if (next) clearErrors('agreeToTerms');
                      }}
                      error={Boolean(errors.agreeToTerms)}
                      shakeTrigger={termsShakeCount}
                      accessibilityLabel="Agree to Terms and Conditions"
                      renderLabel={() => (
                        <Pressable
                          onPress={() => setTermsVisible(true)}
                          hitSlop={4}
                          accessibilityRole="button"
                          accessibilityLabel="Open Terms and Conditions"
                          style={styles.termsTextWrap}
                        >
                          <AppText variant="bodySm" color="secondary">
                            I agree to the{' '}
                            <AppText
                              variant="bodySm"
                              color="brand"
                              weight="semibold"
                              style={styles.termsLink}
                            >
                              Terms &amp; Conditions
                            </AppText>
                            {' '}and Privacy Policy
                          </AppText>
                        </Pressable>
                      )}
                    />
                  )}
                />

                {errors.agreeToTerms?.message ? (
                  <Animated.View
                    entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
                    style={[styles.termsErrorRow, { marginTop: spacing.xxs }]}
                    accessible
                    accessibilityLiveRegion="polite"
                  >
                    <AlertCircle
                      size={14}
                      color={colors.error}
                      strokeWidth={icons.strokeWidth}
                    />
                    <AppText
                      variant="caption"
                      color="error"
                      style={{ marginLeft: spacing.xxs, flex: 1 }}
                    >
                      {errors.agreeToTerms.message}
                    </AppText>
                  </Animated.View>
                ) : null}
              </StaggerView>

              <StaggerView index={5} style={{ marginTop: spacing.lg }}>
                <Button
                  label="Create Account"
                  size="lg"
                  shimmer
                  morphOnLoad
                  status={buttonStatus}
                  onPress={handleSubmit(onSubmit, onInvalid)}
                />
              </StaggerView>

              {/* Footer Link to Login */}
              <StaggerView index={6} style={[styles.footerRow, { marginTop: spacing.xl }]}>
                <AppText variant="bodySm" color="secondary">
                  Already have an account?{' '}
                </AppText>
                <Pressable
                  onPress={handleBack}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Login"
                  style={styles.footerAction}
                >
                  <AppText
                    variant="bodySm"
                    color="brand"
                    weight="semibold"
                    style={styles.termsLink}
                  >
                    Login
                  </AppText>
                </Pressable>
              </StaggerView>
            </Animated.View>
    </Animated.ScrollView>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {Platform.OS === 'web' ? (
          scrollContent
        ) : (
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            {scrollContent}
          </TouchableWithoutFeedback>
        )}
      </KeyboardAvoidingView>

      <TermsSheet
        visible={termsVisible}
        onClose={() => setTermsVisible(false)}
        onAccept={() => {
          setValue('agreeToTerms', true, { shouldValidate: true });
          clearErrors('agreeToTerms');
        }}
      />

      <CelebrationOverlay
        visible={showCelebration}
        onFinish={() => setShowCelebration(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hero: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  headlineWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sheetBody: {
    flex: 1,
    marginTop: -24,
  },
  termsTextWrap: {
    minHeight: 44,
    justifyContent: 'center',
  },
  termsLink: {
    textDecorationLine: 'underline',
  },
  termsErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
