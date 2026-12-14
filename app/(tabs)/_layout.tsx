import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter, useSegments } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getLiquidGlassButtonStyle,
  LIQUID_RADIUS,
  OUTLINED_WHITE_TEXT_STYLE,
} from '../../src/components/theme';
import { useApp } from '../../src/features/app/AppProvider';

const ICON_OUTLINE_WEB =
  Platform.OS === 'web'
    ? ({
        filter: 'drop-shadow(0 0 1px #000000) drop-shadow(0 1px 3px rgba(0,0,0,0.9))',
      } as unknown as Record<string, unknown>)
    : undefined;

export default function TabLayout() {
  const {
    palette,
    strings,
    autoScrollRunning,
    meditationImmersive,
    stopAutoScroll,
    setAutoScrollSetupOpen,
  } = useApp();
  const router = useRouter();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const onScrollTab = segments[segments.length - 1] === 'scroll';
  const isDark = palette.mode === 'dark' || onScrollTab;
  // On Android 15+/16+ edge-to-edge (both 3-button and gesture nav), keep the tab bar
  // cleanly above the system navigation bar so every tab button stays fully tappable.
  const bottomInset = Math.max(insets.bottom, 0);
  const tabBarHeight = 68 + bottomInset;
  const tabBarPaddingBottom = 8 + bottomInset;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: onScrollTab ? '#FFFFFF' : palette.coral,
        tabBarInactiveTintColor: onScrollTab ? '#FFFFFF' : isDark ? '#97A39B' : '#7A766E',
        tabBarStyle: meditationImmersive
          ? { display: 'none' }
          : onScrollTab
            ? {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'transparent',
                borderTopWidth: 0,
                elevation: 0,
                shadowOpacity: 0,
                height: tabBarHeight,
                paddingBottom: tabBarPaddingBottom,
                paddingTop: 6,
              }
            : {
                backgroundColor: isDark ? '#161C17' : '#F7F5EE',
                borderTopColor: isDark ? '#273129' : '#E4E1D5',
                height: tabBarHeight,
                paddingBottom: tabBarPaddingBottom,
                paddingTop: 6,
              },
        tabBarLabelStyle: onScrollTab
          ? [
              {
                fontSize: 11,
                fontWeight: '700',
              },
              OUTLINED_WHITE_TEXT_STYLE,
            ]
          : {
              fontSize: 11,
              fontWeight: '700',
            },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: strings.tabs.today,
          tabBarAccessibilityLabel: strings.tabs.today,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={onScrollTab ? (ICON_OUTLINE_WEB as never) : undefined}>
              <Ionicons
                name={focused ? 'heart' : 'heart-outline'}
                size={size}
                color={onScrollTab ? '#FFFFFF' : typeof color === 'string' ? color : palette.coral}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: strings.tabs.plans,
          tabBarAccessibilityLabel: strings.tabs.plans,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={onScrollTab ? (ICON_OUTLINE_WEB as never) : undefined}>
              <Ionicons
                name={focused ? 'book' : 'book-outline'}
                size={size}
                color={onScrollTab ? '#FFFFFF' : typeof color === 'string' ? color : palette.coral}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="autoscroll"
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            if (autoScrollRunning) {
              stopAutoScroll();
              return;
            }
            setAutoScrollSetupOpen(true);
            router.push('/(tabs)/scroll');
          },
        }}
        options={{
          title: autoScrollRunning ? strings.autoScroll.tabActiveLabel : strings.autoScroll.tabLabel,
          tabBarAccessibilityLabel: autoScrollRunning
            ? strings.autoScroll.tabActiveLabel
            : strings.autoScroll.tabLabel,
          tabBarIcon: () => (
            <View
              style={[
                styles.scrollCircle,
                getLiquidGlassButtonStyle(autoScrollRunning ? 'primary' : 'darkGlass', isDark ? 'dark' : 'light'),
                {
                  borderColor: autoScrollRunning ? '#98E8B9' : 'rgba(255,255,255,0.45)',
                },
              ]}
            >
              <Ionicons
                name={autoScrollRunning ? 'pause' : 'flower-outline'}
                size={15}
                color="#FFFFFF"
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="scroll"
        options={{
          title: strings.tabs.scroll,
          tabBarAccessibilityLabel: strings.tabs.scroll,
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.scrollCircle,
                getLiquidGlassButtonStyle(focused ? 'primary' : 'darkGlass', isDark ? 'dark' : 'light'),
              ]}
            >
              <Ionicons name="chevron-up" size={17} color="#FFFFFF" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: strings.tabs.library,
          tabBarAccessibilityLabel: strings.tabs.library,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={onScrollTab ? (ICON_OUTLINE_WEB as never) : undefined}>
              <Ionicons
                name={focused ? 'library' : 'library-outline'}
                size={size}
                color={onScrollTab ? '#FFFFFF' : typeof color === 'string' ? color : palette.coral}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  scrollCircle: {
    width: 28,
    height: 28,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
