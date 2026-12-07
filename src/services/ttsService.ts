import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { canReadWithTTS } from '../domain/readingRules';
import type { AppLanguage, RightsManifestEntry, TtsTonePreset } from '../domain/types';
import { bgmController } from './bgmService';

export interface TtsSpeakResult {
  started: boolean;
  reason?: string;
}

export interface TtsToneProfile {
  preset: TtsTonePreset;
  studioRateMultiplier: number;
  fallbackRateMultiplier: number;
  fallbackPitch: number;
  bassGainDb: number;
  trebleGainDb: number;
}

export const TTS_TONE_PROFILES: Record<TtsTonePreset, TtsToneProfile> = {
  'deep-monk': {
    preset: 'deep-monk',
    studioRateMultiplier: 0.92,
    fallbackRateMultiplier: 0.82,
    fallbackPitch: 0.62,
    bassGainDb: 3.5,
    trebleGainDb: -2.5,
  },
  'warm-baritone': {
    preset: 'warm-baritone',
    studioRateMultiplier: 0.97,
    fallbackRateMultiplier: 0.88,
    fallbackPitch: 0.72,
    bassGainDb: 2.0,
    trebleGainDb: -1.5,
  },
  'calm-natural': {
    preset: 'calm-natural',
    studioRateMultiplier: 1.0,
    fallbackRateMultiplier: 0.94,
    fallbackPitch: 0.84,
    bassGainDb: 0.5,
    trebleGainDb: 0,
  },
};

export function getToneProfile(tone?: TtsTonePreset): TtsToneProfile {
  return TTS_TONE_PROFILES[tone ?? 'deep-monk'] ?? TTS_TONE_PROFILES['deep-monk'];
}

interface TtsManifestShape {
  version: number;
  voice?: string;
  tone?: string;
  files: string[];
}

const TTS_BASE_URL =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_TTS_BASE_URL
    ? process.env.EXPO_PUBLIC_TTS_BASE_URL.replace(/\/$/, '')
    : '') || '/audio/tts';

let manifestFilesCache: Set<string> | null = null;
let manifestLoadPromise: Promise<Set<string>> | null = null;

async function loadStudioManifest(): Promise<Set<string>> {
  if (manifestFilesCache) return manifestFilesCache;
  if (manifestLoadPromise) return manifestLoadPromise;

  manifestLoadPromise = (async () => {
    try {
      const res = await fetch(`${TTS_BASE_URL}/manifest.json`, { cache: 'no-cache' });
      if (!res.ok) {
        manifestFilesCache = new Set();
        return manifestFilesCache;
      }
      const ct = res.headers.get('content-type') ?? '';
      if (!ct.includes('json')) {
        manifestFilesCache = new Set();
        return manifestFilesCache;
      }
      const json = (await res.json()) as Partial<TtsManifestShape>;
      const list = Array.isArray(json.files) ? json.files : [];
      manifestFilesCache = new Set(list);
      return manifestFilesCache;
    } catch {
      manifestFilesCache = new Set();
      return manifestFilesCache;
    } finally {
      manifestLoadPromise = null;
    }
  })();

  return manifestLoadPromise;
}

export function __resetTtsManifestForTest(files?: string[]): void {
  manifestFilesCache = files ? new Set(files) : null;
  manifestLoadPromise = null;
}

let activeAudioEl: HTMLAudioElement | null = null;
let preloadedAudioEl: HTMLAudioElement | null = null;
let preloadedSegmentId: string | null = null;
let eqAudioCtx: AudioContext | null = null;

function stopStudioAudio(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
}

function attachWarmBaritoneEq(audio: HTMLAudioElement, profile: TtsToneProfile): void {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    (profile.bassGainDb === 0 && profile.trebleGainDb === 0)
  ) {
    return;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!eqAudioCtx) {
      eqAudioCtx = new AudioCtx();
    }
    if (eqAudioCtx.state === 'suspended') {
      void eqAudioCtx.resume();
    }
    const source = eqAudioCtx.createMediaElementSource(audio);
    const lowShelf = eqAudioCtx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 135;
    lowShelf.gain.value = profile.bassGainDb;

    const highShelf = eqAudioCtx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 4500;
    highShelf.gain.value = profile.trebleGainDb;

    source.connect(lowShelf);
    lowShelf.connect(highShelf);
    highShelf.connect(eqAudioCtx.destination);
  } catch {
    // Web Audio API optional enhancement; playback continues normally if unavailable
  }
}

export async function preloadStudioAudio(segmentId?: string): Promise<void> {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    typeof Audio === 'undefined' ||
    !segmentId ||
    preloadedSegmentId === segmentId
  ) {
    return;
  }
  const files = await loadStudioManifest();
  const fileName = `${segmentId}.mp3`;
  if (!files.has(fileName)) return;

  preloadedSegmentId = segmentId;
  const el = new Audio(`${TTS_BASE_URL}/${fileName}`);
  el.preload = 'auto';
  preloadedAudioEl = el;
}

async function tryPlayStudioAudio(params: {
  segmentId?: string;
  lang: 'ko' | 'pi' | 'zh' | 'en';
  preferStudioAudio?: boolean;
  rate: number;
  tone?: TtsTonePreset;
  bgmDucking?: boolean;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (err: Error) => void;
}): Promise<boolean> {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    typeof Audio === 'undefined' ||
    !params.segmentId ||
    !params.preferStudioAudio ||
    params.lang !== 'ko'
  ) {
    return false;
  }

  const files = await loadStudioManifest();
  const fileName = `${params.segmentId}.mp3`;
  if (!files.has(fileName)) {
    return false;
  }

  const audioUrl = `${TTS_BASE_URL}/${fileName}`;
  const profile = getToneProfile(params.tone);

  try {
    stopStudioAudio();
    const audio =
      preloadedSegmentId === params.segmentId && preloadedAudioEl
        ? preloadedAudioEl
        : new Audio(audioUrl);
    if (preloadedSegmentId === params.segmentId) {
      preloadedAudioEl = null;
      preloadedSegmentId = null;
    }

    audio.crossOrigin = 'anonymous';
    audio.playbackRate = Math.min(1.3, Math.max(0.7, params.rate * profile.studioRateMultiplier));
    attachWarmBaritoneEq(audio, profile);

    if (params.bgmDucking !== false) {
      bgmController.setDucked(true);
    }

    audio.onended = () => {
      activeAudioEl = null;
      bgmController.setDucked(false);
      params.onDone?.();
    };
    audio.onerror = () => {
      activeAudioEl = null;
      bgmController.setDucked(false);
      params.onError?.(new Error('Studio audio playback error'));
    };
    activeAudioEl = audio;
    await audio.play();
    return true;
  } catch {
    stopStudioAudio();
    bgmController.setDucked(false);
    return false;
  }
}

export function pickCalmMaleVoice(voices: Speech.Voice[], langPrefix: string): string | undefined {
  const matching = voices.filter((v) =>
    v.language.toLowerCase().startsWith(langPrefix.toLowerCase())
  );
  if (matching.length === 0) return undefined;

  const maleHints = [
    'injoon',
    'hyunsu',
    'hyunsoo',
    'minsu',
    'minsung',
    'bongjin',
    'gookmin',
    'ko-kr-x-kod',
    'ko-kr-x-koc',
    'eddy',
    'reed',
    'grandpa',
    'rocko',
    'male',
    'man',
    'baritone',
    'daniel',
    'alex',
    'matthew',
    'andrew',
    'brian',
    'guy',
    'christopher',
    'steffan',
    'aaron',
    'fred',
    'arthur',
  ];

  // Prefer natural neural / standard male voices first, then novelty/fallback male voices
  for (const hint of maleHints) {
    const found = matching.find((v) => {
      const hay = `${v.name} ${v.identifier}`.toLowerCase();
      return hay.includes(hint);
    });
    if (found) return found.identifier;
  }
  return undefined;
}

export async function speakSegment(params: {
  segmentId?: string;
  text: string;
  lang: 'ko' | 'pi' | 'zh' | 'en';
  appLanguage?: AppLanguage;
  rate: number;
  tone?: TtsTonePreset;
  bgmDucking?: boolean;
  voiceId?: string;
  preferStudioAudio?: boolean;
  rights: RightsManifestEntry | undefined;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (err: Error) => void;
}): Promise<TtsSpeakResult> {
  const isEn = (params.appLanguage ?? 'ko') === 'en';
  if (!canReadWithTTS(params.rights)) {
    return {
      started: false,
      reason: isEn
        ? 'Text-to-speech (TTS) is not permitted under this edition’s license.'
        : '이 판본은 권리 조건에 따라 음성 낭독(TTS)이 지원되지 않습니다.',
    };
  }

  const languageMap: Record<string, string> = {
    ko: 'ko-KR',
    en: 'en-US',
    zh: 'zh-CN',
    pi: 'en-US',
  };

  try {
    await stopSpeaking();

    // 1. Prefer pre-generated studio low-baritone MP3 when listed in manifest.json
    if (await tryPlayStudioAudio(params)) {
      return { started: true };
    }

    // 2. Fallback to device/browser TTS tuned to low-baritone male delivery
    const voices = await Speech.getAvailableVoicesAsync();
    const targetLang = languageMap[params.lang] ?? (isEn ? 'en-US' : 'ko-KR');
    const langPrefix = targetLang.slice(0, 2);
    const hasVoice =
      voices.length === 0 ||
      voices.some((v) => v.language.toLowerCase().startsWith(langPrefix.toLowerCase()));

    if (!hasVoice) {
      return {
        started: false,
        reason: isEn
          ? `No ${targetLang} speech voice is installed on this device.`
          : `기기에 ${targetLang} 음성 데이터가 설치되어 있지 않습니다.`,
      };
    }

    const profile = getToneProfile(params.tone);
    const chosenVoice = params.voiceId || pickCalmMaleVoice(voices, langPrefix);
    const calmRate = Math.min(1.35, Math.max(0.55, params.rate * profile.fallbackRateMultiplier));

    if (params.bgmDucking !== false) {
      bgmController.setDucked(true);
    }

    Speech.speak(params.text, {
      language: targetLang,
      rate: calmRate,
      pitch: profile.fallbackPitch,
      voice: chosenVoice,
      onDone: () => {
        bgmController.setDucked(false);
        params.onDone?.();
      },
      onStopped: () => {
        bgmController.setDucked(false);
        params.onStopped?.();
      },
      onError: (err) => {
        bgmController.setDucked(false);
        params.onError?.(err);
      },
    });
    return { started: true };
  } catch (err) {
    bgmController.setDucked(false);
    return {
      started: false,
      reason:
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not start audio playback.'
            : '음성 재생을 시작할 수 없습니다.',
    };
  }
}

export async function stopSpeaking(): Promise<void> {
  stopStudioAudio();
  bgmController.setDucked(false);
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors on unsupported platforms
  }
}
