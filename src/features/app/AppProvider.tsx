import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, useColorScheme } from 'react-native';
import { DARK_PALETTE, LIGHT_PALETTE, type ThemePalette } from '../../components/theme';
import { createRepository } from '../../data/createRepository';
import { DEFAULT_SETTINGS } from '../../data/inMemoryRepository';
import type { AppRepository, PersonalDataBackup, SearchResultItem } from '../../data/repository';
import { formatLocalDay } from '../../domain/readingRules';
import type {
  Annotation,
  AppLanguage,
  AppSettings,
  ArtworkPresetId,
  AutoScrollConfig,
  Bookmark,
  Edition,
  FontScaleLevel,
  Note,
  PageArtworkKey,
  PlanItem,
  PlanProgress,
  ReadingMode,
  ReadingPlan,
  RelatedLink,
  RightsManifestEntry,
  Section,
  Segment,
  SegmentText,
  ThemeMode,
  TtsTonePreset,
  VerseAlarm,
  Work,
} from '../../domain/types';
import { detectSystemLanguage } from '../../i18n/detectSystemLanguage';
import {
  getLocalizedPlanTitle,
  getLocalizedSourceRef,
  getLocalizedWorkTitle,
  getStrings,
  type AppStrings,
} from '../../i18n/strings';
import {
  cancelAllScheduledAppNotifications,
  cancelPlanReminder,
  cancelVerseAlarmNotification,
  findDueVerseAlarm,
  formatAlarmTime,
  scheduleDailyPlanReminder,
  scheduleVerseAlarmNotification,
  showWebVerseNotification,
} from '../../services/notificationService';
import { shareVerse } from '../../services/shareService';
import { bgmController } from '../../services/bgmService';
import { speakSegment, stopSpeaking } from '../../services/ttsService';

const LOCAL_PROFILE_ID = 'local';

export interface FeedItem {
  segment: Segment;
  work: Work;
  edition: Edition;
  segmentText?: SegmentText;
  originalText?: SegmentText;
  originalEdition?: Edition;
  rights?: RightsManifestEntry;
}

interface AppContextValue {
  ready: boolean;
  error: string | null;
  storageError: string | null;
  clearStorageError: () => void;
  palette: ThemePalette;
  settings: AppSettings;
  appLanguage: AppLanguage;
  strings: AppStrings;
  reduceMotionEffective: boolean;

  works: Work[];
  allWorks: Work[];
  currentWork: Work | null;
  currentMode: ReadingMode;
  activeTopic: string | null;
  editionsForCurrentWork: Edition[];
  sectionsForCurrentWork: Section[];
  currentEdition: Edition | null;
  feedItems: FeedItem[];
  currentSegmentIndex: number;
  targetSegmentId: string | null;

  bookmarks: Bookmark[];
  notes: Note[];
  plans: ReadingPlan[];
  planProgressMap: Record<string, PlanProgress>;
  rightsEntries: RightsManifestEntry[];
  readEventsCount: number;
  ttsActiveSegmentId: string | null;
  canInstallPwa: boolean;
  isStandalonePwa: boolean;
  promptPwaInstall: () => Promise<boolean>;

  selectWorkAndSegment: (workId: string, segmentId?: string, mode?: ReadingMode) => Promise<void>;
  navigateToSegmentById: (segmentId: string) => Promise<boolean>;
  getSegmentSummary: (segmentId: string) => Promise<{
    workTitle: string;
    sourceRef: string;
    previewText: string;
  } | null>;
  selectTopicFeed: (topic: string) => Promise<void>;
  switchEdition: (editionId: string) => Promise<{ found: boolean; message?: string }>;
  onSegmentFocused: (segmentId: string, index: number) => Promise<void>;
  markSegmentReadManual: (segmentId: string) => Promise<void>;

  toggleBookmark: (segmentId: string, editionId: string, folder?: string) => Promise<boolean>;
  saveNote: (segmentId: string, body: string, tags?: string[], noteId?: string) => Promise<Note>;
  deleteNote: (noteId: string) => Promise<void>;
  shareCurrentVerse: (item: FeedItem) => Promise<{ shared: boolean; textIncluded: boolean }>;

  getStudyDetails: (
    segmentId: string,
    editionId: string
  ) => Promise<{
    annotations: Annotation[];
    relatedLinks: RelatedLink[];
    original?: { edition: Edition; segmentText: SegmentText };
  }>;
  search: (query: string) => Promise<SearchResultItem[]>;

  startPlan: (planId: string) => Promise<void>;
  getPlanItems: (planId: string) => Promise<PlanItem[]>;
  completePlanDay: (planId: string, dayNumber: number, segmentIds: string[]) => Promise<void>;
  togglePlanReminder: (planId: string, enabled: boolean, hour: number, minute: number) => Promise<string | undefined>;

  verseAlarms: VerseAlarm[];
  activeAlarmTrigger: { alarm: VerseAlarm; item: FeedItem } | null;
  upsertVerseAlarm: (params: {
    id?: string;
    segmentId: string;
    hour: number;
    minute: number;
    enabled?: boolean;
  }) => Promise<VerseAlarm & { scheduleWarning?: string }>;
  toggleVerseAlarm: (alarmId: string, enabled: boolean) => Promise<string | undefined>;
  deleteVerseAlarm: (alarmId: string) => Promise<void>;
  dismissActiveAlarm: () => void;
  triggerVerseAlarmPreview: (alarm: VerseAlarm) => Promise<void>;

  toggleTts: (item: FeedItem, spokenText?: string) => Promise<string | undefined>;
  stopTts: () => Promise<void>;
  previewTtsVoice: (toneOverride?: TtsTonePreset) => Promise<string | undefined>;

  autoScrollRunning: boolean;
  meditationSessionSeq: number;
  autoScrollSetupOpen: boolean;
  meditationHudVisible: boolean;
  meditationImmersive: boolean;
  setAutoScrollSetupOpen: (open: boolean) => void;
  setMeditationHudVisible: (visible: boolean) => void;
  startAutoScroll: () => void;
  stopAutoScroll: () => void;
  updateAutoScrollConfig: (patch: Partial<AutoScrollConfig>) => Promise<void>;

  updateFontScale: (level: FontScaleLevel) => Promise<void>;
  updateFontStyle: (style: 'sans' | 'serif') => Promise<void>;
  updateLineHeight: (multiplier: number) => Promise<void>;
  updateThemeMode: (mode: ThemeMode) => Promise<void>;
  updateReduceMotion: (value: boolean) => Promise<void>;
  updateTtsRate: (rate: number) => Promise<void>;
  updateTtsTone: (tone: TtsTonePreset) => Promise<void>;
  updateTtsBgmDucking: (enabled: boolean) => Promise<void>;
  updateScrollBackdrop: (enabled: boolean) => Promise<void>;
  updatePageArtwork: (pageKey: PageArtworkKey, presetId: ArtworkPresetId) => Promise<void>;
  setAppLanguage: (lang: AppLanguage) => Promise<void>;
  onboardingVisible: boolean;
  completeOnboarding: () => Promise<void>;
  openOnboardingTutorial: () => void;
  exportBackup: () => Promise<PersonalDataBackup>;
  importBackup: (rawJson: string) => Promise<void>;
  wipeAllPersonalData: () => Promise<void>;
  clearTargetSegment: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const repoRef = useRef<AppRepository>(createRepository());

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const clearStorageError = useCallback(() => setStorageError(null), []);
  const [osReduceMotion, setOsReduceMotion] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tutorialReplayOpen, setTutorialReplayOpen] = useState(false);

  const [allWorks, setAllWorks] = useState<Work[]>([]);
  const [allEditions, setAllEditions] = useState<Edition[]>([]);
  const [sectionsForCurrentWork, setSectionsForCurrentWork] = useState<Section[]>([]);
  const [currentWork, setCurrentWork] = useState<Work | null>(null);
  const [currentMode, setCurrentMode] = useState<ReadingMode>('sequential');
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [editionsForCurrentWork, setEditionsForCurrentWork] = useState<Edition[]>([]);
  const [currentEdition, setCurrentEdition] = useState<Edition | null>(null);
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [targetSegmentId, setTargetSegmentId] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [allPlans, setAllPlans] = useState<ReadingPlan[]>([]);
  const [planProgressMap, setPlanProgressMap] = useState<Record<string, PlanProgress>>({});
  const [rightsEntries, setRightsEntries] = useState<RightsManifestEntry[]>([]);
  const [readEventsCount, setReadEventsCount] = useState(0);
  const [ttsActiveSegmentId, setTtsActiveSegmentId] = useState<string | null>(null);
  const [autoScrollRunning, setAutoScrollRunning] = useState(false);
  const [meditationSessionSeq, setMeditationSessionSeq] = useState(0);
  const [autoScrollSetupOpen, setAutoScrollSetupOpen] = useState(false);
  const [meditationHudVisible, setMeditationHudVisible] = useState(false);
  const meditationImmersive = autoScrollRunning && !meditationHudVisible;
  const [activeAlarmTrigger, setActiveAlarmTrigger] = useState<{ alarm: VerseAlarm; item: FeedItem } | null>(null);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const [isStandalonePwa, setIsStandalonePwa] = useState(false);

  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const win = window as unknown as {
      __dharmaDeferredPrompt?: { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> } | null;
    };
    const checkStandalone = () =>
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);

    const syncInstallState = () => {
      setIsStandalonePwa(checkStandalone());
      setCanInstallPwa(Boolean(win.__dharmaDeferredPrompt));
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      win.__dharmaDeferredPrompt = e as unknown as {
        prompt: () => Promise<void>;
        userChoice?: Promise<{ outcome: string }>;
      };
      setCanInstallPwa(true);
    };
    const onAppInstalled = () => {
      win.__dharmaDeferredPrompt = null;
      setCanInstallPwa(false);
      setIsStandalonePwa(true);
    };

    Promise.resolve().then(syncInstallState);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('dharma-install-ready', syncInstallState);
    window.addEventListener('dharma-app-installed', onAppInstalled);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('dharma-install-ready', syncInstallState);
      window.removeEventListener('dharma-app-installed', onAppInstalled);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const promptPwaInstall = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    const win = window as unknown as {
      __dharmaDeferredPrompt?: { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> } | null;
    };
    const promptEvent = win.__dharmaDeferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    win.__dharmaDeferredPrompt = null;
    setCanInstallPwa(false);
    return true;
  }, []);

  const appLanguage: AppLanguage = settings.appLanguage === 'en' ? 'en' : 'ko';
  const strings = useMemo(() => getStrings(appLanguage), [appLanguage]);

  const works = useMemo(() => {
    const workIdsInLang = new Set(
      allEditions.filter((e) => e.lang === appLanguage).map((e) => e.workId)
    );
    return allWorks.filter((w) => workIdsInLang.has(w.id));
  }, [allEditions, allWorks, appLanguage]);

  const plans = useMemo(() => {
    const allowedWorkIds = new Set(works.map((w) => w.id));
    return allPlans.filter((p) => allowedWorkIds.has(p.workId));
  }, [allPlans, works]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = appLanguage;
      document.title =
        appLanguage === 'en'
          ? 'Mindful Merit · Buddhist Meditation & Bulgyodaejeon'
          : '마음공덕 · 불교 명상과 힐링';
    }
  }, [appLanguage]);

  const palette = useMemo(() => {
    const useDark =
      settings.themeMode === 'dark' || (settings.themeMode === 'system' && systemScheme === 'dark');
    return useDark ? DARK_PALETTE : LIGHT_PALETTE;
  }, [settings.themeMode, systemScheme]);

  const reduceMotionEffective = settings.reduceMotion || osReduceMotion;

  const buildFeedForWork = useCallback(
    async (
      work: Work,
      targetLang: AppLanguage,
      preferredEditionId?: string,
      focusSegmentId?: string,
      allowOriginalSelection = false
    ) => {
      const repo = repoRef.current;
      const [rawEditions, workSections] = await Promise.all([
        repo.getEditionsForWork(work.id),
        repo.getSectionsForWork(work.id),
      ]);
      const relevantEditions = rawEditions.filter((e) => e.lang === targetLang || e.isOriginal);
      setEditionsForCurrentWork(relevantEditions);
      setSectionsForCurrentWork(workSections);

      const candidatePreferred = preferredEditionId
        ? relevantEditions.find(
            (e) => e.id === preferredEditionId && (e.lang === targetLang || allowOriginalSelection)
          )
        : undefined;
      const chosen =
        candidatePreferred ??
        relevantEditions.find((e) => e.lang === targetLang) ??
        relevantEditions.find((e) => !e.isOriginal) ??
        relevantEditions[0] ??
        null;
      setCurrentEdition(chosen);

      const segments = await repo.getSegmentsForWork(work.id);
      const originalEdition = rawEditions.find((e) => e.isOriginal);
      // Batch-fetch all segment texts and edition rights in O(1) queries instead of 3*N queries
      const [chosenTextMap, originalTextMap, chosenRights] = await Promise.all([
        chosen ? repo.getSegmentTextsForEdition(chosen.id) : Promise.resolve(new Map<string, SegmentText>()),
        originalEdition
          ? repo.getSegmentTextsForEdition(originalEdition.id)
          : Promise.resolve(new Map<string, SegmentText>()),
        chosen ? repo.getRightsForEdition(chosen.id) : Promise.resolve(undefined),
      ]);

      const items: FeedItem[] = [];
      if (chosen) {
        for (const seg of segments) {
          const st = chosenTextMap.get(seg.id);
          const origText = originalTextMap.get(seg.id);
          items.push({
            segment: seg,
            work,
            edition: chosen,
            segmentText: st,
            originalText: origText,
            originalEdition: origText ? originalEdition : undefined,
            rights: chosenRights,
          });
        }
      }

      setFeedItems(items);
      const idx = focusSegmentId
        ? Math.max(0, items.findIndex((i) => i.segment.id === focusSegmentId))
        : 0;
      setCurrentSegmentIndex(idx);
      if (focusSegmentId && items[idx]) {
        setTargetSegmentId(items[idx].segment.id);
      } else {
        setTargetSegmentId(null);
      }
    },
    []
  );

  const buildTopicFeed = useCallback(
    async (
      topic: string,
      targetLang: AppLanguage,
      worksList: Work[],
      editionsList: Edition[],
      selectedEdMap: Record<string, string>,
      focusSegmentId?: string
    ) => {
      const repo = repoRef.current;
      const workIdsInLang = new Set(
        editionsList.filter((e) => e.lang === targetLang).map((e) => e.workId)
      );
      const filteredWorks = worksList.filter((w) => workIdsInLang.has(w.id));
      const allowedWorkSet = new Set(filteredWorks.map((w) => w.id));

      const segs = (await repo.getSegmentsByTopic(topic)).filter((s) => allowedWorkSet.has(s.workId));
      const workById = new Map(filteredWorks.map((w) => [w.id, w]));
      const preferredEditionByWork = new Map<string, Edition>();
      const originalEditionByWork = new Map<string, Edition>();
      const neededEditionIds = new Set<string>();

      for (const work of filteredWorks) {
        const eds = editionsList.filter((e) => e.workId === work.id);
        const prefId = selectedEdMap[work.id];
        const preferred =
          (prefId ? eds.find((e) => e.id === prefId && e.lang === targetLang) : undefined) ??
          eds.find((e) => e.lang === targetLang) ??
          eds.find((e) => !e.isOriginal) ??
          eds[0];
        if (preferred) {
          preferredEditionByWork.set(work.id, preferred);
          neededEditionIds.add(preferred.id);
        }
        const origEd = eds.find((e) => e.isOriginal);
        if (origEd) {
          originalEditionByWork.set(work.id, origEd);
          neededEditionIds.add(origEd.id);
        }
      }

      const textMapsByEdition = new Map<string, Map<string, SegmentText>>();
      const rightsByEdition = new Map<string, RightsManifestEntry | undefined>();
      await Promise.all(
        Array.from(neededEditionIds).map(async (edId) => {
          const [textMap, rights] = await Promise.all([
            repo.getSegmentTextsForEdition(edId),
            repo.getRightsForEdition(edId),
          ]);
          textMapsByEdition.set(edId, textMap);
          rightsByEdition.set(edId, rights);
        })
      );

      const items: FeedItem[] = [];
      for (const seg of segs) {
        const work = workById.get(seg.workId);
        if (!work) continue;
        const preferred = preferredEditionByWork.get(work.id);
        if (!preferred) continue;
        const origEd = originalEditionByWork.get(work.id);
        const st = textMapsByEdition.get(preferred.id)?.get(seg.id);
        const origText = origEd ? textMapsByEdition.get(origEd.id)?.get(seg.id) : undefined;
        const rights = rightsByEdition.get(preferred.id);
        items.push({
          segment: seg,
          work,
          edition: preferred,
          segmentText: st,
          originalText: origText,
          originalEdition: origText ? origEd : undefined,
          rights,
        });
      }
      setFeedItems(items);
      const savedTopicProg = !focusSegmentId
        ? await repo.getReadingProgress(LOCAL_PROFILE_ID, `topic:${topic}`, 'topic')
        : undefined;
      const focusId = focusSegmentId ?? savedTopicProg?.segmentId;
      const idx = focusId
        ? Math.max(0, items.findIndex((i) => i.segment.id === focusId))
        : 0;
      setCurrentSegmentIndex(idx);
      if (items[idx]) {
        setTargetSegmentId(items[idx].segment.id);
      } else {
        setTargetSegmentId(null);
      }
    },
    []
  );

  const refreshPersonalState = useCallback(async () => {
    const repo = repoRef.current;
    const [bms, nts, pls, evts] = await Promise.all([
      repo.getBookmarks(LOCAL_PROFILE_ID),
      repo.getNotes(LOCAL_PROFILE_ID),
      repo.getPlans(),
      repo.getReadingEvents(LOCAL_PROFILE_ID),
    ]);
    setBookmarks(bms);
    setNotes(nts);
    setAllPlans(pls);
    setReadEventsCount(evts.length);

    const pMap: Record<string, PlanProgress> = {};
    for (const p of pls) {
      const prog = await repo.getPlanProgress(LOCAL_PROFILE_ID, p.id);
      if (prog) pMap[p.id] = prog;
    }
    setPlanProgressMap(pMap);
  }, []);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setOsReduceMotion)
      .catch(() => {});

    const sub = AppState.addEventListener('change', (state) => {
      const active = state === 'active';
      bgmController.setAppActive(active);
      if (!active) {
        stopSpeaking();
        setTtsActiveSegmentId(null);
      }
    });

    (async () => {
      try {
        const repo = repoRef.current;
        await repo.initialize();
        const loadedSettings = await repo.getSettings();
        const initialLang: AppLanguage = loadedSettings.languageUserSelected
          ? loadedSettings.appLanguage === 'en'
            ? 'en'
            : 'ko'
          : detectSystemLanguage();

        const [loadedWorks, loadedEditions, loadedRights] = await Promise.all([
          repo.getWorks(),
          repo.getAllEditions(),
          repo.getAllRightsEntries(),
        ]);

        const nextSelectedEditionByWork = { ...loadedSettings.selectedEditionByWork };
        if (!loadedSettings.languageUserSelected) {
          for (const w of loadedWorks) {
            const matchedEd = loadedEditions.find((e) => e.workId === w.id && e.lang === initialLang);
            if (matchedEd) {
              nextSelectedEditionByWork[w.id] = matchedEd.id;
            }
          }
        }

        const normalizedSettings: AppSettings = {
          ...loadedSettings,
          appLanguage: initialLang,
          selectedEditionByWork: nextSelectedEditionByWork,
        };
        setSettings(normalizedSettings);
        setAllWorks(loadedWorks);
        setAllEditions(loadedEditions);
        setRightsEntries(loadedRights);

        const langWorkIds = new Set(
          loadedEditions.filter((e) => e.lang === initialLang).map((e) => e.workId)
        );
        const langWorks = loadedWorks.filter((w) => langWorkIds.has(w.id));

        const latestProgress = await repo.getLatestReadingProgress(LOCAL_PROFILE_ID);
        if (latestProgress?.mode === 'topic' && latestProgress.workId.startsWith('topic:')) {
          const topicName = latestProgress.workId.slice('topic:'.length);
          setCurrentMode('topic');
          setActiveTopic(topicName);
          await buildTopicFeed(
            topicName,
            initialLang,
            loadedWorks,
            loadedEditions,
            normalizedSettings.selectedEditionByWork,
            latestProgress.segmentId
          );
        } else {
          const initialWork =
            (latestProgress?.workId && langWorks.find((w) => w.id === latestProgress.workId)) ||
            langWorks[0] ||
            null;

          if (initialWork) {
            setCurrentWork(initialWork);
            setCurrentMode('sequential');
            const sameWorkProgress =
              latestProgress?.workId === initialWork.id ? latestProgress : undefined;
            const edId =
              normalizedSettings.selectedEditionByWork[initialWork.id] ?? sameWorkProgress?.editionId;
            await buildFeedForWork(
              initialWork,
              initialLang,
              edId,
              sameWorkProgress?.segmentId,
              false
            );
          }
        }

        await refreshPersonalState();
        setReady(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Initialization failed');
        setReady(true);
      }
    })();

    const unsubscribeExternal = repoRef.current.subscribeExternalChange?.(() => {
      void (async () => {
        try {
          const reloadedSettings = await repoRef.current.getSettings();
          setSettings(reloadedSettings);
          await refreshPersonalState();
        } catch {
          // Ignore transient sync errors from external tab
        }
      })();
    });

    return () => {
      unsubscribeExternal?.();
      sub.remove();
      stopSpeaking();
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, [buildFeedForWork, buildTopicFeed, refreshPersonalState]);

  const selectWorkAndSegment = useCallback(
    async (workId: string, segmentId?: string, mode: ReadingMode = 'sequential') => {
      const repo = repoRef.current;
      const work = works.find((w) => w.id === workId) ?? allWorks.find((w) => w.id === workId) ?? (await repo.getWorkById(workId));
      if (!work) return;

      await stopSpeaking();
      setTtsActiveSegmentId(null);
      setCurrentWork(work);
      setCurrentMode(mode);
      setActiveTopic(null);

      const savedProg = !segmentId
        ? await repo.getReadingProgress(LOCAL_PROFILE_ID, workId, mode)
        : undefined;
      const edId = settings.selectedEditionByWork[workId] ?? savedProg?.editionId;
      await buildFeedForWork(work, appLanguage, edId, segmentId ?? savedProg?.segmentId, false);
    },
    [allWorks, appLanguage, buildFeedForWork, settings.selectedEditionByWork, works]
  );

  const navigateToSegmentById = useCallback(
    async (segmentId: string): Promise<boolean> => {
      const seg = await repoRef.current.getSegmentById(segmentId);
      if (!seg) return false;
      const isAvailableInLang = works.some((w) => w.id === seg.workId);
      if (!isAvailableInLang) return false;
      await selectWorkAndSegment(seg.workId, seg.id, 'sequential');
      return true;
    },
    [selectWorkAndSegment, works]
  );

  const getSegmentSummary = useCallback(
    async (segmentId: string) => {
      const repo = repoRef.current;
      const seg = await repo.getSegmentById(segmentId);
      if (!seg) return null;
      const work = allWorks.find((w) => w.id === seg.workId) ?? (await repo.getWorkById(seg.workId));
      const eds = await repo.getEditionsForWork(seg.workId);
      const preferred =
        eds.find((e) => e.id === settings.selectedEditionByWork[seg.workId] && e.lang === appLanguage) ??
        eds.find((e) => e.lang === appLanguage) ??
        eds.find((e) => !e.isOriginal) ??
        eds[0];
      const st = preferred ? await repo.getSegmentText(seg.id, preferred.id) : undefined;
      return {
        workTitle: work ? getLocalizedWorkTitle(work, appLanguage) : seg.workId,
        sourceRef: getLocalizedSourceRef(seg, appLanguage),
        previewText: st?.text ?? '',
      };
    },
    [allWorks, appLanguage, settings.selectedEditionByWork]
  );

  const selectTopicFeed = useCallback(
    async (topic: string) => {
      await stopSpeaking();
      setTtsActiveSegmentId(null);
      setCurrentMode('topic');
      setActiveTopic(topic);
      await buildTopicFeed(
        topic,
        appLanguage,
        allWorks,
        allEditions,
        settings.selectedEditionByWork
      );
    },
    [allEditions, allWorks, appLanguage, buildTopicFeed, settings.selectedEditionByWork]
  );

  const switchEdition = useCallback(
    async (editionId: string): Promise<{ found: boolean; message?: string }> => {
      if (!currentWork) return { found: false, message: strings.home.emptyFeed };
      const repo = repoRef.current;
      const currentSeg = feedItems[currentSegmentIndex]?.segment;

      const updatedSettings: AppSettings = {
        ...settings,
        selectedEditionByWork: {
          ...settings.selectedEditionByWork,
          [currentWork.id]: editionId,
        },
      };
      setSettings(updatedSettings);
      await repo.saveSettings(updatedSettings);

      await buildFeedForWork(currentWork, appLanguage, editionId, currentSeg?.id, true);

      if (currentSeg) {
        const textCheck = await repo.getSegmentText(currentSeg.id, editionId);
        if (!textCheck) {
          return {
            found: false,
            message: strings.card.missingEditionText,
          };
        }
      }
      return { found: true };
    },
    [appLanguage, buildFeedForWork, currentSegmentIndex, currentWork, feedItems, settings, strings.card.missingEditionText, strings.home.emptyFeed]
  );

  const onSegmentFocused = useCallback(
    async (segmentId: string, index: number) => {
      setCurrentSegmentIndex(index);
      const item = feedItems[index];
      if (!item) return;

      const repo = repoRef.current;
      const progressWorkKey =
        currentMode === 'topic' && activeTopic ? `topic:${activeTopic}` : item.work.id;
      await repo.saveReadingProgress({
        profileId: LOCAL_PROFILE_ID,
        workId: progressWorkKey,
        editionId: item.edition.id,
        segmentId,
        offset: index,
        mode: currentMode,
        updatedAt: new Date().toISOString(),
      });

      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      focusTimerRef.current = setTimeout(async () => {
        const recorded = await repo.recordReadingEvent({
          profileId: LOCAL_PROFILE_ID,
          segmentId,
          localDay: formatLocalDay(new Date()),
          mode: currentMode,
          dwellMs: 2500,
        });
        if (recorded) {
          const evts = await repo.getReadingEvents(LOCAL_PROFILE_ID);
          setReadEventsCount(evts.length);
        }
      }, 2200);
    },
    [activeTopic, currentMode, feedItems]
  );

  const markSegmentReadManual = useCallback(
    async (segmentId: string) => {
      const repo = repoRef.current;
      const recorded = await repo.recordReadingEvent({
        profileId: LOCAL_PROFILE_ID,
        segmentId,
        localDay: formatLocalDay(new Date()),
        mode: currentMode,
        dwellMs: 0,
        isManual: true,
      });
      if (recorded) {
        const evts = await repo.getReadingEvents(LOCAL_PROFILE_ID);
        setReadEventsCount(evts.length);
      }
    },
    [currentMode]
  );

  const toggleBookmark = useCallback(
    async (segmentId: string, editionId: string, folder = '기본 모음') => {
      const repo = repoRef.current;
      try {
        const result = await repo.toggleBookmark(LOCAL_PROFILE_ID, segmentId, editionId, folder);
        setStorageError(null);
        setBookmarks(await repo.getBookmarks(LOCAL_PROFILE_ID));
        return result;
      } catch (err) {
        setStorageError(err instanceof Error ? err.message : '저장에 실패했습니다.');
        throw err;
      }
    },
    []
  );

  const saveNote = useCallback(
    async (segmentId: string, body: string, tags: string[] = [], noteId?: string) => {
      const repo = repoRef.current;
      try {
        const saved = await repo.saveNote(LOCAL_PROFILE_ID, segmentId, body, tags, noteId);
        setStorageError(null);
        setNotes(await repo.getNotes(LOCAL_PROFILE_ID));
        return saved;
      } catch (err) {
        setStorageError(err instanceof Error ? err.message : '저장에 실패했습니다.');
        throw err;
      }
    },
    []
  );

  const deleteNote = useCallback(async (noteId: string) => {
    const repo = repoRef.current;
    try {
      await repo.deleteNote(LOCAL_PROFILE_ID, noteId);
      setStorageError(null);
      setNotes(await repo.getNotes(LOCAL_PROFILE_ID));
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : '삭제에 실패했습니다.');
      throw err;
    }
  }, []);

  const shareCurrentVerse = useCallback(
    async (item: FeedItem) => {
      if (!item.segmentText) {
        return { shared: false, textIncluded: false };
      }
      return shareVerse({
        work: item.work,
        segment: item.segment,
        edition: item.edition,
        segmentText: item.segmentText,
        rights: item.rights,
        appLanguage,
      });
    },
    [appLanguage]
  );

  const getStudyDetails = useCallback(async (segmentId: string, editionId: string) => {
    const repo = repoRef.current;
    const seg = await repo.getSegmentById(segmentId);
    const [rawAnnotations, relatedLinks, original] = await Promise.all([
      repo.getApprovedAnnotations(segmentId, editionId),
      repo.getApprovedRelatedLinks(segmentId),
      seg ? repo.getOriginalTextForSegment(segmentId, seg.workId) : Promise.resolve(undefined),
    ]);
    const annotations =
      rawAnnotations.length > 0
        ? rawAnnotations
        : await repo.getApprovedAnnotations(segmentId);
    return { annotations, relatedLinks, original };
  }, []);

  const search = useCallback(
    async (query: string) => {
      return repoRef.current.searchSegments(query, undefined, appLanguage);
    },
    [appLanguage]
  );

  const startPlan = useCallback(async (planId: string) => {
    const prog = await repoRef.current.startPlan(LOCAL_PROFILE_ID, planId);
    setPlanProgressMap((prev) => ({ ...prev, [planId]: prog }));
  }, []);

  const getPlanItems = useCallback(async (planId: string) => {
    return repoRef.current.getPlanItems(planId);
  }, []);

  const completePlanDay = useCallback(
    async (planId: string, dayNumber: number, segmentIds: string[]) => {
      const prog = await repoRef.current.completePlanDay(
        LOCAL_PROFILE_ID,
        planId,
        dayNumber,
        segmentIds
      );
      setPlanProgressMap((prev) => ({ ...prev, [planId]: prog }));
    },
    []
  );

  const togglePlanReminder = useCallback(
    async (planId: string, enabled: boolean, hour: number, minute: number) => {
      const plan = plans.find((p) => p.id === planId);
      let msg: string | undefined;
      let effectiveEnabled = enabled;
      if (enabled) {
        const res = await scheduleDailyPlanReminder({
          planId,
          planTitle: plan ? getLocalizedPlanTitle(plan, appLanguage) : strings.practice.title,
          hour,
          minute,
        });
        if (!res.scheduled) {
          effectiveEnabled = false;
          msg = res.reason;
        }
      } else {
        await cancelPlanReminder(planId);
      }
      const prog = await repoRef.current.updatePlanReminder(
        LOCAL_PROFILE_ID,
        planId,
        effectiveEnabled,
        hour,
        minute
      );
      setPlanProgressMap((prev) => ({ ...prev, [planId]: prog }));
      return msg;
    },
    [appLanguage, plans, strings.practice.title]
  );

  const verseAlarms = useMemo(() => settings.verseAlarms ?? [], [settings.verseAlarms]);

  const resolveFeedItemBySegmentId = useCallback(
    async (segmentId: string): Promise<FeedItem | null> => {
      const fromFeed = feedItems.find((fi) => fi.segment.id === segmentId);
      if (fromFeed) return fromFeed;

      const repo = repoRef.current;
      const seg = await repo.getSegmentById(segmentId);
      if (!seg) return null;
      const work = allWorks.find((w) => w.id === seg.workId);
      if (!work) return null;
      const eds = allEditions.filter((e) => e.workId === work.id);
      const preferred =
        eds.find((e) => e.lang === appLanguage) ?? eds.find((e) => !e.isOriginal) ?? eds[0];
      if (!preferred) return null;
      const [st, orig, rights] = await Promise.all([
        repo.getSegmentText(seg.id, preferred.id),
        repo.getOriginalTextForSegment(seg.id, work.id),
        repo.getRightsForEdition(preferred.id),
      ]);
      return {
        segment: seg,
        work,
        edition: preferred,
        segmentText: st,
        originalText: orig?.segmentText,
        originalEdition: orig?.edition,
        rights,
      };
    },
    [allEditions, allWorks, appLanguage, feedItems]
  );

  const upsertVerseAlarm = useCallback(
    async (params: {
      id?: string;
      segmentId: string;
      hour: number;
      minute: number;
      enabled?: boolean;
    }): Promise<VerseAlarm & { scheduleWarning?: string }> => {
      const existingList = settings.verseAlarms ?? [];
      const existing = params.id
        ? existingList.find((a) => a.id === params.id)
        : existingList.find((a) => a.segmentId === params.segmentId);
      const alarmId = existing?.id ?? `valarm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const hour = ((Math.floor(params.hour) % 24) + 24) % 24;
      const minute = ((Math.floor(params.minute) % 60) + 60) % 60;
      const requestedEnabled = params.enabled ?? true;

      const resolved = await resolveFeedItemBySegmentId(params.segmentId);
      const quoteBody = (
        resolved?.segmentText?.paraphrase ??
        resolved?.segmentText?.text ??
        strings.verseAlarm.popupTitle
      ).slice(0, 120);
      const sourceLabel = resolved
        ? getLocalizedSourceRef(resolved.segment, appLanguage)
        : strings.appName;

      let effectiveEnabled = requestedEnabled;
      let scheduleWarning: string | undefined;

      if (requestedEnabled) {
        const scheduleRes = await scheduleVerseAlarmNotification({
          alarmId,
          title: `${strings.appName} · ${formatAlarmTime(hour, minute)}`,
          body: `${quoteBody} (${sourceLabel})`,
          hour,
          minute,
        });
        if (!scheduleRes.scheduled) {
          effectiveEnabled = false;
          scheduleWarning = scheduleRes.reason;
        }
      } else {
        await cancelVerseAlarmNotification(alarmId);
      }

      const alarm: VerseAlarm = {
        id: alarmId,
        segmentId: params.segmentId,
        hour,
        minute,
        enabled: effectiveEnabled,
        // Clear lastTriggeredDate if time changed so user can test/receive it today
        lastTriggeredDate:
          existing && existing.hour === hour && existing.minute === minute
            ? existing.lastTriggeredDate
            : undefined,
      };

      const nextList = existing
        ? existingList.map((a) => (a.id === alarm.id ? alarm : a))
        : [alarm, ...existingList];

      const nextSettings: AppSettings = { ...settings, verseAlarms: nextList };
      await repoRef.current.saveSettings(nextSettings);
      setSettings(nextSettings);
      setStorageError(null);

      return scheduleWarning ? { ...alarm, scheduleWarning } : alarm;
    },
    [appLanguage, resolveFeedItemBySegmentId, settings, strings.appName, strings.verseAlarm.popupTitle]
  );

  const toggleVerseAlarm = useCallback(
    async (alarmId: string, enabled: boolean): Promise<string | undefined> => {
      const existingList = settings.verseAlarms ?? [];
      const target = existingList.find((a) => a.id === alarmId);
      if (!target) return undefined;

      let effectiveEnabled = enabled;
      let warning: string | undefined;

      if (enabled) {
        const resolved = await resolveFeedItemBySegmentId(target.segmentId);
        const quoteBody = (
          resolved?.segmentText?.paraphrase ??
          resolved?.segmentText?.text ??
          strings.verseAlarm.popupTitle
        ).slice(0, 120);
        const scheduleRes = await scheduleVerseAlarmNotification({
          alarmId: target.id,
          title: `${strings.appName} · ${formatAlarmTime(target.hour, target.minute)}`,
          body: quoteBody,
          hour: target.hour,
          minute: target.minute,
        });
        if (!scheduleRes.scheduled) {
          effectiveEnabled = false;
          warning = scheduleRes.reason;
        }
      } else {
        await cancelVerseAlarmNotification(alarmId);
      }

      const updated: VerseAlarm = { ...target, enabled: effectiveEnabled };
      const nextSettings: AppSettings = {
        ...settings,
        verseAlarms: existingList.map((a) => (a.id === alarmId ? updated : a)),
      };
      await repoRef.current.saveSettings(nextSettings);
      setSettings(nextSettings);
      setStorageError(null);
      return warning;
    },
    [resolveFeedItemBySegmentId, settings, strings.appName, strings.verseAlarm.popupTitle]
  );

  const deleteVerseAlarm = useCallback(
    async (alarmId: string) => {
      const existingList = settings.verseAlarms ?? [];
      const nextSettings: AppSettings = {
        ...settings,
        verseAlarms: existingList.filter((a) => a.id !== alarmId),
      };
      await repoRef.current.saveSettings(nextSettings);
      setSettings(nextSettings);
      setStorageError(null);
      await cancelVerseAlarmNotification(alarmId);
    },
    [settings]
  );

  const dismissActiveAlarm = useCallback(() => {
    setActiveAlarmTrigger(null);
  }, []);

  const triggerVerseAlarmPreview = useCallback(
    async (alarm: VerseAlarm) => {
      const resolved = await resolveFeedItemBySegmentId(alarm.segmentId);
      if (!resolved) return;
      const quoteBody = (
        resolved.segmentText?.paraphrase ??
        resolved.segmentText?.text ??
        strings.verseAlarm.popupTitle
      ).slice(0, 120);
      showWebVerseNotification({
        title: `${strings.appName} · ${formatAlarmTime(alarm.hour, alarm.minute)}`,
        body: quoteBody,
        tag: `verse-alarm-${alarm.id}`,
      });
      setActiveAlarmTrigger({ alarm, item: resolved });
    },
    [resolveFeedItemBySegmentId, strings.appName, strings.verseAlarm.popupTitle]
  );

  // Periodic in-app & Web alarm scheduler check (every 15 seconds)
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    if (!ready) return;
    const checkAlarms = async () => {
      const currentSettings = settingsRef.current;
      const due = findDueVerseAlarm(currentSettings.verseAlarms, new Date());
      if (!due) return;

      const todayKey = formatLocalDay(new Date());
      const updatedAlarms = (currentSettings.verseAlarms ?? []).map((a) =>
        a.id === due.id ? { ...a, lastTriggeredDate: todayKey } : a
      );
      const nextSettings: AppSettings = { ...currentSettings, verseAlarms: updatedAlarms };
      setSettings(nextSettings);
      await repoRef.current.saveSettings(nextSettings);

      const resolved = await resolveFeedItemBySegmentId(due.segmentId);
      if (!resolved) return;
      const quoteBody = (
        resolved.segmentText?.paraphrase ??
        resolved.segmentText?.text ??
        strings.verseAlarm.popupTitle
      ).slice(0, 120);
      showWebVerseNotification({
        title: `${strings.appName} · ${formatAlarmTime(due.hour, due.minute)}`,
        body: quoteBody,
        tag: `verse-alarm-${due.id}`,
      });
      setActiveAlarmTrigger({ alarm: { ...due, lastTriggeredDate: todayKey }, item: resolved });
    };

    const interval = setInterval(() => {
      void checkAlarms();
    }, 15_000);
    return () => clearInterval(interval);
  }, [ready, resolveFeedItemBySegmentId, strings.appName, strings.verseAlarm.popupTitle]);

  const toggleTts = useCallback(
    async (item: FeedItem, spokenText?: string) => {
      if (ttsActiveSegmentId === item.segment.id) {
        await stopSpeaking();
        setTtsActiveSegmentId(null);
        return undefined;
      }
      if (!item.segmentText) {
        return strings.card.missingEditionText;
      }
      const displayQuote = (spokenText ?? item.segmentText.paraphrase ?? item.segmentText.text).trim();
      const expectedStudioText = (item.segmentText.paraphrase ?? item.segmentText.text).trim();
      const usePreGeneratedAudio = !spokenText || spokenText.trim() === expectedStudioText;
      const res = await speakSegment({
        segmentId: item.segment.id,
        text: displayQuote,
        lang: item.edition.lang,
        appLanguage,
        rate: settings.ttsRate,
        tone: settings.ttsTone,
        bgmDucking: settings.ttsBgmDucking,
        voiceId: settings.ttsVoiceId,
        preferStudioAudio: usePreGeneratedAudio,
        rights: item.rights,
        onDone: () => setTtsActiveSegmentId(null),
        onStopped: () => setTtsActiveSegmentId(null),
        onError: () => setTtsActiveSegmentId(null),
      });
      if (res.started) {
        setTtsActiveSegmentId(item.segment.id);
        return undefined;
      }
      return res.reason;
    },
    [
      appLanguage,
      settings.ttsBgmDucking,
      settings.ttsRate,
      settings.ttsTone,
      settings.ttsVoiceId,
      strings.card.missingEditionText,
      ttsActiveSegmentId,
    ]
  );

  const stopTts = useCallback(async () => {
    await stopSpeaking();
    setTtsActiveSegmentId(null);
  }, []);

  const previewTtsVoice = useCallback(
    async (toneOverride?: TtsTonePreset) => {
      const sampleLang = appLanguage === 'en' ? 'en' : 'ko';
      const sampleRight = rightsEntries.find((r) => r.allowTTS);
      if (!sampleRight) return undefined;
      const res = await speakSegment({
        segmentId: 'bd-01',
        text: strings.my.ttsPreviewSample,
        lang: sampleLang,
        appLanguage,
        rate: settings.ttsRate,
        tone: toneOverride ?? settings.ttsTone,
        bgmDucking: settings.ttsBgmDucking,
        voiceId: settings.ttsVoiceId,
        preferStudioAudio: true,
        rights: sampleRight,
      });
      return res.started ? undefined : res.reason;
    },
    [
      appLanguage,
      rightsEntries,
      settings.ttsBgmDucking,
      settings.ttsRate,
      settings.ttsTone,
      settings.ttsVoiceId,
      strings.my.ttsPreviewSample,
    ]
  );

  const updateFontScale = useCallback(
    async (level: FontScaleLevel) => {
      const next = { ...settings, fontScaleLevel: level };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateFontStyle = useCallback(
    async (fontStyle: 'sans' | 'serif') => {
      const next = { ...settings, fontStyle };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateLineHeight = useCallback(
    async (lineHeightMultiplier: number) => {
      const next = { ...settings, lineHeightMultiplier };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateThemeMode = useCallback(
    async (mode: ThemeMode) => {
      const next = { ...settings, themeMode: mode };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateReduceMotion = useCallback(
    async (value: boolean) => {
      const next = { ...settings, reduceMotion: value };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateTtsRate = useCallback(
    async (rate: number) => {
      const next = { ...settings, ttsRate: rate };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateTtsTone = useCallback(
    async (ttsTone: TtsTonePreset) => {
      const next = { ...settings, ttsTone };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateTtsBgmDucking = useCallback(
    async (ttsBgmDucking: boolean) => {
      const next = { ...settings, ttsBgmDucking };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateScrollBackdrop = useCallback(
    async (enabled: boolean) => {
      const next = { ...settings, scrollBackdropEnabled: enabled };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const updateAutoScrollConfig = useCallback(
    async (patch: Partial<AutoScrollConfig>) => {
      const base: AutoScrollConfig = settings.autoScroll ?? {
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
      const next: AppSettings = {
        ...settings,
        autoScroll: {
          ...base,
          ...patch,
        },
      };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const startAutoScroll = useCallback(() => {
    setMeditationSessionSeq((n) => n + 1);
    setMeditationHudVisible(false);
    setAutoScrollRunning(true);
  }, []);

  const stopAutoScroll = useCallback(() => {
    setAutoScrollRunning(false);
    setMeditationHudVisible(false);
    void stopSpeaking();
    setTtsActiveSegmentId(null);
  }, []);

  const updatePageArtwork = useCallback(
    async (pageKey: PageArtworkKey, presetId: ArtworkPresetId) => {
      const next: AppSettings = {
        ...settings,
        pageArtworkOverrides: {
          ...(settings.pageArtworkOverrides ?? {}),
          [pageKey]: presetId,
        },
      };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    },
    [settings]
  );

  const setAppLanguage = useCallback(
    async (nextLang: AppLanguage) => {
      if (nextLang === appLanguage) return;
      await stopSpeaking();
      setTtsActiveSegmentId(null);

      const nextSelectedMap = { ...settings.selectedEditionByWork };
      const worksInNextLangIds = new Set(
        allEditions.filter((e) => e.lang === nextLang).map((e) => e.workId)
      );
      const nextWorks = allWorks.filter((w) => worksInNextLangIds.has(w.id));

      for (const w of nextWorks) {
        const langEd = allEditions.find((e) => e.workId === w.id && e.lang === nextLang);
        if (langEd) {
          nextSelectedMap[w.id] = langEd.id;
        }
      }

      const nextSettings: AppSettings = {
        ...settings,
        appLanguage: nextLang,
        languageUserSelected: true,
        selectedEditionByWork: nextSelectedMap,
      };
      setSettings(nextSettings);
      await repoRef.current.saveSettings(nextSettings);

      const currentSegId = feedItems[currentSegmentIndex]?.segment.id;
      if (currentMode === 'topic' && activeTopic) {
        await buildTopicFeed(
          activeTopic,
          nextLang,
          allWorks,
          allEditions,
          nextSelectedMap,
          currentSegId
        );
        return;
      }

      const canKeepCurrentWork =
        currentWork !== null && nextWorks.some((w) => w.id === currentWork.id);
      const targetWork = canKeepCurrentWork ? currentWork : nextWorks[0] ?? null;
      if (targetWork) {
        setCurrentWork(targetWork);
        setCurrentMode('sequential');
        setActiveTopic(null);
        await buildFeedForWork(
          targetWork,
          nextLang,
          nextSelectedMap[targetWork.id],
          canKeepCurrentWork ? currentSegId : undefined,
          false
        );
      }
    },
    [
      activeTopic,
      allEditions,
      allWorks,
      appLanguage,
      buildFeedForWork,
      buildTopicFeed,
      currentMode,
      currentSegmentIndex,
      currentWork,
      feedItems,
      settings,
    ]
  );

  const completeOnboarding = useCallback(async () => {
    setTutorialReplayOpen(false);
    if (!settings.onboardingCompleted) {
      const next: AppSettings = { ...settings, onboardingCompleted: true };
      setSettings(next);
      await repoRef.current.saveSettings(next);
    }
  }, [settings]);

  const openOnboardingTutorial = useCallback(() => {
    setTutorialReplayOpen(true);
  }, []);

  const onboardingVisible = ready && (!settings.onboardingCompleted || tutorialReplayOpen);

  const exportBackup = useCallback(async () => {
    return repoRef.current.exportPersonalData(LOCAL_PROFILE_ID);
  }, []);

  const importBackup = useCallback(
    async (rawJson: string) => {
      const parsed = JSON.parse(rawJson) as PersonalDataBackup;
      await repoRef.current.importPersonalData(parsed);
      setStorageError(null);

      // Clear all stale OS notifications before re-syncing restored alarms & plan reminders
      await cancelAllScheduledAppNotifications();

      const reloadedSettings = await repoRef.current.getSettings();
      const restoredAlarms = reloadedSettings.verseAlarms ?? [];
      let alarmsAdjusted = false;
      const syncedAlarms: VerseAlarm[] = [];
      for (const alarm of restoredAlarms) {
        if (!alarm.enabled) {
          syncedAlarms.push(alarm);
          continue;
        }
        const resolved = await resolveFeedItemBySegmentId(alarm.segmentId);
        const quoteBody = (
          resolved?.segmentText?.paraphrase ??
          resolved?.segmentText?.text ??
          strings.verseAlarm.popupTitle
        ).slice(0, 120);
        const res = await scheduleVerseAlarmNotification({
          alarmId: alarm.id,
          title: `${strings.appName} · ${formatAlarmTime(alarm.hour, alarm.minute)}`,
          body: quoteBody,
          hour: alarm.hour,
          minute: alarm.minute,
        });
        if (!res.scheduled) {
          alarmsAdjusted = true;
          syncedAlarms.push({ ...alarm, enabled: false });
        } else {
          syncedAlarms.push(alarm);
        }
      }
      const finalSettings: AppSettings = alarmsAdjusted
        ? { ...reloadedSettings, verseAlarms: syncedAlarms }
        : reloadedSettings;
      if (alarmsAdjusted) {
        await repoRef.current.saveSettings(finalSettings);
      }
      setSettings(finalSettings);

      const loadedPlans = await repoRef.current.getPlans();
      for (const plan of loadedPlans) {
        const prog = await repoRef.current.getPlanProgress(LOCAL_PROFILE_ID, plan.id);
        if (prog?.reminderEnabled) {
          const res = await scheduleDailyPlanReminder({
            planId: plan.id,
            planTitle: getLocalizedPlanTitle(plan, finalSettings.appLanguage),
            hour: prog.reminderHour,
            minute: prog.reminderMinute,
          });
          if (!res.scheduled) {
            await repoRef.current.updatePlanReminder(
              LOCAL_PROFILE_ID,
              plan.id,
              false,
              prog.reminderHour,
              prog.reminderMinute
            );
          }
        }
      }

      await refreshPersonalState();
    },
    [refreshPersonalState, resolveFeedItemBySegmentId, strings.appName, strings.verseAlarm.popupTitle]
  );

  const wipeAllPersonalData = useCallback(async () => {
    await repoRef.current.deleteAllPersonalData(LOCAL_PROFILE_ID);
    await cancelAllScheduledAppNotifications();
    setStorageError(null);
    setSettings(DEFAULT_SETTINGS);
    await refreshPersonalState();
  }, [refreshPersonalState]);

  const clearTargetSegment = useCallback(() => {
    setTargetSegmentId(null);
  }, []);

  const value: AppContextValue = {
    ready,
    error,
    storageError,
    clearStorageError,
    palette,
    settings,
    appLanguage,
    strings,
    reduceMotionEffective,
    works,
    allWorks,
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
    plans,
    planProgressMap,
    rightsEntries,
    readEventsCount,
    ttsActiveSegmentId,
    canInstallPwa,
    isStandalonePwa,
    promptPwaInstall,
    selectWorkAndSegment,
    navigateToSegmentById,
    getSegmentSummary,
    selectTopicFeed,
    switchEdition,
    onSegmentFocused,
    markSegmentReadManual,
    toggleBookmark,
    saveNote,
    deleteNote,
    shareCurrentVerse,
    getStudyDetails,
    search,
    startPlan,
    getPlanItems,
    completePlanDay,
    togglePlanReminder,
    verseAlarms,
    activeAlarmTrigger,
    upsertVerseAlarm,
    toggleVerseAlarm,
    deleteVerseAlarm,
    dismissActiveAlarm,
    triggerVerseAlarmPreview,
    toggleTts,
    stopTts,
    previewTtsVoice,
    autoScrollRunning,
    meditationSessionSeq,
    autoScrollSetupOpen,
    meditationHudVisible,
    meditationImmersive,
    setAutoScrollSetupOpen,
    setMeditationHudVisible,
    startAutoScroll,
    stopAutoScroll,
    updateAutoScrollConfig,
    updateFontScale,
    updateFontStyle,
    updateLineHeight,
    updateThemeMode,
    updateReduceMotion,
    updateTtsRate,
    updateTtsTone,
    updateTtsBgmDucking,
    updateScrollBackdrop,
    updatePageArtwork,
    setAppLanguage,
    onboardingVisible,
    completeOnboarding,
    openOnboardingTutorial,
    exportBackup,
    importBackup,
    wipeAllPersonalData,
    clearTargetSegment,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
