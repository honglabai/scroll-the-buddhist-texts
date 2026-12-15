import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(distDir) || !fs.existsSync(indexPath)) {
  throw new Error('dist/index.html not found. Run expo export --platform web first.');
}

// 1. Copy public/ PWA assets (including subdirectories like audio/) to dist/, excluding temporary audition samples
if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, distDir, {
    recursive: true,
    force: true,
    filter: (src) => !src.includes(`${path.sep}tts${path.sep}samples`),
  });
}
const distSamplesDir = path.join(distDir, 'audio', 'tts', 'samples');
if (fs.existsSync(distSamplesDir)) {
  fs.rmSync(distSamplesDir, { recursive: true, force: true });
}

// 2. Enhance all exported dist/*.html files for standalone full-screen mobile & desktop PWA launch
const pwaStyleAndSw = `
    <style id="pwa-fullscreen">
      html, body {
        width: 100%;
        height: 100dvh;
        min-height: -webkit-fill-available;
        background-color: #293F32;
        background-image: url('/landing-splash.jpg?v=9');
        background-position: center;
        background-size: cover;
        background-repeat: no-repeat;
        overscroll-behavior-y: none;
        overflow: hidden;
        margin: 0;
        padding: 0;
      }
      #root {
        width: 100%;
        height: 100dvh;
        min-height: -webkit-fill-available;
      }
    </style>
`;

const pwaHeadTags = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-touch-fullscreen" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="마음공덕" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="theme-color" content="#F7F5EE" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=9" />
    ${pwaStyleAndSw}
`;

const swRegisterScript = `
  <script>
    window.__dharmaDeferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      window.__dharmaDeferredPrompt = e;
      window.dispatchEvent(new Event('dharma-install-ready'));
    });
    window.addEventListener('appinstalled', function () {
      window.__dharmaDeferredPrompt = null;
      window.dispatchEvent(new Event('dharma-app-installed'));
    });
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
      });
    }
  </script>
`;

for (const entry of fs.readdirSync(distDir)) {
  if (!entry.endsWith('.html')) continue;
  const htmlFile = path.join(distDir, entry);
  let html = fs.readFileSync(htmlFile, 'utf-8');

  html = html.replace('<html lang="en">', '<html lang="ko">');
  // Preserve pinch-to-zoom accessibility on web (avoid maximum-scale=1 / user-scalable=no)
  html = html.replace(
    /<meta name="viewport" content="[^"]*"\s*\/?>/i,
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />'
  );

  if (!html.includes('id="pwa-fullscreen"')) {
    const injectBlock = html.includes('rel="manifest"') ? pwaStyleAndSw : pwaHeadTags;
    html = html.replace('</head>', `${injectBlock}\n  </head>`);
  }

  if (!html.includes('navigator.serviceWorker.register')) {
    html = html.replace('</body>', `${swRegisterScript}\n  </body>`);
  }

  fs.writeFileSync(htmlFile, html, 'utf-8');
}

// 3. Build deterministic precache manifest for offline PWA startup (Expo JS/CSS/fonts/core images, excluding /audio/)
function walkDir(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

const staticBundles = walkDir(path.join(distDir, '_expo', 'static'))
  .filter((f) => !f.endsWith('.map'))
  .map((f) => '/' + path.relative(distDir, f).split(path.sep).join('/'));

const precacheSet = new Set<string>([
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/landing-splash.jpg?v=9',
  '/icon-192.png?v=9',
  '/icon-512.png?v=9',
  '/icon-maskable-192.png?v=9',
  '/icon-maskable-512.png?v=9',
  '/apple-touch-icon.png?v=9',
  ...staticBundles,
]);
const precacheAssets = Array.from(precacheSet).sort();

const hash = crypto.createHash('sha256');
for (const assetUrl of precacheAssets) {
  const cleanRel = assetUrl.split('?')[0].replace(/^\//, '');
  const diskPath = cleanRel ? path.join(distDir, cleanRel) : indexPath;
  const size = fs.existsSync(diskPath) ? fs.statSync(diskPath).size : 0;
  hash.update(`${assetUrl}:${size}\n`);
}
const buildHash = hash.digest('hex').slice(0, 10);

const distSwPath = path.join(distDir, 'sw.js');
if (fs.existsSync(distSwPath)) {
  let swSource = fs.readFileSync(distSwPath, 'utf-8');
  swSource = swSource.replace('__PRECACHE_BUILD_HASH__', buildHash);
  swSource = swSource.replace(
    /\/\*__PRECACHE_ASSETS__\*\/\s*\[[\s\S]*?\];/,
    `${JSON.stringify(precacheAssets, null, 2)};`
  );
  fs.writeFileSync(distSwPath, swSource, 'utf-8');
}

console.log(
  `Prepared dist/ with full-screen PWA manifest, icons, service worker (${precacheAssets.length} precached assets, hash ${buildHash}), and accessible viewport.`
);
