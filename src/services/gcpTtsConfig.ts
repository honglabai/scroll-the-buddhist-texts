export const GCP_TTS_DEFAULT_VOICE = 'ko-KR-Chirp3-HD-Charon';
export const GCP_TTS_NEURAL2_VOICE = 'ko-KR-Neural2-C';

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
}): string[] {
  const sr = params.sampleRateHertz ?? 24000;
  const filters: string[] = [];

  if (Math.abs(params.pitchSemitones) > 0.05) {
    const factor = Math.pow(2, params.pitchSemitones / 12);
    const shiftedRate = Math.round(sr * factor);
    const tempoComp = Number((1 / factor).toFixed(4));
    filters.push(`asetrate=${shiftedRate}`, `aresample=${sr}`, `atempo=${tempoComp}`);
  }

  filters.push(
    'equalizer=f=130:t=q:w=1.0:g=3.5',
    'equalizer=f=4500:t=q:w=1.2:g=-2.5',
    'loudnorm=I=-16:TP=-1.5:LRA=11'
  );
  return filters;
}
