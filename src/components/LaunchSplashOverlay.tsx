import React, { useEffect, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useApp } from '../features/app/AppProvider';
import { BrandLotusMark } from './BrandLotusMark';
import { OUTLINED_WHITE_TEXT_STYLE } from './theme';

const LANDING_BUDDHA_SRC = require('../../assets/images/bd-buddha.jpg');

/**
 * Full-bleed 9:16 branded launch landing screen featuring the meditating Buddha
 * and pink lotus pond artwork, fading gracefully into the app once ready.
 */
export function LaunchSplashOverlay({ onFinish }: { onFinish?: () => void }) {
  const { ready, appLanguage, strings, reduceMotionEffective } = useApp();
  const [visible, setVisible] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!ready || !visible) return;

    const holdMs = reduceMotionEffective ? 120 : 850;
    const fadeMs = reduceMotionEffective ? 120 : 420;

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: fadeMs,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => {
        setVisible(false);
        onFinish?.();
      });
    }, holdMs);

    return () => clearTimeout(timer);
  }, [ready, visible, reduceMotionEffective, opacity, onFinish]);

  if (!visible) return null;

  const serifFont = Platform.select({
    ios: 'AppleMyungjo',
    android: 'serif',
    web: appLanguage === 'en' ? '"Noto Serif", Georgia, serif' : '"Noto Serif KR", Georgia, serif',
  });

  return (
    <Animated.View
      style={[styles.overlay, { opacity }]}
      pointerEvents={ready ? 'auto' : 'auto'}
    >
      <Pressable
        style={styles.stage}
        onPress={() => {
          if (ready) {
            setVisible(false);
            onFinish?.();
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={strings.appName}
      >
        <Image
          source={LANDING_BUDDHA_SRC}
          style={styles.bgImage}
          resizeMode="cover"
        />
        {Platform.OS === 'web' ? (
          <View
            pointerEvents="none"
            style={[
              styles.scrim,
              {
                backgroundImage:
                  'linear-gradient(180deg, rgba(22,34,27,0.12) 0%, rgba(22,34,27,0.06) 45%, rgba(16,26,20,0.72) 100%)',
              } as unknown as Record<string, unknown>,
            ]}
          />
        ) : (
          <View pointerEvents="none" style={[styles.scrim, { backgroundColor: 'rgba(18, 28, 22, 0.24)' }]} />
        )}

        <View style={styles.bottomBrand}>
          <BrandLotusMark size={52} />
          <Text
            style={[
              styles.title,
              OUTLINED_WHITE_TEXT_STYLE,
              { fontFamily: serifFont },
            ]}
          >
            {strings.appName}
          </Text>
          <Text style={[styles.slogan, OUTLINED_WHITE_TEXT_STYLE]}>
            {strings.brandSlogan}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    backgroundColor: '#293F32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    width: '100%',
    maxWidth: 500,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomBrand: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 64,
    gap: 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 4,
  },
  slogan: {
    color: 'rgba(247, 245, 238, 0.94)',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
