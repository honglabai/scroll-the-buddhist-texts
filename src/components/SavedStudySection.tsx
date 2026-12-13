import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp, type FeedItem } from '../features/app/AppProvider';
import { getLocalizedSourceRef, getLocalizedTopicLabel } from '../i18n/strings';
import { formatAlarmTime } from '../services/notificationService';
import { StudyModal } from './StudyModal';
import {
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
} from './theme';
import { VerseAlarmModal } from './VerseAlarmModal';

const INITIAL_VISIBLE_COUNT = 5;

export function SavedStudySection({ hideHeader = false }: { hideHeader?: boolean } = {}) {
  const router = useRouter();
  const {
    palette,
    settings,
    appLanguage,
    strings,
    bookmarks,
    feedItems,
    ttsActiveSegmentId,
    verseAlarms,
    toggleTts,
    navigateToSegmentById,
  } = useApp();

  const fontFamily =
    settings.fontStyle === 'serif' ? (Platform.OS === 'ios' ? 'Georgia' : 'serif') : undefined;
  const [expanded, setExpanded] = useState(false);
  const [studyItem, setStudyItem] = useState<FeedItem | null>(null);
  const [alarmItem, setAlarmItem] = useState<FeedItem | null>(null);

  const savedFeedItems = useMemo(() => {
    const byId = new Map<string, FeedItem>();
    for (const item of feedItems) {
      byId.set(item.segment.id, item);
    }
    const list: FeedItem[] = [];
    for (const bm of bookmarks) {
      const matched = byId.get(bm.segmentId);
      if (matched) list.push(matched);
    }
    return list;
  }, [bookmarks, feedItems]);

  const alarmBySegment = useMemo(() => {
    const map = new Map<string, (typeof verseAlarms)[number]>();
    for (const alarm of verseAlarms) {
      map.set(alarm.segmentId, alarm);
    }
    return map;
  }, [verseAlarms]);

  const visibleItems = expanded ? savedFeedItems : savedFeedItems.slice(0, INITIAL_VISIBLE_COUNT);
  const remainingCount = Math.max(0, savedFeedItems.length - INITIAL_VISIBLE_COUNT);

  const existingAlarmForModal = alarmItem ? alarmBySegment.get(alarmItem.segment.id) ?? null : null;

  return (
    <View style={[styles.section, hideHeader ? styles.sectionCompact : { borderTopColor: palette.border }]}>
      {!hideHeader ? (
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Ionicons name="heart" size={16} color={palette.primary} />
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                {strings.savedStudy.sectionTitle}
              </Text>
            </View>
            <Text
              style={[styles.sectionSubtitle, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
              {...KEEP_ALL_TEXT_PROPS}
            >
              {savedFeedItems.length > 0
                ? strings.savedStudy.subtitle(savedFeedItems.length)
                : strings.savedStudy.emptyHint}
            </Text>
          </View>
          {savedFeedItems.length > 0 ? (
            <Pressable
              onPress={() => router.push('/saved')}
              style={[styles.viewAllBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
              accessibilityRole="button"
            >
              <Text style={[styles.viewAllText, { color: palette.primary }]}>{strings.savedStudy.viewAllBtn}</Text>
              <Ionicons name="chevron-forward" size={14} color={palette.primary} />
            </Pressable>
          ) : null}
        </View>
      ) : savedFeedItems.length > 0 ? (
        <View style={styles.compactTopBar}>
          <Text style={[styles.sectionSubtitle, { color: palette.textSecondary, flex: 1 }]} numberOfLines={1}>
            {strings.savedStudy.subtitle(savedFeedItems.length)}
          </Text>
          <Pressable
            onPress={() => router.push('/saved')}
            style={[styles.viewAllBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            accessibilityRole="button"
          >
            <Text style={[styles.viewAllText, { color: palette.primary }]}>{strings.savedStudy.viewAllBtn}</Text>
            <Ionicons name="chevron-forward" size={14} color={palette.primary} />
          </Pressable>
        </View>
      ) : null}

      {savedFeedItems.length === 0 ? (
        <View style={[styles.emptyBlock, { borderColor: palette.border }]}>
          <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>{strings.savedStudy.emptyTitle}</Text>
          <Pressable
            onPress={() => router.push('/(tabs)/scroll')}
            style={[styles.goScrollBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
            accessibilityRole="button"
          >
            <Ionicons name="layers-outline" size={15} color="#FFFFFF" />
            <Text style={styles.goScrollText}>{strings.savedStudy.goScrollBtn}</Text>
          </Pressable>
        </View>
      ) : (
        <View>
          {visibleItems.map((item) => {
            const quote = (item.segmentText?.paraphrase ?? item.segmentText?.text ?? '').trim();
            const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);
            const topic = item.segment.topics[0]
              ? getLocalizedTopicLabel(item.segment.topics[0], appLanguage)
              : null;
            const isSpeaking = ttsActiveSegmentId === item.segment.id;
            const alarm = alarmBySegment.get(item.segment.id);

            return (
              <View key={item.segment.id} style={[styles.itemRow, { borderBottomColor: palette.border }]}>
                <Pressable
                  onPress={() => setStudyItem(item)}
                  style={styles.itemBody}
                  accessibilityRole="button"
                >
                  <View style={styles.metaRow}>
                    {topic ? (
                      <View style={[styles.topicBadge, { borderColor: palette.border }]}>
                        <Text style={[styles.topicText, { color: palette.primary }]}>{topic}</Text>
                      </View>
                    ) : null}
                    <Text style={[styles.sourceText, { color: palette.textSecondary }]} numberOfLines={1}>
                      {sourceRef}
                    </Text>
                    {alarm && alarm.enabled ? (
                      <View style={[styles.alarmBadge, { backgroundColor: palette.highlightBg }]}>
                        <Ionicons name="alarm-outline" size={11} color={palette.primary} />
                        <Text style={[styles.alarmBadgeText, { color: palette.primary }]}>
                          {formatAlarmTime(alarm.hour, alarm.minute)}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.quoteText,
                      KEEP_ALL_TEXT_STYLE,
                      { color: palette.textPrimary, fontFamily },
                    ]}
                    numberOfLines={3}
                    {...KEEP_ALL_TEXT_PROPS}
                  >
                    {quote}
                  </Text>
                </Pressable>

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => setStudyItem(item)}
                    style={[styles.actionBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="book-outline" size={13} color="#FFFFFF" />
                    <Text style={[styles.actionText, { color: '#FFFFFF' }]}>{strings.savedStudy.studyBtn}</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      void toggleTts(item, quote);
                    }}
                    style={[
                      styles.actionBtn,
                      getLiquidGlassButtonStyle(isSpeaking ? 'primary' : 'secondary', palette.mode),
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name={isSpeaking ? 'stop-circle-outline' : 'volume-high-outline'}
                      size={13}
                      color={isSpeaking ? '#FFFFFF' : palette.textPrimary}
                    />
                    <Text style={[styles.actionText, { color: isSpeaking ? '#FFFFFF' : palette.textPrimary }]}>
                      {isSpeaking ? strings.savedStudy.stopBtn : strings.savedStudy.listenBtn}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setAlarmItem(item)}
                    style={[
                      styles.actionBtn,
                      getLiquidGlassButtonStyle(alarm?.enabled ? 'primary' : 'secondary', palette.mode),
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name={alarm?.enabled ? 'alarm' : 'alarm-outline'}
                      size={13}
                      color={alarm?.enabled ? '#FFFFFF' : palette.textPrimary}
                    />
                    <Text style={[styles.actionText, { color: alarm?.enabled ? '#FFFFFF' : palette.textPrimary }]}>
                      {alarm?.enabled ? formatAlarmTime(alarm.hour, alarm.minute) : strings.savedStudy.alarmBtn}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={async () => {
                      await navigateToSegmentById(item.segment.id);
                      router.push('/(tabs)/scroll');
                    }}
                    style={[styles.actionBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="arrow-forward-outline" size={13} color={palette.textSecondary} />
                    <Text style={[styles.actionText, { color: palette.textSecondary }]}>
                      {strings.savedStudy.openScrollBtn}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}

          {remainingCount > 0 ? (
            <Pressable
              onPress={() => setExpanded((v) => !v)}
              style={[styles.expandBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
              accessibilityRole="button"
            >
              <Text style={[styles.expandText, { color: palette.primary }]}>
                {expanded ? strings.savedStudy.showLess : strings.savedStudy.showMore(remainingCount)}
              </Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={15} color={palette.primary} />
            </Pressable>
          ) : null}
        </View>
      )}

      <StudyModal
        visible={Boolean(studyItem)}
        item={studyItem}
        onClose={() => setStudyItem(null)}
        onNavigateToSegment={async (segId) => {
          setStudyItem(null);
          await navigateToSegmentById(segId);
          router.push('/(tabs)/scroll');
        }}
      />

      <VerseAlarmModal
        visible={Boolean(alarmItem)}
        item={alarmItem}
        existingAlarm={existingAlarmForModal}
        onClose={() => setAlarmItem(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sectionCompact: {
    marginTop: 0,
    paddingTop: 4,
    borderTopWidth: 0,
  },
  compactTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  sectionSubtitle: { fontSize: 12.5, lineHeight: 18, marginTop: 3 },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: LIQUID_RADIUS,
  },
  viewAllText: { fontSize: 12, fontWeight: '700' },
  emptyBlock: {
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
    alignItems: 'flex-start',
  },
  emptyTitle: { fontSize: 14, fontWeight: '700' },
  goScrollBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: LIQUID_RADIUS,
  },
  goScrollText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  itemRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  itemBody: { gap: 5 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  topicBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topicText: { fontSize: 11, fontWeight: '700' },
  sourceText: { fontSize: 11.5, flex: 1 },
  alarmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  alarmBadgeText: { fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  quoteText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    minHeight: 32,
    borderRadius: LIQUID_RADIUS,
  },
  actionText: { fontSize: 12, fontWeight: '700' },
  expandBtn: {
    marginTop: 10,
    minHeight: 38,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  expandText: { fontSize: 13, fontWeight: '700' },
});
