import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../features/app/AppProvider';
import { BrandLotusMark } from './BrandLotusMark';
import {
  getLiquidGlassButtonStyle,
  LIQUID_RADIUS,
  OUTLINED_WHITE_TEXT_STYLE,
} from './theme';

export const APP_TOP_HEADER_CONTENT_HEIGHT = 48;

const ICON_OUTLINE_WEB =
  Platform.OS === 'web'
    ? ({
        filter: 'drop-shadow(0 0 1px #000000) drop-shadow(0 1px 3px rgba(0,0,0,0.85))',
      } as unknown as Record<string, unknown>)
    : undefined;

export function AppTopHeader() {
  const { palette, strings, meditationImmersive } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  // Hide top bar during immersive meditation mode, matching the bottom tab bar
  if (meditationImmersive) {
    return null;
  }

  const onScrollTab = pathname.includes('/scroll');
  const onMyPage = pathname === '/my';
  const onSavedPage = pathname === '/saved';
  const isDark = palette.mode === 'dark';

  const handleBrandPress = () => {
    if (onMyPage || onSavedPage) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/scroll');
      }
      return;
    }
    if (!onScrollTab) {
      router.push('/(tabs)/scroll');
    }
  };

  const handleSettingsPress = () => {
    if (onMyPage) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/scroll');
      }
      return;
    }
    router.push('/my');
  };

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: Math.max(insets.top, 6),
        },
        onScrollTab
          ? styles.barOverlay
          : {
              backgroundColor: isDark ? '#161C17' : '#F7F5EE',
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: isDark ? '#273129' : '#E4E1D5',
            },
      ]}
    >
      <View style={styles.innerRow}>
        <Pressable
          onPress={handleBrandPress}
          style={styles.brandGroup}
          accessibilityRole="button"
          accessibilityLabel={strings.appName}
        >
          <BrandLotusMark size={APP_TOP_HEADER_CONTENT_HEIGHT} />
          <View style={styles.titleCol}>
            <Text
              allowFontScaling={false}
              style={[
                styles.brandTitle,
                onScrollTab ? OUTLINED_WHITE_TEXT_STYLE : { color: palette.textPrimary },
              ]}
              numberOfLines={1}
            >
              {strings.appName}
            </Text>
            <Text
              allowFontScaling={false}
              style={[
                styles.brandSub,
                onScrollTab ? [styles.brandSubOverlay, OUTLINED_WHITE_TEXT_STYLE] : { color: palette.textSecondary },
              ]}
              numberOfLines={1}
            >
              {strings.brandSubSlogan}
            </Text>
          </View>
        </Pressable>

        <View style={styles.rightActions}>
          {(onMyPage || onSavedPage) && (
            <Pressable
              onPress={handleBackPress}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={[styles.iconBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Ionicons name="arrow-back" size={18} color={palette.textPrimary} />
            </Pressable>
          )}

          <Pressable
            onPress={handleSettingsPress}
            accessibilityRole="button"
            accessibilityLabel={strings.tabs.my}
            style={[
              styles.iconBtn,
              onScrollTab
                ? getLiquidGlassButtonStyle('darkGlass', 'dark')
                : getLiquidGlassButtonStyle(onMyPage ? 'primary' : 'secondary', palette.mode),
            ]}
          >
            <View style={onScrollTab ? (ICON_OUTLINE_WEB as never) : undefined}>
              <Ionicons
                name={onMyPage ? 'settings' : 'settings-outline'}
                size={19}
                color={onScrollTab || onMyPage ? '#FFFFFF' : palette.textPrimary}
              />
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    paddingHorizontal: 14,
    paddingBottom: 0,
  },
  barOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 45,
    backgroundColor: 'transparent',
  },
  innerRow: {
    height: APP_TOP_HEADER_CONTENT_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    lineHeight: 20,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 14,
  },
  brandSubOverlay: {
    opacity: 0.92,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
