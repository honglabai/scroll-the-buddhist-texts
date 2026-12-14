import { Platform } from 'react-native';

export interface NativeAudioPlayerLike {
  playing: boolean;
  paused: boolean;
  muted: boolean;
  loop: boolean;
  isLoaded: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
  shouldCorrectPitch: boolean;
  play(): void;
  pause(): void;
  replace(source: unknown): void;
  seekTo(seconds: number): Promise<void>;
  setPlaybackRate(rate: number, pitchCorrectionQuality?: 'low' | 'medium' | 'high'): void;
  addListener(
    eventName: 'playbackStatusUpdate',
    listener: (status: {
      playing?: boolean;
      isLoaded?: boolean;
      isBuffering?: boolean;
      didJustFinish?: boolean;
      currentTime?: number;
      duration?: number;
      error?: string | null;
    }) => void
  ): { remove(): void };
  remove(): void;
}

export interface ExpoAudioModuleLike {
  createAudioPlayer(
    source?: unknown,
    options?: { updateInterval?: number; downloadFirst?: boolean; keepAudioSessionActive?: boolean }
  ): NativeAudioPlayerLike;
  setAudioModeAsync(mode: {
    playsInSilentMode?: boolean;
    interruptionMode?: 'mixWithOthers' | 'doNotMix' | 'doNotMixPersistent' | 'duckOthers';
    shouldPlayInBackground?: boolean;
    allowsRecording?: boolean;
  }): Promise<void>;
  preload?(source: unknown, options?: { preferredForwardBufferDuration?: number }): Promise<void>;
}

let cachedModule: ExpoAudioModuleLike | null = null;
let audioModeConfigured = false;
let audioModePromise: Promise<void> | null = null;

export function getExpoAudioModule(): ExpoAudioModuleLike | null {
  if (Platform.OS === 'web') return null;
  if (cachedModule) return cachedModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-audio') as ExpoAudioModuleLike;
    if (mod && typeof mod.createAudioPlayer === 'function') {
      cachedModule = mod;
      return mod;
    }
  } catch {
    // Native expo-audio module unavailable (e.g. unit test environment)
  }
  return null;
}

/**
 * Configures the native audio session so BGM and studio narration play reliably
 * (even when the device ringer switch is on silent/vibrate) and can mix cleanly
 * without stealing focus from each other.
 */
export async function ensureNativeAudioMode(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const mod = getExpoAudioModule();
  if (!mod) return false;
  if (audioModeConfigured) return true;

  if (!audioModePromise) {
    audioModePromise = mod
      .setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: false,
        allowsRecording: false,
      })
      .then(() => {
        audioModeConfigured = true;
      })
      .catch(() => {
        // Retry on next playback attempt if audio session init failed transiently
      })
      .finally(() => {
        audioModePromise = null;
      });
  }

  await audioModePromise;
  return true;
}

export function __resetNativeAudioModeForTest(): void {
  cachedModule = null;
  audioModeConfigured = false;
  audioModePromise = null;
}
