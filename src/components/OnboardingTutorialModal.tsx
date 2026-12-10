import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AppLanguage } from '../domain/types';
import { useApp } from '../features/app/AppProvider';
import { BrandLotusMark } from './BrandLotusMark';
import { getLiquidGlassButtonStyle, KEEP_ALL_TEXT_PROPS, KEEP_ALL_TEXT_STYLE, LIQUID_RADIUS } from './theme';

export function OnboardingTutorialModal() {
  const {
    palette,
    appLanguage,
    strings,
    onboardingVisible,
    setAppLanguage,
    completeOnboarding,
  } = useApp();

  // Step 0 = Language selection; Steps 1..N = Tutorial guide slides
  const [step, setStep] = useState(0);
  const slides = strings.onboarding.slides;
  const totalSteps = 1 + slides.length;
  const isLastStep = step >= totalSteps - 1;
  const currentSlide = step > 0 ? slides[step - 1] : null;

  const serifFont = Platform.select({
    ios: 'AppleMyungjo',
    android: 'serif',
    web: appLanguage === 'en' ? '"Noto Serif", Georgia, serif' : '"Noto Serif KR", Georgia, serif',
  });

  const handleFinish = async () => {
    setStep(0);
    await completeOnboarding();
  };

  const handleSelectLanguage = async (lang: AppLanguage) => {
    await setAppLanguage(lang);
  };

  if (!onboardingVisible) return null;

  return (
    <Modal
      visible={onboardingVisible}
      animationType="fade"
      transparent
      onRequestClose={handleFinish}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.background,
              borderColor: palette.border,
            },
          ]}
        >
          {/* Top Bar: Step Indicator + Skip */}
          <View style={[styles.topBar, { borderBottomColor: palette.border }]}>
            <Text style={[styles.stepBadge, { color: palette.accent }]}>
              {strings.onboarding.stepIndicator(step + 1, totalSteps)}
            </Text>
            <Pressable
              onPress={handleFinish}
              accessibilityRole="button"
              accessibilityLabel={strings.onboarding.skipBtn}
              hitSlop={8}
            >
              <Text style={[styles.skipText, { color: palette.textSecondary }]}>
                {strings.onboarding.skipBtn}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {step === 0 ? (
              <View style={styles.welcomeWrap}>
                <BrandLotusMark size={58} />
                <Text
                  style={[
                    styles.brandHeading,
                    { color: palette.textPrimary, fontFamily: serifFont },
                  ]}
                >
                  마음공덕 · Mindful Merit
                </Text>
                <Text
                  {...KEEP_ALL_TEXT_PROPS}
                  style={[styles.brandSub, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
                >
                  {strings.onboarding.welcomeSub}
                </Text>

                <View style={[styles.langSection, { borderTopColor: palette.border }]}>
                  <Text style={[styles.langTitle, { color: palette.textPrimary }]}>
                    {strings.onboarding.chooseLangTitle}
                  </Text>
                  <Text
                    {...KEEP_ALL_TEXT_PROPS}
                    style={[styles.langDesc, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
                  >
                    {strings.onboarding.chooseLangDesc}
                  </Text>

                  <View style={styles.langBtnRow}>
                    {(
                      [
                        { id: 'ko', primary: '한국어', sub: 'Korean' },
                        { id: 'en', primary: 'English', sub: '영어' },
                      ] as { id: AppLanguage; primary: string; sub: string }[]
                    ).map((opt) => {
                      const active = appLanguage === opt.id;
                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() => handleSelectLanguage(opt.id)}
                          accessibilityRole="button"
                          accessibilityLabel={opt.primary}
                          style={[
                            styles.langBtn,
                            getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                          ]}
                        >
                          <Text
                            style={{
                              color: active ? '#FFFFFF' : palette.textPrimary,
                              fontSize: 15,
                              fontWeight: '800',
                            }}
                          >
                            {opt.primary}
                          </Text>
                          <Text
                            style={{
                              color: active ? 'rgba(255,255,255,0.85)' : palette.textSecondary,
                              fontSize: 11,
                              fontWeight: '600',
                              marginTop: 2,
                            }}
                          >
                            {opt.sub}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : currentSlide ? (
              <View style={styles.slideWrap}>
                <Text style={[styles.slideBadge, { color: palette.coral }]}>
                  {currentSlide.badge}
                </Text>
                <Text
                  {...KEEP_ALL_TEXT_PROPS}
                  style={[
                    styles.slideTitle,
                    KEEP_ALL_TEXT_STYLE,
                    { color: palette.textPrimary, fontFamily: serifFont },
                  ]}
                >
                  {currentSlide.title}
                </Text>
                <Text
                  {...KEEP_ALL_TEXT_PROPS}
                  style={[styles.slideDesc, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
                >
                  {currentSlide.desc}
                </Text>

                {/* Visual 6-Button Strip matching exact Scroll Right-Rail Order */}
                <View style={[styles.railPreviewStrip, { borderTopColor: palette.border }]}>
                  {(
                    [
                      { icon: 'share-social-outline', label: strings.shortCard.share },
                      { icon: 'musical-notes', label: strings.shortCard.bgmOn },
                      { icon: 'volume-medium-outline', label: strings.shortCard.listen },
                      { icon: 'heart-outline', label: strings.shortCard.like },
                      { icon: 'bookmark-outline', label: strings.shortCard.note },
                      { icon: 'book-outline', label: strings.shortCard.study },
                    ] as { icon: React.ComponentProps<typeof Ionicons>['name']; label: string }[]
                  ).map((btn) => (
                    <View key={btn.label} style={styles.railPreviewItem}>
                      <View
                        style={[
                          styles.railPreviewIcon,
                          getLiquidGlassButtonStyle('secondary', palette.mode),
                        ]}
                      >
                        <Ionicons name={btn.icon} size={15} color={palette.coral} />
                      </View>
                      <Text
                        style={[styles.railPreviewLabel, { color: palette.textPrimary }]}
                        numberOfLines={1}
                      >
                        {btn.label}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.itemsList}>
                  {currentSlide.items.map((item, idx) => (
                    <View
                      key={`${step}-${idx}`}
                      style={[
                        styles.guideRow,
                        { borderTopColor: palette.border },
                      ]}
                    >
                      <View
                        style={[
                          styles.guideIconWrap,
                          {
                            backgroundColor:
                              palette.mode === 'dark'
                                ? 'rgba(127, 160, 132, 0.2)'
                                : 'rgba(86, 114, 91, 0.12)',
                          },
                        ]}
                      >
                        <Ionicons
                          name={item.icon as React.ComponentProps<typeof Ionicons>['name']}
                          size={16}
                          color={palette.coral}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.guideLabel, { color: palette.textPrimary }]}>
                          {item.label}
                        </Text>
                        <Text
                          {...KEEP_ALL_TEXT_PROPS}
                          style={[
                            styles.guideDetail,
                            KEEP_ALL_TEXT_STYLE,
                            { color: palette.textSecondary },
                          ]}
                        >
                          {item.detail}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </ScrollView>

          {/* Dot Indicators */}
          <View style={styles.dotsRow}>
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <View
                key={`dot-${idx}`}
                style={[
                  styles.dot,
                  {
                    width: idx === step ? 18 : 6,
                    backgroundColor: idx === step ? palette.coral : palette.border,
                  },
                ]}
              />
            ))}
          </View>

          {/* Footer Navigation Buttons */}
          <View style={styles.footer}>
            {step > 0 ? (
              <Pressable
                onPress={() => setStep((s) => Math.max(0, s - 1))}
                accessibilityRole="button"
                accessibilityLabel={strings.onboarding.prevBtn}
                style={[
                  styles.navSecondaryBtn,
                  getLiquidGlassButtonStyle('secondary', palette.mode),
                ]}
              >
                <Text style={{ color: palette.textPrimary, fontSize: 13, fontWeight: '700' }}>
                  {strings.onboarding.prevBtn}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                if (isLastStep) {
                  void handleFinish();
                } else {
                  setStep((s) => Math.min(totalSteps - 1, s + 1));
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={isLastStep ? strings.onboarding.startBtn : strings.onboarding.nextBtn}
              style={[
                styles.navPrimaryBtn,
                getLiquidGlassButtonStyle('primary', palette.mode),
              ]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>
                {isLastStep ? strings.onboarding.startBtn : strings.onboarding.nextBtn}
              </Text>
              {!isLastStep && <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 18, 14, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stepBadge: {
    fontSize: 12,
    fontWeight: '700',
  },
  skipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
  },
  welcomeWrap: {
    alignItems: 'center',
    gap: 8,
  },
  brandHeading: {
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },
  brandSub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  langSection: {
    width: '100%',
    marginTop: 14,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  langTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  langDesc: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  langBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideWrap: {
    gap: 6,
  },
  slideBadge: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  slideTitle: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
  slideDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 8,
  },
  itemsList: {
    marginTop: 2,
  },
  railPreviewStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  railPreviewItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  railPreviewIcon: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railPreviewLabel: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  guideIconWrap: {
    width: 30,
    height: 30,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  guideDetail: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 1,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 4,
  },
  navSecondaryBtn: {
    minWidth: 78,
    height: 42,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  navPrimaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
});
