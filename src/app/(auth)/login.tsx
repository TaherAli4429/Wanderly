import { zodResolver } from '@hookform/resolvers/zod';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Lock, Mail, ShieldCheck, User } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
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
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StaggerView } from '@/components/animations/StaggerView';
import { MeridianMark } from '@/components/brand/MeridianMark';
import { Button, ButtonStatus } from '@/components/buttons/Button';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { ToastBanner, ToastType } from '@/components/common/ToastBanner';
import { Checkbox } from '@/components/inputs/Checkbox';
import { FloatingInput, FloatingInputHandle } from '@/components/inputs/FloatingInput';
import { AUTH_HERO_IMAGES } from '@/constants/app';
import { ForgotPasswordSheet } from '@/features/auth/ForgotPasswordSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useAuthStore } from '@/store/useAuthStore';
import { useResponsive } from '@/utils/responsive';
import { LEGACY_EMAIL_REGEX, LoginFormValues, loginSchema } from '@/utils/validation';

const WELCOME_WORDS = ['Welcome', 'Back'];

export default function LoginScreen() {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, height, isTablet, maxContentWidth } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const login = useAuthStore((s) => s.login);
  const rememberedEmail = useAuthStore((s) => s.rememberedEmail);
  const storedRememberMe = useAuthStore((s) => s.rememberMe);
  const authError = useAuthStore((s) => s.errorMessage);
  const clearError = useAuthStore((s) => s.clearError);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const passwordInputRef = useRef<FloatingInputHandle>(null);

  const scrollToFocused = (targetY: number) => {
    if (height < 780) {
      scrollRef.current?.scrollTo({ y: targetY, animated: true });
    }
  };

  const [loginMode, setLoginMode] = useState<'customer' | 'admin'>('customer');
  const [buttonStatus, setButtonStatus] = useState<ButtonStatus>('idle');
  const [forgotVisible, setForgotVisible] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const scrollY = useSharedValue(0);
  const kenBurns = useSharedValue(1);

  useEffect(() => {
    if (!reducedMotion) {
      kenBurns.set(
        withTiming(1.08, {
          duration: 5000,
          easing: motion.easing.decelerate,
        })
      );
    }
  }, [kenBurns, motion.easing.decelerate, reducedMotion]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.set(e.contentOffset.y);
    },
  });

  const heroParallaxStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    const translateY = interpolate(scrollY.value, [-100, 0, 220], [-30, 0, 65], Extrapolation.CLAMP);
    const scale = interpolate(scrollY.value, [-120, 0], [1.12, kenBurns.value], Extrapolation.CLAMP);
    return {
      transform: [{ translateY }, { scale }],
    };
  });

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: rememberedEmail,
      password: '',
      rememberMe: storedRememberMe,
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const watchedEmail = useWatch({ control, name: 'email' }) ?? '';
  const isEmailValid = LEGACY_EMAIL_REGEX.test(watchedEmail.trim());

  useEffect(() => {
    if (rememberedEmail) {
      setValue('email', rememberedEmail);
    }
    setValue('rememberMe', storedRememberMe);
  }, [rememberedEmail, setValue, storedRememberMe]);

  const showToast = (message: string, type: ToastType) => {
    setToast({ visible: true, message, type });
  };

  const onSubmit = async (values: LoginFormValues) => {
    Keyboard.dismiss();
    clearError();
    setButtonStatus('loading');

    const isAdminMode = loginMode === 'admin';
    const ok = await login({
      email: values.email,
      password: values.password,
      rememberMe: values.rememberMe,
      requireAdmin: isAdminMode,
    });

    if (ok) {
      setButtonStatus('success');
      const currentUser = useAuthStore.getState().user;
      showToast(
        `Welcome back, ${currentUser?.fullName ?? 'Traveler'}!`,
        'success'
      );
      setTimeout(() => {
        router.replace(currentUser?.isAdmin ? '/(admin)' : '/(tabs)');
      }, 420);
    } else {
      setButtonStatus('error');
      const errMsg =
        useAuthStore.getState().errorMessage ??
        'Login failed. Please check your credentials.';
      showToast(errMsg, 'error');
      setTimeout(() => setButtonStatus('idle'), 1200);
    }
  };

  const heroHeight = Math.min(Math.max(Math.round(height * 0.27), 164), 288);

  const scrollContent = (
    <Animated.ScrollView
      ref={scrollRef}
      bounces={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      onScroll={scrollHandler}
      scrollEventThrottle={16}
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: Math.max(insets.bottom, spacing.xl),
      }}
    >
            {/* Editorial Parallax Photo Header */}
            <View style={[styles.hero, { height: heroHeight, backgroundColor: colors.navyAnchor }]}>
              <Animated.View style={[StyleSheet.absoluteFill, heroParallaxStyle]}>
                <AppImage
                  uri={AUTH_HERO_IMAGES.login}
                  fallbackLabel="Wanderly Coastline"
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>

              <LinearGradient
                colors={['rgba(11, 27, 43, 0.38)', 'rgba(11, 27, 43, 0.72)']}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />

              <View
                style={[
                  styles.heroContent,
                  {
                    paddingTop: insets.top + spacing.md,
                    paddingHorizontal: horizontalPadding,
                    paddingBottom: spacing.xxl,
                  },
                ]}
              >
                <View style={styles.brandBadge}>
                  <MeridianMark size={28} animated color={colors.onPhoto} accentColor={colors.onPhotoAccent} />
                  <AppText
                    variant="label"
                    color="onPhoto"
                    style={{ marginLeft: spacing.xs }}
                  >
                    WANDERLY
                  </AppText>
                </View>

                <View>
                  <View style={styles.headlineWords}>
                    {WELCOME_WORDS.map((word, idx) => (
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
                    Your next adventure starts here.
                  </AppText>
                </View>
              </View>
            </View>

            {/* Raised Form Sheet */}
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
              ) : authError ? (
                <View style={{ marginBottom: spacing.md }}>
                  <ToastBanner
                    visible
                    message={authError}
                    type="error"
                    onDismiss={clearError}
                  />
                </View>
              ) : null}

              {/* Role Selector: Customer Login / Admin Login */}
              <View
                style={[
                  styles.roleSelector,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                    marginBottom: spacing.md,
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    setLoginMode('customer');
                    clearError();
                    setToast((prev) => ({ ...prev, visible: false }));
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: loginMode === 'customer' }}
                  accessibilityLabel="Customer Login"
                  style={[
                    styles.roleOption,
                    {
                      borderRadius: radius.full,
                      backgroundColor:
                        loginMode === 'customer' ? colors.surface : 'transparent',
                    },
                  ]}
                >
                  <User
                    size={15}
                    color={loginMode === 'customer' ? colors.primary : colors.textMuted}
                    strokeWidth={icons.strokeWidth}
                  />
                  <AppText
                    variant="bodySm"
                    weight="semibold"
                    style={{
                      marginLeft: 6,
                      color:
                        loginMode === 'customer' ? colors.primary : colors.textSecondary,
                    }}
                  >
                    Customer Login
                  </AppText>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setLoginMode('admin');
                    clearError();
                    setToast((prev) => ({ ...prev, visible: false }));
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: loginMode === 'admin' }}
                  accessibilityLabel="Admin Login"
                  style={[
                    styles.roleOption,
                    {
                      borderRadius: radius.full,
                      backgroundColor:
                        loginMode === 'admin' ? colors.surface : 'transparent',
                    },
                  ]}
                >
                  <ShieldCheck
                    size={15}
                    color={loginMode === 'admin' ? colors.primary : colors.textMuted}
                    strokeWidth={icons.strokeWidth}
                  />
                  <AppText
                    variant="bodySm"
                    weight="semibold"
                    style={{
                      marginLeft: 6,
                      color:
                        loginMode === 'admin' ? colors.primary : colors.textSecondary,
                    }}
                  >
                    Admin Login
                  </AppText>
                </Pressable>
              </View>

              <View style={{ gap: spacing.md }}>
                <StaggerView index={0}>
                  <Controller
                    control={control}
                    name="email"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        label="Email Address"
                        placeholder="name@example.com"
                        value={value}
                        onChangeText={onChange}
                        onFocus={() => scrollToFocused(48)}
                        onBlur={onBlur}
                        error={errors.email?.message}
                        isValid={isEmailValid}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        textContentType="emailAddress"
                        returnKeyType="next"
                        onSubmitEditing={() => passwordInputRef.current?.focus()}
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

                <StaggerView index={1}>
                  <Controller
                    control={control}
                    name="password"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        ref={passwordInputRef}
                        label="Password"
                        placeholder="Enter your password"
                        value={value}
                        onChangeText={onChange}
                        onFocus={() => scrollToFocused(124)}
                        onBlur={onBlur}
                        error={errors.password?.message}
                        isPassword
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="password"
                        textContentType="password"
                        returnKeyType="done"
                        onSubmitEditing={() => {
                          void handleSubmit(onSubmit)();
                        }}
                        leftIcon={
                          <Lock
                            size={icons.sizes.md}
                            color={colors.textMuted}
                            strokeWidth={icons.strokeWidth}
                          />
                        }
                      />
                    )}
                  />
                </StaggerView>
              </View>

              {/* Remember Me & Forgot Password */}
              <StaggerView index={2} style={[styles.optionsRow, { marginTop: spacing.xs }]}>
                <View style={styles.rememberWrap}>
                  <Controller
                    control={control}
                    name="rememberMe"
                    render={({ field: { onChange, value } }) => (
                      <Checkbox
                        checked={value}
                        onChange={onChange}
                        label="Remember Me"
                        accessibilityLabel="Remember Me"
                      />
                    )}
                  />
                </View>

                <Pressable
                  onPress={() => setForgotVisible(true)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Forgot Password"
                  style={styles.forgotButton}
                >
                  <AppText variant="bodySm" color="brand" weight="semibold">
                    Forgot Password?
                  </AppText>
                </Pressable>
              </StaggerView>

              <StaggerView index={3} style={{ marginTop: spacing.lg }}>
                <Button
                  label={loginMode === 'admin' ? 'Admin Login' : 'Log In'}
                  size="lg"
                  shimmer
                  morphOnLoad
                  status={buttonStatus}
                  onPress={handleSubmit(onSubmit)}
                />
              </StaggerView>

              {/* Footer Link to Registration */}
              <StaggerView index={4} style={[styles.footerRow, { marginTop: spacing.xl }]}>
                <AppText variant="bodySm" color="secondary">
                  Don&apos;t have an account?{' '}
                </AppText>
                <Pressable
                  onPress={() => router.push('/(auth)/register')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Sign Up"
                  style={styles.footerAction}
                >
                  <AppText
                    variant="bodySm"
                    color="brand"
                    weight="semibold"
                    style={styles.signUpUnderline}
                  >
                    Sign Up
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

      <ForgotPasswordSheet
        visible={forgotVisible}
        initialEmail={getValues('email')}
        onClose={() => setForgotVisible(false)}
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
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headlineWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sheetBody: {
    flex: 1,
    marginTop: -24,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rememberWrap: {
    flex: 1,
  },
  forgotButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: 8,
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
  signUpUnderline: {
    textDecorationLine: 'underline',
  },
  roleSelector: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 4,
  },
  roleOption: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
