import { NativeModules, Platform } from 'react-native';
import type { AppLanguage } from '../domain/types';

function readDeviceLocaleTag(): string {
  try {
    if (Platform.OS === 'android') {
      const androidLocale = (
        NativeModules as { I18nManager?: { localeIdentifier?: string } } | undefined
      )?.I18nManager?.localeIdentifier;
      if (typeof androidLocale === 'string' && androidLocale.trim().length > 0) {
        return androidLocale.trim();
      }
    } else if (Platform.OS === 'ios') {
      const settings = (
        NativeModules as {
          SettingsManager?: { settings?: { AppleLocale?: string; AppleLanguages?: string[] } };
        } | undefined
      )?.SettingsManager?.settings;
      const iosLocale = settings?.AppleLocale || settings?.AppleLanguages?.[0];
      if (typeof iosLocale === 'string' && iosLocale.trim().length > 0) {
        return iosLocale.trim();
      }
    } else if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
      const webLocale = navigator.languages?.[0] || navigator.language;
      if (typeof webLocale === 'string' && webLocale.trim().length > 0) {
        return webLocale.trim();
      }
    }
  } catch {
    // Fall through to Intl
  }

  try {
    const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (typeof intlLocale === 'string' && intlLocale.trim().length > 0) {
      return intlLocale.trim();
    }
  } catch {
    // Ignore Intl errors
  }

  return 'en';
}

/**
 * Resolves the default app language from the OS system locale:
 * - Korean locales (`ko`, `ko-KR`, `ko_KR`, `kor`) -> `'ko'`
 * - All other locales -> `'en'`
 */
export function detectSystemLanguage(explicitLocale?: string): AppLanguage {
  const raw = (explicitLocale ?? readDeviceLocaleTag()).trim().toLowerCase();
  if (raw === 'ko' || raw.startsWith('ko-') || raw.startsWith('ko_') || raw.startsWith('kor')) {
    return 'ko';
  }
  return 'en';
}
