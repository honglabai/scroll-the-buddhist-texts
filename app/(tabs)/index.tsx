import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLotusMark } from '../../src/components/BrandLotusMark';
import { PageBgPickerModal } from '../../src/components/PageBgPickerModal';
import { ARTWORK_PRESETS, resolvePageArtwork } from '../../src/components/pageArtworks';
import { getLiquidGlassButtonStyle, LIQUID_RADIUS, MIN_TOUCH_SIZE } from '../../src/components/theme';
import { TOPICS } from '../../src/domain/readingRules';
import { useApp } from '../../src/features/app/AppProvider';
import {
  getLocalizedSourceRef,
  getLocalizedTopicLabel,
  getLocalizedWorkTitle,
} from '../../src/i18n/strings';

function formatTodayDate(lang: 'ko' | 'en'): string {
  const now = new Date();
  if (lang === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[now.getMonth()]} ${now.getDate()}`;
  }
  return `${now.getMonth() + 1}월 ${now.getDate()}일`;
}

export default function TodayScreen() {
  const router = useRouter();
  const {
    ready,
    error,
    palette,
    appLanguage,
    strings,
    settings,
    currentWork,
    feedItems,
    currentSegmentIndex,
    bookmarks,
    notes,
    readEventsCount,
    canInstallPwa,
    isStandalonePwa,
    promptPwaInstall,
    selectTopicFeed,
  } = useApp();

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);

  const dateLabel = useMemo(() => formatTodayDate(appLanguage), [appLanguage]);
  const isDark = palette.mode === 'dark';
  const heroArtSource = resolvePageArtwork('today', settings, currentWork?.id).source;
  const plansTileArtSource = resolvePageArtwork('plans', settings).source;
  const topicsTileArtSource = ARTWORK_PRESETS['bamboo-path'].source;

  if (!ready) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.coral} />
        <Text style={{ color: palette.textSecondary, marginTop: 12 }}>{strings.home.loading}</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: palette.background }]}>
        <Text style={{ color: palette.danger, fontSize: 16, fontWeight: '700' }}>
          {strings.home.errorTitle}
        </Text>
        <Text style={{ color: palette.textPrimary, marginTop: 8 }}>{error}</Text>
      </SafeAreaView>
    );
  }

  const currentItem = feedItems[currentSegmentIndex] ?? feedItems[0];
  const fullWorkTitle = currentWork ? getLocalizedWorkTitle(currentWork, appLanguage) : strings.appName;
  const shortWorkTitle = fullWorkTitle.replace(/\s*\(.*\)/, '');
  const resumeRef = currentItem ? getLocalizedSourceRef(currentItem.segment, appLanguage) : shortWorkTitle;
  const progressPct =
    feedItems.length > 0 ? Math.min(100, Math.round(((currentSegmentIndex + 1) / feedItems.length) * 100)) : 0;

  const serifTitleFont = Platform.select({
    ios: 'AppleMyungjo',
    android: 'serif',
    web: appLanguage === 'en' ? '"Noto Serif", Georgia, serif' : '"Noto Serif KR", Georgia, serif',
  });

  const showInstallBanner =
    Platform.OS === 'web' && canInstallPwa && !isStandalonePwa && !installDismissed;

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.innerStage}>
          {/* Top Editorial Brand Masthead + Read Streak Pill + Profile/Settings */}
          <View style={[styles.brandMasthead, { borderBottomColor: palette.border }]}>
            <View style={styles.topHeader}>
              <View style={styles.brandIdentityRow}>
                <BrandLotusMark size={36} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.brandNameLine}>
                    <Text
                      style={[
                        styles.brandTitle,
                        {
                          color: palette.textPrimary,
                          fontFamily: serifTitleFont,
                          fontSize: appLanguage === 'en' ? 18 : 22,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {strings.appName}
                    </Text>
                    <Text style={[styles.brandDateMeta, { color: palette.accent }]} numberOfLines={1}>
                      {dateLabel}
                    </Text>
                  </View>
                  <Text style={[styles.brandSlogan, { color: palette.textSecondary }]} numberOfLines={1}>
                    {strings.brandSlogan}
                  </Text>
                </View>
              </View>

              <View style={styles.headerActions}>
                <View
                  accessibilityLabel={`${strings.today.streakLabel} ${readEventsCount}`}
                  style={[
                    styles.streakPill,
                    getLiquidGlassButtonStyle('secondary', palette.mode),
                  ]}
                >
                  <Ionicons name="flame" size={14} color={palette.accent} />
                  <Text style={[styles.streakCount, { color: palette.textPrimary }]}>
                    {readEventsCount}
                  </Text>
                </View>

                <Pressable
                  onPress={() => router.push('/my')}
                  accessibilityRole="button"
                  accessibilityLabel={strings.tabs.my}
                  style={[styles.profileBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                >
                  <Ionicons name="person-circle-outline" size={20} color={palette.textPrimary} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Optional WebAPK 1-Tap Install Banner (only when browser allows native install) */}
          {showInstallBanner && (
            <View
              style={[
                styles.installBanner,
                { backgroundColor: palette.card, borderColor: palette.coral },
              ]}
            >
              <Pressable
                onPress={() => {
                  promptPwaInstall();
                }}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <Ionicons name="download-outline" size={18} color={palette.coral} />
                <Text style={{ color: palette.textPrimary, fontSize: 13, fontWeight: '700', flex: 1 }}>
                  {appLanguage === 'en'
                    ? 'Install App (Remove top browser bar)'
                    : '앱으로 설치하기 (상단 주소바 제거)'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setInstallDismissed(true)}
                accessibilityLabel="Close"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={18} color={palette.textSecondary} />
              </Pressable>
            </View>
          )}

          {/* Section 1: Main Scripture Journey Hero */}
          <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                {strings.today.journeyTitle}
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/library')}
                accessibilityRole="button"
                accessibilityLabel={strings.today.chooseText}
                style={[styles.chooseTextBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
              >
                <Text style={[styles.chooseTextLink, { color: palette.coral }]}>
                  {strings.today.chooseText}
                </Text>
              </Pressable>
            </View>

            <View style={styles.heroFrame}>
              <ImageBackground
                source={heroArtSource}
                style={styles.heroBg}
                imageStyle={styles.heroBgImage}
                resizeMode="cover"
              >
                {/* Smooth Atmospheric Gradient Overlay for Crisp White Text */}
                <View style={styles.heroScrimTop} />
                {Platform.OS === 'web' ? (
                  <View
                    style={[
                      styles.heroScrimGradient,
                      {
                        backgroundImage:
                          'linear-gradient(180deg, rgba(16,18,15,0.02) 0%, rgba(16,18,15,0.18) 38%, rgba(16,18,15,0.72) 100%)',
                      } as unknown as Record<string, unknown>,
                    ]}
                  />
                ) : (
                  <View style={styles.heroScrimBottom} />
                )}

                <View style={styles.heroContent}>
                  <View style={styles.heroBadgeRow}>
                    <View style={styles.verseBadge}>
                      <Text style={styles.verseBadgeText}>{strings.today.verseByVerseBadge}</Text>
                    </View>
                    <Pressable
                      onPress={() => setBgPickerOpen(true)}
                      accessibilityRole="button"
                      accessibilityLabel={strings.artwork.changeBg}
                      style={[styles.heroArtBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
                    >
                      <Ionicons name="image-outline" size={13} color="#FFFFFF" />
                      <Text style={styles.heroArtBtnText}>{strings.artwork.changeBg}</Text>
                    </Pressable>
                  </View>

                  <View style={styles.heroBottomStack}>
                    <Text style={styles.heroWorkTitle} numberOfLines={2}>
                      {shortWorkTitle}
                    </Text>
                    <Text style={styles.heroResumeText} numberOfLines={1}>
                      {strings.today.resumeFrom(resumeRef)}
                    </Text>

                    <View style={styles.heroProgressTrack}>
                      <View style={[styles.heroProgressFill, { width: `${progressPct}%` }]} />
                    </View>

                    <Pressable
                      onPress={() => router.push('/(tabs)/scroll')}
                      accessibilityRole="button"
                      accessibilityLabel={strings.today.continueReading}
                      style={[styles.continueBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
                    >
                      <Ionicons name="play" size={14} color="#FFFFFF" />
                      <Text style={styles.continueBtnText}>{strings.today.continueReading}</Text>
                    </Pressable>
                  </View>
                </View>
              </ImageBackground>
            </View>
          </View>

          {/* Section 2: More Ways to Contemplate */}
          <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              {strings.today.otherWaysTitle}
            </Text>

            <View style={styles.waysGrid}>
              <Pressable
                onPress={() => router.push('/(tabs)/practice')}
                accessibilityRole="button"
                accessibilityLabel={strings.today.plansCardTitle}
                style={styles.wayTile}
              >
                <ImageBackground
                  source={plansTileArtSource}
                  style={styles.wayBg}
                  imageStyle={{ borderRadius: 14 }}
                  resizeMode="cover"
                >
                  <View style={styles.wayScrim} />
                  <View style={styles.wayInner}>
                    <View style={styles.wayTopRow}>
                      <View style={styles.wayIconCircle}>
                        <Ionicons name="book" size={14} color="#FFFFFF" />
                      </View>
                      <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.85)" />
                    </View>
                    <View>
                      <Text style={styles.wayTitle}>{strings.today.plansCardTitle}</Text>
                      <Text style={styles.waySub} numberOfLines={1}>
                        {strings.today.plansCardSub}
                      </Text>
                    </View>
                  </View>
                </ImageBackground>
              </Pressable>

              <Pressable
                onPress={() => setTopicModalOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={strings.today.topicsCardTitle}
                style={styles.wayTile}
              >
                <ImageBackground
                  source={topicsTileArtSource}
                  style={styles.wayBg}
                  imageStyle={{ borderRadius: 14 }}
                  resizeMode="cover"
                >
                  <View style={styles.wayScrim} />
                  <View style={styles.wayInner}>
                    <View style={styles.wayTopRow}>
                      <View style={styles.wayIconCircle}>
                        <Ionicons name="compass" size={14} color="#FFFFFF" />
                      </View>
                      <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.85)" />
                    </View>
                    <View>
                      <Text style={styles.wayTitle}>{strings.today.topicsCardTitle}</Text>
                      <Text style={styles.waySub} numberOfLines={1}>
                        {strings.today.topicsCardSub}
                      </Text>
                    </View>
                  </View>
                </ImageBackground>
              </Pressable>
            </View>
          </View>

          {/* Compact Saved Verses & Private Journal Row */}
          <Pressable
            onPress={() => router.push('/saved')}
            accessibilityRole="button"
            accessibilityLabel={strings.today.savedRowTitle}
            style={[
              styles.savedSummaryRow,
              { borderBottomColor: palette.border },
            ]}
          >
            <View style={[styles.savedIconBox, { backgroundColor: isDark ? 'rgba(127,160,132,0.18)' : 'rgba(86,114,91,0.12)' }]}>
              <Ionicons name="bookmark" size={18} color={palette.coral} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.textPrimary, fontSize: 15, fontWeight: '700' }}>
                {strings.today.savedRowTitle}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.today.savedRowSub(bookmarks.length, notes.length)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.textSecondary} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Topic Selector Modal (jumps straight to Scroll tab in Topic mode) */}
      <Modal
        visible={topicModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTopicModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.bottomSheet,
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                {strings.home.topicModalTitle}
              </Text>
              <Pressable onPress={() => setTopicModalOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={palette.textPrimary} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ paddingBottom: 12 }}>
              {TOPICS.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={async () => {
                    setTopicModalOpen(false);
                    await selectTopicFeed(t.id);
                    router.push('/(tabs)/scroll');
                  }}
                  style={[styles.topicRow, { borderBottomColor: palette.border }]}
                >
                  <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 15 }}>
                    {getLocalizedTopicLabel(t.id, appLanguage)}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={palette.textSecondary} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <PageBgPickerModal
        visible={bgPickerOpen}
        pageKey="today"
        onClose={() => setBgPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
    alignItems: 'center',
  },
  innerStage: {
    width: '100%',
    maxWidth: 480,
    gap: 2,
  },
  brandMasthead: {
    paddingTop: 4,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandIdentityRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  brandNameLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'nowrap',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  brandDateMeta: {
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 0,
  },
  brandSlogan: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: LIQUID_RADIUS,
  },
  streakCount: {
    fontSize: 14,
    fontWeight: '700',
  },
  profileBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  installBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: LIQUID_RADIUS,
    borderWidth: 1,
    gap: 8,
    marginBottom: 4,
  },
  sectionBlock: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  chooseTextBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
  },
  chooseTextLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroFrame: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  heroBg: {
    height: 300,
    width: '100%',
    justifyContent: 'space-between',
  },
  heroBgImage: {
    borderRadius: 14,
  },
  heroScrimTop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(18, 20, 16, 0.14)',
  },
  heroScrimBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '62%',
    backgroundColor: 'rgba(16, 18, 15, 0.56)',
  },
  heroScrimGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  heroContent: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroArtBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
  },
  heroArtBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  verseBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(92, 82, 58, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
  },
  verseBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  heroBottomStack: {
    gap: 8,
  },
  heroWorkTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  heroResumeText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    fontWeight: '500',
  },
  heroProgressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
    marginTop: 4,
    marginBottom: 4,
  },
  heroProgressFill: {
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  continueBtn: {
    height: 40,
    borderRadius: LIQUID_RADIUS,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  waysGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  wayTile: {
    flex: 1,
    height: 132,
    borderRadius: 14,
    overflow: 'hidden',
  },
  wayBg: {
    flex: 1,
    width: '100%',
  },
  wayScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(18, 22, 18, 0.42)',
    borderRadius: 14,
  },
  wayInner: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  wayTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wayIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wayTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  waySub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  savedSummaryRow: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  savedIconBox: {
    width: 36,
    height: 36,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    gap: 12,
  },
  closeBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: MIN_TOUCH_SIZE,
  },
});
