import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeft,
  Compass,
  Layers,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AnimatedLogo,
  AppText,
  Badge,
  BottomSheet,
  BrandLoader,
  Button,
  ButtonStatus,
  Card,
  CardSkeleton,
  Checkbox,
  Chip,
  HeartButton,
  IconButton,
  ImageWithFallback,
  Input,
  JourneyLine,
  ListRowSkeleton,
  ScreenWrapper,
  StaggerView,
  Toast,
  ToastType,
} from '@/components';
import { useAppTheme } from '@/hooks/useAppTheme';
import { MOCK_DESTINATIONS } from '@/mocks/destinations';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { formatCurrency } from '@/utils/format';

const CATEGORIES = ['All', 'Beaches', 'Mountains', 'Cultural'];

function SectionHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <AppText variant="label" color="muted">
        {eyebrow}
      </AppText>
      <AppText variant="h2" style={{ marginTop: 2 }}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="bodySm" color="secondary" style={{ marginTop: 4 }}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

export default function ComponentShowcaseScreen() {
  const { colors, icons, isDark, radius, spacing } = useAppTheme();
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);

  const [logoReplayKey, setLogoReplayKey] = useState(0);
  const [journeyStep, setJourneyStep] = useState(1);

  const [buttonStatus, setButtonStatus] = useState<ButtonStatus>('idle');
  const [emailText, setEmailText] = useState('clara@wanderly.travel');
  const [errorFieldText, setErrorFieldText] = useState('bad-email');
  const [showFieldError, setShowFieldError] = useState(true);
  const [passwordText, setPasswordText] = useState('Wanderly2026');

  const [checkedA, setCheckedA] = useState(true);
  const [checkedB, setCheckedB] = useState(false);
  const [checkboxShake, setCheckboxShake] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [liked, setLiked] = useState(false);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const sampleDest = MOCK_DESTINATIONS[0];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/onboarding');
    }
  };

  const cycleButtonStatus = () => {
    setButtonStatus('loading');
    setTimeout(() => {
      setButtonStatus('success');
      setTimeout(() => setButtonStatus('idle'), 1100);
    }, 950);
  };

  return (
    <ScreenWrapper scrollable keyboardAware surface="background">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <StaggerView index={0}>
        <View style={[styles.topBar, { marginBottom: spacing.md }]}>
          <IconButton
            onPress={handleBack}
            variant="surface"
            accessibilityLabel="Back"
          >
            <ArrowLeft
              size={icons.sizes.md}
              color={colors.textPrimary}
              strokeWidth={icons.strokeWidth}
            />
          </IconButton>
          <View style={{ flex: 1, marginHorizontal: spacing.sm }}>
            <AppText variant="label" color="accent">
              PHASE 0 KIT
            </AppText>
            <AppText variant="h2" numberOfLines={1}>
              Component Showcase
            </AppText>
          </View>
          <IconButton
            onPress={() => setThemePreference(isDark ? 'light' : 'dark')}
            variant="surface"
            accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          >
            {isDark ? (
              <Sun size={icons.sizes.md} color={colors.star} strokeWidth={icons.strokeWidth} />
            ) : (
              <Moon size={icons.sizes.md} color={colors.navyAnchor} strokeWidth={icons.strokeWidth} />
            )}
          </IconButton>
        </View>
      </StaggerView>

      {toast.visible ? (
        <View style={{ marginBottom: spacing.md }}>
          <Toast
            visible={toast.visible}
            message={toast.message}
            type={toast.type}
            onDismiss={() => setToast((p) => ({ ...p, visible: false }))}
          />
        </View>
      ) : null}

      <View style={{ gap: spacing.xl }}>
        {/* 1. Tokens: Color & Typography */}
        <StaggerView index={1}>
          <SectionHeader
            eyebrow="01 • TOKENS"
            title="Palette & Typography"
            subtitle="Centralized light & dark roles with Fraunces serif + Plus Jakarta Sans."
          />
          <Card radiusKey="md" elevation="sm" style={{ padding: spacing.md, gap: spacing.md }}>
            <View style={[styles.swatchGrid, { gap: spacing.xs }]}>
              {[
                { label: 'Navy', color: colors.navyAnchor },
                { label: 'Teal', color: colors.primary },
                { label: 'Coral', color: colors.accent },
                { label: 'Sand', color: colors.surfaceMuted },
                { label: 'Success', color: colors.success },
                { label: 'Error', color: colors.error },
              ].map((sw) => (
                <View key={sw.label} style={styles.swatchItem}>
                  <View
                    style={[
                      styles.swatchBox,
                      {
                        backgroundColor: sw.color,
                        borderColor: colors.border,
                        borderRadius: radius.xs,
                      },
                    ]}
                  />
                  <AppText variant="caption" color="secondary" style={{ marginTop: 4 }}>
                    {sw.label}
                  </AppText>
                </View>
              ))}
            </View>

            <JourneyLine label="TYPE SCALE" />

            <View style={{ gap: spacing.xxs }}>
              <AppText variant="display">Display 40</AppText>
              <AppText variant="h1">Heading H1 32</AppText>
              <AppText variant="h2">Heading H2 26</AppText>
              <AppText variant="h3">Section Title H3 20</AppText>
              <AppText variant="bodyLg" color="secondary">
                Editorial Lead Body 17
              </AppText>
              <AppText variant="body" color="secondary">
                Standard Body Copy 15 — clean reading rhythm.
              </AppText>
              <AppText variant="bodySm" color="muted">
                Supporting Meta BodySm 13 • Tabular price next line
              </AppText>
              <View style={styles.rowBetween}>
                <AppText variant="price" color="brand">
                  {formatCurrency(1480)}
                </AppText>
                <AppText variant="caption" color="muted">
                  Caption 11 / 14
                </AppText>
              </View>
            </View>
          </Card>
        </StaggerView>

        {/* 2. Brand Identity */}
        <StaggerView index={2}>
          <SectionHeader
            eyebrow="02 • SIGNATURE MOTIF"
            title="Meridian Logo, Journey Line & Loader"
          />
          <Card radiusKey="md" elevation="sm" style={{ padding: spacing.lg, gap: spacing.md }}>
            <AnimatedLogo
              size="md"
              showWordmark
              showTagline
              animated
              replayKey={logoReplayKey}
            />
            <View style={styles.centeredRow}>
              <Button
                label="Replay Logo Reveal"
                size="sm"
                variant="outline"
                fullWidth={false}
                onPress={() => setLogoReplayKey((k) => k + 1)}
                leftIcon={
                  <RefreshCw
                    size={icons.sizes.sm}
                    color={colors.textPrimary}
                    strokeWidth={icons.strokeWidth}
                  />
                }
              />
            </View>

            <JourneyLine label="DAY ITINERARY ROUTE" />

            <View style={[styles.rowBetween, { paddingHorizontal: spacing.sm }]}>
              <JourneyLine orientation="vertical" steps={3} activeStep={journeyStep} />
              <View style={{ flex: 1, marginLeft: spacing.md, gap: spacing.xs }}>
                <AppText variant="label" color="accent">
                  ACTIVE WAYPOINT: STEP {journeyStep + 1} OF 3
                </AppText>
                <AppText variant="bodySm" color="secondary">
                  Vertical JourneyLine renders compass waypoints with animated route progress.
                </AppText>
                <Button
                  label="Advance Waypoint"
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  onPress={() => setJourneyStep((s) => (s + 1) % 3)}
                />
              </View>
              <BrandLoader size={30} caption="Syncing" />
            </View>
          </Card>
        </StaggerView>

        {/* 3. Buttons */}
        <StaggerView index={3}>
          <SectionHeader
            eyebrow="03 • ACTIONS"
            title="Buttons & Morph States"
            subtitle="56 / 48 / 40pt heights, spring press scale, shimmer, morph-to-loader, success & error shake."
          />
          <Card radiusKey="md" elevation="sm" style={{ padding: spacing.md, gap: spacing.sm }}>
            <Button
              label="Primary Shimmer + Morph CTA"
              variant="primary"
              size="lg"
              shimmer
              morphOnLoad
              status={buttonStatus}
              onPress={cycleButtonStatus}
              rightIcon={
                <Sparkles
                  size={icons.sizes.sm}
                  color={colors.onPrimary}
                  strokeWidth={icons.strokeWidth}
                />
              }
            />
            <View style={[styles.wrapRow, { gap: spacing.xs }]}>
              <Button
                label="Error Shake"
                size="sm"
                variant="destructive"
                fullWidth={false}
                status={buttonStatus === 'error' ? 'error' : 'idle'}
                onPress={() => {
                  setButtonStatus('error');
                  setTimeout(() => setButtonStatus('idle'), 900);
                }}
              />
              <Button
                label="Disabled"
                size="sm"
                variant="primary"
                disabled
                fullWidth={false}
                onPress={() => undefined}
              />
              <Button
                label="Secondary M"
                size="md"
                variant="secondary"
                fullWidth={false}
                onPress={() =>
                  setToast({
                    visible: true,
                    message: 'Secondary action tapped cleanly.',
                    type: 'info',
                  })
                }
              />
              <Button
                label="Outline"
                size="sm"
                variant="outline"
                fullWidth={false}
                onPress={() => setSheetVisible(true)}
              />
              <Button
                label="Ghost Link"
                size="sm"
                variant="ghost"
                fullWidth={false}
                onPress={() =>
                  setToast({
                    visible: true,
                    message: 'Ghost action link tapped cleanly.',
                    type: 'info',
                  })
                }
              />
            </View>
          </Card>
        </StaggerView>

        {/* 4. Floating Inputs */}
        <StaggerView index={4}>
          <SectionHeader
            eyebrow="04 • FORM CONTROLS"
            title="Floating Inputs & Validation States"
            subtitle="58pt height, animated focus ring, valid tick draw, error shake, and password eye morph."
          />
          <Card radiusKey="md" elevation="sm" style={{ padding: spacing.md, gap: spacing.md }}>
            <Input
              label="Valid Email State"
              value={emailText}
              onChangeText={setEmailText}
              isValid={emailText.includes('@') && emailText.includes('.')}
              leftIcon={
                <Mail size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
              }
              helperText="Shows animated green check tick when valid."
            />

            <Input
              label="Error Shake State"
              value={errorFieldText}
              onChangeText={(txt) => {
                setErrorFieldText(txt);
                setShowFieldError(true);
              }}
              error={showFieldError ? 'Please enter a valid email address' : undefined}
              leftIcon={
                <Mail size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
              }
            />
            <Button
              label={showFieldError ? 'Clear Field Error' : 'Trigger Error Shake'}
              size="sm"
              variant="outline"
              fullWidth={false}
              onPress={() => setShowFieldError((v) => !v)}
            />

            <Input
              label="Password Field"
              value={passwordText}
              onChangeText={setPasswordText}
              isPassword
              leftIcon={
                <Lock size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
              }
            />
          </Card>
        </StaggerView>

        {/* 5. Checkboxes, Chips, Badges & Micro-Interactions */}
        <StaggerView index={5}>
          <SectionHeader
            eyebrow="05 • SELECTION & SIGNALS"
            title="Checkboxes, Chips, Badges & Heart"
          />
          <Card radiusKey="md" elevation="sm" style={{ padding: spacing.md, gap: spacing.md }}>
            <Checkbox
              checked={checkedA}
              onChange={setCheckedA}
              label="Remember Me (spring box + stroke-drawn check + ripple)"
            />
            <View style={[styles.rowBetween, { alignItems: 'center' }]}>
              <View style={{ flex: 1 }}>
                <Checkbox
                  checked={checkedB}
                  onChange={setCheckedB}
                  error={!checkedB && checkboxShake > 0}
                  shakeTrigger={checkboxShake}
                  label="Terms Acceptance Gate"
                />
              </View>
              <Button
                label="Test Shake"
                size="sm"
                variant="outline"
                fullWidth={false}
                onPress={() => setCheckboxShake((c) => c + 1)}
              />
            </View>

            <View style={[styles.wrapRow, { gap: spacing.xs }]}>
              {CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  selected={selectedCategory === cat}
                  onPress={() => setSelectedCategory(cat)}
                />
              ))}
            </View>

            <View style={[styles.wrapRow, { gap: spacing.xs }]}>
              <Badge label="Featured" variant="accent" dot />
              <Badge label="Confirmed" variant="success" dot />
              <Badge label="Teal Brand" variant="primary" />
              <Badge label="Warning" variant="warning" size="sm" />
              <Badge label="Error Alert" variant="error" size="sm" />
              <Badge label="Photo Pill" variant="photo" size="sm" />
              <Badge label="Neutral" variant="neutral" size="sm" />
              <HeartButton
                saved={liked}
                onToggle={() => setLiked((v) => !v)}
                destinationName="Showcase sample"
                translucent={false}
              />
            </View>
          </Card>
        </StaggerView>

        {/* 6. Images, Fallbacks & Skeleton Shimmers */}
        <StaggerView index={6}>
          <SectionHeader
            eyebrow="06 • MEDIA & LOADING"
            title="ImageWithFallback & Skeletons"
          />
          <View style={[styles.mediaPair, { gap: spacing.sm }]}>
            <View style={{ flex: 1 }}>
              <ImageWithFallback
                uri={sampleDest.imageUrl}
                blurhash={sampleDest.blurhash}
                fallbackLabel={sampleDest.name}
                aspectRatio={4 / 3}
                radiusKey="md"
                accessibilityLabel="Loaded destination sample"
              />
              <AppText variant="caption" color="secondary" style={{ marginTop: 6 }}>
                Loaded with Blurhash
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <ImageWithFallback
                uri=""
                fallbackLabel="Offline Fallback"
                aspectRatio={4 / 3}
                radiusKey="md"
                accessibilityLabel="Local vector artwork fallback"
              />
              <AppText variant="caption" color="secondary" style={{ marginTop: 6 }}>
                Local Vector Fallback
              </AppText>
            </View>
          </View>

          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            <ListRowSkeleton />
            <CardSkeleton width="100%" />
          </View>
        </StaggerView>

        {/* 7. Toast & Bottom Sheet */}
        <StaggerView index={7}>
          <SectionHeader
            eyebrow="07 • OVERLAYS"
            title="Toast Alerts & Gesture Bottom Sheet"
          />
          <Card radiusKey="md" elevation="sm" style={{ padding: spacing.md, gap: spacing.sm }}>
            <View style={[styles.wrapRow, { gap: spacing.xs }]}>
              <Button
                label="Success Toast"
                size="sm"
                variant="primary"
                fullWidth={false}
                onPress={() =>
                  setToast({
                    visible: true,
                    message: 'Trip itinerary saved locally.',
                    type: 'success',
                  })
                }
              />
              <Button
                label="Error Toast"
                size="sm"
                variant="destructive"
                fullWidth={false}
                onPress={() =>
                  setToast({
                    visible: true,
                    message: 'Please accept Terms & Conditions to proceed.',
                    type: 'error',
                  })
                }
              />
              <Button
                label="Open Bottom Sheet"
                size="sm"
                variant="outline"
                fullWidth={false}
                onPress={() => setSheetVisible(true)}
              />
            </View>
          </Card>
        </StaggerView>

        {/* 8. App Route Links */}
        <StaggerView index={8}>
          <Card radiusKey="md" elevation="none" muted style={{ padding: spacing.md, gap: spacing.xs }}>
            <View style={styles.topBar}>
              <Compass size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
              <AppText variant="label" color="brand" style={{ marginLeft: spacing.xs }}>
                QUICK ROUTE PREVIEW
              </AppText>
            </View>
            <View style={[styles.wrapRow, { gap: spacing.xs, marginTop: spacing.xs }]}>
              {[
                { label: 'Splash', path: '/' as const },
                { label: 'Onboarding', path: '/onboarding' as const },
                { label: 'Login', path: '/(auth)/login' as const },
                { label: 'Register', path: '/(auth)/register' as const },
                { label: 'Home Tabs', path: '/(tabs)' as const },
              ].map((route) => (
                <Pressable
                  key={route.label}
                  onPress={() => router.push(route.path)}
                  accessibilityRole="button"
                  accessibilityLabel={`Preview ${route.label} screen`}
                  style={[
                    styles.routePill,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                      borderRadius: radius.full,
                      paddingHorizontal: spacing.md,
                    },
                  ]}
                >
                  <Layers size={14} color={colors.primary} strokeWidth={icons.strokeWidth} />
                  <AppText variant="bodySm" style={{ marginLeft: 6 }}>
                    {route.label}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </Card>
        </StaggerView>
      </View>

      <BottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title="Concierge Bottom Sheet"
        subtitle="Drag handle downward or tap backdrop to dismiss."
        showScrollProgress
        footer={
          <Button
            label="Close Sheet"
            onPress={() => setSheetVisible(false)}
          />
        }
      >
        <View style={{ gap: spacing.md, paddingVertical: spacing.xs }}>
          <Badge label="GESTURE DISMISSIBLE" variant="primary" dot />
          <AppText variant="body" color="secondary">
            Built with React Native Gesture Handler + Reanimated springs (`damping: 20, stiffness: 280`), blurred backdrop, and scroll progress indicator.
          </AppText>
          <JourneyLine label="SAMPLE TERMS FLOW" />
          <AppText variant="bodySm" color="muted">
            Scrollable modal bodies maintain safe bottom padding (`useSafeAreaInsets`) and render fixed footers cleanly across 360x640, 390x844, and 430x932 viewports.
          </AppText>
        </View>
      </BottomSheet>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  swatchItem: {
    alignItems: 'center',
    width: 48,
  },
  swatchBox: {
    width: 40,
    height: 40,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centeredRow: {
    alignItems: 'center',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  mediaPair: {
    flexDirection: 'row',
  },
  routePill: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
