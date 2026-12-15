export type Tradition = 'early_buddhism' | 'mahayana' | 'korean_treatise';
export type WorkType = 'sutta' | 'verse' | 'treatise' | 'chant';
export type ReviewStatus = 'approved' | 'pending' | 'draft' | 'rejected';
export type RightsStatus = 'approved' | 'pending' | 'denied' | 'unknown';
export type AnnotationKind =
  | 'easy_explanation'
  | 'context'
  | 'original_term'
  | 'doctrinal_meaning'
  | 'daily_practice';
export type RelatedLinkType = 'parallel_sutta' | 'thematic_related';
export type ReadingMode = 'sequential' | 'topic';
export type ThemeMode = 'light' | 'dark' | 'system';
export type FontScaleLevel = 1 | 2 | 3 | 4 | 5;
export type AppLanguage = 'ko' | 'en';

export interface RightsManifestEntry {
  workId: string;
  editionId: string;
  translator: string;
  sourceUrl: string;
  sourceRevision: string;
  license: string;
  permissionEvidence: string;
  allowRedistribution: boolean;
  allowCommercial: boolean;
  allowAdaptation: boolean;
  allowShare: boolean;
  allowTTS: boolean;
  allowAIProcessing: boolean;
  reviewedAt: string;
  reviewer: string;
  status: RightsStatus;
  isSyntheticTestFixture?: boolean;
}

export interface RightsManifest {
  version: string;
  generatedAt: string;
  entries: RightsManifestEntry[];
}

export interface Work {
  id: string;
  title: string;
  titleEn?: string;
  subtitle?: string;
  subtitleEn?: string;
  tradition: Tradition;
  type: WorkType;
  totalSegments: number;
  description?: string;
  descriptionEn?: string;
}

export interface Edition {
  id: string;
  workId: string;
  lang: 'ko' | 'pi' | 'zh' | 'en';
  label: string;
  labelEn?: string;
  translator: string;
  translatorEn?: string;
  licenseId: string;
  sourceRevision: string;
  isOriginal: boolean;
}

export interface Section {
  id: string;
  workId: string;
  parentId: string | null;
  ordinal: number;
  title: string;
  titleEn?: string;
  sourceRef: string;
}

export interface Segment {
  id: string;
  workId: string;
  sectionId: string;
  ordinal: number;
  sourceRef: string;
  sourceRefEn?: string;
  topics: string[];
}

export interface SegmentText {
  segmentId: string;
  editionId: string;
  text: string;
  paraphrase?: string;
  reviewStatus: ReviewStatus;
}

export interface SegmentAlignment {
  fromId: string;
  toId: string;
  relationship: '1:1' | '1:N' | 'N:1' | 'split' | 'merged';
}

export interface Annotation {
  id: string;
  segmentId: string;
  editionId: string;
  kind: AnnotationKind;
  title?: string;
  titleEn?: string;
  body: string;
  bodyEn?: string;
  source: string;
  sourceEn?: string;
  uncertaintyNote?: string;
  uncertaintyNoteEn?: string;
  reviewStatus: ReviewStatus;
}

export interface RelatedLink {
  id: string;
  fromId: string;
  toId: string;
  type: RelatedLinkType;
  targetTitle: string;
  targetTitleEn?: string;
  targetRef: string;
  targetRefEn?: string;
  evidence: string;
  evidenceEn?: string;
  reviewStatus: ReviewStatus;
}

export interface Bookmark {
  profileId: string;
  segmentId: string;
  editionId: string;
  folder: string;
  createdAt: string;
}

export interface Note {
  id: string;
  profileId: string;
  segmentId: string;
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ReadingProgress {
  profileId: string;
  workId: string;
  editionId: string;
  segmentId: string;
  offset: number;
  mode: ReadingMode;
  updatedAt: string;
}

export interface ReadingEvent {
  id: string;
  profileId: string;
  segmentId: string;
  localDay: string; // YYYY-MM-DD in user local timezone
  mode: ReadingMode;
  dwellMs: number;
  createdAt: string;
}

export interface ReadingPlan {
  id: string;
  title: string;
  titleEn?: string;
  durationDays: 7 | 9 | 30 | 100;
  dailyTarget: number;
  workId: string;
  description: string;
  descriptionEn?: string;
}

export interface PlanItem {
  id: string;
  planId: string;
  dayNumber: number;
  segmentIds: string[];
}

export interface PlanProgress {
  profileId: string;
  planId: string;
  startedAt: string;
  completedDays: number[];
  completedSegmentIds: string[];
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export type PageArtworkKey = 'today' | 'plans' | 'scroll' | 'library' | 'saved' | 'my';

export type ArtworkPresetId =
  | 'dawn-pagoda'
  | 'lotus-pond'
  | 'bamboo-path'
  | 'geumgang-peaks'
  | 'autumn-temple'
  | 'monk-halo'
  | 'evening-bell'
  | 'bd-candle'
  | 'bd-buddha'
  | 'bd-moon'
  | 'bd-river'
  | 'bd-lantern'
  | 'bd-incense'
  | 'bd-bell'
  | 'bd-pagoda'
  | 'bd-waterfall'
  | 'bd-photo-01'
  | 'bd-photo-02'
  | 'bd-photo-03'
  | 'bd-photo-04'
  | 'bd-photo-05'
  | 'bd-photo-06'
  | 'bd-photo-07'
  | 'bd-photo-08'
  | 'bd-photo-09'
  | 'bd-photo-10'
  | 'bd-photo-11'
  | 'bd-photo-12'
  | 'bd-photo-13'
  | 'bd-photo-14'
  | 'bd-photo-15'
  | 'bd-photo-16'
  | 'bd-photo-17'
  | 'bd-photo-18'
  | 'bd-photo-19'
  | 'bd-photo-20';

export interface AutoScrollConfig {
  configured: boolean;
  readAloud: boolean;
  postTtsDelaySec: number;
  noTtsDelaySec: number;
  bgmEnabled: boolean;
  durationMinutes: number; // 0 = continuous loop
  loopAtEnd: boolean;
  randomOrder?: boolean;
  bookmarksFirst?: boolean;
}

export type TtsTonePreset = 'deep-monk' | 'warm-baritone' | 'calm-natural';

export interface VerseAlarm {
  id: string;
  segmentId: string;
  hour: number;
  minute: number;
  enabled: boolean;
  lastTriggeredDate?: string; // YYYY-MM-DD local day when last fired
}

export interface AppSettings {
  appLanguage: AppLanguage;
  languageUserSelected?: boolean;
  fontScaleLevel: FontScaleLevel;
  fontStyle: 'sans' | 'serif';
  themeMode: ThemeMode;
  lineHeightMultiplier: number;
  reduceMotion: boolean;
  ttsRate: number;
  ttsTone?: TtsTonePreset;
  ttsBgmDucking?: boolean;
  ttsVoiceId?: string;
  selectedEditionByWork: Record<string, string>;
  activeTopic?: string;
  scrollBackdropEnabled?: boolean;
  pageArtworkOverrides?: Partial<Record<PageArtworkKey, ArtworkPresetId>>;
  autoScroll?: AutoScrollConfig;
  verseAlarms?: VerseAlarm[];
  onboardingCompleted?: boolean;
}

export interface ContentPack {
  manifest: RightsManifest;
  works: Work[];
  editions: Edition[];
  sections: Section[];
  segments: Segment[];
  segmentTexts: SegmentText[];
  alignments: SegmentAlignment[];
  annotations: Annotation[];
  relatedLinks: RelatedLink[];
  plans: ReadingPlan[];
  planItems: PlanItem[];
}

export interface VerseViewItem {
  segment: Segment;
  work: Work;
  section?: Section;
  edition: Edition;
  segmentText: SegmentText;
  originalText?: SegmentText;
  originalEdition?: Edition;
  rights: RightsManifestEntry;
  isBookmarked: boolean;
  hasNote: boolean;
}

export interface AIStudyRequest {
  segmentId: string;
  editionId: string;
  question?: string;
  mode: 'summary' | 'context' | 'terms' | 'practice' | 'qa';
}

export interface AICitation {
  segmentId: string;
  editionId: string;
  sourceRef: string;
  excerpt: string;
}

export interface AIStudyResponse {
  summary: string;
  context: string;
  terms: { term: string; explanation: string }[];
  practicalReflection: string;
  citations: AICitation[];
  uncertainty: string;
  isMocked: boolean;
  generatedByAI: true;
}
