import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchSplashOverlay } from '../src/components/LaunchSplashOverlay';
import { OnboardingTutorialModal } from '../src/components/OnboardingTutorialModal';
import { VerseAlarmPopup } from '../src/components/VerseAlarmPopup';
import { AppProvider, useApp } from '../src/features/app/AppProvider';

function RootNavigator() {
  const { palette, ready, settings } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const handledLaunchRef = useRef(false);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (!ready || handledLaunchRef.current) return;
    handledLaunchRef.current = true;
    // On normal launches after initial onboarding, land directly on the Scroll screen.
    if (settings.onboardingCompleted && (pathname === '/' || pathname === '/index')) {
      router.replace('/(tabs)/scroll');
    }
  }, [ready, settings.onboardingCompleted, pathname, router]);

  return (
    <>
      <StatusBar style={palette.mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="saved" />
        <Stack.Screen name="my" />
      </Stack>
      {splashDone && <OnboardingTutorialModal />}
      <VerseAlarmPopup />
      <LaunchSplashOverlay onFinish={() => setSplashDone(true)} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
