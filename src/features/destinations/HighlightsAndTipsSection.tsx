import { Check, Compass, Lightbulb } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { AttractionItem } from '@/types';

interface HighlightsAndTipsSectionProps {
  highlights: string[];
  attractions: AttractionItem[];
  thingsToDo: string[];
  travelTips: string[];
}

export function HighlightsAndTipsSection({
  highlights,
  attractions,
  thingsToDo,
  travelTips,
}: HighlightsAndTipsSectionProps) {
  const { colors, radius, spacing, icons } = useAppTheme();

  return (
    <View style={{ gap: spacing.lg }}>
      {/* Highlights */}
      <View>
        <AppText variant="h3">Highlights</AppText>
        <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
          {highlights.map((item) => (
            <View key={item} style={styles.checkRow}>
              <View
                style={[
                  styles.checkBadge,
                  {
                    backgroundColor: colors.primarySoft,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <Check size={13} color={colors.primary} strokeWidth={icons.strokeWidth} />
              </View>
              <AppText variant="bodySmall" color="primary" style={{ flex: 1, marginLeft: spacing.sm }}>
                {item}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {/* Popular Attractions */}
      <View>
        <AppText variant="h3">Attractions</AppText>
        <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
          {attractions.map((att) => (
            <BaseCard key={att.id} radiusKey="md" elevation="sm" style={{ padding: spacing.md }}>
              <View style={styles.attHeader}>
                <AppText variant="label" style={{ flex: 1, paddingRight: spacing.xs }}>
                  {att.name}
                </AppText>
                <View
                  style={[
                    styles.durationTag,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderRadius: radius.full,
                      paddingHorizontal: spacing.xs,
                      paddingVertical: 3,
                    },
                  ]}
                >
                  <AppText variant="caption" color="secondary">
                    {att.type} • {att.duration}
                  </AppText>
                </View>
              </View>
              <AppText variant="bodySmall" color="secondary" numberOfLines={2} style={{ marginTop: 4 }}>
                {att.summary}
              </AppText>
            </BaseCard>
          ))}
        </View>
      </View>

      {/* Things to Do */}
      <View>
        <View style={styles.sectionTitleRow}>
          <Compass size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
          <AppText variant="h3" style={{ marginLeft: spacing.xs }}>
            Things to Do
          </AppText>
        </View>

        <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
          {thingsToDo.map((activity, index) => (
            <View key={activity} style={styles.numberedRow}>
              <View
                style={[
                  styles.numberCircle,
                  {
                    borderColor: colors.primary,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <AppText variant="caption" color="brand" weight="semibold">
                  {index + 1}
                </AppText>
              </View>
              <AppText variant="bodySmall" color="secondary" style={{ flex: 1, marginLeft: spacing.sm }}>
                {activity}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {/* Travel Tips */}
      <BaseCard radiusKey="md" elevation="none" muted style={{ padding: spacing.md }}>
        <View style={styles.sectionTitleRow}>
          <Lightbulb size={icons.sizes.md} color={colors.accent} strokeWidth={icons.strokeWidth} />
          <AppText variant="h3" style={{ marginLeft: spacing.xs }}>
            Travel Tips
          </AppText>
        </View>

        <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
          {travelTips.map((tip) => (
            <View key={tip} style={styles.tipRow}>
              <View style={[styles.tipDot, { backgroundColor: colors.accent }]} />
              <AppText variant="bodySmall" color="secondary" style={{ flex: 1 }}>
                {tip}
              </AppText>
            </View>
          ))}
        </View>
      </BaseCard>
    </View>
  );
}

const styles = StyleSheet.create({
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkBadge: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  durationTag: {},
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  numberCircle: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    marginTop: 7,
    marginRight: 10,
  },
});
