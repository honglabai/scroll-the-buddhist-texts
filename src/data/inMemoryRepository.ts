import {
  filterApprovedAnnotations,
  filterApprovedRelatedLinks,
  filterApprovedSegmentText,
  isRightsApprovedForDistribution,
  normalizeNfc,
  normalizeSearchQuery,
  shouldRecordReadingEvent,
} from '../domain/readingRules';
import type {
  Annotation,
  AppLanguage,
  AppSettings,
  Bookmark,
  ContentPack,
  Edition,
  Note,
  PlanItem,
  PlanProgress,
  ReadingEvent,
  ReadingMode,
  ReadingPlan,
  ReadingProgress,
  RelatedLink,
  RightsManifestEntry,
  Section,
  Segment,
  SegmentAlignment,
  SegmentText,
  Work,
} from '../domain/types';
import type { AppRepository, PersonalDataBackup, SearchResultItem } from './repository';
import {
  sanitizeAppSettings,
  StoragePersistenceError,
  validatePersonalDataBackup,
} from './backupValidation';
import { OPEN_CONTENT_PACK } from './openContentPack';

const WEB_STORAGE_KEY = 'dharma_scroll_personal_v1';

interface PersonalStateSnapshot {
  bookmarks: Bookmark[];
  notes: Note[];
  readingProgress: ReadingProgress[];
  readingEvents: ReadingEvent[];
  planProgress: PlanProgress[];
  settings: AppSettings;
}

export const DEFAULT_SETTINGS: AppSettings = {
  appLanguage: 'ko',
  fontScaleLevel: 3,
  fontStyle: 'sans',
  themeMode: 'system',
  lineHeightMultiplier: 1.55,
  reduceMotion: false,
  ttsRate: 0.85,
  ttsTone: 'deep-monk',
  ttsBgmDucking: false,
  selectedEditionByWork: {
    'work-bulgyodaejeon': 'ed-bulgyodaejeon-ko',
  },
  scrollBackdropEnabled: false,
  pageArtworkOverrides: {},
  autoScroll: {
    configured: false,
    readAloud: true,
    postTtsDelaySec: 5,
    noTtsDelaySec: 8,
    bgmEnabled: true,
    durationMinutes: 15,
    loopAtEnd: true,
    randomOrder: true,
    bookmarksFirst: false,
  },
  verseAlarms: [],
  onboardingCompleted: false,
};

export class InMemoryRepository implements AppRepository {
  private works: Work[] = [];
  private editions: Edition[] = [];
  private sections: Section[] = [];
  private segments: Segment[] = [];
  private segmentTexts: SegmentText[] = [];
  private alignments: SegmentAlignment[] = [];
  private annotations: Annotation[] = [];
  private relatedLinks: RelatedLink[] = [];
  private rightsByEdition = new Map<string, RightsManifestEntry>();
  private workById = new Map<string, Work>();
  private editionsByWork = new Map<string, Edition[]>();
  private originalEditionByWork = new Map<string, Edition>();
  private segmentById = new Map<string, Segment>();
  private segmentTextByKey = new Map<string, SegmentText>();
  private segmentTextsByEdition = new Map<string, Map<string, SegmentText>>();
  private plans: ReadingPlan[] = [];
  private planItems: PlanItem[] = [];

  private bookmarks: Bookmark[] = [];
  private notes: Note[] = [];
  private readingProgress: ReadingProgress[] = [];
  private readingEvents: ReadingEvent[] = [];
  private planProgress: PlanProgress[] = [];
  private settings: AppSettings = { ...DEFAULT_SETTINGS };
  private lastKnownStorageRaw: string | null = null;
  private externalListeners = new Set<() => void>();
  private storageListenerAttached = false;

  private readonly allowSyntheticInDev: boolean;

  constructor(options: { allowSyntheticInDev?: boolean } = { allowSyntheticInDev: true }) {
    this.allowSyntheticInDev = options.allowSyntheticInDev ?? true;
  }

  async initialize(pack: ContentPack = OPEN_CONTENT_PACK): Promise<void> {
    this.loadPublicPack(pack);
    this.loadPersonalFromWebStorage();
    this.attachStorageEventListener();
  }

  private loadPublicPack(pack: ContentPack): void {
    this.rightsByEdition.clear();
    for (const entry of pack.manifest.entries) {
      this.rightsByEdition.set(entry.editionId, entry);
    }

    const approvedEditionIds = new Set(
      pack.manifest.entries
        .filter((e) => isRightsApprovedForDistribution(e, { allowSyntheticInDev: this.allowSyntheticInDev }))
        .map((e) => e.editionId)
    );

    this.works = [...pack.works];
    this.editions = pack.editions.filter((ed) => approvedEditionIds.has(ed.id));
    this.sections = [...pack.sections];
    this.segments = [...pack.segments].sort((a, b) => a.ordinal - b.ordinal);
    this.segmentTexts = pack.segmentTexts
      .filter((st) => approvedEditionIds.has(st.editionId))
      .map((st) => ({
        ...st,
        text: normalizeNfc(st.text),
        paraphrase: st.paraphrase ? normalizeNfc(st.paraphrase) : undefined,
      }));

    // Build O(1) lookup indexes to avoid N+1 linear scans in feed building and search
    this.workById.clear();
    for (const w of this.works) {
      this.workById.set(w.id, w);
    }
    this.editionsByWork.clear();
    this.originalEditionByWork.clear();
    for (const ed of this.editions) {
      const list = this.editionsByWork.get(ed.workId) ?? [];
      list.push(ed);
      this.editionsByWork.set(ed.workId, list);
      if (ed.isOriginal && !this.originalEditionByWork.has(ed.workId)) {
        this.originalEditionByWork.set(ed.workId, ed);
      }
    }
    this.segmentById.clear();
    for (const seg of this.segments) {
      this.segmentById.set(seg.id, seg);
    }
    this.segmentTextByKey.clear();
    this.segmentTextsByEdition.clear();
    for (const st of this.segmentTexts) {
      const approved = filterApprovedSegmentText(st);
      if (!approved) continue;
      this.segmentTextByKey.set(`${approved.segmentId}::${approved.editionId}`, approved);
      let edMap = this.segmentTextsByEdition.get(approved.editionId);
      if (!edMap) {
        edMap = new Map<string, SegmentText>();
        this.segmentTextsByEdition.set(approved.editionId, edMap);
      }
      edMap.set(approved.segmentId, approved);
    }

    this.alignments = [...pack.alignments];
    this.annotations = [...pack.annotations];
    this.relatedLinks = [...pack.relatedLinks];
    this.plans = [...pack.plans];
    this.planItems = [...pack.planItems];
  }

  async upgradeContentPack(pack: ContentPack): Promise<{ migratedProgressCount: number }> {
    this.loadPublicPack(pack);
    const alignmentMap = new Map<string, string>();
    for (const al of this.alignments) {
      alignmentMap.set(al.fromId, al.toId);
    }
    const validSegmentIds = new Set(this.segments.map((s) => s.id));
    let migratedProgressCount = 0;

    return this.commitPersonalMutation(() => {
      this.readingProgress = this.readingProgress.map((prog) => {
        if (validSegmentIds.has(prog.segmentId)) return prog;
        const mapped = alignmentMap.get(prog.segmentId);
        if (mapped && validSegmentIds.has(mapped)) {
          migratedProgressCount += 1;
          return { ...prog, segmentId: mapped };
        }
        return prog;
      });
      return { migratedProgressCount };
    });
  }

  private getWebStorage(): Storage | null {
    try {
      const storage = (globalThis as { localStorage?: Storage }).localStorage;
      return storage ?? null;
    } catch {
      return null;
    }
  }

  private cloneSettings(s: AppSettings): AppSettings {
    return {
      ...s,
      selectedEditionByWork: { ...s.selectedEditionByWork },
      pageArtworkOverrides: s.pageArtworkOverrides ? { ...s.pageArtworkOverrides } : undefined,
      autoScroll: s.autoScroll ? { ...s.autoScroll } : undefined,
      verseAlarms: s.verseAlarms ? s.verseAlarms.map((a) => ({ ...a })) : undefined,
    };
  }

  private capturePersonalSnapshot(): PersonalStateSnapshot {
    return {
      bookmarks: this.bookmarks.map((b) => ({ ...b })),
      notes: this.notes.map((n) => ({ ...n, tags: [...n.tags] })),
      readingProgress: this.readingProgress.map((p) => ({ ...p })),
      readingEvents: this.readingEvents.map((e) => ({ ...e })),
      planProgress: this.planProgress.map((p) => ({
        ...p,
        completedDays: [...p.completedDays],
        completedSegmentIds: [...p.completedSegmentIds],
      })),
      settings: this.cloneSettings(this.settings),
    };
  }

  private restorePersonalSnapshot(snap: PersonalStateSnapshot): void {
    this.bookmarks = snap.bookmarks;
    this.notes = snap.notes;
    this.readingProgress = snap.readingProgress;
    this.readingEvents = snap.readingEvents;
    this.planProgress = snap.planProgress;
    this.settings = snap.settings;
  }

  private attachStorageEventListener(): void {
    if (this.storageListenerAttached) return;
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    this.storageListenerAttached = true;
    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key !== null && event.key !== WEB_STORAGE_KEY) return;
      if (event.newValue === this.lastKnownStorageRaw) return;
      this.loadPersonalFromWebStorage();
      for (const listener of this.externalListeners) {
        try {
          listener();
        } catch {
          // Ignore subscriber errors
        }
      }
    });
  }

  subscribeExternalChange(listener: () => void): () => void {
    this.attachStorageEventListener();
    this.externalListeners.add(listener);
    return () => {
      this.externalListeners.delete(listener);
    };
  }

  private syncIfExternallyModified(): void {
    const storage = this.getWebStorage();
    if (!storage) return;
    try {
      const currentRaw = storage.getItem(WEB_STORAGE_KEY);
      if (currentRaw !== this.lastKnownStorageRaw) {
        this.loadPersonalFromWebStorage();
      }
    } catch {
      // If reading fails, commitPersonalMutation will surface write error on setItem
    }
  }

  private commitPersonalMutation<T>(mutator: () => T, options?: { skipPreSync?: boolean }): T {
    if (!options?.skipPreSync) {
      this.syncIfExternallyModified();
    }
    const snapshot = this.capturePersonalSnapshot();
    try {
      const result = mutator();
      this.savePersonalToWebStorage();
      return result;
    } catch (err) {
      this.restorePersonalSnapshot(snapshot);
      throw err;
    }
  }

  private loadPersonalFromWebStorage(): void {
    const storage = this.getWebStorage();
    if (!storage) return;
    try {
      const raw = storage.getItem(WEB_STORAGE_KEY);
      this.lastKnownStorageRaw = raw;
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersonalDataBackup>;
      if (Array.isArray(parsed.bookmarks)) this.bookmarks = parsed.bookmarks;
      if (Array.isArray(parsed.notes)) this.notes = parsed.notes;
      if (Array.isArray(parsed.readingProgress)) this.readingProgress = parsed.readingProgress;
      if (Array.isArray(parsed.readingEvents)) this.readingEvents = parsed.readingEvents;
      if (Array.isArray(parsed.planProgress)) this.planProgress = parsed.planProgress;
      if (parsed.settings && typeof parsed.settings === 'object') {
        this.settings = sanitizeAppSettings(parsed.settings, DEFAULT_SETTINGS);
      }
    } catch {
      // Ignore malformed storage on initial boot so the app still opens
    }
  }

  private savePersonalToWebStorage(): void {
    const storage = this.getWebStorage();
    if (!storage) return;
    const backup: PersonalDataBackup = {
      exportedAt: new Date().toISOString(),
      version: 1,
      profileId: 'local',
      bookmarks: this.bookmarks,
      notes: this.notes,
      readingProgress: this.readingProgress,
      readingEvents: this.readingEvents,
      planProgress: this.planProgress,
      settings: this.settings,
    };
    const serialized = JSON.stringify(backup);
    try {
      storage.setItem(WEB_STORAGE_KEY, serialized);
      this.lastKnownStorageRaw = serialized;
    } catch (err) {
      throw new StoragePersistenceError(
        '브라우저 저장 공간이 부족하거나 저장이 제한되어 변경 사항을 저장하지 못했습니다.',
        err
      );
    }
  }

  async getWorks(): Promise<Work[]> {
    return [...this.works];
  }

  async getAllEditions(): Promise<Edition[]> {
    return [...this.editions];
  }

  async getWorkById(workId: string): Promise<Work | undefined> {
    return this.workById.get(workId);
  }

  async getEditionsForWork(workId: string): Promise<Edition[]> {
    return [...(this.editionsByWork.get(workId) ?? [])];
  }

  async getSectionsForWork(workId: string): Promise<Section[]> {
    return this.sections.filter((s) => s.workId === workId).sort((a, b) => a.ordinal - b.ordinal);
  }

  async getSegmentsForWork(workId: string): Promise<Segment[]> {
    return this.segments.filter((s) => s.workId === workId).sort((a, b) => a.ordinal - b.ordinal);
  }

  async getSegmentsByTopic(topic: string): Promise<Segment[]> {
    return this.segments.filter((s) => s.topics.includes(topic));
  }

  async getSegmentById(segmentId: string): Promise<Segment | undefined> {
    return this.segmentById.get(segmentId);
  }

  async getSegmentText(segmentId: string, editionId: string): Promise<SegmentText | undefined> {
    return this.segmentTextByKey.get(`${segmentId}::${editionId}`);
  }

  async getSegmentTextsForEdition(editionId: string): Promise<Map<string, SegmentText>> {
    return new Map(this.segmentTextsByEdition.get(editionId) ?? []);
  }

  async getOriginalTextForSegment(
    segmentId: string,
    workId: string
  ): Promise<{ edition: Edition; segmentText: SegmentText } | undefined> {
    const originalEdition = this.originalEditionByWork.get(workId);
    if (!originalEdition) return undefined;
    const st = this.segmentTextByKey.get(`${segmentId}::${originalEdition.id}`);
    if (!st) return undefined;
    return { edition: originalEdition, segmentText: st };
  }

  async getRightsForEdition(editionId: string): Promise<RightsManifestEntry | undefined> {
    return this.rightsByEdition.get(editionId);
  }

  async getAllRightsEntries(): Promise<RightsManifestEntry[]> {
    return Array.from(this.rightsByEdition.values());
  }

  async getApprovedAnnotations(segmentId: string, editionId?: string): Promise<Annotation[]> {
    const filtered = this.annotations.filter(
      (a) => a.segmentId === segmentId && (!editionId || a.editionId === editionId)
    );
    return filterApprovedAnnotations(filtered);
  }

  async getApprovedRelatedLinks(segmentId: string): Promise<RelatedLink[]> {
    const filtered = this.relatedLinks.filter((l) => l.fromId === segmentId);
    return filterApprovedRelatedLinks(filtered);
  }

  async searchSegments(query: string, editionId?: string, langFilter?: AppLanguage): Promise<SearchResultItem[]> {
    const q = normalizeSearchQuery(query);
    if (!q) return [];
    const results: SearchResultItem[] = [];

    // Resolve target edition per work once (O(works) instead of O(segments * editions))
    const targetEditionByWork = new Map<string, Edition>();
    for (const work of this.works) {
      const workEds = this.editionsByWork.get(work.id) ?? [];
      const candidate = editionId
        ? workEds.find((e) => e.id === editionId)
        : langFilter
          ? workEds.find((e) => e.lang === langFilter)
          : workEds.find((e) => !e.isOriginal) ?? workEds[0];
      if (candidate) {
        targetEditionByWork.set(work.id, candidate);
      }
    }

    for (const seg of this.segments) {
      const work = this.workById.get(seg.workId);
      if (!work) continue;
      const targetEdition = targetEditionByWork.get(work.id);
      if (!targetEdition) continue;

      const st = this.segmentTextByKey.get(`${seg.id}::${targetEdition.id}`);
      if (!st) continue;

      const textNorm = normalizeSearchQuery(st.text);
      const refStr = langFilter === 'en' ? (seg.sourceRefEn ?? seg.sourceRef) : seg.sourceRef;
      const titleStr = langFilter === 'en' ? (work.titleEn ?? work.title) : work.title;
      const refNorm = normalizeSearchQuery(refStr);
      const titleNorm = normalizeSearchQuery(titleStr);

      if (textNorm.includes(q)) {
        results.push({ segment: seg, work, edition: targetEdition, segmentText: st, matchedField: 'text' });
      } else if (refNorm.includes(q)) {
        results.push({ segment: seg, work, edition: targetEdition, segmentText: st, matchedField: 'source_ref' });
      } else if (titleNorm.includes(q)) {
        results.push({ segment: seg, work, edition: targetEdition, segmentText: st, matchedField: 'work_title' });
      }
    }
    return results;
  }

  async getBookmarks(profileId: string): Promise<Bookmark[]> {
    return this.bookmarks.filter((b) => b.profileId === profileId);
  }

  async isBookmarked(profileId: string, segmentId: string): Promise<boolean> {
    return this.bookmarks.some((b) => b.profileId === profileId && b.segmentId === segmentId);
  }

  async toggleBookmark(
    profileId: string,
    segmentId: string,
    editionId: string,
    folder = '기본 모음'
  ): Promise<boolean> {
    return this.commitPersonalMutation(() => {
      const idx = this.bookmarks.findIndex(
        (b) => b.profileId === profileId && b.segmentId === segmentId
      );
      if (idx >= 0) {
        this.bookmarks.splice(idx, 1);
        return false;
      }
      this.bookmarks.unshift({
        profileId,
        segmentId,
        editionId,
        folder,
        createdAt: new Date().toISOString(),
      });
      return true;
    });
  }

  async getNotes(profileId: string, segmentId?: string): Promise<Note[]> {
    return this.notes
      .filter((n) => n.profileId === profileId && (!segmentId || n.segmentId === segmentId))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async saveNote(
    profileId: string,
    segmentId: string,
    body: string,
    tags: string[] = [],
    noteId?: string
  ): Promise<Note> {
    return this.commitPersonalMutation(() => {
      const now = new Date().toISOString();
      const normalizedBody = normalizeNfc(body.trim());
      if (noteId) {
        const existing = this.notes.find((n) => n.id === noteId && n.profileId === profileId);
        if (existing) {
          existing.body = normalizedBody;
          existing.tags = [...tags];
          existing.updatedAt = now;
          return { ...existing, tags: [...existing.tags] };
        }
      }
      const created: Note = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        profileId,
        segmentId,
        body: normalizedBody,
        tags: [...tags],
        createdAt: now,
        updatedAt: now,
      };
      this.notes.unshift(created);
      return { ...created, tags: [...created.tags] };
    });
  }

  async deleteNote(profileId: string, noteId: string): Promise<void> {
    this.commitPersonalMutation(() => {
      this.notes = this.notes.filter((n) => !(n.profileId === profileId && n.id === noteId));
    });
  }

  async getReadingProgress(
    profileId: string,
    workId: string,
    mode: ReadingMode
  ): Promise<ReadingProgress | undefined> {
    return this.readingProgress.find(
      (p) => p.profileId === profileId && p.workId === workId && p.mode === mode
    );
  }

  async getLatestReadingProgress(profileId: string): Promise<ReadingProgress | undefined> {
    return [...this.readingProgress]
      .filter((p) => p.profileId === profileId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  }

  async saveReadingProgress(progress: ReadingProgress): Promise<void> {
    this.commitPersonalMutation(() => {
      const idx = this.readingProgress.findIndex(
        (p) =>
          p.profileId === progress.profileId &&
          p.workId === progress.workId &&
          p.mode === progress.mode
      );
      if (idx >= 0) {
        this.readingProgress[idx] = { ...progress };
      } else {
        this.readingProgress.push({ ...progress });
      }
    });
  }

  async recordReadingEvent(params: {
    profileId: string;
    segmentId: string;
    localDay: string;
    mode: ReadingMode;
    dwellMs: number;
    isManual?: boolean;
  }): Promise<boolean> {
    return this.commitPersonalMutation(() => {
      const existingKeys = new Set(
        this.readingEvents
          .filter((e) => e.profileId === params.profileId)
          .map((e) => `${e.segmentId}::${e.localDay}::${e.mode}`)
      );

      if (
        !shouldRecordReadingEvent({
          dwellMs: params.dwellMs,
          isManual: params.isManual,
          existingKeys,
          segmentId: params.segmentId,
          localDay: params.localDay,
          mode: params.mode,
        })
      ) {
        return false;
      }

      this.readingEvents.push({
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        profileId: params.profileId,
        segmentId: params.segmentId,
        localDay: params.localDay,
        mode: params.mode,
        dwellMs: params.dwellMs,
        createdAt: new Date().toISOString(),
      });
      return true;
    });
  }

  async getReadingEvents(profileId: string): Promise<ReadingEvent[]> {
    return this.readingEvents.filter((e) => e.profileId === profileId);
  }

  async getPlans(): Promise<ReadingPlan[]> {
    return [...this.plans];
  }

  async getPlanItems(planId: string): Promise<PlanItem[]> {
    return this.planItems.filter((i) => i.planId === planId).sort((a, b) => a.dayNumber - b.dayNumber);
  }

  async getPlanProgress(profileId: string, planId: string): Promise<PlanProgress | undefined> {
    return this.planProgress.find((p) => p.profileId === profileId && p.planId === planId);
  }

  async startPlan(profileId: string, planId: string): Promise<PlanProgress> {
    const existing = await this.getPlanProgress(profileId, planId);
    if (existing) return { ...existing };
    return this.commitPersonalMutation(() => {
      const again = this.planProgress.find((p) => p.profileId === profileId && p.planId === planId);
      if (again) return { ...again };
      const created: PlanProgress = {
        profileId,
        planId,
        startedAt: new Date().toISOString(),
        completedDays: [],
        completedSegmentIds: [],
        reminderEnabled: false,
        reminderHour: 8,
        reminderMinute: 0,
      };
      this.planProgress.push(created);
      return { ...created };
    });
  }

  async completePlanDay(
    profileId: string,
    planId: string,
    dayNumber: number,
    segmentIds: string[]
  ): Promise<PlanProgress> {
    return this.commitPersonalMutation(() => {
      let prog = this.planProgress.find((p) => p.profileId === profileId && p.planId === planId);
      if (!prog) {
        prog = {
          profileId,
          planId,
          startedAt: new Date().toISOString(),
          completedDays: [],
          completedSegmentIds: [],
          reminderEnabled: false,
          reminderHour: 8,
          reminderMinute: 0,
        };
        this.planProgress.push(prog);
      }
      if (!prog.completedDays.includes(dayNumber)) {
        prog.completedDays.push(dayNumber);
      }
      for (const sid of segmentIds) {
        if (!prog.completedSegmentIds.includes(sid)) {
          prog.completedSegmentIds.push(sid);
        }
      }
      return {
        ...prog,
        completedDays: [...prog.completedDays],
        completedSegmentIds: [...prog.completedSegmentIds],
      };
    });
  }

  async updatePlanReminder(
    profileId: string,
    planId: string,
    enabled: boolean,
    hour: number,
    minute: number
  ): Promise<PlanProgress> {
    return this.commitPersonalMutation(() => {
      let prog = this.planProgress.find((p) => p.profileId === profileId && p.planId === planId);
      if (!prog) {
        prog = {
          profileId,
          planId,
          startedAt: new Date().toISOString(),
          completedDays: [],
          completedSegmentIds: [],
          reminderEnabled: false,
          reminderHour: 8,
          reminderMinute: 0,
        };
        this.planProgress.push(prog);
      }
      prog.reminderEnabled = enabled;
      prog.reminderHour = hour;
      prog.reminderMinute = minute;
      return { ...prog };
    });
  }

  async getSettings(): Promise<AppSettings> {
    return this.cloneSettings(this.settings);
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    this.commitPersonalMutation(() => {
      this.settings = this.cloneSettings(settings);
    });
  }

  async exportPersonalData(profileId: string): Promise<PersonalDataBackup> {
    return {
      exportedAt: new Date().toISOString(),
      version: 1,
      profileId,
      bookmarks: await this.getBookmarks(profileId),
      notes: await this.getNotes(profileId),
      readingProgress: this.readingProgress.filter((p) => p.profileId === profileId),
      readingEvents: await this.getReadingEvents(profileId),
      planProgress: this.planProgress.filter((p) => p.profileId === profileId),
      settings: await this.getSettings(),
    };
  }

  async importPersonalData(backup: PersonalDataBackup): Promise<void> {
    const validated = validatePersonalDataBackup(backup, DEFAULT_SETTINGS);
    const pid = validated.profileId;
    this.commitPersonalMutation(
      () => {
        this.bookmarks = [
          ...this.bookmarks.filter((b) => b.profileId !== pid),
          ...validated.bookmarks,
        ];
        this.notes = [
          ...this.notes.filter((n) => n.profileId !== pid),
          ...validated.notes.map((n) => ({ ...n, body: normalizeNfc(n.body) })),
        ];
        this.readingProgress = [
          ...this.readingProgress.filter((p) => p.profileId !== pid),
          ...validated.readingProgress,
        ];
        this.readingEvents = [
          ...this.readingEvents.filter((e) => e.profileId !== pid),
          ...validated.readingEvents,
        ];
        this.planProgress = [
          ...this.planProgress.filter((p) => p.profileId !== pid),
          ...validated.planProgress,
        ];
        this.settings = this.cloneSettings(validated.settings);
      },
      { skipPreSync: true }
    );
  }

  async deleteAllPersonalData(profileId: string): Promise<void> {
    this.commitPersonalMutation(
      () => {
        this.bookmarks = this.bookmarks.filter((b) => b.profileId !== profileId);
        this.notes = this.notes.filter((n) => n.profileId !== profileId);
        this.readingProgress = this.readingProgress.filter((p) => p.profileId !== profileId);
        this.readingEvents = this.readingEvents.filter((e) => e.profileId !== profileId);
        this.planProgress = this.planProgress.filter((p) => p.profileId !== profileId);
        this.settings = this.cloneSettings(DEFAULT_SETTINGS);
      },
      { skipPreSync: true }
    );
  }
}
