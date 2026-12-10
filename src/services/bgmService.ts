import { Platform } from 'react-native';

const BGM_TRACKS = [
  '/audio/bgm-1.mp3',
  '/audio/bgm-2.mp3',
  '/audio/bgm-3.mp3',
  '/audio/bgm-4.mp3',
  '/audio/bgm-5.mp3',
] as const;
// Steady, softly low ambient bed volume so BGM never jumps or pops when narration starts/stops
const BGM_STEADY_VOLUME = 0.15;

class BgmController {
  private audio: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private enabled = true;
  private ducked = false;
  private screenActive = false;
  private gestureHooked = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(enabled: boolean) => void>();

  private clearFade() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private rampVolume(el: HTMLAudioElement, target: number, durationMs: number, onDone?: () => void) {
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

  isDucked(): boolean {
    return this.ducked;
  }

  setDucked(next: boolean): void {
    // Track state for diagnostics/tests, but keep BGM steady at low ambient volume without sudden dips/pops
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

  private ensureAudio(): HTMLAudioElement | null {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.audio) {
      const el = new Audio(BGM_TRACKS[this.trackIndex]);
      el.volume = 0;
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        this.trackIndex = (this.trackIndex + 1) % BGM_TRACKS.length;
        if (this.audio) {
          this.audio.src = BGM_TRACKS[this.trackIndex];
          this.audio.volume = 0;
          if (this.enabled && this.screenActive) {
            void this.tryPlay();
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
      if (this.enabled && this.screenActive) {
        void this.tryPlay();
      }
    };
    window.addEventListener('pointerdown', resumeOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', resumeOnGesture, { once: true, passive: true });
    window.addEventListener('touchstart', resumeOnGesture, { once: true, passive: true });
  }

  private async tryPlay(): Promise<void> {
    const el = this.ensureAudio();
    if (!el) return;
    this.clearFade();
    const wasPaused = el.paused;
    if (wasPaused) {
      el.volume = 0.001;
    }
    try {
      await el.play();
      if (this.enabled && this.screenActive) {
        this.rampVolume(el, BGM_STEADY_VOLUME, wasPaused ? 260 : 120);
      }
    } catch {
      // Browser blocked autoplay before user gesture; resume automatically on first interaction
      this.hookFirstGesture();
    }
  }

  private smoothPause(): void {
    const el = this.audio;
    if (!el || el.paused) return;
    this.rampVolume(el, 0, 120, () => {
      if (!this.enabled || !this.screenActive) {
        el.pause();
      }
    });
  }

  setScreenActive(active: boolean): void {
    this.screenActive = active;
    if (active && this.enabled) {
      void this.tryPlay();
    } else if (!active) {
      this.smoothPause();
    }
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (next && this.screenActive) {
      void this.tryPlay();
    } else if (!next) {
      this.smoothPause();
    }
    this.notify();
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }
}

export const bgmController = new BgmController();
