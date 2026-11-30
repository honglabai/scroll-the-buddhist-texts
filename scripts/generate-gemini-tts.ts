import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BulgyodaejeonCardRecord } from './import-bulgyodaejeon';

const MODEL = 'gemini-2.5-flash-preview-tts';
const VOICE_NAME = 'Charon';

async function synthesizeClip(apiKey: string, text: string): Promise<Buffer> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  const prompt = [
    '한국의 나지막하고 중후한 중저음 목소리의 노고승처럼, 아주 차분하고 고요하며 느린 호흡으로 다음 불경 말씀을 낭독해 주세요:',
    '',
    text,
  ].join('\n');

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: VOICE_NAME },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini TTS failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
  };
  const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!b64) throw new Error('Missing audio inlineData in Gemini TTS response');
  return Buffer.from(b64, 'base64');
}

function pcmToMp3(pcmBuf: Buffer, outMp3: string): void {
  const tmpPcm = `${outMp3}.pcm`;
  fs.writeFileSync(tmpPcm, pcmBuf);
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
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '64k',
    outMp3,
  ]);
  fs.unlinkSync(tmpPcm);
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!apiKey) {
    throw new Error('Set GEMINI_API_KEY or GOOGLE_API_KEY before running.');
  }

  const cardsPath = path.resolve(process.cwd(), 'assets/content/bulgyodaejeon-cards.json');
  const outDir = path.resolve(process.cwd(), 'public/audio/tts');
  fs.mkdirSync(outDir, { recursive: true });

  const cards = JSON.parse(fs.readFileSync(cardsPath, 'utf-8')) as BulgyodaejeonCardRecord[];
  for (let i = 0; i < cards.length; i++) {
    const segId = `bd-${String(i + 1).padStart(2, '0')}`;
    const outMp3 = path.join(outDir, `${segId}.mp3`);
    if (fs.existsSync(outMp3)) {
      continue;
    }
    const pcm = await synthesizeClip(apiKey, cards[i].app_paraphrase.trim());
    pcmToMp3(pcm, outMp3);
    console.log(`Generated ${segId}.mp3`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
