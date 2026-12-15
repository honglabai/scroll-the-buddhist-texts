import { Platform } from 'react-native';
import { BackupValidationError, StoragePersistenceError } from '../src/data/backupValidation';
import { InMemoryRepository } from '../src/data/inMemoryRepository';
import { SYNTHETIC_SEED_PACK } from '../src/data/seedContent';
import { AIStudyService, validateAIResponseGrounding, type CorpusDocument } from '../src/services/aiStudyService';
import { showWebVerseNotification } from '../src/services/notificationService';
import {
  __resetNativeTtsPlayerForTest,
  __resetTtsManifestForTest,
  __setBluetoothTailDrainMsForTest,
  speakSegment,
  stopSpeaking,
} from '../src/services/ttsService';

jest.mock('react-native', () => ({
  Platform: {
    OS: 'android',
    select: (obj: Record<string, unknown>) => obj.android ?? obj.default,
  },
}));

jest.mock('expo-speech', () => ({
  getAvailableVoicesAsync: jest.fn(),
  speak: jest.fn(),
  stop: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('id'),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(undefined),
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));

const mockFsState = {
  cachedFiles: new Set<string>(),
};

jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  Directory: class {
    uri: string;
    exists = true;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    create() {
      this.exists = true;
    }
  },
  File: class {
    uri: string;
    exists: boolean;
    size: number;
    constructor(dir: { uri: string }, name: string) {
      this.uri = `${dir.uri}/${name}`;
      this.exists = mockFsState.cachedFiles.has(name);
      this.size = this.exists ? 4096 : 0;
    }
    static downloadFileAsync = jest.fn().mockResolvedValue({ uri: 'file:///cache/downloaded.mp3', size: 4096 });
  },
}));

const mockAudioPlayer = {
  loop: false,
  volume: 1,
  playbackRate: 1,
  shouldCorrectPitch: true,
  isLoaded: true,
  play: jest.fn(),
  pause: jest.fn(),
  replace: jest.fn(),
  remove: jest.fn(),
  setPlaybackRate: jest.fn(),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
};

jest.mock('../src/services/nativeAudioMode', () => ({
  ensureNativeAudioMode: jest.fn().mockResolvedValue(true),
  getExpoAudioModule: jest.fn(() => ({
    createAudioPlayer: jest.fn(() => mockAudioPlayer),
  })),
}));

function createMockLocalStorage(opts?: { failOnSet?: boolean }) {
  const store = new Map<string, string>();
  let failOnSet = opts?.failOnSet ?? false;
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      if (failOnSet) {
        throw new Error('QuotaExceededError');
      }
      store.set(key, value);
    },
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
    setFailOnSet: (v: boolean) => {
      failOnSet = v;
    },
  };
}

describe('Codex review fixes: backup validation, web persistence & multi-tab safety', () => {
  const origLocalStorage = (globalThis as any).localStorage;

  afterEach(() => {
    (globalThis as any).localStorage = origLocalStorage;
  });

  it('rejects incomplete backup JSON identically in InMemoryRepository without mutating state', async () => {
    const repo = new InMemoryRepository({ allowSyntheticInDev: true });
    await repo.initialize(SYNTHETIC_SEED_PACK);
    await repo.toggleBookmark('local', 'demo-001', 'ed-dhp-ko-synth');
    await repo.saveNote('local', 'demo-001', '기존 메모');

    const incomplete = { version: 1, profileId: 'local', exportedAt: '2026-12-15T00:00:00Z' } as any;
    await expect(repo.importPersonalData(incomplete)).rejects.toThrow(BackupValidationError);

    expect((await repo.getBookmarks('local')).length).toBe(1);
    expect((await repo.getNotes('local')).length).toBe(1);
  });

  it('surfaces localStorage write failures and rolls back in-memory mutations', async () => {
    const mockStorage = createMockLocalStorage({ failOnSet: false });
    (globalThis as any).localStorage = mockStorage;

    const repo = new InMemoryRepository({ allowSyntheticInDev: true });
    await repo.initialize(SYNTHETIC_SEED_PACK);
    await repo.saveNote('local', 'demo-001', '안전하게 저장된 메모');

    // Simulate browser storage quota exceeded
    mockStorage.setFailOnSet(true);
    await expect(repo.saveNote('local', 'demo-001', '실패해야 하는 메모')).rejects.toThrow(
      StoragePersistenceError
    );
    await expect(repo.deleteAllPersonalData('local')).rejects.toThrow(StoragePersistenceError);

    // State must be rolled back so UI never diverges from actual persisted storage
    const notes = await repo.getNotes('local');
    expect(notes).toHaveLength(1);
    expect(notes[0].body).toBe('안전하게 저장된 메모');
  });

  it('prevents two browser tabs from clobbering each other via stale snapshots', async () => {
    const sharedStorage = createMockLocalStorage();
    (globalThis as any).localStorage = sharedStorage;

    const tabA = new InMemoryRepository({ allowSyntheticInDev: true });
    const tabB = new InMemoryRepository({ allowSyntheticInDev: true });
    await tabA.initialize(SYNTHETIC_SEED_PACK);
    await tabB.initialize(SYNTHETIC_SEED_PACK);

    // Tab A writes a note
    await tabA.saveNote('local', 'demo-001', '탭 A 메모');

    // Tab B writes a bookmark without having reloaded manually; pre-write sync must preserve Tab A's note
    await tabB.toggleBookmark('local', 'demo-001', 'ed-dhp-ko-synth');

    const tabC = new InMemoryRepository({ allowSyntheticInDev: true });
    await tabC.initialize(SYNTHETIC_SEED_PACK);
    expect((await tabC.getNotes('local')).map((n) => n.body)).toContain('탭 A 메모');
    expect((await tabC.getBookmarks('local')).map((b) => b.segmentId)).toContain('demo-001');
  });
});

describe('Codex review fixes: TTS cancellation token & offline local cache', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Speech = require('expo-speech');
  const origPlatform = Platform.OS;
  const origFetch = globalThis.fetch;

  const approvedRights = SYNTHETIC_SEED_PACK.manifest.entries.find(
    (e) => e.editionId === 'ed-dhp-ko-synth'
  )!;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFsState.cachedFiles.clear();
    __resetTtsManifestForTest();
    __resetNativeTtsPlayerForTest();
    __setBluetoothTailDrainMsForTest(0);
  });

  afterEach(() => {
    (Platform as any).OS = origPlatform;
    globalThis.fetch = origFetch;
  });

  it('cancels pending speakSegment when stopSpeaking is called during async voice lookup', async () => {
    (Platform as any).OS = 'android';
    let resolveVoices!: (voices: any[]) => void;
    let notifyVoicesCalled!: () => void;
    const voicesCalled = new Promise<void>((r) => {
      notifyVoicesCalled = r;
    });
    Speech.getAvailableVoicesAsync.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveVoices = resolve;
          notifyVoicesCalled();
        })
    );

    const speakPromise = speakSegment({
      segmentId: 'demo-001',
      text: '마음이 모든 법을 이끈다.',
      lang: 'ko',
      rate: 0.85,
      preferStudioAudio: false,
      rights: approvedRights,
    });

    // Wait until getAvailableVoicesAsync is actually in-flight, then stop
    await voicesCalled;
    await stopSpeaking();
    resolveVoices([{ identifier: 'ko-male', name: 'InJoon', language: 'ko-KR' }]);

    const res = await speakPromise;
    expect(res.started).toBe(false);
    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('plays already-cached native studio MP3 offline without requiring manifest fetch', async () => {
    (Platform as any).OS = 'android';
    mockFsState.cachedFiles.add('demo-001.mp3');
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network offline')) as any;

    const res = await speakSegment({
      segmentId: 'demo-001',
      text: '마음이 모든 법을 이끈다.',
      lang: 'ko',
      rate: 0.85,
      preferStudioAudio: true,
      rights: approvedRights,
    });

    expect(res.started).toBe(true);
    expect(mockAudioPlayer.play).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('Codex review fixes: web notification icon & AI study validation/abort', () => {
  const origPlatform = Platform.OS;
  const origWindow = (globalThis as any).window;
  const origFetch = globalThis.fetch;
  const origGateway = process.env.EXPO_PUBLIC_AI_GATEWAY_URL;

  afterEach(() => {
    (Platform as any).OS = origPlatform;
    (globalThis as any).window = origWindow;
    globalThis.fetch = origFetch;
    if (origGateway === undefined) {
      delete process.env.EXPO_PUBLIC_AI_GATEWAY_URL;
    } else {
      process.env.EXPO_PUBLIC_AI_GATEWAY_URL = origGateway;
    }
  });

  it('uses /icon-192.png matching manifest.webmanifest for web notifications', () => {
    (Platform as any).OS = 'web';
    const notifSpy = jest.fn();
    (notifSpy as any).permission = 'granted';
    (globalThis as any).window = { Notification: notifSpy };

    const shown = showWebVerseNotification({ title: '마음공덕', body: '오늘의 말씀' });
    expect(shown).toBe(true);
    expect(notifSpy).toHaveBeenCalledWith(
      '마음공덕',
      expect.objectContaining({ icon: '/icon-192.png' })
    );
  });

  it('validates AI terms shape and local sourceRef grounding, and aborts on caller signal', async () => {
    const seg = SYNTHETIC_SEED_PACK.segments[0];
    const st = SYNTHETIC_SEED_PACK.segmentTexts.find(
      (t) => t.segmentId === seg.id && t.editionId === 'ed-dhp-ko-synth'
    )!;
    const rights = SYNTHETIC_SEED_PACK.manifest.entries.find(
      (e) => e.editionId === 'ed-dhp-ko-synth'
    )!;
    const doc: CorpusDocument = { segment: seg, segmentText: st, rights, annotations: [] };
    const allowedMap = new Map([[`${seg.id}::${st.editionId}`, doc]]);

    // Malformed terms entry rejected
    const badTerms = validateAIResponseGrounding(
      {
        summary: '요약',
        context: '맥락',
        terms: [{ term: '', explanation: '빈 용어' }],
        practicalReflection: '실천',
        citations: [
          {
            segmentId: seg.id,
            editionId: st.editionId,
            sourceRef: seg.sourceRef,
            excerpt: st.text.slice(0, 10),
          },
        ],
        uncertainty: '안내',
        isMocked: false,
        generatedByAI: true,
      },
      allowedMap
    );
    expect(badTerms.valid).toBe(false);

    // Mismatched sourceRef rejected
    const badRef = validateAIResponseGrounding(
      {
        summary: '요약',
        context: '맥락',
        terms: [{ term: '마음', explanation: '설명' }],
        practicalReflection: '실천',
        citations: [
          {
            segmentId: seg.id,
            editionId: st.editionId,
            sourceRef: '조작된 출처 999',
            excerpt: st.text.slice(0, 10),
          },
        ],
        uncertainty: '안내',
        isMocked: false,
        generatedByAI: true,
      },
      allowedMap
    );
    expect(badRef.valid).toBe(false);

    // Caller AbortSignal cancels in-flight gateway fetch
    process.env.EXPO_PUBLIC_AI_GATEWAY_URL = 'https://example.invalid/ai';
    globalThis.fetch = jest.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        })
    ) as any;

    const controller = new AbortController();
    const service = new AIStudyService();
    const pending = service.query({
      request: { segmentId: seg.id, editionId: st.editionId, mode: 'summary' },
      corpus: [doc],
      signal: controller.signal,
    });
    controller.abort();
    const result = await pending;
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.aborted).toBe(true);
    }
  });
});
