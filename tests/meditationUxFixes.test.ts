/**
 * Regression tests for v1.0.5 UX fixes:
 * 1. Native Android screen keep-awake during meditation
 * 2. OS system locale auto-detection (ko* -> ko, all others -> en)
 * 3. Tutorial spotlight bottom-tab alignment with Android 3-button / gesture nav bar insets
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

const mockActivateKeepAwake = jest.fn(async (_tag?: string) => undefined);
const mockDeactivateKeepAwake = jest.fn(async (_tag?: string) => undefined);
const appStateListeners: ((state: string) => void)[] = [];

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    I18nManager: { localeIdentifier: 'ko_KR' },
  },
  AppState: {
    addEventListener: jest.fn((_type: string, cb: (state: string) => void) => {
      appStateListeners.push(cb);
      return { remove: jest.fn() };
    }),
  },
}));

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: (tag?: string) => mockActivateKeepAwake(tag),
  deactivateKeepAwake: (tag?: string) => mockDeactivateKeepAwake(tag),
}));

import { computeTutorialSpotlightRect } from '../src/domain/tutorialLayout';
import { detectSystemLanguage } from '../src/i18n/detectSystemLanguage';
import { wakeLockController } from '../src/services/wakeLockService';

describe('v1.0.5 Android UX fixes', () => {
  beforeEach(() => {
    mockActivateKeepAwake.mockClear();
    mockDeactivateKeepAwake.mockClear();
  });

  afterEach(async () => {
    await wakeLockController.release();
  });

  test('wakeLockController activates and deactivates expo-keep-awake on Android and re-acquires on resume', async () => {
    await wakeLockController.acquire();
    expect(wakeLockController.isActive()).toBe(true);
    expect(mockActivateKeepAwake).toHaveBeenCalledWith('maeumgongdeok-meditation');

    // Returning to foreground during meditation re-acquires keep-awake
    mockActivateKeepAwake.mockClear();
    appStateListeners.forEach((fn) => fn('active'));
    expect(mockActivateKeepAwake).toHaveBeenCalledWith('maeumgongdeok-meditation');

    await wakeLockController.release();
    expect(wakeLockController.isActive()).toBe(false);
    expect(mockDeactivateKeepAwake).toHaveBeenCalledWith('maeumgongdeok-meditation');
  });

  test('detectSystemLanguage maps Korean locales to ko and all other locales to en', () => {
    expect(detectSystemLanguage('ko')).toBe('ko');
    expect(detectSystemLanguage('ko-KR')).toBe('ko');
    expect(detectSystemLanguage('ko_KR')).toBe('ko');
    expect(detectSystemLanguage('KOR')).toBe('ko');
    // Device default from mocked Android I18nManager
    expect(detectSystemLanguage()).toBe('ko');

    expect(detectSystemLanguage('en-US')).toBe('en');
    expect(detectSystemLanguage('en_GB')).toBe('en');
    expect(detectSystemLanguage('ja-JP')).toBe('en');
    expect(detectSystemLanguage('zh-CN')).toBe('en');
    expect(detectSystemLanguage('es-ES')).toBe('en');
    expect(detectSystemLanguage('de_DE')).toBe('en');
  });

  test('computeTutorialSpotlightRect raises bottom tab spotlight boxes by Android nav bar bottomInset', () => {
    const noBar = computeTutorialSpotlightRect('tabMeditate', 412, 914, 36, 0);
    const gestureBar = computeTutorialSpotlightRect('tabMeditate', 412, 914, 36, 24);
    const threeBtnBar = computeTutorialSpotlightRect('tabMeditate', 412, 914, 36, 48);

    expect(noBar.y - gestureBar.y).toBe(24);
    expect(noBar.y - threeBtnBar.y).toBe(48);
    expect(threeBtnBar.y + threeBtnBar.height).toBeLessThanOrEqual(914 - 48);

    // Verify all 4 bottom-tab tutorial steps shift identically
    for (const tabId of ['tabToday', 'tabPlans', 'tabMeditate', 'tabLibrary'] as const) {
      const r0 = computeTutorialSpotlightRect(tabId, 412, 914, 36, 0);
      const r48 = computeTutorialSpotlightRect(tabId, 412, 914, 36, 48);
      expect(r0.y - r48.y).toBe(48);
    }
  });
});
