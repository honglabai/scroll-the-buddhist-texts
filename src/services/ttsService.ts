import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { canReadWithTTS } from '../domain/readingRules';
import type { AppLanguage, RightsManifestEntry, TtsTonePreset } from '../domain/types';
import { bgmController } from './bgmService';
import {
  ensureNativeAudioMode,
  getExpoAudioModule,
  type NativeAudioPlayerLike,
} from './nativeAudioMode';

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
  commaPauseMs: number;
  sentencePauseMs: number;
}

export const TTS_TONE_PROFILES: Record<TtsTonePreset, TtsToneProfile> = {
  'deep-monk': {
    preset: 'deep-monk',
    studioRateMultiplier: 0.98,
    fallbackRateMultiplier: 0.72,
    fallbackPitch: 0.52,
    bassGainDb: 0.8,
    trebleGainDb: 0,
    commaPauseMs: 380,
    sentencePauseMs: 680,
  },
  'warm-baritone': {
    preset: 'warm-baritone',
    studioRateMultiplier: 1.02,
    fallbackRateMultiplier: 0.8,
    fallbackPitch: 0.64,
    bassGainDb: 0.4,
    trebleGainDb: 0,
    commaPauseMs: 280,
    sentencePauseMs: 520,
  },
  'calm-natural': {
    preset: 'calm-natural',
    studioRateMultiplier: 1.06,
    fallbackRateMultiplier: 0.88,
    fallbackPitch: 0.76,
    bassGainDb: 0,
    trebleGainDb: 0,
    commaPauseMs: 200,
    sentencePauseMs: 380,
  },
};

export interface DharmaClause {
  text: string;
  pauseAfterMs: number;
}

/**
 * Splits a passage into natural meditative breathing clauses so TTS reads slowly
 * and meaningfully like a solemn Dharma talk rather than a flat rushed stream.
 */
export function splitDharmaClauses(rawText: string, profile: TtsToneProfile): DharmaClause[] {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const parts = cleaned
    .split(/(?<=[.?!。？！,，;；:—])\s+|\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return [{ text: cleaned, pauseAfterMs: 0 }];

  return parts.map((part, idx) => {
    const isLast = idx === parts.length - 1;
    if (isLast) return { text: part, pauseAfterMs: 0 };
    const isSentenceEnd = /[.?!。？！]$/.test(part);
    return {
      text: part,
      pauseAfterMs: isSentenceEnd ? profile.sentencePauseMs : profile.commaPauseMs,
    };
  });
}

export function getToneProfile(tone?: TtsTonePreset): TtsToneProfile {
  return TTS_TONE_PROFILES[tone ?? 'deep-monk'] ?? TTS_TONE_PROFILES['deep-monk'];
}

interface TtsManifestShape {
  version: number;
  voice?: string;
  tone?: string;
  files: string[];
}

const DEFAULT_NATIVE_TTS_BASE_URL = 'https://scroll-the-buddhist-texts.vercel.app/audio/tts';

// Bluetooth A2DP hardware buffers typically hold 250-450ms of audio in flight when ExoPlayer
// signals STATE_ENDED. Waiting briefly without tearing down the AudioTrack lets the final
// syllable drain cleanly over Bluetooth without muting or stuttering.
let bluetoothTailDrainMs = 450;

export function __setBluetoothTailDrainMsForTest(ms: number): void {
  bluetoothTailDrainMs = Math.max(0, ms);
}

export function resolveTtsBaseUrl(): string {
  const envUrl =
    typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_TTS_BASE_URL
      ? process.env.EXPO_PUBLIC_TTS_BASE_URL.replace(/\/$/, '')
      : '';
  if (envUrl) return envUrl;
  return Platform.OS === 'web' ? '/audio/tts' : DEFAULT_NATIVE_TTS_BASE_URL;
}

const manifestFilesCacheByLang = new Map<'ko' | 'en', Set<string>>();
const manifestLoadPromiseByLang = new Map<'ko' | 'en', Promise<Set<string>>>();
const inflightNativeCacheDownloads = new Map<string, Promise<string | null>>();

function getStudioLangBaseUrl(lang: 'ko' | 'en'): string {
  const baseUrl = resolveTtsBaseUrl();
  return lang === 'en' ? `${baseUrl}/en` : baseUrl;
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, { cache: 'no-cache' });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { cache: 'no-cache', signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function loadStudioManifest(lang: 'ko' | 'en' = 'ko'): Promise<Set<string>> {
  const cached = manifestFilesCacheByLang.get(lang);
  if (cached && cached.size > 0) return cached;
  const inflight = manifestLoadPromiseByLang.get(lang);
  if (inflight) return inflight;

  const baseUrl = getStudioLangBaseUrl(lang);
  const promise = (async () => {
    try {
      const res = await fetchWithTimeout(`${baseUrl}/manifest.json`, 5000);
      if (!res.ok) {
        return new Set<string>();
      }
      const ct = res.headers.get('content-type') ?? '';
      if (!ct.includes('json')) {
        return new Set<string>();
      }
      const json = (await res.json()) as Partial<TtsManifestShape>;
      const list = Array.isArray(json.files) ? json.files : [];
      const set = new Set(list);
      // Only cache non-empty manifests so transient offline states recover automatically when back online
      if (set.size > 0) {
        manifestFilesCacheByLang.set(lang, set);
      }
      return set;
    } catch {
      return new Set<string>();
    } finally {
      manifestLoadPromiseByLang.delete(lang);
    }
  })();

  manifestLoadPromiseByLang.set(lang, promise);
  return promise;
}

/**
 * Checks synchronously whether a studio MP3 is already cached on local native storage.
 * Allows offline playback after app restart without requiring a remote manifest fetch.
 */
function findExistingLocalCachedStudioUri(lang: 'ko' | 'en', fileName: string): string | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fsMod = require('expo-file-system') as {
      Directory?: new (...uris: unknown[]) => { exists: boolean };
      File?: new (...uris: unknown[]) => { exists: boolean; size: number; uri: string };
      Paths?: { cache: unknown };
    };
    if (!fsMod?.Directory || !fsMod?.File || !fsMod?.Paths?.cache) {
      return null;
    }
    const dir = new fsMod.Directory(fsMod.Paths.cache, 'tts-audio', lang);
    if (!dir.exists) return null;
    const targetFile = new fsMod.File(dir, fileName);
    if (targetFile.exists && targetFile.size > 1024) {
      return targetFile.uri;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Downloads a small (~45KB) studio MP3 to the device cache before ExoPlayer plays it.
 * Playing from local file:// eliminates HTTP EOF buffering stalls that cause last-word
 * stutter/muting over Bluetooth A2DP during meditation.
 */
async function resolveLocalCachedStudioUri(
  lang: 'ko' | 'en',
  fileName: string,
  remoteUrl: string
): Promise<string> {
  if (Platform.OS === 'web') return remoteUrl;

  const existingLocal = findExistingLocalCachedStudioUri(lang, fileName);
  if (existingLocal) return existingLocal;

  const cacheKey = `${lang}:${fileName}`;
  const existingDownload = inflightNativeCacheDownloads.get(cacheKey);
  if (existingDownload) {
    const uri = await existingDownload;
    return uri ?? remoteUrl;
  }

  const task = (async (): Promise<string | null> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fsMod = require('expo-file-system') as {
        Directory?: new (...uris: unknown[]) => {
          exists: boolean;
          create: (opts?: { intermediates?: boolean; idempotent?: boolean }) => void;
        };
        File?: {
          new (...uris: unknown[]): { exists: boolean; size: number; uri: string };
          downloadFileAsync: (
            url: string,
            destination: unknown,
            options?: { idempotent?: boolean }
          ) => Promise<{ uri: string; size?: number }>;
        };
        Paths?: { cache: unknown };
      };
      if (!fsMod?.Directory || !fsMod?.File || !fsMod?.Paths?.cache) {
        return null;
      }

      const dir = new fsMod.Directory(fsMod.Paths.cache, 'tts-audio', lang);
      if (!dir.exists) {
        dir.create({ intermediates: true, idempotent: true });
      }
      const targetFile = new fsMod.File(dir, fileName);
      if (targetFile.exists && targetFile.size > 1024) {
        return targetFile.uri;
      }

      const downloadPromise = fsMod.File.downloadFileAsync(remoteUrl, targetFile, {
        idempotent: true,
      });
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000));
      const downloaded = await Promise.race([downloadPromise, timeoutPromise]);
      if (downloaded && downloaded.uri) {
        return downloaded.uri;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflightNativeCacheDownloads.delete(cacheKey);
    }
  })();

  inflightNativeCacheDownloads.set(cacheKey, task);
  const localUri = await task;
  return localUri ?? remoteUrl;
}

export function __resetTtsManifestForTest(files?: string[], lang: 'ko' | 'en' = 'ko'): void {
  if (files) {
    manifestFilesCacheByLang.set(lang, new Set(files));
  } else {
    manifestFilesCacheByLang.clear();
  }
  manifestLoadPromiseByLang.clear();
  inflightNativeCacheDownloads.clear();
}

export function __resetNativeTtsPlayerForTest(): void {
  clearNativeTimers();
  detachNativeListener();
  if (persistentNativePlayer) {
    try {
      persistentNativePlayer.pause();
    } catch {
      // ignore
    }
    try {
      persistentNativePlayer.remove();
    } catch {
      // ignore
    }
    persistentNativePlayer = null;
  }
}

// Web studio audio state
let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioFadeTimer: ReturnType<typeof setInterval> | null = null;
let preloadedAudioEl: HTMLAudioElement | null = null;
let preloadedSegmentId: string | null = null;
let eqAudioCtx: AudioContext | null = null;

// Native (Android / iOS) persistent expo-audio studio player state
// Reusing a single ExoPlayer instance keeps the Bluetooth A2DP sink warm and avoids
// AudioTrack teardown clips at the end of each verse.
let persistentNativePlayer: NativeAudioPlayerLike | null = null;
let activeNativeSub: { remove(): void } | null = null;
let activeNativeLoadTimer: ReturnType<typeof setTimeout> | null = null;
let activeNativeDrainTimer: ReturnType<typeof setTimeout> | null = null;

// Shared session state
let activeSpeechSessionId = 0;
let activeClauseTimer: ReturnType<typeof setTimeout> | null = null;

function clearClauseTimer(): void {
  if (activeClauseTimer) {
    clearTimeout(activeClauseTimer);
    activeClauseTimer = null;
  }
}

function clearStudioFadeTimer(): void {
  if (activeAudioFadeTimer) {
    clearInterval(activeAudioFadeTimer);
    activeAudioFadeTimer = null;
  }
}

function clearNativeTimers(): void {
  if (activeNativeLoadTimer) {
    clearTimeout(activeNativeLoadTimer);
    activeNativeLoadTimer = null;
  }
  if (activeNativeDrainTimer) {
    clearTimeout(activeNativeDrainTimer);
    activeNativeDrainTimer = null;
  }
}

function detachNativeListener(): void {
  if (activeNativeSub) {
    try {
      activeNativeSub.remove();
    } catch {
      // Ignore cleanup errors
    }
    activeNativeSub = null;
  }
}

function rampStudioVolume(audio: HTMLAudioElement, target: number, durationMs: number): void {
  clearStudioFadeTimer();
  const start = Math.max(0, Math.min(1, Number.isFinite(audio.volume) ? audio.volume : 0));
  const steps = Math.max(1, Math.round(durationMs / 15));
  let step = 0;
  activeAudioFadeTimer = setInterval(() => {
    if (audio !== activeAudioEl) {
      clearStudioFadeTimer();
      return;
    }
    step += 1;
    const ratio = Math.min(1, step / steps);
    audio.volume = Math.max(0, Math.min(1, start + (target - start) * ratio));
    if (ratio >= 1) {
      clearStudioFadeTimer();
    }
  }, 15);
}

function pauseNativeStudioAudio(): void {
  clearNativeTimers();
  detachNativeListener();
  if (persistentNativePlayer) {
    try {
      persistentNativePlayer.pause();
    } catch {
      // Ignore pause errors
    }
  }
}

function stopStudioAudio(): void {
  clearStudioFadeTimer();
  pauseNativeStudioAudio();
  if (activeAudioEl) {
    const el = activeAudioEl;
    activeAudioEl = null;
    el.onended = null;
    el.onerror = null;
    try {
      el.volume = 0;
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch {
      // Ignore cleanup errors on already-disposed elements
    }
  }
}

function attachWarmBaritoneEq(audio: HTMLAudioElement, profile: TtsToneProfile): void {
  // Pre-mastered studio MP3s (e.g. Chirp3-HD Iapetus monk-3) already carry clear studio EQ.
  // Only attach Web Audio filters when significant gain adjustment is configured, avoiding
  // unnecessary re-processing and mobile Safari MediaElementSource quirks.
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    (Math.abs(profile.bassGainDb) < 1.2 && Math.abs(profile.trebleGainDb) < 0.5)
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
    lowShelf.frequency.value = 120;
    lowShelf.gain.value = profile.bassGainDb;

    const highShelf = eqAudioCtx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 4000;
    highShelf.gain.value = profile.trebleGainDb;

    source.connect(lowShelf);
    lowShelf.connect(highShelf);
    highShelf.connect(eqAudioCtx.destination);
  } catch {
    // Web Audio API optional enhancement; playback continues normally if unavailable
  }
}

export async function preloadStudioAudio(
  segmentId?: string,
  lang: 'ko' | 'en' = 'ko'
): Promise<void> {
  const preloadKey = segmentId ? `${lang}:${segmentId}` : null;
  if (!segmentId || preloadedSegmentId === preloadKey) {
    return;
  }

  const files = await loadStudioManifest(lang);
  const fileName = `${segmentId}.mp3`;
  if (!files.has(fileName)) return;

  const audioUrl = `${getStudioLangBaseUrl(lang)}/${fileName}`;

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    preloadedSegmentId = preloadKey;
    const el = new Audio(audioUrl);
    el.preload = 'auto';
    preloadedAudioEl = el;
    return;
  }

  preloadedSegmentId = preloadKey;
  // Pre-download the next meditation passage onto local cache so playback starts instantaneously
  // with zero network buffering or Bluetooth tail stutter.
  await resolveLocalCachedStudioUri(lang, fileName, audioUrl);
}

/**
 * Computes effective playback rate for pre-mastered studio MP3s.
 * Within +/-4% of 1.0x (including default 0.85 rate), snaps to exact 1.0 so Android ExoPlayer
 * bypasses SonicAudioProcessor pitch-stretching and avoids tail-frame artifacts on Bluetooth.
 */
export function computeNativeStudioRate(userRate: number, profile: TtsToneProfile): number {
  const raw = Math.min(
    1.3,
    Math.max(0.8, Number(((userRate / 0.85) * profile.studioRateMultiplier).toFixed(3)))
  );
  return Math.abs(raw - 1.0) <= 0.04 ? 1.0 : raw;
}

async function tryPlayNativeStudioAudio(params: {
  sessionId: number;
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
  const { sessionId } = params;
  if (
    Platform.OS === 'web' ||
    !params.segmentId ||
    !params.preferStudioAudio ||
    (params.lang !== 'ko' && params.lang !== 'en')
  ) {
    return false;
  }

  const mod = getExpoAudioModule();
  if (!mod) return false;

  const studioLang: 'ko' | 'en' = params.lang;
  const fileName = `${params.segmentId}.mp3`;
  const remoteUrl = `${getStudioLangBaseUrl(studioLang)}/${fileName}`;

  // Check local device cache FIRST so cached studio narrations work 100% offline after app restart
  const cachedLocalUri = findExistingLocalCachedStudioUri(studioLang, fileName);
  if (!cachedLocalUri) {
    const files = await loadStudioManifest(studioLang);
    if (sessionId !== activeSpeechSessionId) {
      return false;
    }
    if (!files.has(fileName)) {
      return false;
    }
  }

  const profile = getToneProfile(params.tone);

  const [audioModeOk, playbackUri] = await Promise.all([
    ensureNativeAudioMode(),
    cachedLocalUri
      ? Promise.resolve(cachedLocalUri)
      : resolveLocalCachedStudioUri(studioLang, fileName, remoteUrl),
  ]);
  if (!audioModeOk || sessionId !== activeSpeechSessionId) {
    return false;
  }

  try {
    clearNativeTimers();
    detachNativeListener();

    let player = persistentNativePlayer;
    if (!player) {
      player = mod.createAudioPlayer(
        { uri: playbackUri },
        { updateInterval: 150, keepAudioSessionActive: true }
      );
      persistentNativePlayer = player;
    } else {
      try {
        player.pause();
      } catch {
        // Ignore if already ended/idle
      }
      player.replace({ uri: playbackUri });
    }

    player.loop = false;
    player.volume = 1.0;

    const effectiveRate = computeNativeStudioRate(params.rate, profile);
    try {
      player.shouldCorrectPitch = true;
      player.setPlaybackRate(effectiveRate, 'high');
    } catch {
      try {
        player.playbackRate = effectiveRate;
      } catch {
        // Use default 1.0x rate if device player rejects rate changes
      }
    }

    if (params.bgmDucking === true) {
      bgmController.setDucked(true);
    }

    let settledStart = false;
    let finished = false;

    const startedPromise = new Promise<boolean>((resolveStart) => {
      const resolveOnce = (ok: boolean) => {
        if (settledStart) return;
        settledStart = true;
        if (activeNativeLoadTimer) {
          clearTimeout(activeNativeLoadTimer);
          activeNativeLoadTimer = null;
        }
        resolveStart(ok);
      };

      activeNativeSub = player!.addListener('playbackStatusUpdate', (status) => {
        if (sessionId !== activeSpeechSessionId || player !== persistentNativePlayer) return;

        if (status.error) {
          pauseNativeStudioAudio();
          bgmController.setDucked(false);
          if (!settledStart) {
            resolveOnce(false);
          } else if (!finished) {
            finished = true;
            params.onError?.(new Error(String(status.error)));
          }
          return;
        }

        if (!settledStart && (status.isLoaded || (status.currentTime ?? 0) > 0)) {
          resolveOnce(true);
        }

        if (status.didJustFinish && !finished) {
          finished = true;
          resolveOnce(true);
          // Do NOT call player.pause() or player.remove() here: let the Bluetooth A2DP
          // hardware buffer drain the final word cleanly without muting or clipping.
          detachNativeListener();
          const completeUtterance = () => {
            activeNativeDrainTimer = null;
            if (sessionId !== activeSpeechSessionId) return;
            if (params.bgmDucking === true) {
              bgmController.setDucked(false);
            }
            params.onDone?.();
          };
          if (bluetoothTailDrainMs > 0) {
            activeNativeDrainTimer = setTimeout(completeUtterance, bluetoothTailDrainMs);
          } else {
            completeUtterance();
          }
        }
      });

      // Wait briefly for load; if offline/unreachable, fall back cleanly to local expo-speech
      activeNativeLoadTimer = setTimeout(() => {
        if (!settledStart) {
          pauseNativeStudioAudio();
          bgmController.setDucked(false);
          resolveOnce(false);
        }
      }, 5000);

      player!.play();

      if (player!.isLoaded) {
        resolveOnce(true);
      }
    });

    return await startedPromise;
  } catch {
    pauseNativeStudioAudio();
    bgmController.setDucked(false);
    return false;
  }
}

async function tryPlayStudioAudio(params: {
  sessionId: number;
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
  if (Platform.OS !== 'web') {
    return tryPlayNativeStudioAudio(params);
  }

  const { sessionId } = params;
  if (
    typeof window === 'undefined' ||
    typeof Audio === 'undefined' ||
    !params.segmentId ||
    !params.preferStudioAudio ||
    (params.lang !== 'ko' && params.lang !== 'en')
  ) {
    return false;
  }

  const studioLang: 'ko' | 'en' = params.lang;
  const files = await loadStudioManifest(studioLang);
  if (sessionId !== activeSpeechSessionId) {
    return false;
  }
  const fileName = `${params.segmentId}.mp3`;
  if (!files.has(fileName)) {
    return false;
  }

  const audioUrl = `${getStudioLangBaseUrl(studioLang)}/${fileName}`;
  const profile = getToneProfile(params.tone);
  const preloadKey = `${studioLang}:${params.segmentId}`;

  try {
    stopStudioAudio();
    const audio =
      preloadedSegmentId === preloadKey && preloadedAudioEl
        ? preloadedAudioEl
        : new Audio(audioUrl);
    if (preloadedSegmentId === preloadKey) {
      preloadedAudioEl = null;
      preloadedSegmentId = null;
    }

    audio.crossOrigin = 'anonymous';
    // Pre-mastered studio MP3s are already recorded at the chosen calm monk cadence (e.g. 0.67x).
    // Normalize user rate relative to the 0.85 default so default playback stays at true mastered ~1.0x.
    const normalizedRate = (params.rate / 0.85) * profile.studioRateMultiplier;
    audio.playbackRate = Math.min(1.3, Math.max(0.8, Number(normalizedRate.toFixed(3))));
    attachWarmBaritoneEq(audio, profile);

    if (params.bgmDucking === true) {
      bgmController.setDucked(true);
    }

    audio.onended = () => {
      if (sessionId !== activeSpeechSessionId) return;
      clearStudioFadeTimer();
      activeAudioEl = null;
      if (params.bgmDucking === true) {
        bgmController.setDucked(false);
      }
      params.onDone?.();
    };
    audio.onerror = () => {
      if (sessionId !== activeSpeechSessionId) return;
      clearStudioFadeTimer();
      activeAudioEl = null;
      if (params.bgmDucking === true) {
        bgmController.setDucked(false);
      }
      params.onError?.(new Error('Studio audio playback error'));
    };
    // Soft onset ramp prevents digital click/pop when narration starts over steady low BGM
    audio.volume = 0.03;
    activeAudioEl = audio;
    await audio.play();
    if (sessionId !== activeSpeechSessionId) {
      if (activeAudioEl === audio) {
        stopStudioAudio();
      } else {
        try {
          audio.pause();
        } catch {
          // Ignore pause errors on superseded element
        }
      }
      bgmController.setDucked(false);
      return false;
    }
    rampStudioVolume(audio, 0.94, 60);
    return true;
  } catch {
    if (sessionId === activeSpeechSessionId) {
      stopStudioAudio();
      bgmController.setDucked(false);
    }
    return false;
  }
}

export function pickCalmMaleVoice(voices: Speech.Voice[], langPrefix: string): string | undefined {
  const allMatching = voices.filter((v) =>
    v.language.toLowerCase().startsWith(langPrefix.toLowerCase())
  );
  if (allMatching.length === 0) return undefined;

  // On Android, network-only TTS voices (e.g. *-network) silently fail when offline or restricted.
  // Prefer local/offline voices whenever available on Android.
  const localMatching =
    Platform.OS === 'android'
      ? allMatching.filter((v) => !`${v.name} ${v.identifier}`.toLowerCase().includes('network'))
      : allMatching;
  const matching = localMatching.length > 0 ? localMatching : allMatching;

  const maleHints = [
    'injoon',
    'hyunsu',
    'hyunsoo',
    'bongjin',
    'gookmin',
    'minsu',
    'minsoo',
    'minsung',
    'ko-kr-x-kod',
    'eddy',
    'reed',
    'grandpa',
    'rocko',
    'male',
    'man',
    'baritone',
    '남성',
    '남자',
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

  const femaleHints = [
    'yuna',
    'sora',
    'sunhi',
    'heami',
    'jihye',
    'seoyeon',
    'ko-kr-x-ism',
    'ko-kr-x-kob',
    'ko-kr-x-koc',
    'female',
    'woman',
    '여성',
    '여자',
    'samantha',
    'victoria',
    'karen',
    'moira',
  ];

  // Prefer natural neural / standard male voices first, then fallback male voices
  for (const hint of maleHints) {
    const found = matching.find((v) => {
      const hay = `${v.name} ${v.identifier}`.toLowerCase();
      return hay.includes(hint) && !femaleHints.some((fh) => hay.includes(fh));
    });
    if (found) return found.identifier;
  }

  // Avoid explicitly female voices if any neutral voice exists
  const nonFemale = matching.find((v) => {
    const hay = `${v.name} ${v.identifier}`.toLowerCase();
    return !femaleHints.some((fh) => hay.includes(fh));
  });
  return nonFemale?.identifier;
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
    // Issue a cancellation token immediately before any async manifest/cache/voice lookup
    // so calling stopSpeaking() or starting another utterance cancels in-flight requests cleanly.
    const sessionId = ++activeSpeechSessionId;

    // 1. Prefer pre-generated studio low-baritone MP3 (local cache first, then manifest.json)
    if (await tryPlayStudioAudio({ ...params, sessionId })) {
      return { started: true };
    }
    if (sessionId !== activeSpeechSessionId) {
      return { started: false };
    }

    // 2. Fallback to device/browser TTS tuned to low-baritone male delivery
    const voices = await Speech.getAvailableVoicesAsync().catch(() => [] as Speech.Voice[]);
    if (sessionId !== activeSpeechSessionId) {
      return { started: false };
    }
    const targetLang = languageMap[params.lang] ?? (isEn ? 'en-US' : 'ko-KR');
    const langPrefix = targetLang.slice(0, 2);
    const hasVoice =
      voices.length === 0 ||
      voices.some((v) => v.language.toLowerCase().startsWith(langPrefix.toLowerCase()));

    if (!hasVoice && Platform.OS !== 'android') {
      return {
        started: false,
        reason: isEn
          ? `No ${targetLang} speech voice is installed on this device.`
          : `기기에 ${targetLang} 음성 데이터가 설치되어 있지 않습니다.`,
      };
    }

    const profile = getToneProfile(params.tone);
    const chosenVoice = params.voiceId || pickCalmMaleVoice(voices, langPrefix);
    const calmRate = Math.min(1.2, Math.max(0.55, params.rate * profile.fallbackRateMultiplier));
    // Android expo-speech uses Locale.Builder().setLanguage(lang) which accepts 2-letter ISO codes ("ko"/"en")
    // and throws IllformedLocaleException on "ko-KR". Also keep Android pitch >= 0.72 for clear output.
    const speechLanguage = Platform.OS === 'android' ? langPrefix : targetLang;
    const speechPitch = Platform.OS === 'android' ? Math.max(0.72, profile.fallbackPitch) : profile.fallbackPitch;
    const clauses = splitDharmaClauses(params.text, profile);

    if (params.bgmDucking === true) {
      bgmController.setDucked(true);
    }

    const speakClauseAt = (clauseIndex: number) => {
      if (sessionId !== activeSpeechSessionId) return;
      const clause = clauses[clauseIndex];
      if (!clause) {
        bgmController.setDucked(false);
        params.onDone?.();
        return;
      }

      Speech.speak(clause.text, {
        language: speechLanguage,
        rate: calmRate,
        pitch: speechPitch,
        voice: chosenVoice,
        onDone: () => {
          if (sessionId !== activeSpeechSessionId) return;
          if (clauseIndex >= clauses.length - 1) {
            bgmController.setDucked(false);
            params.onDone?.();
            return;
          }
          clearClauseTimer();
          activeClauseTimer = setTimeout(() => {
            activeClauseTimer = null;
            speakClauseAt(clauseIndex + 1);
          }, clause.pauseAfterMs);
        },
        onStopped: () => {
          if (sessionId !== activeSpeechSessionId) return;
          clearClauseTimer();
          bgmController.setDucked(false);
          params.onStopped?.();
        },
        onError: (err) => {
          if (sessionId !== activeSpeechSessionId) return;
          clearClauseTimer();
          bgmController.setDucked(false);
          params.onError?.(err);
        },
      });
    };

    speakClauseAt(0);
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
  activeSpeechSessionId += 1;
  clearClauseTimer();
  stopStudioAudio();
  bgmController.setDucked(false);
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors on unsupported platforms
  }
}
