import type { Voice } from 'expo-speech';
import { bgmController } from '../src/services/bgmService';
import {
  buildFfmpegMasteringFilters,
  buildGcpTtsRequestBody,
  CHARON_MASTERING_PRESETS,
  CHIRP3_EN_AUDITION_VOICES,
  GCP_TTS_DEFAULT_VOICE,
  GCP_TTS_NEURAL2_VOICE,
  isChirp3HdVoice,
} from '../src/services/gcpTtsConfig';
import {
  __resetTtsManifestForTest,
  getToneProfile,
  pickCalmMaleVoice,
  splitDharmaClauses,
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

  test('splitDharmaClauses inserts deliberate meditative pauses for solemn Dharma delivery', () => {
    const deep = getToneProfile('deep-monk');
    const clauses = splitDharmaClauses('마음이 고요하면, 온 세상이 맑아진다. 그러니 지금 이 순간을 살펴라.', deep);
    expect(clauses).toHaveLength(3);
    expect(clauses[0]).toEqual({ text: '마음이 고요하면,', pauseAfterMs: deep.commaPauseMs });
    expect(clauses[1]).toEqual({ text: '온 세상이 맑아진다.', pauseAfterMs: deep.sentencePauseMs });
    expect(clauses[2]).toEqual({ text: '그러니 지금 이 순간을 살펴라.', pauseAfterMs: 0 });
  });

  test('bgmController tracks ducked state cleanly', () => {
    expect(bgmController.isDucked()).toBe(false);
    bgmController.setDucked(true);
    expect(bgmController.isDucked()).toBe(true);
    bgmController.setDucked(false);
    expect(bgmController.isDucked()).toBe(false);
  });

  test('Google Cloud TTS payload omits unsupported pitch for Chirp3-HD and includes native pitch for Neural2-C', () => {
    expect(isChirp3HdVoice(GCP_TTS_DEFAULT_VOICE)).toBe(true);
    expect(isChirp3HdVoice(GCP_TTS_NEURAL2_VOICE)).toBe(false);

    const chirpPayload = buildGcpTtsRequestBody({
      text: '  깨끗한 마음은 물에 비친 달과 같다.  ',
      voiceName: GCP_TTS_DEFAULT_VOICE,
      speakingRate: 0.86,
      pitch: -4.5,
    });
    expect(chirpPayload.input.text).toBe('깨끗한 마음은 물에 비친 달과 같다.');
    expect(chirpPayload.voice.languageCode).toBe('ko-KR');
    expect(chirpPayload.audioConfig.pitch).toBeUndefined();
    expect(chirpPayload.audioConfig.effectsProfileId).toBeUndefined();
    expect(chirpPayload.audioConfig.speakingRate).toBe(0.86);

    const neural2Payload = buildGcpTtsRequestBody({
      text: '깨끗한 마음은 물에 비친 달과 같다.',
      voiceName: GCP_TTS_NEURAL2_VOICE,
      speakingRate: 0.85,
      pitch: -4.5,
    });
    expect(neural2Payload.audioConfig.pitch).toBe(-4.5);
    expect(neural2Payload.audioConfig.speakingRate).toBe(0.85);
    expect(neural2Payload.audioConfig.effectsProfileId).toEqual(['headphone-class-device']);
  });

  test('ffmpeg mastering filter chain adds pitch-shift for Chirp3-HD and keeps warm EQ + loudnorm', () => {
    const shifted = buildFfmpegMasteringFilters({ pitchSemitones: -1.6 });
    expect(shifted.some((f) => f.startsWith('asetrate='))).toBe(true);
    expect(shifted.some((f) => f.startsWith('atempo='))).toBe(true);
    expect(shifted).toContain('equalizer=f=130:t=q:w=1.0:g=3.5');
    expect(shifted).toContain('loudnorm=I=-16:TP=-1.5:LRA=11');

    const eqOnly = buildFfmpegMasteringFilters({ pitchSemitones: 0 });
    expect(eqOnly.some((f) => f.startsWith('asetrate='))).toBe(false);
    expect(eqOnly).toContain('equalizer=f=130:t=q:w=1.0:g=3.5');

    const velvet = buildFfmpegMasteringFilters({ pitchSemitones: -2.8, softness: 'velvet' });
    expect(velvet.some((f) => f.startsWith('highshelf='))).toBe(true);
    expect(velvet.some((f) => f.startsWith('acompressor='))).toBe(true);
    expect(velvet).toContain('lowpass=f=6800');

    const clear = buildFfmpegMasteringFilters({ pitchSemitones: -0.4, softness: 'clear' });
    expect(clear.some((f) => f.includes('f=850'))).toBe(true);
    expect(clear.some((f) => f.includes('f=3000'))).toBe(true);
    expect(clear.some((f) => f.startsWith('lowpass='))).toBe(false);
  });

  test('English Chirp3-HD audition roster and en-algieba-smooth preset produce valid en-US payload', () => {
    expect(CHIRP3_EN_AUDITION_VOICES.length).toBeGreaterThanOrEqual(6);
    const preset = CHARON_MASTERING_PRESETS['en-algieba-smooth'];
    expect(preset.voice).toBe('en-US-Chirp3-HD-Algieba');
    expect(preset.softness).toBe('clear');

    const payload = buildGcpTtsRequestBody({
      text: 'To step free of suffering, first examine the causes that lead into it.',
      voiceName: preset.voice!,
      speakingRate: preset.speakingRate,
    });
    expect(payload.voice.languageCode).toBe('en-US');
    expect(payload.voice.name).toBe('en-US-Chirp3-HD-Algieba');
    expect(payload.audioConfig.pitch).toBeUndefined();
    expect(payload.audioConfig.speakingRate).toBe(0.78);
  });
});
