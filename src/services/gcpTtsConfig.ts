export const GCP_TTS_DEFAULT_VOICE = 'ko-KR-Chirp3-HD-Charon';
export const GCP_TTS_NEURAL2_VOICE = 'ko-KR-Neural2-C';

export type MasteringSoftness = 'standard' | 'clear' | 'warm' | 'velvet';

export type CharonPresetId =
  | 'iapetus-monk-1'
  | 'iapetus-monk-2'
  | 'iapetus-monk-3'
  | 'en-algieba-smooth'
  | 'clear-monk'
  | 'soft-baritone'
  | 'deep-monk'
  | 'temple-whisper';

export interface CharonPresetSpec {
  id: CharonPresetId;
  voice?: string;
  labelKo: string;
  speakingRate: number;
  pitchSemitones: number;
  softness: MasteringSoftness;
}

export const CHIRP3_MONK_AUDITION_VOICES = [
  { voice: 'ko-KR-Chirp3-HD-Enceladus', tag: 'enceladus-breathy', descKo: '부드럽고 숨결 있는 차분한 저음' },
  { voice: 'ko-KR-Chirp3-HD-Iapetus', tag: 'iapetus-clear', descKo: '잡티 없이 맑고 정돈된 목소리' },
  { voice: 'ko-KR-Chirp3-HD-Umbriel', tag: 'umbriel-calm', descKo: '느긋하고 여유롭고 편안한 톤' },
  { voice: 'ko-KR-Chirp3-HD-Orus', tag: 'orus-firm', descKo: '단단하고 깊이 있는 안정된 바리톤' },
  { voice: 'ko-KR-Chirp3-HD-Charon', tag: 'charon-clear', descKo: 'Charon 원음 기반 맑은 저음 보정' },
] as const;

export const CHIRP3_EN_AUDITION_VOICES = [
  {
    voice: 'en-US-Chirp3-HD-Algieba',
    tag: 'us-algieba-smooth',
    accent: 'US',
    titleKo: '1. US Algieba (Smooth · 최우선 추천)',
    descKo: '가장 매끄럽고 따뜻한 미국식 중저음 바리톤 — 명상·오디오북 호감도 최상위',
  },
  {
    voice: 'en-GB-Chirp3-HD-Algieba',
    tag: 'gb-algieba-smooth',
    accent: 'UK',
    titleKo: '2. UK Algieba (Smooth British · 글로벌 명상 추천)',
    descKo: 'Calm/Headspace 스타일의 차분하고 품격 있는 영국식 중저음 나레이션',
  },
  {
    voice: 'en-US-Chirp3-HD-Enceladus',
    tag: 'us-enceladus-breathy',
    accent: 'US',
    titleKo: '3. US Enceladus (Breathy · 심야 힐링)',
    descKo: '부드러운 숨결이 살아 있어 귀에 편안하고 포근한 심야 명상 저음',
  },
  {
    voice: 'en-GB-Chirp3-HD-Enceladus',
    tag: 'gb-enceladus-breathy',
    accent: 'UK',
    titleKo: '4. UK Enceladus (Breathy British · 부드러운 영국식)',
    descKo: '숨결 있는 영국식 중저음 — 깊고 서정적인 경전 낭독에 최적',
  },
  {
    voice: 'en-US-Chirp3-HD-Iapetus',
    tag: 'us-iapetus-clear',
    accent: 'US',
    titleKo: '5. US Iapetus (Clear · 한국어 채택 동일 화자)',
    descKo: '한국어 최종 선택 보이스(Iapetus)의 영어 버전 — 맑고 또렷한 중저음',
  },
  {
    voice: 'en-US-Chirp3-HD-Umbriel',
    tag: 'us-umbriel-calm',
    accent: 'US',
    titleKo: '6. US Umbriel (Easy-going · 편안한 대화체)',
    descKo: '힘을 뺀 느긋하고 다정한 중저음 — 부담 없이 오래 듣기 좋은 톤',
  },
] as const;

export const CHARON_MASTERING_PRESETS: Record<CharonPresetId, CharonPresetSpec> = {
  'iapetus-monk-1': {
    id: 'iapetus-monk-1',
    voice: 'ko-KR-Chirp3-HD-Iapetus',
    labelKo: '1단계 · 맑음 유지 + 살짝 깊은 중저음과 여유 (0.73x, -0.7st)',
    speakingRate: 0.73,
    pitchSemitones: -0.7,
    softness: 'clear',
  },
  'iapetus-monk-2': {
    id: 'iapetus-monk-2',
    voice: 'ko-KR-Chirp3-HD-Iapetus',
    labelKo: '2단계 (추천) · 깊고 맑은 고승 톤과 차분한 호흡 (0.70x, -1.1st)',
    speakingRate: 0.7,
    pitchSemitones: -1.1,
    softness: 'clear',
  },
  'iapetus-monk-3': {
    id: 'iapetus-monk-3',
    voice: 'ko-KR-Chirp3-HD-Iapetus',
    labelKo: '3단계 · 더 묵직한 저음 + 넉넉한 명상 템포 (0.67x, -1.5st)',
    speakingRate: 0.67,
    pitchSemitones: -1.5,
    softness: 'clear',
  },
  'en-algieba-smooth': {
    id: 'en-algieba-smooth',
    voice: 'en-US-Chirp3-HD-Algieba',
    labelKo: '영어 최종 채택 · US Algieba Smooth 부드러운 중저음 (0.78x, -0.6st)',
    speakingRate: 0.78,
    pitchSemitones: -0.6,
    softness: 'clear',
  },
  'clear-monk': {
    id: 'clear-monk',
    labelKo: '추천 · 깊고 맑은 고승 톤 (원음 중심, 코맹맹이 제거, 0.78x, -0.4st)',
    speakingRate: 0.78,
    pitchSemitones: -0.4,
    softness: 'clear',
  },
  'soft-baritone': {
    id: 'soft-baritone',
    labelKo: 'A안 · 부드럽고 따뜻한 중저음 (0.72x, -2.2st)',
    speakingRate: 0.72,
    pitchSemitones: -2.2,
    softness: 'warm',
  },
  'deep-monk': {
    id: 'deep-monk',
    labelKo: 'B안 · 깊고 고요한 저음 (0.68x, -2.8st)',
    speakingRate: 0.68,
    pitchSemitones: -2.8,
    softness: 'velvet',
  },
  'temple-whisper': {
    id: 'temple-whisper',
    labelKo: 'C안 · 아주 느리고 포근한 심야 명상 톤 (0.64x, -3.2st)',
    speakingRate: 0.64,
    pitchSemitones: -3.2,
    softness: 'velvet',
  },
};

export interface GcpTtsSynthesisOptions {
  text: string;
  voiceName: string;
  languageCode?: string;
  speakingRate?: number;
  pitch?: number;
  sampleRateHertz?: number;
}

export interface GcpTtsRequestBody {
  input: { text: string };
  voice: {
    languageCode: string;
    name: string;
  };
  audioConfig: {
    audioEncoding: 'LINEAR16';
    sampleRateHertz: number;
    speakingRate?: number;
    pitch?: number;
    effectsProfileId?: string[];
  };
}

/**
 * Chirp 3: HD voices do not accept `audioConfig.pitch` in Google Cloud TTS REST API
 * (passing pitch returns HTTP 400). Detect them so pitch shifting is handled in ffmpeg.
 */
export function isChirp3HdVoice(voiceName: string): boolean {
  return voiceName.toLowerCase().includes('chirp3-hd');
}

export function buildGcpTtsRequestBody(opts: GcpTtsSynthesisOptions): GcpTtsRequestBody {
  const languageCode = opts.languageCode ?? opts.voiceName.split('-').slice(0, 2).join('-') ?? 'ko-KR';
  const sampleRateHertz = opts.sampleRateHertz ?? 24000;
  const chirp = isChirp3HdVoice(opts.voiceName);

  const audioConfig: GcpTtsRequestBody['audioConfig'] = {
    audioEncoding: 'LINEAR16',
    sampleRateHertz,
  };

  if (typeof opts.speakingRate === 'number' && Number.isFinite(opts.speakingRate)) {
    audioConfig.speakingRate = Math.min(2.0, Math.max(0.25, opts.speakingRate));
  }

  if (!chirp) {
    if (typeof opts.pitch === 'number' && Number.isFinite(opts.pitch)) {
      audioConfig.pitch = Math.min(20, Math.max(-20, opts.pitch));
    }
    audioConfig.effectsProfileId = ['headphone-class-device'];
  }

  return {
    input: { text: opts.text.trim() },
    voice: {
      languageCode,
      name: opts.voiceName,
    },
    audioConfig,
  };
}

/**
 * Builds an ffmpeg audio filter chain that gives spoken Korean passages a calm,
 * warm, low-baritone temple narration tone normalized to -16 LUFS.
 */
export function buildFfmpegMasteringFilters(params: {
  sampleRateHertz?: number;
  pitchSemitones: number;
  tempoMultiplier?: number;
  softness?: MasteringSoftness;
}): string[] {
  const sr = params.sampleRateHertz ?? 24000;
  const softness = params.softness ?? 'standard';
  const extraTempo =
    typeof params.tempoMultiplier === 'number' && Number.isFinite(params.tempoMultiplier)
      ? Math.min(1.5, Math.max(0.65, params.tempoMultiplier))
      : 1.0;
  const filters: string[] = [];

  if (Math.abs(params.pitchSemitones) > 0.05) {
    const factor = Math.pow(2, params.pitchSemitones / 12);
    const shiftedRate = Math.round(sr * factor);
    const combinedTempo = Number(((1 / factor) * extraTempo).toFixed(4));
    filters.push(`asetrate=${shiftedRate}`, `aresample=${sr}`, `atempo=${combinedTempo}`);
  } else if (Math.abs(extraTempo - 1.0) > 0.01) {
    filters.push(`atempo=${Number(extraTempo.toFixed(4))}`);
  }

  if (softness === 'clear') {
    filters.push(
      'highpass=f=65',
      'equalizer=f=115:t=q:w=1.1:g=2.2',
      'equalizer=f=340:t=q:w=1.2:g=-2.2',
      'equalizer=f=850:t=q:w=1.4:g=-2.5',
      'equalizer=f=3000:t=q:w=1.3:g=1.8',
      'equalizer=f=6200:t=q:w=2.4:g=-1.5',
      'highshelf=f=7500:g=1.2',
      'loudnorm=I=-16:TP=-1.5:LRA=11'
    );
  } else if (softness === 'warm') {
    filters.push(
      'equalizer=f=120:t=q:w=1.0:g=4.0',
      'equalizer=f=240:t=q:w=1.1:g=1.2',
      'equalizer=f=3400:t=q:w=1.2:g=-3.0',
      'highshelf=f=4800:g=-4.0',
      'acompressor=threshold=-20dB:ratio=2.2:attack=25:release=180:makeup=1',
      'loudnorm=I=-16:TP=-1.5:LRA=11'
    );
  } else if (softness === 'velvet') {
    filters.push(
      'equalizer=f=105:t=q:w=1.0:g=4.5',
      'equalizer=f=210:t=q:w=1.1:g=1.8',
      'equalizer=f=3200:t=q:w=1.2:g=-3.5',
      'highshelf=f=4500:g=-5.5',
      'lowpass=f=6800',
      'acompressor=threshold=-22dB:ratio=2.5:attack=30:release=220:makeup=1.5',
      'loudnorm=I=-16:TP=-1.5:LRA=11'
    );
  } else {
    filters.push(
      'equalizer=f=130:t=q:w=1.0:g=3.5',
      'equalizer=f=4500:t=q:w=1.2:g=-2.5',
      'loudnorm=I=-16:TP=-1.5:LRA=11'
    );
  }
  return filters;
}
