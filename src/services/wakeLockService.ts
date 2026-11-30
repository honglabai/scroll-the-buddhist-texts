import { Platform } from 'react-native';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

class ScreenWakeLockController {
  private sentinel: WakeLockSentinelLike | null = null;
  private active = false;
  private visHooked = false;

  private async requestLock(): Promise<void> {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined') return;
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock?.request) return;
    if (this.sentinel && !this.sentinel.released) return;
    try {
      this.sentinel = await nav.wakeLock.request('screen');
    } catch {
      // Browser may reject if battery saver / hidden tab; safe no-op
    }
  }

  private hookVisibility(): void {
    if (this.visHooked || Platform.OS !== 'web' || typeof document === 'undefined') return;
    this.visHooked = true;
    document.addEventListener('visibilitychange', () => {
      if (this.active && !document.hidden) {
        void this.requestLock();
      }
    });
  }

  async acquire(): Promise<void> {
    this.active = true;
    this.hookVisibility();
    await this.requestLock();
  }

  async release(): Promise<void> {
    this.active = false;
    if (this.sentinel && !this.sentinel.released) {
      try {
        await this.sentinel.release();
      } catch {
        // Ignore release errors
      }
    }
    this.sentinel = null;
  }
}

export const wakeLockController = new ScreenWakeLockController();
