import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import { ScenicHeroCard } from '../../src/components/ScenicHeroCard';
import { StudyModal } from '../../src/components/StudyModal';
import {
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
} from '../../src/components/theme';
import type { PlanItem } from '../../src/domain/types';
import { useApp, type FeedItem } from '../../src/features/app/AppProvider';
import {
  getLocalizedPlanDesc,
  getLocalizedPlanTitle,
  getLocalizedSourceRef,
  getLocalizedTopicLabel,
} from '../../src/i18n/strings';

const PLAN_DURATION_ORDER = [7, 9, 30, 100] as const;
const INITIAL_DAY_PASSAGES = 4;

type PlansBottomTab = 'day' | 'saved';

export default function PracticeScreen() {
  const router = useRouter();
  const {
    palette,
    settings,
    appLanguage,
    strings,
    plans,
    planProgressMap,
    feedItems,
    bookmarks,
    ttsActiveSegmentId,
    startPlan,
    getPlanItems,
    completePlanDay,
    togglePlanReminder,
    toggleTts,
    navigateToSegmentById,
    selectWorkAndSegment,
    readEventsCount,
  } = useApp();

  const fontFamily =
    settings.fontStyle === 'serif' ? (Platform.OS === 'ios' ? 'Georgia' : 'serif') : undefined;

  const orderedPlans = useMemo(() => {
    const rank = (d: number) => {
      const idx = PLAN_DURATION_ORDER.indexOf(d as (typeof PLAN_DURATION_ORDER)[number]);
      return idx === -1 ? 999 : idx;
    };
    return [...plans].sort((a, b) => rank(a.durationDays) - rank(b.durationDays));
  }, [plans]);

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [bottomTab, setBottomTab] = useState<PlansBottomTab>('day');
  const [planItemsCache, setPlanItemsCache] = useState<Record<string, PlanItem[]>>({});
  const [selectedDayByPlan, setSelectedDayByPlan] = useState<Record<string, number>>({});
  const [showAllDayPassages, setShowAllDayPassages] = useState(false);
  const [studyItem, setStudyItem] = useState<FeedItem | null>(null);
  const [artworkModalOpen, setArtworkModalOpen] = useState(false);

  const selectedPlan = useMemo(() => {
    if (selectedPlanId) {
      const found = orderedPlans.find((p) => p.id === selectedPlanId);
      if (found) return found;
    }
    return orderedPlans[0] ?? null;
  }, [orderedPlans, selectedPlanId]);

  const activePlanId = selectedPlan?.id ?? '';

  useEffect(() => {
    if (!activePlanId) return;
    if (planItemsCache[activePlanId]) return;
    let cancelled = false;
    getPlanItems(activePlanId).then((items) => {
      if (cancelled) return;
      setPlanItemsCache((prev) => ({ ...prev, [activePlanId]: items }));
    });
    return () => {
      cancelled = true;
    };
  }, [activePlanId, getPlanItems, planItemsCache]);

  const plansArtwork = useMemo(() => resolvePageArtwork('plans', settings), [settings]);

  const feedById = useMemo(() => {
    const map = new Map<string, FeedItem>();
    for (const fi of feedItems) {
      map.set(fi.segment.id, fi);
    }
    return map;
  }, [feedItems]);

  const selectedProgress = selectedPlan ? planProgressMap[selectedPlan.id] : undefined;
  const completedDays = selectedProgress?.completedDays ?? [];
  const defaultNextDay = selectedPlan
    ? Math.min(selectedPlan.durationDays, completedDays.length + 1)
    : 1;
  const viewingDay = selectedPlan
    ? Math.max(1, Math.min(selectedPlan.durationDays, selectedDayByPlan[selectedPlan.id] ?? defaultNextDay))
    : 1;
  const isViewingDayCompleted = completedDays.includes(viewingDay);

  const selectedPlanItems = useMemo(
    () => (selectedPlan ? planItemsCache[selectedPlan.id] ?? [] : []),
    [planItemsCache, selectedPlan]
  );
  const viewingDayItem = useMemo(
    () => selectedPlanItems.find((pi) => pi.dayNumber === viewingDay) ?? selectedPlanItems[0] ?? null,
    [selectedPlanItems, viewingDay]
  );

  const dayFeedItems = useMemo(() => {
    if (!viewingDayItem) return [];
    const list: FeedItem[] = [];
    for (const segId of viewingDayItem.segmentIds) {
      const fi = feedById.get(segId);
      if (fi) list.push(fi);
    }
    return list;
  }, [feedById, viewingDayItem]);

  const visibleDayFeedItems = showAllDayPassages
    ? dayFeedItems
    : dayFeedItems.slice(0, INITIAL_DAY_PASSAGES);
  const remainingDayPassages = Math.max(0, dayFeedItems.length - INITIAL_DAY_PASSAGES);

  const selectPlanTab = (planId: string) => {
    setSelectedPlanId(planId);
    setBottomTab('day');
    setShowAllDayPassages(false);
  };

  const stepViewingDay = (delta: number) => {
    if (!selectedPlan) return;
    const next = Math.max(1, Math.min(selectedPlan.durationDays, viewingDay + delta));
    setSelectedDayByPlan((prev) => ({ ...prev, [selectedPlan.id]: next }));
    setShowAllDayPassages(false);
  };

  const openDayInScroll = async () => {
    if (!selectedPlan) return;
    if (!selectedProgress) {
      await startPlan(selectedPlan.id);
    }
    const items = selectedPlanItems.length > 0 ? selectedPlanItems : await getPlanItems(selectedPlan.id);
    const targetDay = items.find((i) => i.dayNumber === viewingDay) ?? items[0];
    const firstSegId = targetDay?.segmentIds[0];
    await selectWorkAndSegment(selectedPlan.workId, firstSegId, 'sequential');
    router.push('/(tabs)/scroll');
  };

  const handleCompleteDay = async () => {
    if (!selectedPlan) return;
    if (!selectedProgress) {
      await startPlan(selectedPlan.id);
    }
    const items = selectedPlanItems.length > 0 ? selectedPlanItems : await getPlanItems(selectedPlan.id);
    const targetDay = items.find((i) => i.dayNumber === viewingDay) ?? items[0];
    await completePlanDay(selectedPlan.id, viewingDay, targetDay?.segmentIds ?? []);
    if (viewingDay < selectedPlan.durationDays) {
      setSelectedDayByPlan((prev) => ({ ...prev, [selectedPlan.id]: viewingDay + 1 }));
      setShowAllDayPassages(false);
    }
  };

  const progressRatio = selectedPlan
    ? Math.min(1, completedDays.length / Math.max(1, selectedPlan.durationDays))
    : 0;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Compact Scenic Banner */}
        <ScenicHeroCard
          source={plansArtwork.source}
          badgeText={strings.artwork.plansBannerBadge}
          title={strings.artwork.plansBannerTitle}
          subtitle={strings.practice.subtitle(readEventsCount)}
          changeArtLabel={strings.artwork.changeBg}
          onPressChangeArt={() => setArtworkModalOpen(true)}
          height={124}
          cardBg={palette.card}
          cardBorder={palette.border}
        />

        {/* ================================================================
            PART 1 (TOP): 7 / 9 / 30 / 100일 읽기 계획 선택 & 실천
           ================================================================ */}
        <View style={styles.partOneSection}>
          {/* 7 / 9 / 30 / 100 Day Selector Tabs */}
          <View style={styles.planTabsRow}>
            {orderedPlans.map((plan) => {
              const active = selectedPlan?.id === plan.id;
              const prog = planProgressMap[plan.id];
              const done = prog?.completedDays.length ?? 0;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => selectPlanTab(plan.id)}
                  style={[
                    styles.planTabBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.planTabText, { color: active ? '#FFFFFF' : palette.textPrimary }]}>
                    {strings.practice.dayTabLabel(plan.durationDays)}
                  </Text>
                  {done > 0 ? (
                    <Text
                      style={[
                        styles.planTabSub,
                        { color: active ? 'rgba(255,255,255,0.9)' : palette.textSecondary },
                      ]}
                    >
                      {done}/{plan.durationDays}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {/* Selected Plan Info + Practice Controls */}
          {selectedPlan ? (
            <View style={[styles.planDetailBlock, { borderTopColor: palette.border }]}>
              <View style={styles.planHeaderRow}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    style={[styles.planTitle, KEEP_ALL_TEXT_STYLE, { color: palette.textPrimary }]}
                    {...KEEP_ALL_TEXT_PROPS}
                  >
                    {getLocalizedPlanTitle(selectedPlan, appLanguage)}
                  </Text>
                  <Text
                    style={[styles.planDesc, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
                    {...KEEP_ALL_TEXT_PROPS}
                  >
                    {getLocalizedPlanDesc(selectedPlan, appLanguage)}
                  </Text>
                </View>
                <View style={[styles.targetChip, { borderColor: palette.border }]}>
                  <Text style={[styles.targetChipText, { color: palette.primary }]}>
                    {strings.practice.dailyTargetLabel(selectedPlan.dailyTarget)}
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressSection}>
                <View style={styles.progressMetaRow}>
                  <Text style={[styles.progressLabel, { color: palette.textSecondary }]}>
                    {strings.practice.progressLabel(completedDays.length, selectedPlan.durationDays)}
                  </Text>
                  <Text style={[styles.progressPercent, { color: palette.primary }]}>
                    {Math.round(progressRatio * 100)}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: palette.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { backgroundColor: palette.primary, width: `${Math.round(progressRatio * 100)}%` },
                    ]}
                  />
                </View>
              </View>

              {/* Start Plan CTA (if not started) */}
              {!selectedProgress ? (
                <Pressable
                  onPress={() => {
                    void startPlan(selectedPlan.id);
                  }}
                  style={[styles.startPlanBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Ionicons name="flag-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.startPlanText}>{strings.practice.startPlan}</Text>
                </Pressable>
              ) : null}

              {/* Day Navigator & Actions */}
              <View style={[styles.dayControlBox, { borderTopColor: palette.border }]}>
                <View style={styles.dayNavRow}>
                  <Pressable
                    onPress={() => stepViewingDay(-1)}
                    disabled={viewingDay <= 1}
                    style={[
                      styles.dayArrowBtn,
                      getLiquidGlassButtonStyle('secondary', palette.mode),
                      viewingDay <= 1 ? { opacity: 0.4 } : null,
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="chevron-back" size={16} color={palette.textPrimary} />
                  </Pressable>

                  <View style={styles.dayCenterMeta}>
                    <Text style={[styles.dayCounterText, { color: palette.textPrimary }]}>
                      {strings.practice.dayCounter(viewingDay, selectedPlan.durationDays)}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: isViewingDayCompleted ? palette.highlightBg : 'transparent',
                          borderColor: isViewingDayCompleted ? palette.primary : palette.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isViewingDayCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                        size={11}
                        color={isViewingDayCompleted ? palette.primary : palette.textSecondary}
                      />
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: isViewingDayCompleted ? palette.primary : palette.textSecondary },
                        ]}
                      >
                        {isViewingDayCompleted
                          ? strings.practice.dayCompletedBadge
                          : strings.practice.dayInProgressBadge}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => stepViewingDay(1)}
                    disabled={viewingDay >= selectedPlan.durationDays}
                    style={[
                      styles.dayArrowBtn,
                      getLiquidGlassButtonStyle('secondary', palette.mode),
                      viewingDay >= selectedPlan.durationDays ? { opacity: 0.4 } : null,
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="chevron-forward" size={16} color={palette.textPrimary} />
                  </Pressable>
                </View>

                <View style={styles.dayActionsRow}>
                  <Pressable
                    onPress={() => {
                      void openDayInScroll();
                    }}
                    style={[styles.dayPrimaryBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="play-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.dayPrimaryText} numberOfLines={1}>
                      {strings.practice.readDay(viewingDay)}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      void handleCompleteDay();
                    }}
                    style={[
                      styles.daySecondaryBtn,
                      getLiquidGlassButtonStyle(isViewingDayCompleted ? 'primary' : 'secondary', palette.mode),
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name={isViewingDayCompleted ? 'checkmark-circle' : 'checkmark-circle-outline'}
                      size={15}
                      color={isViewingDayCompleted ? '#FFFFFF' : palette.textPrimary}
                    />
                    <Text
                      style={[
                        styles.daySecondaryText,
                        { color: isViewingDayCompleted ? '#FFFFFF' : palette.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {isViewingDayCompleted
                        ? strings.practice.completedDayBtn(viewingDay)
                        : strings.practice.completeDayBtn(viewingDay)}
                    </Text>
                  </Pressable>
                </View>

                {selectedProgress ? (
                  <View style={[styles.reminderRow, { borderTopColor: palette.border }]}>
                    <Text style={[styles.reminderText, { color: palette.textSecondary }]}>
                      {strings.practice.reminderLabel}
                    </Text>
                    <Switch
                      value={selectedProgress.reminderEnabled}
                      onValueChange={async (v) => {
                        const msg = await togglePlanReminder(selectedPlan.id, v, 8, 0);
                        if (msg) Alert.alert(strings.practice.reminderAlertTitle, msg);
                      }}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>

        {/* ================================================================
            PART 2 (BOTTOM): 탭 전환 — 오늘 일차 말씀 / 찜한 구절 다시 공부
           ================================================================ */}
        <View style={[styles.partTwoSection, { borderTopColor: palette.border }]}>
          <View style={styles.segmentTabsRow}>
            <Pressable
              onPress={() => setBottomTab('day')}
              accessibilityRole="tab"
              accessibilityState={{ selected: bottomTab === 'day' }}
              style={[
                styles.segmentTabBtn,
                getLiquidGlassButtonStyle(bottomTab === 'day' ? 'primary' : 'secondary', palette.mode),
              ]}
            >
              <Ionicons
                name="list-outline"
                size={14}
                color={bottomTab === 'day' ? '#FFFFFF' : palette.textPrimary}
              />
              <Text
                style={[
                  styles.segmentTabText,
                  { color: bottomTab === 'day' ? '#FFFFFF' : palette.textPrimary },
                ]}
              >
                {strings.practice.tabDayPassages(viewingDay, dayFeedItems.length)}
              </Text>
            </Pressable>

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
                {strings.practice.tabSavedStudy(bookmarks.length)}
              </Text>
            </Pressable>
          </View>

          {bottomTab === 'day' ? (
            <View>
              {visibleDayFeedItems.map((item) => {
                const quote = (item.segmentText?.paraphrase ?? item.segmentText?.text ?? '').trim();
                const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);
                const topic = item.segment.topics[0]
                  ? getLocalizedTopicLabel(item.segment.topics[0], appLanguage)
                  : null;
                const isSpeaking = ttsActiveSegmentId === item.segment.id;

                return (
                  <View
                    key={item.segment.id}
                    style={[styles.passageRow, { borderBottomColor: palette.border }]}
                  >
                    <Pressable
                      onPress={() => setStudyItem(item)}
                      style={{ gap: 4 }}
                      accessibilityRole="button"
                    >
                      <View style={styles.passageMetaRow}>
                        {topic ? (
                          <View style={[styles.topicTag, { borderColor: palette.border }]}>
                            <Text style={[styles.topicTagText, { color: palette.primary }]}>{topic}</Text>
                          </View>
                        ) : null}
                        <Text style={[styles.sourceText, { color: palette.textSecondary }]} numberOfLines={1}>
                          {sourceRef}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.passageQuote,
                          KEEP_ALL_TEXT_STYLE,
                          { color: palette.textPrimary, fontFamily },
                        ]}
                        numberOfLines={3}
                        {...KEEP_ALL_TEXT_PROPS}
                      >
                        {quote}
                      </Text>
                    </Pressable>

                    <View style={styles.passageActions}>
                      <Pressable
                        onPress={() => setStudyItem(item)}
                        style={[styles.smallBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                        accessibilityRole="button"
                      >
                        <Ionicons name="book-outline" size={13} color="#FFFFFF" />
                        <Text style={[styles.smallBtnText, { color: '#FFFFFF' }]}>
                          {strings.savedStudy.studyBtn}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          void toggleTts(item, quote);
                        }}
                        style={[
                          styles.smallBtn,
                          getLiquidGlassButtonStyle(isSpeaking ? 'primary' : 'secondary', palette.mode),
                        ]}
                        accessibilityRole="button"
                      >
                        <Ionicons
                          name={isSpeaking ? 'stop-circle-outline' : 'volume-high-outline'}
                          size={13}
                          color={isSpeaking ? '#FFFFFF' : palette.textPrimary}
                        />
                        <Text style={[styles.smallBtnText, { color: isSpeaking ? '#FFFFFF' : palette.textPrimary }]}>
                          {isSpeaking ? strings.savedStudy.stopBtn : strings.savedStudy.listenBtn}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={async () => {
                          await navigateToSegmentById(item.segment.id);
                          router.push('/(tabs)/scroll');
                        }}
                        style={[styles.smallBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                        accessibilityRole="button"
                      >
                        <Ionicons name="arrow-forward-outline" size={13} color={palette.textSecondary} />
                        <Text style={[styles.smallBtnText, { color: palette.textSecondary }]}>
                          {strings.savedStudy.openScrollBtn}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}

              {remainingDayPassages > 0 ? (
                <Pressable
                  onPress={() => setShowAllDayPassages((v) => !v)}
                  style={[styles.expandBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.expandBtnText, { color: palette.primary }]}>
                    {showAllDayPassages
                      ? strings.practice.showLessPassages
                      : strings.practice.showMorePassages(remainingDayPassages)}
                  </Text>
                  <Ionicons
                    name={showAllDayPassages ? 'chevron-up' : 'chevron-down'}
                    size={15}
                    color={palette.primary}
                  />
                </Pressable>
              ) : null}
            </View>
          ) : (
            <SavedStudySection hideHeader />
          )}
        </View>
      </ScrollView>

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

      <PageBgPickerModal
        visible={artworkModalOpen}
        pageKey="plans"
        onClose={() => setArtworkModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 28,
  },
  partOneSection: {
    marginTop: 10,
    gap: 10,
  },
  planTabsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  planTabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  planTabText: { fontSize: 13.5, fontWeight: '800' },
  planTabSub: { fontSize: 10, fontWeight: '700', marginTop: 1, fontVariant: ['tabular-nums'] },
  planDetailBlock: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  planHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  planTitle: { fontSize: 15.5, fontWeight: '800', lineHeight: 21 },
  planDesc: { fontSize: 12.5, lineHeight: 18 },
  targetChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  targetChipText: { fontSize: 11, fontWeight: '700' },
  progressSection: { gap: 4 },
  progressMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: { fontSize: 11.5, fontWeight: '600' },
  progressPercent: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progressTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 3 },
  startPlanBtn: {
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  startPlanText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  dayControlBox: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  dayNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dayArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCenterMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dayCounterText: { fontSize: 14.5, fontWeight: '800' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusBadgeText: { fontSize: 10.5, fontWeight: '700' },
  dayActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dayPrimaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  dayPrimaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  daySecondaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  daySecondaryText: { fontSize: 12.5, fontWeight: '700' },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  reminderText: { fontSize: 12, fontWeight: '600' },
  partTwoSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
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
  segmentTabText: { fontSize: 12.5, fontWeight: '700' },
  passageRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 7,
  },
  passageMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topicTag: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topicTagText: { fontSize: 11, fontWeight: '700' },
  sourceText: { fontSize: 11.5, flex: 1 },
  passageQuote: { fontSize: 14.5, lineHeight: 21, fontWeight: '600' },
  passageActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    minHeight: 30,
    borderRadius: LIQUID_RADIUS,
  },
  smallBtnText: { fontSize: 12, fontWeight: '700' },
  expandBtn: {
    marginTop: 8,
    minHeight: 36,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  expandBtnText: { fontSize: 12.5, fontWeight: '700' },
});
