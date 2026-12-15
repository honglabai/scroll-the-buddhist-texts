import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { PageBgPickerModal } from '../../src/components/PageBgPickerModal';
import { resolvePageArtwork } from '../../src/components/pageArtworks';
import { SavedStudySection } from '../../src/components/SavedStudySection';
import { StudyModal } from '../../src/components/StudyModal';
import {
  getFontSize,
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
} from '../../src/components/theme';
import { VerseAlarmModal } from '../../src/components/VerseAlarmModal';
import type { VerseAlarm } from '../../src/domain/types';
import { useApp, type FeedItem } from '../../src/features/app/AppProvider';
import { getLocalizedSourceRef, getLocalizedTopicLabel } from '../../src/i18n/strings';
import { formatAlarmTime } from '../../src/services/notificationService';

type TodayBottomTab = 'saved' | 'alarms';

export default function TodayScreen() {
  const router = useRouter();
  const {
    ready,
    palette,
    settings,
    appLanguage,
    strings,
    feedItems,
    currentSegmentIndex,
    bookmarks,
    ttsActiveSegmentId,
    verseAlarms,
    canInstallPwa,
    isStandalonePwa,
    promptPwaInstall,
    onSegmentFocused,
    navigateToSegmentById,
    toggleBookmark,
    toggleTts,
    toggleVerseAlarm,
    deleteVerseAlarm,
    triggerVerseAlarmPreview,
  } = useApp();

  const [bottomTab, setBottomTab] = useState<TodayBottomTab>('saved');
  const [artworkModalOpen, setArtworkModalOpen] = useState(false);
  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [alarmModalState, setAlarmModalState] = useState<{
    open: boolean;
    item: FeedItem | null;
    existingAlarm?: VerseAlarm | null;
  }>({ open: false, item: null, existingAlarm: null });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fontFamily =
    settings.fontStyle === 'serif' ? (Platform.OS === 'ios' ? 'Georgia' : 'serif') : undefined;
  const quoteFontSize = Math.min(23, Math.max(17, getFontSize(settings.fontScaleLevel)));

  const currentItem = feedItems[currentSegmentIndex] ?? feedItems[0] ?? null;
  const totalCount = feedItems.length;
  const displayIndex = totalCount > 0 ? Math.min(totalCount, currentSegmentIndex + 1) : 0;

  const isCurrentBookmarked = useMemo(() => {
    if (!currentItem) return false;
    return bookmarks.some((b) => b.segmentId === currentItem.segment.id);
  }, [bookmarks, currentItem]);

  const currentItemAlarm = useMemo(() => {
    if (!currentItem) return null;
    return verseAlarms.find((a) => a.segmentId === currentItem.segment.id) ?? null;
  }, [currentItem, verseAlarms]);

  const feedById = useMemo(() => {
    const map = new Map<string, FeedItem>();
    for (const fi of feedItems) {
      map.set(fi.segment.id, fi);
    }
    return map;
  }, [feedItems]);

  const todayArtwork = useMemo(() => resolvePageArtwork('today', settings), [settings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2600);
  };

  const stepSequential = async (delta: number) => {
    if (feedItems.length === 0) return;
    const nextIdx = Math.max(0, Math.min(feedItems.length - 1, currentSegmentIndex + delta));
    if (nextIdx === currentSegmentIndex) return;
    const target = feedItems[nextIdx];
    if (target) {
      await onSegmentFocused(target.segment.id, nextIdx);
    }
  };

  if (!ready) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator color={palette.primary} />
        <Text style={{ color: palette.textSecondary, marginTop: 10 }}>{strings.home.loading}</Text>
      </View>
    );
  }

  const currentQuote = currentItem
    ? (currentItem.segmentText?.paraphrase ?? currentItem.segmentText?.text ?? '').trim()
    : '';
  const currentSourceRef = currentItem ? getLocalizedSourceRef(currentItem.segment, appLanguage) : '';
  const currentTopic = currentItem?.segment.topics[0]
    ? getLocalizedTopicLabel(currentItem.segment.topics[0], appLanguage)
    : null;
  const isSpeakingCurrent = Boolean(currentItem && ttsActiveSegmentId === currentItem.segment.id);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Optional PWA install banner */}
        {canInstallPwa && !isStandalonePwa ? (
          <Pressable
            onPress={async () => {
              await promptPwaInstall();
            }}
            style={[styles.installBanner, getLiquidGlassButtonStyle('primary', palette.mode)]}
            accessibilityRole="button"
          >
            <Ionicons name="download-outline" size={15} color="#FFFFFF" />
            <Text style={styles.installText} numberOfLines={1}>
              {strings.my.pwaInstallBtn}
            </Text>
            <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
          </Pressable>
        ) : null}

        {toastMsg ? (
          <View style={[styles.toastBanner, { backgroundColor: palette.highlightBg, borderColor: palette.primary }]}>
            <Ionicons name="checkmark-circle-outline" size={15} color={palette.primary} />
            <Text style={[styles.toastText, { color: palette.primary }]}>{toastMsg}</Text>
          </View>
        ) : null}

        {/* ================================================================
            PART 1 (TOP): 하루 한 문장 순서대로 공부
           ================================================================ */}
        <View style={styles.partOneSection}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                {strings.today.dailyStudyTitle}
              </Text>
              <Text style={[styles.sectionMeta, { color: palette.textSecondary }]}>
                {strings.today.dailyStudyOrderBadge(displayIndex, totalCount)}
              </Text>
            </View>

            <View style={styles.stepControlsRow}>
              <Pressable
                onPress={() => {
                  void stepSequential(-1);
                }}
                disabled={currentSegmentIndex <= 0}
                style={[
                  styles.stepNavBtn,
                  getLiquidGlassButtonStyle('secondary', palette.mode),
                  currentSegmentIndex <= 0 ? { opacity: 0.4 } : null,
                ]}
                accessibilityRole="button"
                accessibilityLabel={strings.today.prevVerse}
              >
                <Ionicons name="chevron-back" size={15} color={palette.textPrimary} />
                <Text style={[styles.stepNavText, { color: palette.textPrimary }]}>
                  {strings.today.prevVerse}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void stepSequential(1);
                }}
                disabled={currentSegmentIndex >= feedItems.length - 1}
                style={[
                  styles.stepNavBtn,
                  getLiquidGlassButtonStyle('secondary', palette.mode),
                  currentSegmentIndex >= feedItems.length - 1 ? { opacity: 0.4 } : null,
                ]}
                accessibilityRole="button"
                accessibilityLabel={strings.today.nextVerse}
              >
                <Text style={[styles.stepNavText, { color: palette.textPrimary }]}>
                  {strings.today.nextVerse}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={palette.textPrimary} />
              </Pressable>
            </View>
          </View>

          {currentItem ? (
            <ImageBackground
              source={todayArtwork.source}
              style={styles.dailyCard}
              imageStyle={styles.dailyCardImg}
              resizeMode="cover"
            >
              <View style={styles.dailyOverlay}>
                <View style={styles.cardTopRow}>
                  {currentTopic ? (
                    <View style={styles.topicPill}>
                      <Text style={[styles.topicPillText, { fontFamily }]}>{currentTopic}</Text>
                    </View>
                  ) : (
                    <View />
                  )}

                  <Pressable
                    onPress={() => setArtworkModalOpen(true)}
                    style={styles.bgSaveBtn}
                    accessibilityRole="button"
                    accessibilityLabel={strings.artwork.changeBg}
                  >
                    <Ionicons name="image-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.bgSaveText}>{strings.artwork.changeBg}</Text>
                  </Pressable>
                </View>

                <View style={styles.quoteBlock}>
                  <Text
                    style={[
                      styles.quoteText,
                      KEEP_ALL_TEXT_STYLE,
                      {
                        fontFamily,
                        fontSize: quoteFontSize,
                        lineHeight: Math.round(quoteFontSize * 1.46),
                      },
                    ]}
                    {...KEEP_ALL_TEXT_PROPS}
                  >
                    {currentQuote}
                  </Text>
                  <Text style={styles.sourceRefText}>{currentSourceRef}</Text>
                </View>

                <Pressable
                  onPress={() => setStudyModalOpen(true)}
                  style={styles.studyPrimaryBtn}
                  accessibilityRole="button"
                >
                  <Ionicons name="book-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.studyPrimaryText}>{strings.today.studyBtn}</Text>
                </Pressable>
              </View>
            </ImageBackground>
          ) : null}

          {/* Compact Single-Row Quick Actions */}
          {currentItem ? (
            <View style={styles.quickActionRow}>
              <Pressable
                onPress={() => {
                  void toggleTts(currentItem, currentQuote);
                }}
                style={[
                  styles.quickBtn,
                  getLiquidGlassButtonStyle(isSpeakingCurrent ? 'primary' : 'secondary', palette.mode),
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={isSpeakingCurrent ? 'stop-circle-outline' : 'volume-high-outline'}
                  size={15}
                  color={isSpeakingCurrent ? '#FFFFFF' : palette.textPrimary}
                />
                <Text style={[styles.quickBtnText, { color: isSpeakingCurrent ? '#FFFFFF' : palette.textPrimary }]}>
                  {isSpeakingCurrent ? strings.card.ttsStop : strings.card.ttsPlay}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  void toggleBookmark(currentItem.segment.id, currentItem.edition.id);
                }}
                style={[styles.quickBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={isCurrentBookmarked ? 'heart' : 'heart-outline'}
                  size={15}
                  color={isCurrentBookmarked ? '#D95B5B' : palette.textPrimary}
                />
                <Text style={[styles.quickBtnText, { color: isCurrentBookmarked ? '#D95B5B' : palette.textPrimary }]}>
                  {isCurrentBookmarked ? strings.card.liked : strings.card.like}
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  setAlarmModalState({
                    open: true,
                    item: currentItem,
                    existingAlarm: currentItemAlarm,
                  })
                }
                style={[
                  styles.quickBtn,
                  getLiquidGlassButtonStyle(currentItemAlarm?.enabled ? 'primary' : 'secondary', palette.mode),
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={currentItemAlarm?.enabled ? 'alarm' : 'alarm-outline'}
                  size={15}
                  color={currentItemAlarm?.enabled ? '#FFFFFF' : palette.textPrimary}
                />
                <Text
                  style={[
                    styles.quickBtnText,
                    { color: currentItemAlarm?.enabled ? '#FFFFFF' : palette.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {currentItemAlarm?.enabled
                    ? formatAlarmTime(currentItemAlarm.hour, currentItemAlarm.minute)
                    : strings.savedStudy.alarmBtn}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/scroll')}
                style={[styles.quickBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                accessibilityRole="button"
              >
                <Ionicons name="play-outline" size={15} color={palette.textPrimary} />
                <Text style={[styles.quickBtnText, { color: palette.textPrimary }]}>
                  {strings.today.openInScroll}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* ================================================================
            PART 2 (BOTTOM): 탭 전환 — 찜한 구절 다시 공부하기 / 말씀 알람
           ================================================================ */}
        <View style={[styles.partTwoSection, { borderTopColor: palette.border }]}>
          <View style={styles.segmentTabsRow}>
            <Pressable
              onPress={() => setBottomTab('saved')}
              accessibilityRole="tab"
              accessibilityState={{ selected: bottomTab === 'saved' }}
              style={[
                styles.segmentTabBtn,
                getLiquidGlassButtonStyle(bottomTab === 'saved' ? 'primary' : 'secondary', palette.mode),
              ]}
            >
              <Ionicons
                name="heart-outline"
                size={14}
                color={bottomTab === 'saved' ? '#FFFFFF' : palette.textPrimary}
              />
              <Text
                style={[
                  styles.segmentTabText,
                  { color: bottomTab === 'saved' ? '#FFFFFF' : palette.textPrimary },
                ]}
              >
                {strings.today.savedTab(bookmarks.length)}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setBottomTab('alarms')}
              accessibilityRole="tab"
              accessibilityState={{ selected: bottomTab === 'alarms' }}
              style={[
                styles.segmentTabBtn,
                getLiquidGlassButtonStyle(bottomTab === 'alarms' ? 'primary' : 'secondary', palette.mode),
              ]}
            >
              <Ionicons
                name="alarm-outline"
                size={14}
                color={bottomTab === 'alarms' ? '#FFFFFF' : palette.textPrimary}
              />
              <Text
                style={[
                  styles.segmentTabText,
                  { color: bottomTab === 'alarms' ? '#FFFFFF' : palette.textPrimary },
                ]}
              >
                {strings.today.alarmTab(verseAlarms.length)}
              </Text>
            </Pressable>
          </View>

          {bottomTab === 'saved' ? (
            <SavedStudySection hideHeader />
          ) : (
            <View style={styles.alarmPanel}>
              <View style={styles.alarmHeaderRow}>
                <Text style={[styles.alarmHint, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary, flex: 1 }]} {...KEEP_ALL_TEXT_PROPS}>
                  {strings.verseAlarm.emptyHint}
                </Text>
                {currentItem ? (
                  <Pressable
                    onPress={() =>
                      setAlarmModalState({
                        open: true,
                        item: currentItem,
                        existingAlarm: currentItemAlarm,
                      })
                    }
                    style={[styles.addAlarmBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="add" size={15} color="#FFFFFF" />
                    <Text style={styles.addAlarmText}>{strings.verseAlarm.addBtn}</Text>
                  </Pressable>
                ) : null}
              </View>

              {verseAlarms.map((alarm) => {
                const targetItem = feedById.get(alarm.segmentId) ?? currentItem;
                const snippet = targetItem
                  ? (targetItem.segmentText?.paraphrase ?? targetItem.segmentText?.text ?? '').trim()
                  : alarm.segmentId;
                return (
                  <View key={alarm.id} style={[styles.alarmRow, { borderTopColor: palette.border }]}>
                    <Pressable
                      onPress={() => {
                        if (!targetItem) return;
                        setAlarmModalState({
                          open: true,
                          item: targetItem,
                          existingAlarm: alarm,
                        });
                      }}
                      style={styles.alarmInfoCol}
                      accessibilityRole="button"
                    >
                      <Text style={[styles.alarmTimeText, { color: palette.primary }]}>
                        {formatAlarmTime(alarm.hour, alarm.minute)}
                      </Text>
                      <Text
                        style={[styles.alarmSnippet, KEEP_ALL_TEXT_STYLE, { color: palette.textPrimary }]}
                        numberOfLines={1}
                        {...KEEP_ALL_TEXT_PROPS}
                      >
                        {snippet}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        void triggerVerseAlarmPreview(alarm);
                      }}
                      style={[styles.alarmIconBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                      accessibilityRole="button"
                      accessibilityLabel={strings.verseAlarm.previewBtn}
                    >
                      <Ionicons name="notifications-outline" size={15} color={palette.primary} />
                    </Pressable>

                    <Switch
                      value={alarm.enabled}
                      onValueChange={(v) => {
                        void toggleVerseAlarm(alarm.id, v).then((warning) => {
                          if (warning) {
                            Alert.alert(strings.verseAlarm.modalTitle, warning);
                          }
                        });
                      }}
                    />

                    <Pressable
                      onPress={() => {
                        void deleteVerseAlarm(alarm.id);
                      }}
                      style={styles.alarmDeleteBtn}
                      accessibilityRole="button"
                      accessibilityLabel={strings.verseAlarm.deleteBtn}
                    >
                      <Ionicons name="trash-outline" size={15} color={palette.textSecondary} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <StudyModal
        visible={studyModalOpen}
        item={currentItem}
        onClose={() => setStudyModalOpen(false)}
        onNavigateToSegment={async (segId) => {
          setStudyModalOpen(false);
          await navigateToSegmentById(segId);
          router.push('/(tabs)/scroll');
        }}
      />

      <VerseAlarmModal
        visible={alarmModalState.open}
        item={alarmModalState.item}
        existingAlarm={alarmModalState.existingAlarm}
        onClose={() => setAlarmModalState({ open: false, item: null, existingAlarm: null })}
        onSaved={(saved) => {
          setBottomTab('alarms');
          showToast(strings.verseAlarm.savedToast(formatAlarmTime(saved.hour, saved.minute)));
        }}
      />

      <PageBgPickerModal
        visible={artworkModalOpen}
        pageKey="today"
        onClose={() => setArtworkModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 28,
  },
  installBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: LIQUID_RADIUS,
    marginBottom: 10,
  },
  installText: { flex: 1, color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: LIQUID_RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  toastText: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  partOneSection: {
    gap: 9,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: { fontSize: 16.5, fontWeight: '800' },
  sectionMeta: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  stepControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 9,
    minHeight: 30,
    borderRadius: LIQUID_RADIUS,
  },
  stepNavText: { fontSize: 12, fontWeight: '700' },
  dailyCard: {
    minHeight: 214,
    borderRadius: 14,
    overflow: 'hidden',
  },
  dailyCardImg: {
    borderRadius: 14,
  },
  dailyOverlay: {
    flex: 1,
    minHeight: 214,
    backgroundColor: 'rgba(14, 21, 16, 0.48)',
    padding: 14,
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topicPill: {
    paddingHorizontal: 11,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
  },
  topicPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  bgSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: LIQUID_RADIUS,
    backgroundColor: 'rgba(18, 26, 20, 0.54)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  bgSaveText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  quoteBlock: {
    alignItems: 'center',
    paddingVertical: 2,
    gap: 6,
  },
  quoteText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  sourceRefText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  studyPrimaryBtn: {
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  studyPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    minHeight: 36,
    borderRadius: LIQUID_RADIUS,
  },
  quickBtnText: { fontSize: 12, fontWeight: '700' },
  partTwoSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  segmentTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentTabBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  segmentTabText: { fontSize: 13, fontWeight: '700' },
  alarmPanel: {
    gap: 8,
  },
  alarmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  addAlarmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    minHeight: 32,
    borderRadius: LIQUID_RADIUS,
  },
  addAlarmText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  alarmHint: { fontSize: 12, lineHeight: 17 },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  alarmInfoCol: {
    flex: 1,
    gap: 2,
  },
  alarmTimeText: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  alarmSnippet: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  alarmIconBtn: {
    width: 32,
    height: 32,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alarmDeleteBtn: {
    padding: 6,
  },
});
