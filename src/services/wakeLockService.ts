import { AppState, Platform, type NativeEventSubscription } from 'react-native';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface ExpoKeepAwakeLike {
  activateKeepAwakeAsync?: (tag?: string) => Promise<void>;
  deactivateKeepAwake?: (tag?: string) => Promise<void>;
}

const MEDITATION_WAKE_TAG = 'maeumgongdeok-meditation';

function getKeepAwakeModule(): ExpoKeepAwakeLike | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-keep-awake') as ExpoKeepAwakeLike;
  } catch {
    return null;
  }
}

class ScreenWakeLockController {
  private sentinel: WakeLockSentinelLike | null = null;
  private active = false;
  private visHooked = false;
  private appStateSub: NativeEventSubscription | null = null;

  private async requestWebLock(): Promise<void> {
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

  private async requestNativeLock(): Promise<void> {
    const mod = getKeepAwakeModule();
    if (!mod?.activateKeepAwakeAsync) return;
    try {
      await mod.activateKeepAwakeAsync(MEDITATION_WAKE_TAG);
    } catch {
      // Ignore native keep-awake errors on unsupported environments
    }
  }

  private async releaseNativeLock(): Promise<void> {
    const mod = getKeepAwakeModule();
    if (!mod?.deactivateKeepAwake) return;
    try {
      await mod.deactivateKeepAwake(MEDITATION_WAKE_TAG);
    } catch {
      // Ignore release errors
    }
  }

  private hookLifecycle(): void {
    if (Platform.OS === 'web') {
      if (this.visHooked || typeof document === 'undefined') return;
      this.visHooked = true;
      document.addEventListener('visibilitychange', () => {
        if (this.active && !document.hidden) {
          void this.requestWebLock();
        }
      });
      return;
    }

    if (this.appStateSub) return;
    if (AppState && typeof AppState.addEventListener === 'function') {
      this.appStateSub = AppState.addEventListener('change', (nextState) => {
        if (this.active && nextState === 'active') {
          void this.requestNativeLock();
        }
      });
    }
  }

  async acquire(): Promise<void> {
    this.active = true;
    this.hookLifecycle();
    if (Platform.OS === 'web') {
      await this.requestWebLock();
    } else {
      await this.requestNativeLock();
    }
  }

  async release(): Promise<void> {
    this.active = false;
    if (Platform.OS === 'web') {
      if (this.sentinel && !this.sentinel.released) {
        try {
          await this.sentinel.release();
        } catch {
          // Ignore release errors
        }
      }
      this.sentinel = null;
      return;
    }
    await this.releaseNativeLock();
  }

  isActive(): boolean {
    return this.active;
  }
}

export const wakeLockController = new ScreenWakeLockController();
