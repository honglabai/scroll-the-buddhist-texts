import { Platform } from 'react-native';
import {
  ensureNativeAudioMode,
  getExpoAudioModule,
  type NativeAudioPlayerLike,
} from './nativeAudioMode';

const WEB_BGM_TRACKS = [
  '/audio/bgm-1.mp3',
  '/audio/bgm-2.mp3',
  '/audio/bgm-3.mp3',
  '/audio/bgm-4.mp3',
  '/audio/bgm-5.mp3',
] as const;

// Steady, softly low ambient bed volume so BGM never jumps or pops when narration starts/stops
const BGM_WEB_STEADY_VOLUME = 0.15;
// Native mobile speakers need slightly higher linear amplitude (~0.22) to stay gently audible under 1.0 narration
const BGM_NATIVE_STEADY_VOLUME = 0.22;

function getNativeBgmAssets(): number[] {
  // Metro statically bundles all 5 MP3 assets into the Android/iOS binary so BGM works 100% offline.
  // Keeping these requires inside a function prevents Node/Jest web tests from executing them.
  /* eslint-disable @typescript-eslint/no-require-imports */
  return [
    require('../../assets/audio/bgm-1.mp3') as number,
    require('../../assets/audio/bgm-2.mp3') as number,
    require('../../assets/audio/bgm-3.mp3') as number,
    require('../../assets/audio/bgm-4.mp3') as number,
    require('../../assets/audio/bgm-5.mp3') as number,
  ];
  /* eslint-enable @typescript-eslint/no-require-imports */
}

class BgmController {
  // Web player state
  private audio: HTMLAudioElement | null = null;
  private gestureHooked = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  // Native (Android / iOS) expo-audio player state
  private nativePlayer: NativeAudioPlayerLike | null = null;
  private nativeSub: { remove(): void } | null = null;
  private nativeAdvancing = false;
  private nativeStartSeq = 0;

  // Shared controller state
  private trackIndex = 0;
  private enabled = true;
  private ducked = false;
  private screenActive = false;
  private appActive = true;
  private listeners = new Set<(enabled: boolean) => void>();

  private shouldPlayNow(): boolean {
    return this.enabled && this.screenActive && this.appActive;
  }

  private clearFade() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private rampWebVolume(el: HTMLAudioElement, target: number, durationMs: number, onDone?: () => void) {
    this.clearFade();
    const start = Math.max(0, Math.min(1, Number.isFinite(el.volume) ? el.volume : 0));
    const steps = Math.max(1, Math.round(durationMs / 20));
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step += 1;
      const ratio = Math.min(1, step / steps);
      const nextVol = start + (target - start) * ratio;
      el.volume = Math.max(0, Math.min(1, nextVol));
      if (ratio >= 1) {
        this.clearFade();
        onDone?.();
      }
    }, 20);
  }

  private rampNativeVolume(
    player: NativeAudioPlayerLike,
    target: number,
    durationMs: number,
    onDone?: () => void
  ) {
    this.clearFade();
    const start = Math.max(0, Math.min(1, Number.isFinite(player.volume) ? player.volume : 0));
    const steps = Math.max(1, Math.round(durationMs / 25));
    let step = 0;
    this.fadeTimer = setInterval(() => {
      if (player !== this.nativePlayer) {
        this.clearFade();
        return;
      }
      step += 1;
      const ratio = Math.min(1, step / steps);
      try {
        player.volume = Math.max(0, Math.min(1, start + (target - start) * ratio));
      } catch {
        this.clearFade();
        return;
      }
      if (ratio >= 1) {
        this.clearFade();
        onDone?.();
      }
    }, 25);
  }

  isDucked(): boolean {
    return this.ducked;
  }

  setDucked(next: boolean): void {
    // Track state for diagnostics/tests, while keeping BGM steady at low ambient volume without sudden dips/pops
    this.ducked = next;
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  subscribe(listener: (enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    listener(this.enabled);
    return () => {
      this.listeners.delete(listener);
    };
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  // ==================== WEB PLAYBACK ====================
  private ensureWebAudio(): HTMLAudioElement | null {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.audio) {
      const el = new Audio(WEB_BGM_TRACKS[this.trackIndex]);
      el.volume = 0;
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        this.trackIndex = (this.trackIndex + 1) % WEB_BGM_TRACKS.length;
        if (this.audio) {
          this.audio.src = WEB_BGM_TRACKS[this.trackIndex];
          this.audio.volume = 0;
          if (this.shouldPlayNow()) {
            void this.tryPlayWeb();
          }
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  private hookFirstGesture() {
    if (this.gestureHooked || Platform.OS !== 'web' || typeof window === 'undefined') return;
    this.gestureHooked = true;
    const resumeOnGesture = () => {
      this.gestureHooked = false;
      window.removeEventListener('pointerdown', resumeOnGesture);
      window.removeEventListener('keydown', resumeOnGesture);
      window.removeEventListener('touchstart', resumeOnGesture);
      if (this.shouldPlayNow()) {
        void this.tryPlayWeb();
      }
    };
    window.addEventListener('pointerdown', resumeOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', resumeOnGesture, { once: true, passive: true });
    window.addEventListener('touchstart', resumeOnGesture, { once: true, passive: true });
  }

  private async tryPlayWeb(): Promise<void> {
    const el = this.ensureWebAudio();
    if (!el) return;
    this.clearFade();
    const wasPaused = el.paused;
    if (wasPaused) {
      el.volume = 0.001;
    }
    try {
      await el.play();
      if (this.shouldPlayNow()) {
        this.rampWebVolume(el, BGM_WEB_STEADY_VOLUME, wasPaused ? 260 : 120);
      }
    } catch {
      // Browser blocked autoplay before user gesture; resume automatically on first interaction
      this.hookFirstGesture();
    }
  }

  private smoothPauseWeb(): void {
    const el = this.audio;
    if (!el || el.paused) return;
    this.rampWebVolume(el, 0, 120, () => {
      if (!this.shouldPlayNow()) {
        el.pause();
      }
    });
  }

  // ==================== NATIVE (ANDROID / iOS) PLAYBACK ====================
  private async tryPlayNative(): Promise<void> {
    const seq = ++this.nativeStartSeq;
    const ok = await ensureNativeAudioMode();
    if (!ok || seq !== this.nativeStartSeq || !this.shouldPlayNow()) return;

    const mod = getExpoAudioModule();
    if (!mod) return;

    try {
      const sources = getNativeBgmAssets();
      if (!this.nativePlayer) {
        const player = mod.createAudioPlayer(sources[this.trackIndex], {
          updateInterval: 300,
        });
        player.loop = false;
        player.volume = 0.01;
        this.nativeSub = player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish && !this.nativeAdvancing) {
            this.nativeAdvancing = true;
            this.trackIndex = (this.trackIndex + 1) % sources.length;
            try {
              player.replace(sources[this.trackIndex]);
              if (this.shouldPlayNow()) {
                player.volume = BGM_NATIVE_STEADY_VOLUME;
                player.play();
              }
            } catch {
              // Ignore transient player transition errors
            }
            setTimeout(() => {
              this.nativeAdvancing = false;
            }, 500);
          }
        });
        this.nativePlayer = player;
      }

      if (!this.shouldPlayNow()) return;
      this.clearFade();
      const player = this.nativePlayer;
      if (!player.playing) {
        player.volume = 0.01;
        player.play();
        this.rampNativeVolume(player, BGM_NATIVE_STEADY_VOLUME, 280);
      } else {
        player.volume = BGM_NATIVE_STEADY_VOLUME;
      }
    } catch {
      // Non-fatal: keep app running cleanly if native audio fails
    }
  }

  private pauseNative(): void {
    this.nativeStartSeq += 1;
    this.clearFade();
    const player = this.nativePlayer;
    if (!player) return;
    try {
      player.pause();
    } catch {
      // Ignore pause errors on disposed players
    }
  }

  // ==================== PUBLIC CONTROLS ====================
  private syncPlayback(): void {
    if (Platform.OS === 'web') {
      if (this.shouldPlayNow()) {
        void this.tryPlayWeb();
      } else {
        this.smoothPauseWeb();
      }
      return;
    }

    if (this.shouldPlayNow()) {
      void this.tryPlayNative();
    } else {
      this.pauseNative();
    }
  }

  setScreenActive(active: boolean): void {
    this.screenActive = active;
    this.syncPlayback();
  }

  setAppActive(active: boolean): void {
    this.appActive = active;
    this.syncPlayback();
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    this.syncPlayback();
    this.notify();
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  __resetNativeForTest(): void {
    this.clearFade();
    try {
      this.nativeSub?.remove();
    } catch {
      // ignore
    }
    this.nativeSub = null;
    try {
      this.nativePlayer?.remove();
    } catch {
      // ignore
    }
    this.nativePlayer = null;
    this.nativeAdvancing = false;
    this.trackIndex = 0;
    this.enabled = true;
    this.screenActive = false;
    this.appActive = true;
    this.ducked = false;
  }
}

export const bgmController = new BgmController();
