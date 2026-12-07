import type { Voice } from 'expo-speech';
import { bgmController } from '../src/services/bgmService';
import {
  __resetTtsManifestForTest,
  getToneProfile,
  pickCalmMaleVoice,
} from '../src/services/ttsService';

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
  getAvailableVoicesAsync: jest.fn(async () => []),
}));

describe('TTS Deep Baritone Voice Engine & BGM Ducking', () => {
  afterEach(() => {
    __resetTtsManifestForTest();
    bgmController.setDucked(false);
  });

  test('tone profiles scale from deepest pitch (deep-monk) to natural base', () => {
    const deep = getToneProfile('deep-monk');
    const warm = getToneProfile('warm-baritone');
    const calm = getToneProfile('calm-natural');

    expect(deep.fallbackPitch).toBeLessThan(warm.fallbackPitch);
    expect(warm.fallbackPitch).toBeLessThan(calm.fallbackPitch);
    expect(deep.bassGainDb).toBeGreaterThan(warm.bassGainDb);
    expect(deep.studioRateMultiplier).toBeLessThan(calm.studioRateMultiplier);
  });

  test('pickCalmMaleVoice prefers Korean male voices over female defaults', () => {
    const mockVoices: Voice[] = [
      { identifier: 'com.apple.voice.compact.ko-KR.Yuna', name: 'Yuna', language: 'ko-KR', quality: 'Default' as Voice['quality'] },
      { identifier: 'ko-kr-x-kod-local', name: 'Korean Male Local', language: 'ko-KR', quality: 'Default' as Voice['quality'] },
      { identifier: 'Microsoft InJoon Online', name: 'Microsoft InJoon', language: 'ko-KR', quality: 'Enhanced' as Voice['quality'] },
    ];
    expect(pickCalmMaleVoice(mockVoices, 'ko')).toBe('Microsoft InJoon Online');
  });

  test('pickCalmMaleVoice recognizes macOS/iOS Korean male identifiers (Minsu / Eddy / Grandpa)', () => {
    const mockVoices: Voice[] = [
      { identifier: 'com.apple.ttsbundle.Yuna-compact', name: 'Yuna', language: 'ko-KR', quality: 'Default' as Voice['quality'] },
      { identifier: 'com.apple.eloquence.ko-KR.Eddy', name: 'Eddy (한국어(한국))', language: 'ko-KR', quality: 'Default' as Voice['quality'] },
    ];
    expect(pickCalmMaleVoice(mockVoices, 'ko')).toBe('com.apple.eloquence.ko-KR.Eddy');
  });

  test('bgmController tracks ducked state cleanly', () => {
    expect(bgmController.isDucked()).toBe(false);
    bgmController.setDucked(true);
    expect(bgmController.isDucked()).toBe(true);
    bgmController.setDucked(false);
    expect(bgmController.isDucked()).toBe(false);
  });
});
