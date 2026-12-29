import { ArrowUpRight, Clock, Sparkles, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { POPULAR_SEARCHES } from '@/constants/app';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Destination } from '@/types';
import { formatPricePerPerson } from '@/utils/format';

interface SearchSuggestionsPanelProps {
  query: string;
  recentSearches: string[];
  suggestions: Destination[];
  onSelectTerm: (term: string) => void;
  onSelectDestination: (id: string) => void;
  onClearRecents: () => void;
}

export function SearchSuggestionsPanel({
  query,
  recentSearches,
  suggestions,
  onSelectTerm,
  onSelectDestination,
  onClearRecents,
}: SearchSuggestionsPanelProps) {
  const { colors, radius, spacing, icons } = useAppTheme();
  const hasQuery = query.trim().length > 0;

  if (hasQuery && suggestions.length > 0) {
    return (
      <View
        style={[
          styles.panel,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing.sm,
          },
        ]}
      >
        <AppText variant="metadata" color="muted" style={{ marginBottom: spacing.xs }}>
          Quick Matches
        </AppText>
        {suggestions.slice(0, 4).map((dest) => (
          <Pressable
            key={dest.id}
            onPress={() => onSelectDestination(dest.id)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${dest.name}`}
            style={[
              styles.matchRow,
              {
                borderBottomColor: colors.border,
                paddingVertical: spacing.xs,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <AppText variant="label" numberOfLines={1}>
                {dest.name}, {dest.country}
              </AppText>
              <AppText variant="caption" color="muted">
                {dest.category} • {formatPricePerPerson(dest.pricePerPerson)}
              </AppText>
            </View>
            <ArrowUpRight
              size={icons.sizes.sm}
              color={colors.primary}
              strokeWidth={icons.strokeWidth}
            />
          </Pressable>
        ))}
      </View>
    );
  }

  if (hasQuery) return null;

  return (
    <View style={{ gap: spacing.md }}>
      {recentSearches.length > 0 ? (
        <View>
          <View style={styles.sectionHeader}>
            <View style={styles.headerLeft}>
              <Clock size={14} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
              <AppText variant="metadata" color="muted" style={{ marginLeft: 6 }}>
                Recent Searches
              </AppText>
            </View>
            <Pressable
              onPress={onClearRecents}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear recent searches"
              style={styles.clearBtn}
            >
              <Trash2 size={13} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
              <AppText variant="caption" color="muted" style={{ marginLeft: 4 }}>
                Clear
              </AppText>
            </Pressable>
          </View>

          <View style={[styles.chipRow, { marginTop: spacing.xs, gap: spacing.xs }]}>
            {recentSearches.map((term) => (
              <Pressable
                key={term}
                onPress={() => onSelectTerm(term)}
                accessibilityRole="button"
                accessibilityLabel={`Search ${term}`}
                style={[
                  styles.searchTag,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.sm,
                  },
                ]}
              >
                <AppText variant="caption" color="primary">
                  {term}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View>
        <View style={styles.headerLeft}>
          <Sparkles size={14} color={colors.accent} strokeWidth={icons.strokeWidth} />
          <AppText variant="metadata" color="muted" style={{ marginLeft: 6 }}>
            Popular Searches
          </AppText>
        </View>
        <View style={[styles.chipRow, { marginTop: spacing.xs, gap: spacing.xs }]}>
          {POPULAR_SEARCHES.map((term) => (
            <Pressable
              key={term}
              onPress={() => onSelectTerm(term)}
              accessibilityRole="button"
              accessibilityLabel={`Search ${term}`}
              style={[
                styles.searchTag,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.sm,
                },
              ]}
            >
              <AppText variant="caption" color="secondary">
                {term}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearBtn: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  searchTag: {
    minHeight: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
