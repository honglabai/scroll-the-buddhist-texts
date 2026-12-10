import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildFfmpegMasteringFilters,
  buildGcpTtsRequestBody,
  CHARON_MASTERING_PRESETS,
  CHIRP3_EN_AUDITION_VOICES,
  CHIRP3_MONK_AUDITION_VOICES,
  GCP_TTS_DEFAULT_VOICE,
  GCP_TTS_NEURAL2_VOICE,
  isChirp3HdVoice,
  type CharonPresetId,
  type MasteringSoftness,
} from '../src/services/gcpTtsConfig';
import type { BulgyodaejeonCardRecord } from './import-bulgyodaejeon';

const GCP_TTS_ENDPOINT = 'https://texttospeech.googleapis.com/v1/text:synthesize';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TTS_SCOPE = 'https://www.googleapis.com/auth/cloud-platform';

interface CliOptions {
  lang: 'ko' | 'en';
  voice: string | null;
  sample: number | null;
  compare: boolean;
  tuneCharon: boolean;
  audition: boolean;
  auditionEn: boolean;
  preset: CharonPresetId | null;
  softness: MasteringSoftness | null;
  rate: number | null;
  pitch: number;
  pitchSemitones: number | null;
  force: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  let lang: 'ko' | 'en' = 'ko';
  let voice: string | null = null;
  let sample: number | null = null;
  let compare = false;
  let tuneCharon = false;
  let audition = false;
  let auditionEn = false;
  let preset: CharonPresetId | null = null;
  let softness: MasteringSoftness | null = null;
  let rate: number | null = null;
  let pitch = -5.5;
  let pitchSemitones: number | null = null;
  let force = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--lang' && argv[i + 1]) {
      const val = argv[++i].toLowerCase();
      if (val === 'en' || val === 'ko') lang = val;
    } else if (arg === '--voice' && argv[i + 1]) {
      voice = argv[++i];
    } else if (arg === '--sample' && argv[i + 1]) {
      sample = Math.max(1, Number.parseInt(argv[++i], 10) || 3);
    } else if (arg === '--compare') {
      compare = true;
    } else if (arg === '--tune-charon') {
      tuneCharon = true;
    } else if (arg === '--audition') {
      audition = true;
    } else if (arg === '--audition-en') {
      auditionEn = true;
      lang = 'en';
    } else if (arg === '--preset' && argv[i + 1]) {
      const val = argv[++i] as CharonPresetId;
      if (val in CHARON_MASTERING_PRESETS) preset = val;
    } else if (arg === '--softness' && argv[i + 1]) {
      const val = argv[++i] as MasteringSoftness;
      if (val === 'standard' || val === 'clear' || val === 'warm' || val === 'velvet') softness = val;
    } else if (arg === '--rate' && argv[i + 1]) {
      const parsed = Number.parseFloat(argv[++i]);
      if (Number.isFinite(parsed)) rate = parsed;
    } else if (arg === '--pitch' && argv[i + 1]) {
      const parsed = Number.parseFloat(argv[++i]);
      if (Number.isFinite(parsed)) pitch = parsed;
    } else if (arg === '--pitch-semitones' && argv[i + 1]) {
      const parsed = Number.parseFloat(argv[++i]);
      if (Number.isFinite(parsed)) pitchSemitones = parsed;
    } else if (arg === '--force') {
      force = true;
    }
  }

  return { lang, voice, sample, compare, tuneCharon, audition, auditionEn, preset, softness, rate, pitch, pitchSemitones, force };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

async function getAccessTokenFromServiceAccount(keyPath: string): Promise<string> {
  const key = JSON.parse(fs.readFileSync(keyPath, 'utf-8')) as ServiceAccountKey;
  if (!key.client_email || !key.private_key) {
    throw new Error(`Invalid service account JSON at ${keyPath}`);
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: key.client_email,
      scope: TTS_SCOPE,
      aud: key.token_uri || OAUTH_TOKEN_URL,
      exp: now + 3600,
      iat: now,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const sig = base64Url(signer.sign(key.private_key));
  const assertion = `${unsigned}.${sig}`;

  const res = await fetch(key.token_uri || OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Missing access_token in OAuth response');
  }
  return data.access_token;
}

interface AuthContext {
  apiKey?: string;
  accessToken?: string;
  quotaProject?: string;
}

function loadEnvLocalIfPresent(): void {
  if (process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim()) return;
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function resolveAuth(): Promise<AuthContext> {
  loadEnvLocalIfPresent();
  const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim();
  if (apiKey) {
    return { apiKey };
  }
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credPath && fs.existsSync(credPath)) {
    const accessToken = await getAccessTokenFromServiceAccount(credPath);
    return {
      accessToken,
      quotaProject: process.env.GOOGLE_CLOUD_PROJECT?.trim(),
    };
  }
  throw new Error(
    'Set GOOGLE_CLOUD_TTS_API_KEY or GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json before running.'
  );
}

async function synthesizeGcpWav(
  auth: AuthContext,
  text: string,
  voiceName: string,
  speakingRate: number,
  pitch: number
): Promise<Buffer> {
  const url = auth.apiKey ? `${GCP_TTS_ENDPOINT}?key=${encodeURIComponent(auth.apiKey)}` : GCP_TTS_ENDPOINT;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.quotaProject) {
    headers['X-Goog-User-Project'] = auth.quotaProject;
  }

  const body = buildGcpTtsRequestBody({
    text,
    voiceName,
    speakingRate,
    pitch,
    sampleRateHertz: 24000,
  });

  let lastErr: Error | null = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const json = (await res.json()) as { audioContent?: string };
      if (!json.audioContent) {
        throw new Error('Missing audioContent in Google Cloud TTS response');
      }
      return Buffer.from(json.audioContent, 'base64');
    }

    const errText = await res.text();
    lastErr = new Error(`Google Cloud TTS failed (${res.status}): ${errText}`);
    if (res.status === 429 || res.status >= 500) {
      const waitMs = 1500 * Math.pow(2, attempt - 1);
      console.warn(`Retry ${attempt}/4 after ${waitMs}ms (${res.status})...`);
      await sleep(waitMs);
      continue;
    }
    throw lastErr;
  }

  throw lastErr ?? new Error('Google Cloud TTS synthesis failed after retries');
}

function wavToMasteredMp3(
  wavBuf: Buffer,
  outMp3: string,
  pitchSemitones: number,
  softness: MasteringSoftness = 'standard'
): void {
  const tmpWav = `${outMp3}.wav`;
  fs.writeFileSync(tmpWav, wavBuf);

  const filters = buildFfmpegMasteringFilters({
    sampleRateHertz: 24000,
    pitchSemitones,
    softness,
  });

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    tmpWav,
    '-af',
    filters.join(','),
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '56k',
    outMp3,
  ]);
  fs.unlinkSync(tmpWav);
}

function writeManifest(outDir: string, voice: string, pitchSemitones: number): number {
  const files = fs
    .readdirSync(outDir)
    .filter((f) => f.endsWith('.mp3'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const manifest = {
    version: 1,
    engine: 'google-cloud-tts',
    voice,
    tone: 'deep-monk',
    pitchSemitones,
    count: files.length,
    files,
  };
  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf-8'
  );
  return files.length;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const auth = await resolveAuth();

  const cardsPath = path.resolve(process.cwd(), 'assets/content/bulgyodaejeon-cards.json');
  const cards = JSON.parse(fs.readFileSync(cardsPath, 'utf-8')) as BulgyodaejeonCardRecord[];

  if (opts.auditionEn) {
    const sampleDir = path.resolve(process.cwd(), 'public/audio/tts/samples/audition-en');
    fs.mkdirSync(sampleDir, { recursive: true });
    const count = opts.sample ?? 2;
    const auditionRate = opts.rate ?? 0.78;
    const auditionPitch = opts.pitchSemitones ?? -0.6;
    const auditionSoftness: MasteringSoftness = opts.softness ?? 'clear';

    const samplePassages: { segId: string; en: string; ko: string }[] = [];
    for (let i = 0; i < Math.min(count, cards.length); i++) {
      samplePassages.push({
        segId: `bd-${String(i + 1).padStart(2, '0')}`,
        en: (cards[i].app_paraphrase_en || cards[i].translation_en).trim(),
        ko: cards[i].app_paraphrase.trim(),
      });
    }

    for (const v of CHIRP3_EN_AUDITION_VOICES) {
      for (const p of samplePassages) {
        const outMp3 = path.join(sampleDir, `${p.segId}-${v.tag}.mp3`);
        const wav = await synthesizeGcpWav(auth, p.en, v.voice, auditionRate, opts.pitch);
        wavToMasteredMp3(wav, outMp3, auditionPitch, auditionSoftness);
        console.log(`Generated EN audition: public/audio/tts/samples/audition-en/${p.segId}-${v.tag}.mp3 (${v.titleKo})`);
      }
    }

    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const htmlCards = CHIRP3_EN_AUDITION_VOICES.map((v) => {
      const players = samplePassages
        .map(
          (p) => `
          <div class="clip">
            <div class="clip-meta"><strong>${p.segId}</strong> · ${escapeHtml(p.en)}</div>
            <div class="clip-ko">${escapeHtml(p.ko)}</div>
            <audio controls preload="metadata" src="./${p.segId}-${v.tag}.mp3"></audio>
          </div>`
        )
        .join('\n');
      return `
        <section class="voice-card">
          <div class="voice-head">
            <span class="badge">${v.accent}</span>
            <h2>${escapeHtml(v.titleKo)}</h2>
          </div>
          <p class="voice-desc">${escapeHtml(v.descKo)} <code>${v.voice}</code></p>
          ${players}
        </section>`;
    }).join('\n');

    const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>마음공덕 · Mindful Merit — English Voice Audition</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif; background: #F7F5EE; color: #202923; margin: 0; padding: 24px 16px 48px; }
  main { max-width: 780px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 6px; color: #2F4834; }
  .sub { font-size: 13px; color: #56635B; margin: 0 0 20px; line-height: 1.5; }
  .voice-card { background: #FFFFFF; border: 1px solid #DFDCD0; border-radius: 14px; padding: 16px 18px; margin-bottom: 14px; }
  .voice-head { display: flex; align-items: center; gap: 8px; }
  .badge { background: #56725B; color: #fff; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
  h2 { font-size: 16px; margin: 0; }
  .voice-desc { font-size: 13px; color: #56635B; margin: 6px 0 12px; }
  code { background: #EFECE2; padding: 2px 6px; border-radius: 5px; font-size: 11px; color: #2F4834; }
  .clip { border-top: 1px solid #ECE8DC; padding-top: 10px; margin-top: 10px; }
  .clip-meta { font-size: 13px; font-weight: 600; color: #202923; }
  .clip-ko { font-size: 12px; color: #6B7770; margin: 2px 0 8px; }
  audio { width: 100%; height: 36px; }
</style>
</head>
<body>
  <main>
    <h1>마음공덕 · Mindful Merit 영어 보이스 오디션 (Chirp 3: HD)</h1>
    <p class="sub">가장 호감도가 높은 중저음 영어 남성 보이스 6종입니다 (속도 ${auditionRate}x · 저음 보정 ${auditionPitch}st · 맑은 EQ). 마음에 드는 보이스 이름을 알려주시면 동일 톤으로 1,000편 전체 생성을 준비해 드립니다.</p>
    ${htmlCards}
  </main>
</body>
</html>`;
    fs.writeFileSync(path.join(sampleDir, 'player.html'), html, 'utf-8');
    console.log(`Created interactive audition player: public/audio/tts/samples/audition-en/player.html`);
    return;
  }

  if (opts.audition) {
    const sampleDir = path.resolve(process.cwd(), 'public/audio/tts/samples/audition');
    fs.mkdirSync(sampleDir, { recursive: true });
    const count = opts.sample ?? 2;
    const auditionRate = opts.rate ?? 0.78;
    const auditionPitch = opts.pitchSemitones ?? -0.4;
    const auditionSoftness: MasteringSoftness = opts.softness ?? 'clear';

    for (const v of CHIRP3_MONK_AUDITION_VOICES) {
      for (let i = 0; i < Math.min(count, cards.length); i++) {
        const segId = `bd-${String(i + 1).padStart(2, '0')}`;
        const outMp3 = path.join(sampleDir, `${segId}-${v.tag}.mp3`);
        const wav = await synthesizeGcpWav(
          auth,
          cards[i].app_paraphrase.trim(),
          v.voice,
          auditionRate,
          opts.pitch
        );
        wavToMasteredMp3(wav, outMp3, auditionPitch, auditionSoftness);
        console.log(`Generated audition: public/audio/tts/samples/audition/${segId}-${v.tag}.mp3 (${v.descKo})`);
      }
    }
    return;
  }

  if (opts.tuneCharon) {
    const sampleDir = path.resolve(process.cwd(), 'public/audio/tts/samples');
    fs.mkdirSync(sampleDir, { recursive: true });
    const count = opts.sample ?? 3;
    const presetList = Object.values(CHARON_MASTERING_PRESETS);
    for (const p of presetList) {
      for (let i = 0; i < Math.min(count, cards.length); i++) {
        const segId = `bd-${String(i + 1).padStart(2, '0')}`;
        const outMp3 = path.join(sampleDir, `${segId}-charon-${p.id}.mp3`);
        const wav = await synthesizeGcpWav(
          auth,
          cards[i].app_paraphrase.trim(),
          GCP_TTS_DEFAULT_VOICE,
          p.speakingRate,
          opts.pitch
        );
        wavToMasteredMp3(wav, outMp3, p.pitchSemitones, p.softness);
        console.log(`Generated Charon preset sample: public/audio/tts/samples/${segId}-charon-${p.id}.mp3`);
      }
    }
    return;
  }

  if (opts.compare) {
    const sampleDir = path.resolve(process.cwd(), 'public/audio/tts/samples');
    fs.mkdirSync(sampleDir, { recursive: true });
    const count = opts.sample ?? 3;
    const compareRate = opts.rate ?? 0.78;
    const candidates = [
      { voice: GCP_TTS_DEFAULT_VOICE, tag: 'chirp3-charon', pitchSemitones: opts.pitchSemitones ?? -1.6 },
      { voice: GCP_TTS_NEURAL2_VOICE, tag: 'neural2-c', pitchSemitones: 0 },
    ];
    for (const c of candidates) {
      for (let i = 0; i < Math.min(count, cards.length); i++) {
        const segId = `bd-${String(i + 1).padStart(2, '0')}`;
        const outMp3 = path.join(sampleDir, `${segId}-${c.tag}.mp3`);
        const wav = await synthesizeGcpWav(
          auth,
          cards[i].app_paraphrase.trim(),
          c.voice,
          compareRate,
          opts.pitch
        );
        wavToMasteredMp3(wav, outMp3, c.pitchSemitones, opts.softness ?? 'standard');
        console.log(`Generated sample: public/audio/tts/samples/${segId}-${c.tag}.mp3`);
      }
    }
    return;
  }

  const outDir = path.resolve(process.cwd(), opts.lang === 'en' ? 'public/audio/tts/en' : 'public/audio/tts');
  fs.mkdirSync(outDir, { recursive: true });
  const limit = opts.sample ? Math.min(opts.sample, cards.length) : cards.length;
  const presetSpec = opts.preset ? CHARON_MASTERING_PRESETS[opts.preset] : null;
  const defaultVoiceForLang =
    opts.lang === 'en' ? 'en-US-Chirp3-HD-Algieba' : GCP_TTS_DEFAULT_VOICE;
  const effectiveVoice = opts.voice ?? presetSpec?.voice ?? defaultVoiceForLang;
  const effectiveRate = opts.rate ?? presetSpec?.speakingRate ?? 0.78;
  const effectiveSoftness: MasteringSoftness =
    opts.softness ?? presetSpec?.softness ?? (opts.lang === 'en' ? 'clear' : 'standard');
  const effectivePitchSemitones =
    opts.pitchSemitones !== null
      ? opts.pitchSemitones
      : presetSpec
        ? presetSpec.pitchSemitones
        : opts.lang === 'en'
          ? -0.6
          : isChirp3HdVoice(effectiveVoice)
            ? -1.6
            : 0;

  const manifestRel = opts.lang === 'en' ? 'public/audio/tts/en/manifest.json' : 'public/audio/tts/manifest.json';

  console.log(
    `Synthesizing ${limit}/${cards.length} Bulgyodaejeon (${opts.lang.toUpperCase()}) clips via Google Cloud TTS ` +
      `(voice=${effectiveVoice}, preset=${opts.preset ?? 'custom'}, rate=${effectiveRate}, softness=${effectiveSoftness}, nativePitch=${isChirp3HdVoice(effectiveVoice) ? 'n/a' : opts.pitch}, ffmpegShift=${effectivePitchSemitones}st)...`
  );

  let generatedCount = 0;
  for (let i = 0; i < limit; i++) {
    const segId = `bd-${String(i + 1).padStart(2, '0')}`;
    const outMp3 = path.join(outDir, `${segId}.mp3`);
    if (!opts.force && fs.existsSync(outMp3)) {
      continue;
    }
    const textToSpeak =
      opts.lang === 'en'
        ? (cards[i].app_paraphrase_en || cards[i].translation_en).trim()
        : cards[i].app_paraphrase.trim();
    const wav = await synthesizeGcpWav(
      auth,
      textToSpeak,
      effectiveVoice,
      effectiveRate,
      opts.pitch
    );
    wavToMasteredMp3(wav, outMp3, effectivePitchSemitones, effectiveSoftness);
    generatedCount++;
    console.log(`[${i + 1}/${limit}] Generated ${opts.lang}/${segId}.mp3`);
    if (generatedCount % 50 === 0) {
      const checkpointTotal = writeManifest(outDir, effectiveVoice, effectivePitchSemitones);
      console.log(`Checkpoint: updated ${manifestRel} (${checkpointTotal} files).`);
    }
  }

  const totalManifest = writeManifest(outDir, effectiveVoice, effectivePitchSemitones);
  console.log(`Updated ${manifestRel} (${totalManifest} files).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
