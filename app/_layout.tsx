import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppTopHeader } from '../src/components/AppTopHeader';
import { LaunchSplashOverlay } from '../src/components/LaunchSplashOverlay';
import { OnboardingTutorialModal } from '../src/components/OnboardingTutorialModal';
import { VerseAlarmPopup } from '../src/components/VerseAlarmPopup';
import { AppProvider, useApp } from '../src/features/app/AppProvider';

function RootNavigator() {
  const { palette, ready } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const handledLaunchRef = useRef(false);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (!ready || handledLaunchRef.current) return;
    handledLaunchRef.current = true;
    // Always land directly on the Scroll screen (language is auto-detected from OS locale;
    // on first launch the interactive spotlight tutorial runs right over the Scroll screen).
    if (pathname === '/' || pathname === '/index') {
      router.replace('/(tabs)/scroll');
    }
  }, [ready, pathname, router]);

  const onScrollTab = pathname.includes('/scroll');

  return (
    <View style={[styles.root, { backgroundColor: onScrollTab ? '#12211A' : palette.background }]}>
      <StatusBar style={palette.mode === 'dark' || onScrollTab ? 'light' : 'dark'} />
      <AppTopHeader />
      <View style={styles.contentWrap}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="saved" />
          <Stack.Screen name="my" />
        </Stack>
      </View>
      {splashDone && <OnboardingTutorialModal />}
      <VerseAlarmPopup />
      <LaunchSplashOverlay onFinish={() => setSplashDone(true)} />
    </View>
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  contentWrap: {
    flex: 1,
  },
});
