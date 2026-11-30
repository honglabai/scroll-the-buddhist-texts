import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { canReadWithTTS } from '../domain/readingRules';
import type { AppLanguage, RightsManifestEntry } from '../domain/types';

export interface TtsSpeakResult {
  started: boolean;
  reason?: string;
}

let activeAudioEl: HTMLAudioElement | null = null;

function stopStudioAudio(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
}

async function tryPlayStudioAudio(params: {
  segmentId?: string;
  lang: 'ko' | 'pi' | 'zh' | 'en';
  preferStudioAudio?: boolean;
  rate: number;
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

  const audioUrl = `/audio/tts/${params.segmentId}.mp3`;
  try {
    const head = await fetch(audioUrl, { method: 'HEAD' });
    if (!head.ok) return false;
    const contentType = head.headers.get('content-type') ?? '';
    if (!contentType.includes('audio')) return false;

    stopStudioAudio();
    const audio = new Audio(audioUrl);
    audio.playbackRate = Math.min(1.3, Math.max(0.75, params.rate));
    audio.onended = () => {
      activeAudioEl = null;
      params.onDone?.();
    };
    audio.onerror = () => {
      activeAudioEl = null;
      params.onError?.(new Error('Studio audio playback error'));
    };
    activeAudioEl = audio;
    await audio.play();
    return true;
  } catch {
    stopStudioAudio();
    return false;
  }
}

function pickCalmMaleVoice(voices: Speech.Voice[], langPrefix: string): string | undefined {
  const matching = voices.filter((v) =>
    v.language.toLowerCase().startsWith(langPrefix.toLowerCase())
  );
  if (matching.length === 0) return undefined;

  const maleHints = [
    'injoon',
    'hyunsoo',
    'minsung',
    'bongjin',
    'gookmin',
    'jimin',
    'male',
    'man',
    'daniel',
    'alex',
    'matthew',
    'guy',
    'christopher',
    'aaron',
    'fred',
    'arthur',
  ];
  const male = matching.find((v) => {
    const hay = `${v.name} ${v.identifier}`.toLowerCase();
    return maleHints.some((h) => hay.includes(h));
  });
  return male?.identifier;
}

export async function speakSegment(params: {
  segmentId?: string;
  text: string;
  lang: 'ko' | 'pi' | 'zh' | 'en';
  appLanguage?: AppLanguage;
  rate: number;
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

    // 1. Prefer pre-generated Google AI Studio high-monk MP3 when available
    if (await tryPlayStudioAudio(params)) {
      return { started: true };
    }

    // 2. Fallback to device/browser TTS tuned to calm, low-baritone male delivery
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

    const chosenVoice = params.voiceId || pickCalmMaleVoice(voices, langPrefix);
    const calmRate = Math.min(1.35, Math.max(0.55, params.rate * 0.86));

    Speech.speak(params.text, {
      language: targetLang,
      rate: calmRate,
      pitch: 0.72,
      voice: chosenVoice,
      onDone: params.onDone,
      onStopped: params.onStopped,
      onError: params.onError,
    });
    return { started: true };
  } catch (err) {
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
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors on unsupported platforms
  }
}
