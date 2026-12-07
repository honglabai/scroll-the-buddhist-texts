import { Platform } from 'react-native';

const BGM_TRACKS = [
  '/audio/bgm-1.mp3',
  '/audio/bgm-2.mp3',
  '/audio/bgm-3.mp3',
  '/audio/bgm-4.mp3',
  '/audio/bgm-5.mp3',
] as const;
const BGM_VOLUME = 0.42;
const BGM_DUCKED_VOLUME = 0.14;

class BgmController {
  private audio: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private enabled = true;
  private ducked = false;
  private screenActive = false;
  private gestureHooked = false;
  private listeners = new Set<(enabled: boolean) => void>();

  private applyVolume() {
    if (!this.audio) return;
    this.audio.volume = this.ducked ? BGM_DUCKED_VOLUME : BGM_VOLUME;
  }

  isDucked(): boolean {
    return this.ducked;
  }

  setDucked(next: boolean): void {
    this.ducked = next;
    this.applyVolume();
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
      el.volume = this.ducked ? BGM_DUCKED_VOLUME : BGM_VOLUME;
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        this.trackIndex = (this.trackIndex + 1) % BGM_TRACKS.length;
        if (this.audio) {
          this.audio.src = BGM_TRACKS[this.trackIndex];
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
    try {
      await el.play();
    } catch {
      // Browser blocked autoplay before user gesture; resume automatically on first interaction
      this.hookFirstGesture();
    }
  }

  setScreenActive(active: boolean): void {
    this.screenActive = active;
    if (active && this.enabled) {
      void this.tryPlay();
    } else if (!active && this.audio) {
      this.audio.pause();
    }
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (next && this.screenActive) {
      void this.tryPlay();
    } else if (!next && this.audio) {
      this.audio.pause();
    }
    this.notify();
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }
}

export const bgmController = new BgmController();
