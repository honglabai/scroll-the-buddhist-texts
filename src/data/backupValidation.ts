import type {
  AppLanguage,
  AppSettings,
  AutoScrollConfig,
  Bookmark,
  FontScaleLevel,
  Note,
  PlanProgress,
  ReadingEvent,
  ReadingMode,
  ReadingProgress,
  ThemeMode,
  TtsTonePreset,
  VerseAlarm,
} from '../domain/types';
import type { PersonalDataBackup } from './repository';

export const SUPPORTED_BACKUP_VERSION = 1;

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupValidationError';
  }
}

export class StoragePersistenceError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'StoragePersistenceError';
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isReadingMode(value: unknown): value is ReadingMode {
  return value === 'sequential' || value === 'topic';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function validateFontScaleLevel(value: unknown, fallback: FontScaleLevel): FontScaleLevel {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) {
    return value as FontScaleLevel;
  }
  return fallback;
}

function validateAppLanguage(value: unknown, fallback: AppLanguage): AppLanguage {
  return value === 'ko' || value === 'en' ? value : fallback;
}

function validateThemeMode(value: unknown, fallback: ThemeMode): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system' ? value : fallback;
}

function validateTtsTone(value: unknown, fallback: TtsTonePreset): TtsTonePreset {
  return value === 'deep-monk' || value === 'warm-baritone' || value === 'calm-natural'
    ? value
    : fallback;
}

function sanitizeVerseAlarms(raw: unknown): VerseAlarm[] {
  if (!Array.isArray(raw)) return [];
  const valid: VerseAlarm[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.segmentId)) continue;
    if (
      typeof item.hour !== 'number' ||
      !Number.isInteger(item.hour) ||
      item.hour < 0 ||
      item.hour > 23
    ) {
      continue;
    }
    if (
      typeof item.minute !== 'number' ||
      !Number.isInteger(item.minute) ||
      item.minute < 0 ||
      item.minute > 59
    ) {
      continue;
    }
    if (typeof item.enabled !== 'boolean') continue;
    valid.push({
      id: item.id,
      segmentId: item.segmentId,
      hour: item.hour,
      minute: item.minute,
      enabled: item.enabled,
      lastTriggeredDate:
        typeof item.lastTriggeredDate === 'string' ? item.lastTriggeredDate : undefined,
    });
  }
  return valid;
}

function sanitizeAutoScroll(raw: unknown, fallback: AutoScrollConfig): AutoScrollConfig {
  if (!isPlainObject(raw)) return { ...fallback };
  return {
    configured: typeof raw.configured === 'boolean' ? raw.configured : fallback.configured,
    readAloud: typeof raw.readAloud === 'boolean' ? raw.readAloud : fallback.readAloud,
    postTtsDelaySec:
      typeof raw.postTtsDelaySec === 'number' && Number.isFinite(raw.postTtsDelaySec)
        ? clamp(Math.round(raw.postTtsDelaySec), 1, 60)
        : fallback.postTtsDelaySec,
    noTtsDelaySec:
      typeof raw.noTtsDelaySec === 'number' && Number.isFinite(raw.noTtsDelaySec)
        ? clamp(Math.round(raw.noTtsDelaySec), 1, 120)
        : fallback.noTtsDelaySec,
    bgmEnabled: typeof raw.bgmEnabled === 'boolean' ? raw.bgmEnabled : fallback.bgmEnabled,
    durationMinutes:
      typeof raw.durationMinutes === 'number' && Number.isFinite(raw.durationMinutes)
        ? clamp(Math.round(raw.durationMinutes), 0, 180)
        : fallback.durationMinutes,
    loopAtEnd: typeof raw.loopAtEnd === 'boolean' ? raw.loopAtEnd : fallback.loopAtEnd,
    randomOrder: typeof raw.randomOrder === 'boolean' ? raw.randomOrder : fallback.randomOrder,
    bookmarksFirst:
      typeof raw.bookmarksFirst === 'boolean' ? raw.bookmarksFirst : fallback.bookmarksFirst,
  };
}

export function sanitizeAppSettings(raw: unknown, defaults: AppSettings): AppSettings {
  if (!isPlainObject(raw)) {
    throw new BackupValidationError('백업 파일의 settings 항목이 올바르지 않습니다.');
  }

  const selectedEditionByWork: Record<string, string> = { ...defaults.selectedEditionByWork };
  if (isPlainObject(raw.selectedEditionByWork)) {
    for (const [k, v] of Object.entries(raw.selectedEditionByWork)) {
      if (isNonEmptyString(k) && isNonEmptyString(v)) {
        selectedEditionByWork[k] = v;
      }
    }
  }

  const pageArtworkOverrides: AppSettings['pageArtworkOverrides'] = {};
  if (isPlainObject(raw.pageArtworkOverrides)) {
    const validKeys = new Set(['today', 'plans', 'scroll', 'library', 'saved', 'my']);
    for (const [k, v] of Object.entries(raw.pageArtworkOverrides)) {
      if (validKeys.has(k) && isNonEmptyString(v)) {
        (pageArtworkOverrides as Record<string, string>)[k] = v;
      }
    }
  }

  return {
    appLanguage: validateAppLanguage(raw.appLanguage, defaults.appLanguage),
    languageUserSelected:
      typeof raw.languageUserSelected === 'boolean'
        ? raw.languageUserSelected
        : defaults.languageUserSelected,
    fontScaleLevel: validateFontScaleLevel(raw.fontScaleLevel, defaults.fontScaleLevel),
    fontStyle: raw.fontStyle === 'serif' || raw.fontStyle === 'sans' ? raw.fontStyle : defaults.fontStyle,
    themeMode: validateThemeMode(raw.themeMode, defaults.themeMode),
    lineHeightMultiplier:
      typeof raw.lineHeightMultiplier === 'number' && Number.isFinite(raw.lineHeightMultiplier)
        ? clamp(Number(raw.lineHeightMultiplier.toFixed(2)), 1.2, 2.2)
        : defaults.lineHeightMultiplier,
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : defaults.reduceMotion,
    ttsRate:
      typeof raw.ttsRate === 'number' && Number.isFinite(raw.ttsRate)
        ? clamp(Number(raw.ttsRate.toFixed(2)), 0.5, 1.5)
        : defaults.ttsRate,
    ttsTone: validateTtsTone(raw.ttsTone, defaults.ttsTone ?? 'deep-monk'),
    ttsBgmDucking:
      typeof raw.ttsBgmDucking === 'boolean' ? raw.ttsBgmDucking : defaults.ttsBgmDucking,
    ttsVoiceId: typeof raw.ttsVoiceId === 'string' ? raw.ttsVoiceId : undefined,
    selectedEditionByWork,
    activeTopic: typeof raw.activeTopic === 'string' ? raw.activeTopic : undefined,
    scrollBackdropEnabled:
      typeof raw.scrollBackdropEnabled === 'boolean'
        ? raw.scrollBackdropEnabled
        : defaults.scrollBackdropEnabled,
    pageArtworkOverrides,
    autoScroll: sanitizeAutoScroll(raw.autoScroll, defaults.autoScroll!),
    verseAlarms: sanitizeVerseAlarms(raw.verseAlarms),
    onboardingCompleted:
      typeof raw.onboardingCompleted === 'boolean'
        ? raw.onboardingCompleted
        : defaults.onboardingCompleted,
  };
}

/**
 * Validates a backup payload strictly before any destructive restore occurs.
 * Both Native SQLite and Web repositories call this so missing/corrupt fields
 * are rejected identically on every platform without erasing existing data.
 */
export function validatePersonalDataBackup(
  raw: unknown,
  defaultSettings: AppSettings
): PersonalDataBackup {
  if (!isPlainObject(raw)) {
    throw new BackupValidationError('올바른 백업 JSON 형식이 아닙니다.');
  }

  if (raw.version !== SUPPORTED_BACKUP_VERSION) {
    throw new BackupValidationError(
      `지원하지 않는 백업 버전입니다 (기대값: ${SUPPORTED_BACKUP_VERSION}).`
    );
  }

  if (!isNonEmptyString(raw.profileId)) {
    throw new BackupValidationError('백업 파일에 유효한 profileId가 없습니다.');
  }

  if (!isNonEmptyString(raw.exportedAt)) {
    throw new BackupValidationError('백업 파일에 exportedAt 타임스탬프가 없습니다.');
  }

  const requiredArrays = [
    'bookmarks',
    'notes',
    'readingProgress',
    'readingEvents',
    'planProgress',
  ] as const;

  for (const field of requiredArrays) {
    if (!Array.isArray(raw[field])) {
      throw new BackupValidationError(
        `백업 파일이 불완전합니다: 필수 항목 '${field}' 배열이 누락되었습니다.`
      );
    }
  }

  if (!isPlainObject(raw.settings)) {
    throw new BackupValidationError('백업 파일이 불완전합니다: 필수 항목 settings가 누락되었습니다.');
  }

  const pid = raw.profileId.trim();

  const bookmarks: Bookmark[] = (raw.bookmarks as unknown[]).map((entry, idx) => {
    if (
      !isPlainObject(entry) ||
      !isNonEmptyString(entry.segmentId) ||
      !isNonEmptyString(entry.editionId) ||
      typeof entry.folder !== 'string' ||
      !isNonEmptyString(entry.createdAt)
    ) {
      throw new BackupValidationError(`bookmarks[${idx}] 항목 형식이 올바르지 않습니다.`);
    }
    return {
      profileId: pid,
      segmentId: entry.segmentId,
      editionId: entry.editionId,
      folder: entry.folder,
      createdAt: entry.createdAt,
    };
  });

  const notes: Note[] = (raw.notes as unknown[]).map((entry, idx) => {
    if (
      !isPlainObject(entry) ||
      !isNonEmptyString(entry.id) ||
      !isNonEmptyString(entry.segmentId) ||
      typeof entry.body !== 'string' ||
      !Array.isArray(entry.tags) ||
      !entry.tags.every((t) => typeof t === 'string') ||
      !isNonEmptyString(entry.createdAt) ||
      !isNonEmptyString(entry.updatedAt)
    ) {
      throw new BackupValidationError(`notes[${idx}] 항목 형식이 올바르지 않습니다.`);
    }
    return {
      id: entry.id,
      profileId: pid,
      segmentId: entry.segmentId,
      body: entry.body,
      tags: [...entry.tags],
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
  });

  const readingProgress: ReadingProgress[] = (raw.readingProgress as unknown[]).map((entry, idx) => {
    if (
      !isPlainObject(entry) ||
      !isNonEmptyString(entry.workId) ||
      !isNonEmptyString(entry.editionId) ||
      !isNonEmptyString(entry.segmentId) ||
      typeof entry.offset !== 'number' ||
      !Number.isFinite(entry.offset) ||
      entry.offset < 0 ||
      !isReadingMode(entry.mode) ||
      !isNonEmptyString(entry.updatedAt)
    ) {
      throw new BackupValidationError(`readingProgress[${idx}] 항목 형식이 올바르지 않습니다.`);
    }
    return {
      profileId: pid,
      workId: entry.workId,
      editionId: entry.editionId,
      segmentId: entry.segmentId,
      offset: Math.floor(entry.offset),
      mode: entry.mode,
      updatedAt: entry.updatedAt,
    };
  });

  const readingEvents: ReadingEvent[] = (raw.readingEvents as unknown[]).map((entry, idx) => {
    if (
      !isPlainObject(entry) ||
      !isNonEmptyString(entry.id) ||
      !isNonEmptyString(entry.segmentId) ||
      !isNonEmptyString(entry.localDay) ||
      !isReadingMode(entry.mode) ||
      typeof entry.dwellMs !== 'number' ||
      !Number.isFinite(entry.dwellMs) ||
      entry.dwellMs < 0 ||
      !isNonEmptyString(entry.createdAt)
    ) {
      throw new BackupValidationError(`readingEvents[${idx}] 항목 형식이 올바르지 않습니다.`);
    }
    return {
      id: entry.id,
      profileId: pid,
      segmentId: entry.segmentId,
      localDay: entry.localDay,
      mode: entry.mode,
      dwellMs: Math.floor(entry.dwellMs),
      createdAt: entry.createdAt,
    };
  });

  const planProgress: PlanProgress[] = (raw.planProgress as unknown[]).map((entry, idx) => {
    if (
      !isPlainObject(entry) ||
      !isNonEmptyString(entry.planId) ||
      !isNonEmptyString(entry.startedAt) ||
      !Array.isArray(entry.completedDays) ||
      !entry.completedDays.every((d) => typeof d === 'number' && Number.isInteger(d) && d > 0) ||
      !Array.isArray(entry.completedSegmentIds) ||
      !entry.completedSegmentIds.every((s) => isNonEmptyString(s)) ||
      typeof entry.reminderEnabled !== 'boolean' ||
      typeof entry.reminderHour !== 'number' ||
      !Number.isInteger(entry.reminderHour) ||
      entry.reminderHour < 0 ||
      entry.reminderHour > 23 ||
      typeof entry.reminderMinute !== 'number' ||
      !Number.isInteger(entry.reminderMinute) ||
      entry.reminderMinute < 0 ||
      entry.reminderMinute > 59
    ) {
      throw new BackupValidationError(`planProgress[${idx}] 항목 형식이 올바르지 않습니다.`);
    }
    return {
      profileId: pid,
      planId: entry.planId,
      startedAt: entry.startedAt,
      completedDays: [...entry.completedDays],
      completedSegmentIds: [...entry.completedSegmentIds],
      reminderEnabled: entry.reminderEnabled,
      reminderHour: entry.reminderHour,
      reminderMinute: entry.reminderMinute,
    };
  });

  const settings = sanitizeAppSettings(raw.settings, defaultSettings);

  return {
    exportedAt: raw.exportedAt,
    version: SUPPORTED_BACKUP_VERSION,
    profileId: pid,
    bookmarks,
    notes,
    readingProgress,
    readingEvents,
    planProgress,
    settings,
  };
}
