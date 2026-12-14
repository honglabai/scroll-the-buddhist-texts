import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_TOP_HEADER_CONTENT_HEIGHT } from '../../src/components/AppTopHeader';
import { AutoScrollSetupModal } from '../../src/components/AutoScrollSetupModal';
import { MeditationSlideStage } from '../../src/components/MeditationSlideStage';
import { NoteModal } from '../../src/components/NoteModal';
import { StudyModal } from '../../src/components/StudyModal';
import { VerseCard } from '../../src/components/VerseCard';
import { ViralShareModal } from '../../src/components/ViralShareModal';
import { resolvePageArtwork } from '../../src/components/pageArtworks';
import {
  getLiquidGlassButtonStyle,
  LIQUID_RADIUS,
  MIN_TOUCH_SIZE,
  OUTLINED_WHITE_TEXT_STYLE,
} from '../../src/components/theme';
import { MeditationDeck } from '../../src/domain/meditationSession';
import { TOPICS } from '../../src/domain/readingRules';
import { useApp, type FeedItem } from '../../src/features/app/AppProvider';
import {
  getLocalizedEditionLabel,
  getLocalizedSourceRef,
  getLocalizedTopicLabel,
  getLocalizedTranslator,
  getLocalizedWorkTitle,
} from '../../src/i18n/strings';
import { bgmController } from '../../src/services/bgmService';
import { preloadStudioAudio, speakSegment } from '../../src/services/ttsService';
import { wakeLockController } from '../../src/services/wakeLockService';

type PickerTab = 'chapter' | 'work' | 'edition' | 'topic';

export default function ScrollReaderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    ready,
    error,
    palette,
    appLanguage,
    strings,
    settings,
    reduceMotionEffective,
    works,
    currentWork,
    currentMode,
    activeTopic,
    editionsForCurrentWork,
    sectionsForCurrentWork,
    currentEdition,
    feedItems,
    currentSegmentIndex,
    targetSegmentId,
    bookmarks,
    notes,
    ttsActiveSegmentId,
    selectWorkAndSegment,
    navigateToSegmentById,
    selectTopicFeed,
    switchEdition,
    onSegmentFocused,
    toggleBookmark,
    toggleTts,
    stopTts,
    autoScrollRunning,
    meditationSessionSeq,
    autoScrollSetupOpen,
    meditationImmersive,
    setAutoScrollSetupOpen,
    setMeditationHudVisible,
    stopAutoScroll,
    clearTargetSegment,
  } = useApp();

  const [feedHeight, setFeedHeight] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<PickerTab>('chapter');
  const [studyItem, setStudyItem] = useState<FeedItem | null>(null);
  const [noteItem, setNoteItem] = useState<FeedItem | null>(null);
  const [viralItem, setViralItem] = useState<FeedItem | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(() => bgmController.isEnabled());
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [meditationStep, setMeditationStep] = useState<{
    seq: number;
    segmentId: string;
    outgoingSegmentId?: string;
    animId: number;
  } | null>(null);
  const autoScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenFocusedRef = useRef(true);
  const meditationDeckRef = useRef<MeditationDeck | null>(null);
  const meditationDeckSeqRef = useRef<number>(-1);
  const meditationActiveRef = useRef(false);
  const feedHeightRef = useRef(feedHeight);
  const programmaticJumpLockUntilRef = useRef(0);
  const lastMeditationSpokenKeyRef = useRef<string | null>(null);

  const currentSegmentIndexRef = useRef(currentSegmentIndex);
  useEffect(() => {
    currentSegmentIndexRef.current = currentSegmentIndex;
  }, [currentSegmentIndex]);

  useEffect(() => {
    const prevHeight = feedHeightRef.current;
    feedHeightRef.current = feedHeight;
    if (
      !meditationActiveRef.current &&
      prevHeight > 0 &&
      feedHeight > 0 &&
      prevHeight !== feedHeight &&
      feedItems.length > 0 &&
      currentSegmentIndexRef.current > 0
    ) {
      programmaticJumpLockUntilRef.current = Date.now() + 350;
      flatListRef.current?.scrollToOffset({
        offset: currentSegmentIndexRef.current * feedHeight,
        animated: false,
      });
    }
  }, [feedHeight, feedItems.length]);

  const autoCfg = settings.autoScroll ?? {
    configured: false,
    readAloud: true,
    postTtsDelaySec: 5,
    noTtsDelaySec: 8,
    bgmEnabled: true,
    durationMinutes: 15,
    loopAtEnd: true,
    randomOrder: true,
    bookmarksFirst: false,
  };

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.segmentId)), [bookmarks]);
  const bookmarkedIdsInFeed = useMemo(
    () => feedItems.filter((fi) => bookmarkedIds.has(fi.segment.id)).map((fi) => fi.segment.id),
    [feedItems, bookmarkedIds]
  );

  // Single source of truth for the currently displayed AND spoken meditation card
  const activeMeditationSegId = useMemo(() => {
    if (!autoScrollRunning || feedItems.length === 0) return null;
    if (meditationStep && meditationStep.seq === meditationSessionSeq) {
      return meditationStep.segmentId;
    }
    const currentId = feedItems[currentSegmentIndex]?.segment.id ?? feedItems[0]?.segment.id ?? null;
    if (autoCfg.bookmarksFirst && bookmarkedIdsInFeed.length > 0) {
      if (currentId && bookmarkedIds.has(currentId)) {
        return currentId;
      }
      return bookmarkedIdsInFeed[0];
    }
    return currentId;
  }, [
    autoScrollRunning,
    feedItems,
    meditationStep,
    meditationSessionSeq,
    currentSegmentIndex,
    autoCfg.bookmarksFirst,
    bookmarkedIdsInFeed,
    bookmarkedIds,
  ]);

  const activeMeditationIndex = useMemo(() => {
    if (!activeMeditationSegId) return -1;
    return feedItems.findIndex((fi) => fi.segment.id === activeMeditationSegId);
  }, [activeMeditationSegId, feedItems]);

  const activeMeditationItem =
    activeMeditationIndex >= 0 ? feedItems[activeMeditationIndex] : null;

  const outgoingMeditationSegId =
    autoScrollRunning &&
    meditationStep &&
    meditationStep.seq === meditationSessionSeq &&
    meditationStep.outgoingSegmentId
      ? meditationStep.outgoingSegmentId
      : null;

  const outgoingMeditationIndex = useMemo(() => {
    if (!outgoingMeditationSegId) return -1;
    return feedItems.findIndex((fi) => fi.segment.id === outgoingMeditationSegId);
  }, [outgoingMeditationSegId, feedItems]);

  const outgoingMeditationItem =
    outgoingMeditationIndex >= 0 ? feedItems[outgoingMeditationIndex] : null;

  const activeMeditationAnimId =
    autoScrollRunning && meditationStep && meditationStep.seq === meditationSessionSeq
      ? meditationStep.animId
      : 0;

  useEffect(() => bgmController.subscribe(setBgmEnabled), []);

  useFocusEffect(
    useCallback(() => {
      screenFocusedRef.current = true;
      bgmController.setScreenActive(true);
      const onVis = () => {
        if (typeof document !== 'undefined') {
          bgmController.setScreenActive(!document.hidden);
        }
      };
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVis);
      }
      return () => {
        screenFocusedRef.current = false;
        if (autoScrollTimerRef.current) {
          clearTimeout(autoScrollTimerRef.current);
          autoScrollTimerRef.current = null;
        }
        if (Platform.OS === 'web' && typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', onVis);
        }
        bgmController.setScreenActive(false);
        void wakeLockController.release();
        stopAutoScroll();
        void stopTts();
      };
    }, [stopAutoScroll, stopTts])
  );

  const flatListRef = useRef<FlatList<FeedItem>>(null);
  const noteCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of notes) {
      map.set(n.segmentId, (map.get(n.segmentId) ?? 0) + 1);
    }
    return map;
  }, [notes]);

  useEffect(() => {
    if (!targetSegmentId || feedItems.length === 0) return;
    const idx = feedItems.findIndex((i) => i.segment.id === targetSegmentId);
    if (idx >= 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: idx,
          animated: !reduceMotionEffective,
        });
      }, 60);
    }
    clearTargetSegment();
  }, [targetSegmentId, feedItems, reduceMotionEffective, clearTargetSegment]);

  // Auto-Scroll: Wake Lock, BGM sync, and fresh non-repeating session deck lifecycle
  useEffect(() => {
    meditationActiveRef.current = autoScrollRunning;
    if (!autoScrollRunning) {
      if (autoScrollTimerRef.current) {
        clearTimeout(autoScrollTimerRef.current);
        autoScrollTimerRef.current = null;
      }
      meditationDeckRef.current = null;
      meditationDeckSeqRef.current = -1;
      lastMeditationSpokenKeyRef.current = null;
      programmaticJumpLockUntilRef.current = 0;
      void wakeLockController.release();
      void stopTts();
      return;
    }

    void wakeLockController.acquire();
    bgmController.setEnabled(Boolean(autoCfg.bgmEnabled));
  }, [autoScrollRunning, autoCfg.bgmEnabled, stopTts]);

  // Auto-Scroll: Session countdown timer
  useEffect(() => {
    if (!autoScrollRunning || autoCfg.durationMinutes <= 0) return;
    const endAt = Date.now() + autoCfg.durationMinutes * 60 * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        stopAutoScroll();
        setNoticeBanner(strings.autoScroll.finishedNotice);
      }
    };
    const initTimer = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [autoScrollRunning, autoCfg.durationMinutes, stopAutoScroll, strings.autoScroll.finishedNotice]);

  const advanceMeditationNext = useCallback(() => {
    const deck = meditationDeckRef.current;
    if (!deck) return;
    const nextSegId = deck.consumeNext();
    if (!nextSegId) {
      stopAutoScroll();
      setNoticeBanner(strings.autoScroll.finishedNotice);
      return;
    }
    const nextIdx = feedItems.findIndex((fi) => fi.segment.id === nextSegId);
    if (nextIdx < 0) {
      stopAutoScroll();
      setNoticeBanner(strings.autoScroll.finishedNotice);
      return;
    }
    setMeditationStep((prev) => ({
      seq: meditationSessionSeq,
      segmentId: nextSegId,
      outgoingSegmentId:
        activeMeditationSegId && activeMeditationSegId !== nextSegId
          ? activeMeditationSegId
          : undefined,
      animId: (prev?.animId ?? 0) + 1,
    }));
    onSegmentFocused(nextSegId, nextIdx);
  }, [
    activeMeditationSegId,
    feedItems,
    meditationSessionSeq,
    onSegmentFocused,
    stopAutoScroll,
    strings.autoScroll.finishedNotice,
  ]);

  // Auto-Scroll: Per-card narration + delay + non-repeating advance loop
  // Both rendered card and spoken MP3 strictly use the exact same activeMeditationItem.
  useEffect(() => {
    if (!autoScrollRunning || !screenFocusedRef.current || !activeMeditationItem) {
      if (autoScrollTimerRef.current) {
        clearTimeout(autoScrollTimerRef.current);
        autoScrollTimerRef.current = null;
      }
      return;
    }

    const item = activeMeditationItem;
    const spokenKey = `${meditationSessionSeq}:${item.segment.id}`;
    if (lastMeditationSpokenKeyRef.current === spokenKey && autoScrollTimerRef.current) {
      return;
    }

    if (autoScrollTimerRef.current) {
      clearTimeout(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }

    const useRandom = autoCfg.randomOrder !== false;
    if (!meditationDeckRef.current || meditationDeckSeqRef.current !== meditationSessionSeq) {
      meditationDeckRef.current = new MeditationDeck(
        feedItems.map((fi) => fi.segment.id),
        item.segment.id,
        useRandom,
        Math.random,
        autoCfg.bookmarksFirst ? bookmarkedIdsInFeed : undefined
      );
      meditationDeckSeqRef.current = meditationSessionSeq;
    } else {
      meditationDeckRef.current.markSeen(item.segment.id);
    }
    lastMeditationSpokenKeyRef.current = spokenKey;

    let cancelled = false;
    const deck = meditationDeckRef.current;
    const upcomingSegmentId = deck.peekNext();

    const triggerNext = () => {
      if (cancelled) return;
      advanceMeditationNext();
    };

    if (autoCfg.readAloud) {
      if (upcomingSegmentId) {
        void preloadStudioAudio(upcomingSegmentId, appLanguage);
      }

      const quoteText = item.segmentText?.paraphrase ?? item.segmentText?.text ?? '';
      const lang = item.edition.lang ?? appLanguage;
      void speakSegment({
        segmentId: item.segment.id,
        text: quoteText,
        lang,
        appLanguage,
        rate: settings.ttsRate,
        tone: settings.ttsTone,
        bgmDucking: settings.ttsBgmDucking,
        voiceId: settings.ttsVoiceId,
        preferStudioAudio: true,
        rights: item.rights,
        onDone: () => {
          if (cancelled) return;
          autoScrollTimerRef.current = setTimeout(triggerNext, autoCfg.postTtsDelaySec * 1000);
        },
        onError: () => {
          if (cancelled) return;
          autoScrollTimerRef.current = setTimeout(triggerNext, autoCfg.noTtsDelaySec * 1000);
        },
      }).then((res) => {
        if (!res.started && !cancelled) {
          autoScrollTimerRef.current = setTimeout(triggerNext, autoCfg.noTtsDelaySec * 1000);
        }
      });
    } else {
      autoScrollTimerRef.current = setTimeout(triggerNext, autoCfg.noTtsDelaySec * 1000);
    }

    return () => {
      cancelled = true;
      if (autoScrollTimerRef.current) {
        clearTimeout(autoScrollTimerRef.current);
        autoScrollTimerRef.current = null;
      }
    };
  }, [
    autoScrollRunning,
    meditationSessionSeq,
    activeMeditationItem,
    feedItems,
    autoCfg.readAloud,
    autoCfg.postTtsDelaySec,
    autoCfg.noTtsDelaySec,
    autoCfg.randomOrder,
    autoCfg.bookmarksFirst,
    bookmarkedIdsInFeed,
    advanceMeditationNext,
    appLanguage,
    settings.ttsRate,
    settings.ttsTone,
    settings.ttsBgmDucking,
    settings.ttsVoiceId,
  ]);

  const onFeedLayout = (e: { nativeEvent: { layout: { height: number } } }) => {
    const h = e.nativeEvent.layout.height;
    if (h > 200 && Math.abs(h - feedHeight) > 0.5) {
      setFeedHeight(h);
    }
  };

  const [viewabilityConfig] = useState({ itemVisiblePercentThreshold: 60 });
  const onSegmentFocusedRef = useRef(onSegmentFocused);
  useEffect(() => {
    onSegmentFocusedRef.current = onSegmentFocused;
  }, [onSegmentFocused]);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { index?: number | null; item: unknown }[] }) => {
      const first = viewableItems[0];
      if (!first || typeof first.index !== 'number') return;
      if (meditationActiveRef.current || Date.now() < programmaticJumpLockUntilRef.current) {
        return;
      }
      const item = first.item as FeedItem;
      onSegmentFocusedRef.current(item.segment.id, first.index);
    },
    []
  );

  const scrollToIndex = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= feedItems.length) return;
      flatListRef.current?.scrollToIndex({ index: idx, animated: !reduceMotionEffective });
    },
    [feedItems.length, reduceMotionEffective]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (pickerOpen || studyItem || noteItem || viralItem) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToIndex(Math.min(feedItems.length - 1, currentSegmentIndex + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToIndex(Math.max(0, currentSegmentIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentSegmentIndex, feedItems.length, noteItem, pickerOpen, scrollToIndex, studyItem, viralItem]);

  if (!ready) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.coral} />
        <Text style={{ color: palette.textSecondary, marginTop: 12 }}>{strings.home.loading}</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: palette.background }]}>
        <Text style={{ color: palette.danger, fontSize: 16, fontWeight: '700' }}>
          {strings.home.errorTitle}
        </Text>
        <Text style={{ color: palette.textPrimary, marginTop: 8 }}>{error}</Text>
      </SafeAreaView>
    );
  }

  const currentWorkTitle = currentWork ? getLocalizedWorkTitle(currentWork, appLanguage) : '';
  const shortWorkTitle = currentWorkTitle.replace(/\s*\(.*\)/, '');
  const activeTopicDisplay = activeTopic ? getLocalizedTopicLabel(activeTopic, appLanguage) : null;
  const displayedIndex =
    autoScrollRunning && activeMeditationIndex >= 0 ? activeMeditationIndex : currentSegmentIndex;
  const selectorChipLabel =
    currentMode === 'topic' && activeTopicDisplay
      ? activeTopicDisplay
      : `${shortWorkTitle} ${displayedIndex + 1}`;

  const scrollBackdropSource = resolvePageArtwork('scroll', settings, currentWork?.id).source;

  return (
    <View style={[styles.screenOuter, { backgroundColor: '#12211A' }]}>
      <View style={styles.stageColumn} onLayout={onFeedLayout}>
        {settings.scrollBackdropEnabled ? (
          <View pointerEvents="none" style={styles.backdropLayer}>
            <Image source={scrollBackdropSource} style={styles.backdropImage} resizeMode="cover" />
            <View
              style={[
                styles.backdropGlaze,
                {
                  backgroundColor: 'rgba(14, 24, 19, 0.68)',
                },
              ]}
            />
          </View>
        ) : null}

        {/* Minimalist Floating Top Pill Navigation (Hidden during immersive Meditation) */}
        {!meditationImmersive && (
          <View
            style={[
              styles.floatingTopBar,
              { paddingTop: Math.max(insets.top, 6) + APP_TOP_HEADER_CONTENT_HEIGHT + 2 },
            ]}
          >
          <View style={styles.topLeftGroup}>
            <View
              style={[styles.pillBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
              accessibilityLabel={`${displayedIndex + 1} / ${feedItems.length}`}
            >
              <Text style={[styles.pillText, OUTLINED_WHITE_TEXT_STYLE]}>
                {feedItems.length > 0 ? `${displayedIndex + 1} / ${feedItems.length}` : '0 / 0'}
              </Text>
            </View>
          </View>

          <View style={styles.topRightGroup}>
            <Pressable
              onPress={() => {
                setPickerTab('chapter');
                setPickerOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.scrollUi.pickerTitle}
              style={[
                styles.selectorPill,
                getLiquidGlassButtonStyle('darkGlass', 'dark'),
              ]}
            >
              <Text style={[styles.pillText, styles.selectorText, OUTLINED_WHITE_TEXT_STYLE]} numberOfLines={1}>
                {selectorChipLabel}
              </Text>
              <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        )}

        {autoScrollRunning && !meditationImmersive && (
          <View
            style={[
              styles.meditationSubBar,
              { top: Math.max(insets.top, 6) + APP_TOP_HEADER_CONTENT_HEIGHT + 42 },
            ]}
          >
            <View
              style={[
                styles.meditationStatusBtn,
                getLiquidGlassButtonStyle('darkGlass', 'dark'),
                { borderColor: 'rgba(152, 232, 185, 0.5)' },
              ]}
            >
              <Ionicons name="flower" size={14} color="#98E8B9" />
              <Text style={[styles.pillText, OUTLINED_WHITE_TEXT_STYLE]} numberOfLines={1}>
                {strings.autoScroll.runningBadge}
                {autoCfg.durationMinutes > 0
                  ? (() => {
                      const displaySec = remainingSec ?? autoCfg.durationMinutes * 60;
                      return ` · ${String(Math.floor(displaySec / 60)).padStart(2, '0')}:${String(displaySec % 60).padStart(2, '0')}`;
                    })()
                  : ' · ∞'}
              </Text>
            </View>

            <View style={styles.meditationActionGroup}>
              <Pressable
                onPress={() => setMeditationHudVisible(false)}
                accessibilityRole="button"
                accessibilityLabel={strings.autoScroll.hideControlsBtn}
                style={[styles.meditationActionBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
              >
                <Ionicons name="eye-off-outline" size={14} color="#FFFFFF" />
                <Text style={[styles.pillText, OUTLINED_WHITE_TEXT_STYLE]} numberOfLines={1}>
                  {strings.autoScroll.hideControlsBtn}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setAutoScrollSetupOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={strings.autoScroll.modalTitle}
                style={[styles.circleIconBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
              >
                <Ionicons name="settings-outline" size={17} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={stopAutoScroll}
                accessibilityRole="button"
                accessibilityLabel={strings.autoScroll.stopBtn}
                style={[
                  styles.meditationActionBtn,
                  getLiquidGlassButtonStyle('darkGlass', 'dark'),
                  styles.meditationStopBtn,
                ]}
              >
                <Text style={[styles.pillText, OUTLINED_WHITE_TEXT_STYLE]} numberOfLines={1}>
                  {strings.autoScroll.stopBtn}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {noticeBanner && (
          <View
              style={[
                styles.floatingBanner,
                {
                  top: Math.max(insets.top, 6) + APP_TOP_HEADER_CONTENT_HEIGHT + 46,
                  backgroundColor: palette.highlightBg,
                  borderColor: palette.coral,
                  borderWidth: 1,
                },
              ]}
          >
            <Text style={{ color: palette.textPrimary, fontSize: 13, flex: 1 }}>{noticeBanner}</Text>
            <Pressable onPress={() => setNoticeBanner(null)}>
              <Ionicons name="close" size={18} color={palette.textPrimary} />
            </Pressable>
          </View>
        )}

        {/* Full-Screen Stage: Direct single-card rendering during Meditation guarantees 100% text-audio sync */}
        {feedItems.length === 0 ? (
          <View style={[styles.center, { backgroundColor: palette.background }]}>
            <Text style={{ color: palette.textSecondary, fontSize: 15 }}>{strings.home.emptyFeed}</Text>
          </View>
        ) : feedHeight <= 0 ? (
          <View style={styles.feedList} />
        ) : autoScrollRunning && activeMeditationItem ? (
          <View style={styles.feedList}>
            <MeditationSlideStage
              cardHeight={feedHeight}
              animId={activeMeditationAnimId}
              reduceMotion={reduceMotionEffective}
              outgoing={
                outgoingMeditationItem ? (
                  <VerseCard
                    key={`out-${outgoingMeditationItem.segment.id}`}
                    item={outgoingMeditationItem}
                    index={outgoingMeditationIndex}
                    total={feedItems.length}
                    cardHeight={feedHeight}
                    topInset={Math.max(insets.top, 6) + APP_TOP_HEADER_CONTENT_HEIGHT + 16}
                    bottomInset={68 + insets.bottom}
                    palette={palette}
                    appLanguage={appLanguage}
                    fontScaleLevel={settings.fontScaleLevel}
                    fontStyle={settings.fontStyle}
                    lineHeightMultiplier={settings.lineHeightMultiplier}
                    isBookmarked={bookmarkedIds.has(outgoingMeditationItem.segment.id)}
                    noteCount={noteCountMap.get(outgoingMeditationItem.segment.id) ?? 0}
                    isTtsActive={false}
                    isBgmEnabled={bgmEnabled}
                    scenicBackdropActive={Boolean(settings.scrollBackdropEnabled)}
                    immersive={meditationImmersive}
                    isMeditation
                    canGoNext={false}
                    onNext={() => {}}
                    onToggleBgm={() => {}}
                    onToggleBookmark={() => {}}
                    onOpenStudy={() => {}}
                    onOpenNote={() => {}}
                    onOpenViralCard={() => {}}
                    onToggleTts={() => {}}
                  />
                ) : null
              }
              incoming={
                <VerseCard
                  key={activeMeditationItem.segment.id}
                  item={activeMeditationItem}
                  index={activeMeditationIndex}
                  total={feedItems.length}
                  cardHeight={feedHeight}
                  topInset={Math.max(insets.top, 6) + APP_TOP_HEADER_CONTENT_HEIGHT + 16}
                  bottomInset={68 + insets.bottom}
                  palette={palette}
                  appLanguage={appLanguage}
                  fontScaleLevel={settings.fontScaleLevel}
                  fontStyle={settings.fontStyle}
                  lineHeightMultiplier={settings.lineHeightMultiplier}
                  isBookmarked={bookmarkedIds.has(activeMeditationItem.segment.id)}
                  noteCount={noteCountMap.get(activeMeditationItem.segment.id) ?? 0}
                  isTtsActive={ttsActiveSegmentId === activeMeditationItem.segment.id}
                  isBgmEnabled={bgmEnabled}
                  scenicBackdropActive={Boolean(settings.scrollBackdropEnabled)}
                  immersive={meditationImmersive}
                  isMeditation
                  canGoNext={feedItems.length > 1}
                  onNext={advanceMeditationNext}
                  onToggleBgm={() => bgmController.toggle()}
                  onToggleBookmark={() =>
                    toggleBookmark(
                      activeMeditationItem.segment.id,
                      activeMeditationItem.edition.id,
                      strings.saved.defaultFolder
                    )
                  }
                  onOpenStudy={() => setStudyItem(activeMeditationItem)}
                  onOpenNote={() => setNoteItem(activeMeditationItem)}
                  onOpenViralCard={() => setViralItem(activeMeditationItem)}
                  onToggleTts={async (spokenText) => {
                    const errMsg = await toggleTts(activeMeditationItem, spokenText);
                    if (errMsg) setNoticeBanner(errMsg);
                  }}
                />
              }
            />
          </View>
        ) : (
          <FlatList
            key={`feed-${Math.round(feedHeight)}`}
            ref={flatListRef}
            style={styles.feedList}
            data={feedItems}
            initialScrollIndex={
              currentSegmentIndex > 0 && currentSegmentIndex < feedItems.length
                ? currentSegmentIndex
                : undefined
            }
            extraData={`${Math.round(feedHeight)}-${meditationImmersive}-${ttsActiveSegmentId ?? ''}-${bgmEnabled}`}
            keyExtractor={(item) => item.segment.id}
            pagingEnabled
            disableIntervalMomentum
            decelerationRate="fast"
            overScrollMode="never"
            bounces={false}
            snapToInterval={Platform.OS === 'web' ? feedHeight : undefined}
            snapToAlignment={Platform.OS === 'web' ? 'start' : undefined}
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, index) => ({
              length: feedHeight,
              offset: feedHeight * index,
              index,
            })}
            onMomentumScrollEnd={(e) => {
              if (meditationActiveRef.current || feedHeight <= 0) return;
              const pageIdx = Math.max(
                0,
                Math.min(feedItems.length - 1, Math.round(e.nativeEvent.contentOffset.y / feedHeight))
              );
              const landed = feedItems[pageIdx];
              if (landed && pageIdx !== currentSegmentIndexRef.current) {
                onSegmentFocusedRef.current(landed.segment.id, pageIdx);
              }
            }}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            onScrollToIndexFailed={() => {}}
            ListFooterComponent={
              <View
                style={[
                  styles.endCard,
                  {
                    height: feedHeight,
                    backgroundColor: 'transparent',
                  },
                ]}
              >
                <View style={[styles.endInner, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Ionicons name="checkmark-circle-outline" size={44} color={palette.coral} />
                  <Text style={[styles.endTitle, { color: palette.textPrimary }]}>
                    {currentMode === 'topic' && activeTopicDisplay
                      ? strings.home.endTopic(activeTopicDisplay)
                      : strings.home.endWork(currentWorkTitle)}
                  </Text>
                  <Text style={[styles.endDesc, { color: palette.textSecondary }]}>
                    {strings.home.endDesc}
                  </Text>
                  <Pressable
                    onPress={() => router.push('/(tabs)/library')}
                    accessibilityRole="button"
                    accessibilityLabel={strings.home.chooseNext}
                    style={[styles.endBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                      {strings.home.chooseNext}
                    </Text>
                  </Pressable>
                </View>
              </View>
            }
            renderItem={({ item, index }) => (
              <VerseCard
                item={item}
                index={index}
                total={feedItems.length}
                cardHeight={feedHeight}
                topInset={Math.max(insets.top, 6) + APP_TOP_HEADER_CONTENT_HEIGHT + 16}
                bottomInset={68 + insets.bottom}
                palette={palette}
                appLanguage={appLanguage}
                fontScaleLevel={settings.fontScaleLevel}
                fontStyle={settings.fontStyle}
                lineHeightMultiplier={settings.lineHeightMultiplier}
                isBookmarked={bookmarkedIds.has(item.segment.id)}
                noteCount={noteCountMap.get(item.segment.id) ?? 0}
                isTtsActive={ttsActiveSegmentId === item.segment.id}
                isBgmEnabled={bgmEnabled}
                scenicBackdropActive={Boolean(settings.scrollBackdropEnabled)}
                immersive={meditationImmersive}
                canGoNext={index < feedItems.length - 1}
                onNext={() => scrollToIndex(index + 1)}
                onToggleBgm={() => bgmController.toggle()}
                onToggleBookmark={() =>
                  toggleBookmark(item.segment.id, item.edition.id, strings.saved.defaultFolder)
                }
                onOpenStudy={() => setStudyItem(item)}
                onOpenNote={() => setNoteItem(item)}
                onOpenViralCard={() => setViralItem(item)}
                onToggleTts={async (spokenText) => {
                  const errMsg = await toggleTts(item, spokenText);
                  if (errMsg) setNoticeBanner(errMsg);
                }}
              />
            )}
          />
        )}

        {/* Full-Screen Single-Tap Overlay in Immersive Meditation Mode to Reveal Menus */}
        {meditationImmersive && (
          <Pressable
            onPress={() => setMeditationHudVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={strings.autoScroll.tapToRevealNote}
            style={styles.immersiveTapOverlay}
          />
        )}
      </View>

      {/* Study Modal */}
      <StudyModal
        visible={Boolean(studyItem)}
        item={studyItem}
        onClose={() => setStudyItem(null)}
        onNavigateToSegment={async (segId) => {
          const targetIdx = feedItems.findIndex((f) => f.segment.id === segId);
          if (targetIdx >= 0) {
            scrollToIndex(targetIdx);
          } else {
            const moved = await navigateToSegmentById(segId);
            if (!moved) {
              setNoticeBanner(strings.home.missingSegment);
            }
          }
        }}
      />

      {/* Note Modal */}
      <NoteModal visible={Boolean(noteItem)} item={noteItem} onClose={() => setNoteItem(null)} />

      {/* Viral Share & Forward Modal */}
      <ViralShareModal
        visible={Boolean(viralItem)}
        item={viralItem}
        onClose={() => setViralItem(null)}
      />

      {/* Auto-Scroll First-Time & Quick Setup Modal */}
      <AutoScrollSetupModal
        visible={autoScrollSetupOpen}
        onClose={() => setAutoScrollSetupOpen(false)}
      />

      {/* Combined Scripture / Chapter / Edition / Topic Selector Modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.bottomSheet,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
                paddingBottom: 16 + Math.max(insets.bottom, 0),
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: palette.textPrimary }]}>
                {strings.scrollUi.pickerTitle}
              </Text>
              <Pressable onPress={() => setPickerOpen(false)} style={styles.closeIconBtn}>
                <Ionicons name="close" size={22} color={palette.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.pickerTabRow}>
              {(
                [
                  { id: 'chapter', label: strings.scrollUi.pickerChapterTab },
                  ...(works.length > 1
                    ? [{ id: 'work' as PickerTab, label: strings.scrollUi.pickerWorkTab }]
                    : []),
                  { id: 'edition', label: strings.scrollUi.pickerEditionTab },
                  { id: 'topic', label: strings.home.topic },
                ] as { id: PickerTab; label: string }[]
              ).map((pt) => {
                const active = pickerTab === pt.id;
                return (
                  <Pressable
                    key={pt.id}
                    onPress={() => setPickerTab(pt.id)}
                    style={[
                      styles.pickerTabChip,
                      getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : palette.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {pt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {pickerTab === 'chapter' && sectionsForCurrentWork.length > 1 && currentMode === 'sequential' && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingBottom: 8 }}
                style={{ flexGrow: 0, marginBottom: 4 }}
              >
                {sectionsForCurrentWork.map((sec) => {
                  const firstIdx = feedItems.findIndex((fi) => fi.segment.sectionId === sec.id);
                  if (firstIdx < 0) return null;
                  const activeSec = feedItems[currentSegmentIndex]?.segment.sectionId === sec.id;
                  const label = appLanguage === 'en' && sec.titleEn ? sec.titleEn : sec.title;
                  return (
                    <Pressable
                      key={sec.id}
                      onPress={() => {
                        setPickerOpen(false);
                        scrollToIndex(firstIdx);
                      }}
                      style={[
                        styles.pickerTabChip,
                        { flex: 0, paddingHorizontal: 10 },
                        getLiquidGlassButtonStyle(activeSec ? 'primary' : 'secondary', palette.mode),
                      ]}
                    >
                      <Text
                        style={{
                          color: activeSec ? '#FFFFFF' : palette.textPrimary,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <ScrollView style={{ maxHeight: 340 }} contentContainerStyle={{ paddingBottom: 12 }}>
              {pickerTab === 'chapter' &&
                feedItems.map((fi, idx) => {
                  const selected = idx === currentSegmentIndex;
                  return (
                    <Pressable
                      key={fi.segment.id}
                      onPress={() => {
                        setPickerOpen(false);
                        scrollToIndex(idx);
                      }}
                      style={[
                        styles.sheetRow,
                        {
                          borderBottomColor: palette.border,
                          backgroundColor: selected ? palette.highlightBg : 'transparent',
                        },
                      ]}
                    >
                      <Text style={{ color: palette.textPrimary, fontWeight: selected ? '700' : '500', flex: 1 }}>
                        {idx + 1}. {getLocalizedSourceRef(fi.segment, appLanguage)}
                      </Text>
                      {selected && <Ionicons name="checkmark" size={18} color={palette.coral} />}
                    </Pressable>
                  );
                })}

              {pickerTab === 'work' &&
                works.map((w) => {
                  const selected = currentWork?.id === w.id && currentMode === 'sequential';
                  return (
                    <Pressable
                      key={w.id}
                      onPress={async () => {
                        setPickerOpen(false);
                        await selectWorkAndSegment(w.id, undefined, 'sequential');
                      }}
                      style={[
                        styles.sheetRow,
                        {
                          borderBottomColor: palette.border,
                          backgroundColor: selected ? palette.highlightBg : 'transparent',
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: palette.textPrimary, fontWeight: '700' }}>
                          {getLocalizedWorkTitle(w, appLanguage)}
                        </Text>
                        <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                          {strings.library.unitLabel(w.totalSegments)}
                        </Text>
                      </View>
                      {selected && <Ionicons name="checkmark" size={18} color={palette.coral} />}
                    </Pressable>
                  );
                })}

              {pickerTab === 'edition' &&
                editionsForCurrentWork.map((ed) => {
                  const selected = currentEdition?.id === ed.id;
                  return (
                    <Pressable
                      key={ed.id}
                      onPress={async () => {
                        setPickerOpen(false);
                        const res = await switchEdition(ed.id);
                        if (!res.found && res.message) {
                          setNoticeBanner(res.message);
                        }
                      }}
                      style={[
                        styles.sheetRow,
                        {
                          borderBottomColor: palette.border,
                          backgroundColor: selected ? palette.highlightBg : 'transparent',
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: palette.textPrimary, fontWeight: '700' }}>
                          {getLocalizedEditionLabel(ed, appLanguage)}
                        </Text>
                        <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                          {getLocalizedTranslator(ed, appLanguage)} · {ed.licenseId}
                        </Text>
                      </View>
                      {selected && <Ionicons name="checkmark" size={18} color={palette.coral} />}
                    </Pressable>
                  );
                })}

              {pickerTab === 'topic' &&
                TOPICS.map((t) => {
                  const selected = currentMode === 'topic' && activeTopic === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={async () => {
                        setPickerOpen(false);
                        await selectTopicFeed(t.id);
                      }}
                      style={[
                        styles.sheetRow,
                        {
                          borderBottomColor: palette.border,
                          backgroundColor: selected ? palette.highlightBg : 'transparent',
                        },
                      ]}
                    >
                      <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                        {getLocalizedTopicLabel(t.id, appLanguage)}
                      </Text>
                      {selected ? (
                        <Ionicons name="checkmark" size={18} color={palette.coral} />
                      ) : (
                        <Ionicons name="chevron-forward" size={18} color={palette.textSecondary} />
                      )}
                    </Pressable>
                  );
                })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenOuter: {
    flex: 1,
    alignItems: 'center',
  },
  stageColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 500,
    position: 'relative',
    overflow: 'hidden',
  },
  feedList: {
    flex: 1,
    width: '100%',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  floatingTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingBottom: 8,
    gap: 6,
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  topRightGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  pillBtn: {
    paddingHorizontal: 9,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    flexShrink: 1,
    maxWidth: 132,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  selectorText: {
    flexShrink: 1,
  },
  circleIconBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  floatingBanner: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 25,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: LIQUID_RADIUS,
    gap: 8,
  },
  meditationSubBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    gap: 6,
  },
  meditationStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    flexShrink: 0,
  },
  meditationActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  meditationActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 34,
    borderRadius: LIQUID_RADIUS,
  },
  meditationStopBtn: {
    backgroundColor: 'rgba(196, 62, 50, 0.78)',
    borderColor: 'rgba(255, 170, 160, 0.55)',
  },
  immersiveTapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
    backgroundColor: 'transparent',
  },
  endCard: {
    padding: 24,
    justifyContent: 'center',
  },
  endInner: {
    padding: 28,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  endTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  endDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  endBtn: {
    marginTop: 8,
    minHeight: 38,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 16,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    gap: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeIconBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTabRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pickerTabChip: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: MIN_TOUCH_SIZE,
  },
  backdropLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 0,
  },
  backdropImage: {
    width: '100%',
    height: '100%',
  },
  backdropGlaze: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
