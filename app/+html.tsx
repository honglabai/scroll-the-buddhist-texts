import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <meta
          name="description"
          content="마음공덕 – 불교 명상과 힐링 (Mindful Merit) — 마음을 비우고, 공덕을 채우다. 하루 한 말씀, 하루 한 공덕. 만해 한용운의 『불교대전』 1,000선 명상 앱."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://maeumgongdeok.honglabai.com" />
        <meta property="og:title" content="마음공덕 · Mindful Merit — 마음을 비우고, 공덕을 채우다" />
        <meta
          property="og:description"
          content="하루 한 말씀, 하루 한 공덕. 만해 한용운의 『불교대전』과 함께하는 고요한 불교 명상과 힐링."
        />
        <meta property="og:image" content="https://maeumgongdeok.honglabai.com/og-image.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="마음공덕 · Mindful Merit" />
        <meta name="twitter:description" content="마음을 비우고, 공덕을 채우다 · Cultivate peace. Cultivate goodness." />
        <meta name="twitter:image" content="https://maeumgongdeok.honglabai.com/og-image.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-touch-fullscreen" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="마음공덕" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#F7F5EE" />
        <link rel="canonical" href="https://maeumgongdeok.honglabai.com" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=6" />
        <title>마음공덕 · Mindful Merit — 불교 명상과 힐링</title>
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
