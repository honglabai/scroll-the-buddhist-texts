import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OnboardingTutorialModal } from '../src/components/OnboardingTutorialModal';
import { AppProvider, useApp } from '../src/features/app/AppProvider';

function RootNavigator() {
  const { palette } = useApp();
  return (
    <>
      <StatusBar style={palette.mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="saved" />
        <Stack.Screen name="my" />
      </Stack>
      <OnboardingTutorialModal />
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
