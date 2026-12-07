import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildFfmpegMasteringFilters,
  buildGcpTtsRequestBody,
  GCP_TTS_DEFAULT_VOICE,
  GCP_TTS_NEURAL2_VOICE,
  isChirp3HdVoice,
} from '../src/services/gcpTtsConfig';
import type { BulgyodaejeonCardRecord } from './import-bulgyodaejeon';

const GCP_TTS_ENDPOINT = 'https://texttospeech.googleapis.com/v1/text:synthesize';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TTS_SCOPE = 'https://www.googleapis.com/auth/cloud-platform';

interface CliOptions {
  voice: string;
  sample: number | null;
  compare: boolean;
  rate: number;
  pitch: number;
  pitchSemitones: number | null;
  force: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  let voice = GCP_TTS_DEFAULT_VOICE;
  let sample: number | null = null;
  let compare = false;
  let rate = 0.86;
  let pitch = -4.5;
  let pitchSemitones: number | null = null;
  let force = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--voice' && argv[i + 1]) {
      voice = argv[++i];
    } else if (arg === '--sample' && argv[i + 1]) {
      sample = Math.max(1, Number.parseInt(argv[++i], 10) || 3);
    } else if (arg === '--compare') {
      compare = true;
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

  return { voice, sample, compare, rate, pitch, pitchSemitones, force };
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

async function resolveAuth(): Promise<AuthContext> {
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

function wavToMasteredMp3(wavBuf: Buffer, outMp3: string, pitchSemitones: number): void {
  const tmpWav = `${outMp3}.wav`;
  fs.writeFileSync(tmpWav, wavBuf);

  const filters = buildFfmpegMasteringFilters({
    sampleRateHertz: 24000,
    pitchSemitones,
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

  if (opts.compare) {
    const sampleDir = path.resolve(process.cwd(), 'public/audio/tts/samples');
    fs.mkdirSync(sampleDir, { recursive: true });
    const count = opts.sample ?? 3;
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
          opts.rate,
          opts.pitch
        );
        wavToMasteredMp3(wav, outMp3, c.pitchSemitones);
        console.log(`Generated sample: public/audio/tts/samples/${segId}-${c.tag}.mp3`);
      }
    }
    return;
  }

  const outDir = path.resolve(process.cwd(), 'public/audio/tts');
  fs.mkdirSync(outDir, { recursive: true });
  const limit = opts.sample ? Math.min(opts.sample, cards.length) : cards.length;
  const effectivePitchSemitones =
    opts.pitchSemitones !== null ? opts.pitchSemitones : isChirp3HdVoice(opts.voice) ? -1.6 : 0;

  console.log(
    `Synthesizing ${limit}/${cards.length} Bulgyodaejeon clips via Google Cloud TTS ` +
      `(voice=${opts.voice}, rate=${opts.rate}, nativePitch=${isChirp3HdVoice(opts.voice) ? 'n/a' : opts.pitch}, ffmpegShift=${effectivePitchSemitones}st)...`
  );

  for (let i = 0; i < limit; i++) {
    const segId = `bd-${String(i + 1).padStart(2, '0')}`;
    const outMp3 = path.join(outDir, `${segId}.mp3`);
    if (!opts.force && fs.existsSync(outMp3)) {
      continue;
    }
    const wav = await synthesizeGcpWav(
      auth,
      cards[i].app_paraphrase.trim(),
      opts.voice,
      opts.rate,
      opts.pitch
    );
    wavToMasteredMp3(wav, outMp3, effectivePitchSemitones);
    console.log(`[${i + 1}/${limit}] Generated ${segId}.mp3`);
  }

  const totalManifest = writeManifest(outDir, opts.voice, effectivePitchSemitones);
  console.log(`Updated public/audio/tts/manifest.json (${totalManifest} files).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
