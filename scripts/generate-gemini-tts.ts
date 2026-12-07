import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BulgyodaejeonCardRecord } from './import-bulgyodaejeon';

const MODEL = 'gemini-2.5-flash-preview-tts';
const DEFAULT_VOICE = 'Charon';
const DEFAULT_PITCH_SEMITONES = -1.8;

interface CliOptions {
  sample: number | null;
  voice: string;
  pitchSemitones: number;
  force: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  let sample: number | null = null;
  let voice = DEFAULT_VOICE;
  let pitchSemitones = DEFAULT_PITCH_SEMITONES;
  let force = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--sample' && argv[i + 1]) {
      sample = Math.max(1, Number.parseInt(argv[++i], 10) || 3);
    } else if (arg === '--voice' && argv[i + 1]) {
      voice = argv[++i];
    } else if (arg === '--pitch-semitones' && argv[i + 1]) {
      const parsed = Number.parseFloat(argv[++i]);
      if (Number.isFinite(parsed)) pitchSemitones = parsed;
    } else if (arg === '--force') {
      force = true;
    }
  }
  return { sample, voice, pitchSemitones, force };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function synthesizeClip(
  apiKey: string,
  text: string,
  voiceName: string
): Promise<Buffer> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  const prompt = [
    '한국의 나지막하고 중후한 중저음 바리톤 목소리의 노고승처럼, 아주 차분하고 고요하며 깊은 호흡으로 다음 불경 말씀을 또박또박 낭독해 주세요:',
    '',
    text,
  ].join('\n');

  let lastErr: Error | null = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
      };
      const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) throw new Error('Missing audio inlineData in Gemini TTS response');
      return Buffer.from(b64, 'base64');
    }

    const errText = await res.text();
    lastErr = new Error(`Gemini TTS failed (${res.status}): ${errText}`);
    if (res.status === 429 || res.status >= 500) {
      const waitMs = 1500 * Math.pow(2, attempt - 1);
      console.warn(`Retry ${attempt}/4 after ${waitMs}ms (${res.status})...`);
      await sleep(waitMs);
      continue;
    }
    throw lastErr;
  }

  throw lastErr ?? new Error('Gemini TTS failed after retries');
}

function pcmToMasteredMp3(pcmBuf: Buffer, outMp3: string, pitchSemitones: number): void {
  const tmpPcm = `${outMp3}.pcm`;
  fs.writeFileSync(tmpPcm, pcmBuf);

  const filters: string[] = [];
  if (Math.abs(pitchSemitones) > 0.05) {
    const factor = Math.pow(2, pitchSemitones / 12);
    const shiftedRate = Math.round(24000 * factor);
    const tempoComp = Number((1 / factor).toFixed(4));
    filters.push(`asetrate=${shiftedRate}`, 'aresample=24000', `atempo=${tempoComp}`);
  }
  // Warm deep baritone mastering: gentle low-end warmth, tame harsh sibilance, normalize loudness
  filters.push(
    'equalizer=f=130:t=q:w=1.0:g=3.5',
    'equalizer=f=4500:t=q:w=1.2:g=-2.5',
    'loudnorm=I=-16:TP=-1.5:LRA=11'
  );

  execFileSync('ffmpeg', [
    '-y',
    '-f',
    's16le',
    '-ar',
    '24000',
    '-ac',
    '1',
    '-i',
    tmpPcm,
    '-af',
    filters.join(','),
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '56k',
    outMp3,
  ]);
  fs.unlinkSync(tmpPcm);
}

function writeManifest(outDir: string, voice: string, pitchSemitones: number): number {
  const files = fs
    .readdirSync(outDir)
    .filter((f) => f.endsWith('.mp3'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const manifest = {
    version: 1,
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
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!apiKey) {
    throw new Error('Set GEMINI_API_KEY or GOOGLE_API_KEY before running.');
  }

  const cardsPath = path.resolve(process.cwd(), 'assets/content/bulgyodaejeon-cards.json');
  const outDir = path.resolve(process.cwd(), 'public/audio/tts');
  fs.mkdirSync(outDir, { recursive: true });

  const cards = JSON.parse(fs.readFileSync(cardsPath, 'utf-8')) as BulgyodaejeonCardRecord[];
  const limit = opts.sample ? Math.min(opts.sample, cards.length) : cards.length;

  console.log(
    `Synthesizing ${limit}/${cards.length} Bulgyodaejeon clips (voice=${opts.voice}, pitch=${opts.pitchSemitones}st)...`
  );

  for (let i = 0; i < limit; i++) {
    const segId = `bd-${String(i + 1).padStart(2, '0')}`;
    const outMp3 = path.join(outDir, `${segId}.mp3`);
    if (!opts.force && fs.existsSync(outMp3)) {
      continue;
    }
    const pcm = await synthesizeClip(apiKey, cards[i].app_paraphrase.trim(), opts.voice);
    pcmToMasteredMp3(pcm, outMp3, opts.pitchSemitones);
    console.log(`[${i + 1}/${limit}] Generated ${segId}.mp3`);
  }

  const totalManifest = writeManifest(outDir, opts.voice, opts.pitchSemitones);
  console.log(`Updated public/audio/tts/manifest.json (${totalManifest} files).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
