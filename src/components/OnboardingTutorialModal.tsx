import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  computeTutorialSpotlightRect,
  type SpotlightRect,
  type TourStepId,
} from '../domain/tutorialLayout';
import { useApp } from '../features/app/AppProvider';
import {
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
} from './theme';

type ArrowDir = 'up' | 'down' | 'right';

function getArrowDir(id: TourStepId): ArrowDir {
  if (id === 'settings' || id === 'picker') return 'up';
  if (id === 'tabToday' || id === 'tabPlans' || id === 'tabMeditate' || id === 'tabLibrary') {
    return 'down';
  }
  return 'right';
}

function queryWebButtonRect(
  id: TourStepId,
  labels: string[],
  viewportHeight: number
): SpotlightRect | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  const isBottomTab =
    id === 'tabToday' || id === 'tabPlans' || id === 'tabMeditate' || id === 'tabLibrary';
  const isTopBar = id === 'settings' || id === 'picker';

  for (const label of labels) {
    const escaped = label.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const nodes = Array.from(document.querySelectorAll(`[aria-label="${escaped}"]`));
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.width < 12 || rect.height < 12) continue;
      if (isBottomTab && rect.top < viewportHeight - 160) continue;
      if (isTopBar && rect.top > 180) continue;
      if (!isBottomTab && !isTopBar && (rect.top < 120 || rect.top > viewportHeight - 70)) continue;
      return {
        x: Math.round(rect.left),
        y: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    }
  }
  return null;
}

export function OnboardingTutorialModal() {
  const { palette, strings, onboardingVisible, completeOnboarding } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const windowDims = useWindowDimensions();

  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null);
  const [tourIndex, setTourIndex] = useState(0);
  const [measuredRect, setMeasuredRect] = useState<SpotlightRect | null>(null);
  const [arrowAnim] = useState(() => new Animated.Value(0));

  const width = stageSize?.width ?? windowDims.width;
  const height = stageSize?.height ?? windowDims.height;

  const tourSteps = strings.onboarding.tourSteps;
  const currentTourStep = tourSteps[tourIndex] ?? tourSteps[0];
  const isLastTourStep = tourIndex >= tourSteps.length - 1;

  // Ensure the live Scroll screen is shown underneath immediately when onboarding opens
  useEffect(() => {
    if (!onboardingVisible) return;
    if (!pathname.includes('/scroll')) {
      router.replace('/(tabs)/scroll');
    }
  }, [onboardingVisible, pathname, router]);

  // Gentle arrow bounce animation during interactive tour
  useEffect(() => {
    if (!onboardingVisible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowAnim, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(arrowAnim, {
          toValue: 0,
          duration: 520,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [arrowAnim, onboardingVisible]);

  // Map each tour step to its candidate accessibilityLabels on the live Scroll screen
  const candidateLabels = useMemo<Record<TourStepId, string[]>>(
    () => ({
      settings: [strings.tabs.my],
      picker: [strings.scrollUi.pickerTitle],
      share: [strings.card.forward],
      music: [strings.shortCard.bgmTurnOn, strings.shortCard.bgmTurnOff],
      listen: [strings.card.ttsPlay, strings.card.ttsStop],
      like: [strings.card.like, strings.card.liked],
      memo: [strings.card.note],
      study: [strings.study.title],
      tabToday: [strings.tabs.today],
      tabPlans: [strings.tabs.plans],
      tabMeditate: [strings.autoScroll.tabLabel, strings.autoScroll.tabActiveLabel],
      tabLibrary: [strings.tabs.library],
    }),
    [strings]
  );

  // Measure live target button on Web whenever tour step or viewport changes
  useEffect(() => {
    if (!onboardingVisible || !currentTourStep) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const found = queryWebButtonRect(
        currentTourStep.id,
        candidateLabels[currentTourStep.id],
        height
      );
      setMeasuredRect(found);
    };
    const t1 = setTimeout(measure, 80);
    const t2 = setTimeout(measure, 320);
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [candidateLabels, currentTourStep, height, onboardingVisible, pathname, width]);

  const handleFinish = async () => {
    setTourIndex(0);
    setMeasuredRect(null);
    await completeOnboarding();
  };

  const handleNextTour = () => {
    if (isLastTourStep) {
      void handleFinish();
    } else {
      setTourIndex((i) => Math.min(tourSteps.length - 1, i + 1));
    }
  };

  const handlePrevTour = () => {
    if (tourIndex > 0) {
      setTourIndex((i) => Math.max(0, i - 1));
    }
  };

  if (!onboardingVisible || !currentTourStep) return null;

  const safeBottom = Math.max(insets.bottom, 0);
  const targetRect =
    measuredRect ??
    computeTutorialSpotlightRect(currentTourStep.id, width, height, insets.top, safeBottom);
  const pad = 6;
  const spotLeft = Math.max(2, targetRect.x - pad);
  const spotTop = Math.max(2, targetRect.y - pad);
  const spotRight = Math.min(width - 2, targetRect.x + targetRect.width + pad);
  const spotBottom = Math.min(height - 2, targetRect.y + targetRect.height + pad);
  const spotW = Math.max(24, spotRight - spotLeft);
  const spotH = Math.max(24, spotBottom - spotTop);
  const spotCenterX = spotLeft + spotW / 2;
  const spotCenterY = spotTop + spotH / 2;

  const arrowDir = getArrowDir(currentTourStep.id);
  const arrowShift = arrowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 6],
  });

  // Compute tooltip box placement cleanly without clipping above system navigation bar
  const tooltipHorizontalMargin = 14;
  const tooltipCardW =
    arrowDir === 'right'
      ? Math.min(258, Math.max(196, spotLeft - 38 - tooltipHorizontalMargin))
      : Math.min(316, width - tooltipHorizontalMargin * 2);

  let tooltipLeft = tooltipHorizontalMargin;
  let tooltipTop: number | undefined;
  let tooltipBottom: number | undefined;

  if (arrowDir === 'up') {
    tooltipLeft = Math.max(
      tooltipHorizontalMargin,
      Math.min(width - tooltipCardW - tooltipHorizontalMargin, spotCenterX - tooltipCardW / 2)
    );
    tooltipTop = Math.min(height - 210 - safeBottom, spotBottom + 34);
  } else if (arrowDir === 'down') {
    tooltipLeft = Math.max(
      tooltipHorizontalMargin,
      Math.min(width - tooltipCardW - tooltipHorizontalMargin, spotCenterX - tooltipCardW / 2)
    );
    tooltipBottom = Math.max(88 + safeBottom, height - spotTop + 34);
  } else {
    // 'right' — place tooltip cleanly to the left of the right-side action rail
    tooltipLeft = Math.max(tooltipHorizontalMargin, spotLeft - 36 - tooltipCardW);
    const estTooltipH = 152;
    tooltipTop = Math.max(
      Math.max(insets.top, 6) + 56,
      Math.min(height - 86 - safeBottom - estTooltipH, spotCenterY - estTooltipH / 2)
    );
  }

  return (
    <Modal
      visible
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleFinish}
    >
      <View
        style={styles.tourRoot}
        onLayout={(e) => {
          const { width: w, height: h } = e.nativeEvent.layout;
          if (w > 100 && h > 200) {
            setStageSize((prev) =>
              prev && Math.abs(prev.width - w) < 1 && Math.abs(prev.height - h) < 1
                ? prev
                : { width: w, height: h }
            );
          }
        }}
      >
        {/* 4-Panel Spotlight Cutout Scrim (tapping dimmed area advances) */}
        <Pressable
          onPress={handleNextTour}
          style={[styles.scrimPanel, { top: 0, left: 0, right: 0, height: spotTop }]}
          accessibilityRole="button"
          accessibilityLabel={strings.onboarding.nextBtn}
        />
        <Pressable
          onPress={handleNextTour}
          style={[styles.scrimPanel, { top: spotBottom, left: 0, right: 0, bottom: 0 }]}
          accessibilityRole="button"
          accessibilityLabel={strings.onboarding.nextBtn}
        />
        <Pressable
          onPress={handleNextTour}
          style={[styles.scrimPanel, { top: spotTop, left: 0, width: spotLeft, height: spotH }]}
          accessibilityRole="button"
          accessibilityLabel={strings.onboarding.nextBtn}
        />
        <Pressable
          onPress={handleNextTour}
          style={[styles.scrimPanel, { top: spotTop, left: spotRight, right: 0, height: spotH }]}
          accessibilityRole="button"
          accessibilityLabel={strings.onboarding.nextBtn}
        />

        {/* Highlight Ring Around Exact Button */}
        <Pressable
          onPress={handleNextTour}
          style={[
            styles.spotRing,
            {
              left: spotLeft,
              top: spotTop,
              width: spotW,
              height: spotH,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={currentTourStep.title}
        />

        {/* Animated Directional Arrow Pointing Directly at the Button */}
        {arrowDir === 'up' && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.arrowBadge,
              {
                left: Math.max(12, Math.min(width - 42, spotCenterX - 15)),
                top: spotBottom + 4,
                transform: [{ translateY: arrowShift }],
              },
            ]}
          >
            <Ionicons name="arrow-up" size={20} color="#18221A" />
          </Animated.View>
        )}

        {arrowDir === 'down' && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.arrowBadge,
              {
                left: Math.max(12, Math.min(width - 42, spotCenterX - 15)),
                top: spotTop - 32,
                transform: [{ translateY: Animated.multiply(arrowShift, -1) }],
              },
            ]}
          >
            <Ionicons name="arrow-down" size={20} color="#18221A" />
          </Animated.View>
        )}

        {arrowDir === 'right' && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.arrowBadge,
              {
                left: spotLeft - 32,
                top: Math.max(16, Math.min(height - 46 - safeBottom, spotCenterY - 15)),
                transform: [{ translateX: Animated.multiply(arrowShift, -1) }],
              },
            ]}
          >
            <Ionicons name="arrow-forward" size={20} color="#18221A" />
          </Animated.View>
        )}

        {/* Floating Callout Tooltip Card */}
        <View
          style={[
            styles.tooltipCard,
            {
              width: tooltipCardW,
              left: tooltipLeft,
              ...(tooltipTop !== undefined ? { top: tooltipTop } : {}),
              ...(tooltipBottom !== undefined ? { bottom: tooltipBottom } : {}),
              backgroundColor: palette.card,
              borderColor: '#E5C67A',
            },
          ]}
        >
          <View style={styles.tooltipTopRow}>
            <Text style={[styles.tooltipStep, { color: palette.primary }]}>
              {strings.onboarding.stepIndicator(tourIndex + 1, tourSteps.length)}
            </Text>
            <Pressable
              onPress={handleFinish}
              accessibilityRole="button"
              accessibilityLabel={strings.onboarding.skipBtn}
              hitSlop={8}
            >
              <Text style={[styles.tooltipSkip, { color: palette.textSecondary }]}>
                {strings.onboarding.skipBtn}
              </Text>
            </Pressable>
          </View>

          <View style={styles.tooltipTitleRow}>
            <View style={[styles.tooltipIconWrap, { backgroundColor: palette.highlightBg }]}>
              <Ionicons
                name={currentTourStep.icon as React.ComponentProps<typeof Ionicons>['name']}
                size={16}
                color={palette.primary}
              />
            </View>
            <Text style={[styles.tooltipTitle, { color: palette.textPrimary }]} numberOfLines={1}>
              {currentTourStep.title}
            </Text>
          </View>

          <Text
            {...KEEP_ALL_TEXT_PROPS}
            style={[styles.tooltipDesc, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
          >
            {currentTourStep.desc}
          </Text>

          <View style={styles.tooltipFooter}>
            {tourIndex > 0 && (
              <Pressable
                onPress={handlePrevTour}
                accessibilityRole="button"
                accessibilityLabel={strings.onboarding.prevBtn}
                style={[styles.tooltipPrevBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
              >
                <Text style={{ color: palette.textPrimary, fontSize: 12.5, fontWeight: '700' }}>
                  {strings.onboarding.prevBtn}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleNextTour}
              accessibilityRole="button"
              accessibilityLabel={isLastTourStep ? strings.onboarding.startBtn : strings.onboarding.nextBtn}
              style={[styles.tooltipNextBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                {isLastTourStep ? strings.onboarding.startBtn : strings.onboarding.nextBtn}
              </Text>
              {!isLastTourStep && <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tourRoot: {
    flex: 1,
    position: 'relative',
  },
  scrimPanel: {
    position: 'absolute',
    backgroundColor: 'rgba(9, 14, 11, 0.72)',
  },
  spotRing: {
    position: 'absolute',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E8CC88',
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 0 0 3px rgba(232, 204, 136, 0.28), 0 0 14px rgba(232, 204, 136, 0.55)',
        } as unknown as Record<string, unknown>)
      : {}),
  },
  arrowBadge: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8CC88',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.45)',
        } as unknown as Record<string, unknown>)
      : {}),
  },
  tooltipCard: {
    position: 'absolute',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 8,
    zIndex: 25,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
        } as unknown as Record<string, unknown>)
      : {}),
  },
  tooltipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tooltipStep: {
    fontSize: 11.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  tooltipSkip: {
    fontSize: 12,
    fontWeight: '600',
  },
  tooltipTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tooltipIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltipTitle: {
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  tooltipDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  tooltipFooter: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  tooltipPrevBtn: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltipNextBtn: {
    flex: 1,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
