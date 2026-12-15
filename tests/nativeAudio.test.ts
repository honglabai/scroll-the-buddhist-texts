/**
 * Regression tests for Android native BGM and studio narration playback via expo-audio,
 * plus fixed expo-speech offline fallback.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

type StatusListener = (status: Record<string, any>) => void;

const createdPlayers: any[] = [];
const mockSetAudioModeAsync = jest.fn(async (..._args: any[]) => undefined);
const mockPreload = jest.fn(async (..._args: any[]) => undefined);

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('../assets/audio/bgm-1.mp3', () => 101, { virtual: true });
jest.mock('../assets/audio/bgm-2.mp3', () => 102, { virtual: true });
jest.mock('../assets/audio/bgm-3.mp3', () => 103, { virtual: true });
jest.mock('../assets/audio/bgm-4.mp3', () => 104, { virtual: true });
jest.mock('../assets/audio/bgm-5.mp3', () => 105, { virtual: true });

jest.mock('expo-audio', () => ({
  setAudioModeAsync: (...args: any[]) => mockSetAudioModeAsync(...args),
  preload: (...args: any[]) => mockPreload(...args),
  createAudioPlayer: jest.fn((source: unknown) => {
    const listeners: StatusListener[] = [];
    const player: any = {
      source,
      playing: false,
      paused: true,
      muted: false,
      loop: false,
      isLoaded: false,
      isBuffering: false,
      currentTime: 0,
      duration: 10,
      volume: 1,
      playbackRate: 1,
      shouldCorrectPitch: true,
      play: jest.fn(() => {
        player.playing = true;
        player.paused = false;
      }),
      pause: jest.fn(() => {
        player.playing = false;
        player.paused = true;
      }),
      replace: jest.fn((nextSource: unknown) => {
        player.source = nextSource;
      }),
      seekTo: jest.fn(async () => undefined),
      setPlaybackRate: jest.fn((rate: number) => {
        player.playbackRate = rate;
      }),
      addListener: jest.fn((_event: string, fn: StatusListener) => {
        listeners.push(fn);
        return {
          remove: () => {
            const idx = listeners.indexOf(fn);
            if (idx >= 0) listeners.splice(idx, 1);
          },
        };
      }),
      remove: jest.fn(),
      __emit: (status: Record<string, any>) => {
        listeners.slice().forEach((fn) => fn(status));
      },
    };
    createdPlayers.push(player);
    return player;
  }),
}));

const mockSpeechSpeak = jest.fn();
const mockSpeechStop = jest.fn(async () => undefined);
const mockSpeechGetVoices = jest.fn(async () => [
  { identifier: 'ko-kr-x-kod-network', name: 'ko-kr-x-kod-network', language: 'ko-KR', quality: 'Enhanced' },
  { identifier: 'ko-kr-x-kod-local', name: 'ko-kr-x-kod-local', language: 'ko-KR', quality: 'Default' },
]);

jest.mock('expo-speech', () => ({
  speak: (...args: any[]) => mockSpeechSpeak(...args),
  stop: () => mockSpeechStop(),
  getAvailableVoicesAsync: () => mockSpeechGetVoices(),
}));

import type { RightsManifestEntry } from '../src/domain/types';
import { bgmController } from '../src/services/bgmService';
import { __resetNativeAudioModeForTest } from '../src/services/nativeAudioMode';
import {
  __resetNativeTtsPlayerForTest,
  __resetTtsManifestForTest,
  __setBluetoothTailDrainMsForTest,
  computeNativeStudioRate,
  getToneProfile,
  pickCalmMaleVoice,
  resolveTtsBaseUrl,
  speakSegment,
  stopSpeaking,
} from '../src/services/ttsService';

const ALLOW_RIGHTS: RightsManifestEntry = {
  workId: 'bulgyodaejeon',
  editionId: 'ed-bd-ko',
  translator: '한용운',
  sourceUrl: 'https://example.com',
  sourceRevision: '1914',
  license: 'Public Domain',
  permissionEvidence: 'PD',
  allowRedistribution: true,
  allowCommercial: true,
  allowAdaptation: true,
  allowShare: true,
  allowTTS: true,
  allowAIProcessing: true,
  reviewedAt: '2026-01-01',
  reviewer: 'test',
  status: 'approved',
};

describe('Android native audio playback (BGM + Studio Narration + TTS fallback)', () => {
  beforeEach(() => {
    createdPlayers.length = 0;
    mockSetAudioModeAsync.mockClear();
    mockPreload.mockClear();
    mockSpeechSpeak.mockClear();
    mockSpeechStop.mockClear();
    __resetNativeAudioModeForTest();
    bgmController.__resetNativeForTest();
    __resetTtsManifestForTest();
    __resetNativeTtsPlayerForTest();
    __setBluetoothTailDrainMsForTest(0);
  });

  afterEach(async () => {
    await stopSpeaking();
    __resetNativeTtsPlayerForTest();
    bgmController.__resetNativeForTest();
  });

  test('BGM plays bundled tracks on Android, configures audio mode, advances tracks, and pauses on toggle/background', async () => {
    bgmController.setScreenActive(true);
    await new Promise((r) => setTimeout(r, 20));

    expect(mockSetAudioModeAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
      })
    );
    expect(createdPlayers).toHaveLength(1);
    const bgmPlayer = createdPlayers[0];
    expect(bgmPlayer.source).toBe(101);
    expect(bgmPlayer.play).toHaveBeenCalled();

    // Track ends -> replaces with track 2 and continues playing
    bgmPlayer.__emit({ didJustFinish: true, playing: false });
    expect(bgmPlayer.replace).toHaveBeenCalledWith(102);

    // Backgrounding app pauses BGM
    bgmController.setAppActive(false);
    expect(bgmPlayer.pause).toHaveBeenCalled();

    // Returning to foreground resumes BGM
    bgmPlayer.play.mockClear();
    bgmController.setAppActive(true);
    await new Promise((r) => setTimeout(r, 20));
    expect(bgmPlayer.play).toHaveBeenCalled();

    // Toggling off pauses BGM
    bgmPlayer.pause.mockClear();
    expect(bgmController.toggle()).toBe(false);
    expect(bgmPlayer.pause).toHaveBeenCalled();
  });

  test('resolveTtsBaseUrl uses live HTTPS origin on Android native', () => {
    expect(resolveTtsBaseUrl()).toBe('https://scroll-the-buddhist-texts.vercel.app/audio/tts');
  });

  test('speakSegment plays studio MP3 via expo-audio on Android and fires onDone on finish', async () => {
    __resetTtsManifestForTest(['bd-01.mp3'], 'ko');
    const onDone = jest.fn();

    const speakPromise = speakSegment({
      segmentId: 'bd-01',
      text: '자신 안에 있는 귀한 보물을 알지 못하면 밖에서만 찾게 된다.',
      lang: 'ko',
      appLanguage: 'ko',
      rate: 0.85,
      tone: 'deep-monk',
      preferStudioAudio: true,
      rights: ALLOW_RIGHTS,
      onDone,
    });

    await new Promise((r) => setTimeout(r, 20));
    expect(createdPlayers).toHaveLength(1);
    const ttsPlayer = createdPlayers[0];
    expect(ttsPlayer.source).toEqual({
      uri: 'https://scroll-the-buddhist-texts.vercel.app/audio/tts/bd-01.mp3',
    });
    expect(ttsPlayer.play).toHaveBeenCalled();

    ttsPlayer.__emit({ isLoaded: true, playing: true });
    const result = await speakPromise;
    expect(result.started).toBe(true);
    expect(mockSpeechSpeak).not.toHaveBeenCalled();

    ttsPlayer.__emit({ didJustFinish: true, playing: false });
    expect(onDone).toHaveBeenCalledTimes(1);
    // Must NOT pause or remove the persistent player on natural completion (prevents Bluetooth A2DP tail clip)
    expect(ttsPlayer.pause).not.toHaveBeenCalled();
    expect(ttsPlayer.remove).not.toHaveBeenCalled();
  });

  test('reuses a single persistent ExoPlayer across consecutive meditation verses and snaps default rate to 1.0', async () => {
    expect(computeNativeStudioRate(0.85, getToneProfile('deep-monk'))).toBe(1.0);
    expect(computeNativeStudioRate(1.1, getToneProfile('deep-monk'))).toBeGreaterThan(1.1);

    __resetTtsManifestForTest(['bd-01.mp3', 'bd-02.mp3'], 'ko');
    const p1 = speakSegment({
      segmentId: 'bd-01',
      text: '첫 번째 말씀',
      lang: 'ko',
      appLanguage: 'ko',
      rate: 0.85,
      tone: 'deep-monk',
      preferStudioAudio: true,
      rights: ALLOW_RIGHTS,
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(createdPlayers).toHaveLength(1);
    const sharedPlayer = createdPlayers[0];
    expect(sharedPlayer.playbackRate).toBe(1.0);
    sharedPlayer.__emit({ isLoaded: true, playing: true });
    expect((await p1).started).toBe(true);

    // Second verse reuses the exact same player via replace() instead of creating a new AudioTrack
    const p2 = speakSegment({
      segmentId: 'bd-02',
      text: '두 번째 말씀',
      lang: 'ko',
      appLanguage: 'ko',
      rate: 0.85,
      tone: 'deep-monk',
      preferStudioAudio: true,
      rights: ALLOW_RIGHTS,
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(createdPlayers).toHaveLength(1);
    expect(sharedPlayer.replace).toHaveBeenCalledWith({
      uri: 'https://scroll-the-buddhist-texts.vercel.app/audio/tts/bd-02.mp3',
    });
    sharedPlayer.__emit({ isLoaded: true, playing: true });
    expect((await p2).started).toBe(true);
  });

  test('speakSegment falls back cleanly to local Android expo-speech if studio stream errors', async () => {
    __resetTtsManifestForTest(['bd-01.mp3'], 'ko');

    const speakPromise = speakSegment({
      segmentId: 'bd-01',
      text: '마음을 맑게 하라.',
      lang: 'ko',
      appLanguage: 'ko',
      rate: 0.85,
      tone: 'deep-monk',
      preferStudioAudio: true,
      rights: ALLOW_RIGHTS,
    });

    await new Promise((r) => setTimeout(r, 20));
    const ttsPlayer = createdPlayers[0];
    ttsPlayer.__emit({ error: 'Network unavailable' });

    const result = await speakPromise;
    expect(result.started).toBe(true);
    expect(mockSpeechSpeak).toHaveBeenCalledWith(
      '마음을 맑게 하라.',
      expect.objectContaining({
        language: 'ko',
        voice: 'ko-kr-x-kod-local',
      })
    );
    const passedPitch = mockSpeechSpeak.mock.calls[0][1].pitch;
    expect(passedPitch).toBeGreaterThanOrEqual(0.72);
  });

  test('pickCalmMaleVoice skips network-only voices on Android when local voices exist', () => {
    const picked = pickCalmMaleVoice(
      [
        { identifier: 'ko-kr-x-kod-network', name: 'ko-kr-x-kod-network', language: 'ko-KR', quality: 'Enhanced' as any },
        { identifier: 'ko-kr-x-kod-local', name: 'ko-kr-x-kod-local', language: 'ko-KR', quality: 'Default' as any },
      ],
      'ko'
    );
    expect(picked).toBe('ko-kr-x-kod-local');
  });
});
