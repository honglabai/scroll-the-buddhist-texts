import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageBgPickerModal } from '../src/components/PageBgPickerModal';
import { ScenicHeroCard } from '../src/components/ScenicHeroCard';
import { resolvePageArtwork } from '../src/components/pageArtworks';
import {
  FONT_SCALE_MAP,
  getLiquidGlassButtonStyle,
  LIQUID_RADIUS,
  MIN_TOUCH_SIZE,
} from '../src/components/theme';
import { getFeatureFlags } from '../src/domain/featureFlags';
import type {
  AppLanguage,
  FontScaleLevel,
  PageArtworkKey,
  ThemeMode,
  TtsTonePreset,
} from '../src/domain/types';
import { useApp } from '../src/features/app/AppProvider';
import { SUBSCRIPTION_PLANS_HYPOTHESIS } from '../src/features/extensions/extensionServices';

export default function MyScreen() {
  const router = useRouter();
  const {
    palette,
    appLanguage,
    strings,
    settings,
    readEventsCount,
    bookmarks,
    notes,
    rightsEntries,
    canInstallPwa,
    isStandalonePwa,
    promptPwaInstall,
    setAppLanguage,
    updateFontScale,
    updateFontStyle,
    updateLineHeight,
    updateThemeMode,
    updateReduceMotion,
    updateTtsRate,
    updateTtsTone,
    updateTtsBgmDucking,
    previewTtsVoice,
    updateScrollBackdrop,
    updateAutoScrollConfig,
    startAutoScroll,
    openOnboardingTutorial,
    exportBackup,
    importBackup,
    wipeAllPersonalData,
  } = useApp();

  const flags = useMemo(() => getFeatureFlags(), []);
  const [sourcesModalOpen, setSourcesModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [pickerPageKey, setPickerPageKey] = useState<PageArtworkKey | null>(null);
  const [restoreJson, setRestoreJson] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const myHeroArt = resolvePageArtwork('my', settings).source;

  const handleInstallApp = async () => {
    const triggered = await promptPwaInstall();
    if (!triggered) {
      setStatusMessage(strings.my.pwaToast);
    }
  };

  const handleExport = async () => {
    const backup = await exportBackup();
    const json = JSON.stringify(backup, null, 2);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maeumgongdeok-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage(strings.my.exportedMsg);
      return;
    }
    await Share.share({
      title: strings.appName,
      message: json,
    });
  };

  const handleRestore = async () => {
    try {
      await importBackup(restoreJson);
      setRestoreModalOpen(false);
      setRestoreJson('');
      setStatusMessage(strings.my.restoredMsg);
    } catch (err) {
      Alert.alert(strings.my.restoreFailTitle, err instanceof Error ? err.message : strings.my.restoreFailTitle);
    }
  };

  const handleWipe = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(strings.my.wipeConfirmBody)) {
        wipeAllPersonalData().then(() => setStatusMessage(strings.my.wipedMsg));
      }
      return;
    }
    Alert.alert(strings.my.wipeConfirmTitle, strings.my.wipeConfirmBody, [
      { text: strings.my.cancel, style: 'cancel' },
      {
        text: strings.my.confirmDelete,
        style: 'destructive',
        onPress: () => wipeAllPersonalData().then(() => setStatusMessage(strings.my.wipedMsg)),
      },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.push('/(tabs)'))}
            accessibilityRole="button"
            style={[styles.backBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
          >
            <Ionicons name="arrow-back" size={18} color={palette.textPrimary} />
          </Pressable>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {strings.tabs.my} · {strings.my.title}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {statusMessage && (
          <View style={[styles.banner, { borderColor: palette.coral }]}>
            <Text style={{ color: palette.textPrimary, fontSize: 13, flex: 1 }}>{statusMessage}</Text>
            <Pressable onPress={() => setStatusMessage(null)}>
              <Ionicons name="close" size={18} color={palette.textPrimary} />
            </Pressable>
          </View>
        )}

        <ScenicHeroCard
          source={myHeroArt}
          badgeText={strings.artwork.myBannerBadge}
          title={strings.artwork.myBannerTitle}
          subtitle={strings.artwork.myBannerSub(readEventsCount, bookmarks.length, notes.length)}
          changeArtLabel={strings.artwork.changeBg}
          onPressChangeArt={() => setPickerPageKey('my')}
          height={186}
          cardBg={palette.card}
          cardBorder={palette.border}
        />

        {/* Language Selector (한국어 / English) — Top Priority */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.my.languageTitle}</Text>
          <View style={styles.rowGap}>
            {(
              [
                { id: 'ko', label: strings.my.koreanLabel },
                { id: 'en', label: strings.my.englishLabel },
              ] as { id: AppLanguage; label: string }[]
            ).map((langOpt) => {
              const active = appLanguage === langOpt.id;
              return (
                <Pressable
                  key={langOpt.id}
                  onPress={() => setAppLanguage(langOpt.id)}
                  accessibilityRole="button"
                  accessibilityLabel={langOpt.label}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '700', fontSize: 13 }}>
                    {langOpt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Appearance / Light & Dark Theme — Top Priority */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.my.themeTitle}</Text>
          <View style={styles.rowGap}>
            {(
              [
                { id: 'system', label: strings.my.themeSystem },
                { id: 'light', label: strings.my.themeLight },
                { id: 'dark', label: strings.my.themeDark },
              ] as { id: ThemeMode; label: string }[]
            ).map((t) => {
              const active = settings.themeMode === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => updateThemeMode(t.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t.label}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontSize: 12, fontWeight: '600' }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Per-Page Background Artwork Management */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.artwork.perPageBgTitle}</Text>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13 }}>
                {strings.artwork.scrollBackdropTitle}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.artwork.scrollBackdropDesc}
              </Text>
            </View>
            <Switch
              value={Boolean(settings.scrollBackdropEnabled)}
              onValueChange={updateScrollBackdrop}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <View style={styles.pageBgGrid}>
            {(['today', 'plans', 'scroll', 'library', 'saved', 'my'] as PageArtworkKey[]).map((key) => {
              const entry = resolvePageArtwork(key, settings);
              return (
                <Pressable
                  key={key}
                  onPress={() => setPickerPageKey(key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${strings.artwork.pageNames[key]} · ${strings.artwork.changeBg}`}
                  style={[styles.pageBgTile, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                >
                  <Image source={entry.source} style={styles.pageBgThumb} resizeMode="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.textPrimary, fontWeight: '700', fontSize: 12 }} numberOfLines={1}>
                      {strings.artwork.pageNames[key]}
                    </Text>
                    <Text style={{ color: palette.textSecondary, fontSize: 11 }} numberOfLines={1}>
                      {strings.artwork.presetNames[entry.id]}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={14} color={palette.textSecondary} />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* PWA Fullscreen Install Status (Web) */}
        {Platform.OS === 'web' && (
          <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.my.pwaTitle}</Text>
            {isStandalonePwa ? (
              <Text style={{ color: palette.coral, fontSize: 13, fontWeight: '600' }}>
                {strings.my.pwaActive}
              </Text>
            ) : (
              <>
                <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 19 }}>
                  {strings.my.pwaGuide}
                </Text>
                <Pressable
                  onPress={handleInstallApp}
                  style={[styles.actionBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                >
                  <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 13 }}>
                    {canInstallPwa ? strings.my.pwaInstallBtn : strings.my.pwaGuideBtn}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        )}

        {/* Stats */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.my.statsTitle}</Text>
          <View style={styles.statsRow}>
            <StatBox label={strings.my.statRead} value={readEventsCount} color={palette.coral} subColor={palette.textSecondary} />
            <StatBox label={strings.my.statSaved} value={bookmarks.length} color={palette.coral} subColor={palette.textSecondary} />
            <StatBox label={strings.my.statNotes} value={notes.length} color={palette.coral} subColor={palette.textSecondary} />
          </View>
        </View>

        {/* 5-step Font Size */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            {strings.my.fontSizeTitle(FONT_SCALE_MAP[settings.fontScaleLevel])}
          </Text>
          <View style={styles.rowGap}>
            {([1, 2, 3, 4, 5] as FontScaleLevel[]).map((lvl) => {
              const active = settings.fontScaleLevel === lvl;
              return (
                <Pressable
                  key={lvl}
                  onPress={() => updateFontScale(lvl)}
                  accessibilityRole="button"
                  accessibilityLabel={`${lvl}`}
                  style={[
                    styles.choiceBtn,
                    { minWidth: 44 },
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '700', fontSize: 13 }}>
                    {lvl}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.cardTitle, { color: palette.textPrimary, marginTop: 6 }]}>
            {strings.my.fontStyleAndLineTitle}
          </Text>
          <View style={styles.rowGap}>
            {(
              [
                { id: 'sans', label: strings.my.sansLabel },
                { id: 'serif', label: strings.my.serifLabel },
              ] as const
            ).map((f) => {
              const active = settings.fontStyle === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => updateFontStyle(f.id)}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '600', fontSize: 13 }}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rowGap}>
            {[
              { value: 1.35, label: strings.my.lineNarrow },
              { value: 1.55, label: strings.my.lineNormal },
              { value: 1.8, label: strings.my.lineWide },
            ].map((lh) => {
              const active = Math.abs(settings.lineHeightMultiplier - lh.value) < 0.05;
              return (
                <Pressable
                  key={lh.value}
                  onPress={() => updateLineHeight(lh.value)}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '600', fontSize: 12 }}>
                    {lh.label} ({lh.value})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Accessibility & TTS */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <View style={styles.rowBetween}>
            <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>{strings.my.reduceMotion}</Text>
            <Switch
              value={settings.reduceMotion}
              onValueChange={updateReduceMotion}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <Text style={[styles.cardTitle, { color: palette.textPrimary, marginTop: 6 }]}>
            {strings.my.ttsSpeed(settings.ttsRate)}
          </Text>
          <View style={styles.rowGap}>
            {[0.8, 0.95, 1.15].map((r) => {
              const active = Math.abs(settings.ttsRate - r) < 0.02;
              return (
                <Pressable
                  key={r}
                  onPress={() => updateTtsRate(r)}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '600', fontSize: 13 }}>
                    {r}x
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.cardTitle, { color: palette.textPrimary, marginTop: 8 }]}>
            {strings.my.ttsToneTitle}
          </Text>
          <View style={styles.rowGap}>
            {(['deep-monk', 'warm-baritone', 'calm-natural'] as TtsTonePreset[]).map((toneKey) => {
              const active = (settings.ttsTone ?? 'deep-monk') === toneKey;
              return (
                <Pressable
                  key={toneKey}
                  onPress={() => updateTtsTone(toneKey)}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : palette.textPrimary,
                      fontWeight: '600',
                      fontSize: 12,
                    }}
                  >
                    {strings.my.ttsTonePresets[toneKey]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={async () => {
              const reason = await previewTtsVoice(settings.ttsTone ?? 'deep-monk');
              if (reason) setStatusMessage(reason);
            }}
            style={[styles.actionBtn, getLiquidGlassButtonStyle('secondary', palette.mode), { marginTop: 4 }]}
          >
            <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 13 }}>
              {strings.my.ttsPreviewBtn}
            </Text>
          </Pressable>

          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {strings.my.ttsBgmDucking}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.my.ttsBgmDuckingHint}
              </Text>
            </View>
            <Switch
              value={settings.ttsBgmDucking ?? false}
              onValueChange={updateTtsBgmDucking}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>
        </View>

        {/* Auto-Scroll & Timer Settings */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            {strings.autoScroll.sectionTitle}
          </Text>

          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {strings.autoScroll.readAloudLabel}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.autoScroll.readAloudHint}
              </Text>
            </View>
            <Switch
              value={settings.autoScroll?.readAloud ?? true}
              onValueChange={(val) => updateAutoScrollConfig({ readAloud: val, configured: true })}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13, marginTop: 6 }}>
            {strings.autoScroll.postTtsDelayLabel}
          </Text>
          <View style={styles.rowGap}>
            {[1, 3, 5, 8, 10, 15].map((sec) => {
              const active = (settings.autoScroll?.postTtsDelaySec ?? 5) === sec;
              return (
                <Pressable
                  key={`post-${sec}`}
                  onPress={() => updateAutoScrollConfig({ postTtsDelaySec: sec, configured: true })}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '600', fontSize: 12 }}>
                    {strings.autoScroll.secondsUnit(sec)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13, marginTop: 6 }}>
            {strings.autoScroll.noTtsDelayLabel}
          </Text>
          <View style={styles.rowGap}>
            {[5, 8, 10, 15, 20, 30].map((sec) => {
              const active = (settings.autoScroll?.noTtsDelaySec ?? 8) === sec;
              return (
                <Pressable
                  key={`notts-${sec}`}
                  onPress={() => updateAutoScrollConfig({ noTtsDelaySec: sec, configured: true })}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '600', fontSize: 12 }}>
                    {strings.autoScroll.secondsUnit(sec)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {strings.autoScroll.bgmLabel}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.autoScroll.bgmHint}
              </Text>
            </View>
            <Switch
              value={settings.autoScroll?.bgmEnabled ?? true}
              onValueChange={(val) => updateAutoScrollConfig({ bgmEnabled: val, configured: true })}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13, marginTop: 6 }}>
            {strings.autoScroll.durationLabel}
          </Text>
          <View style={styles.rowGap}>
            {[0, 5, 10, 15, 30, 60].map((mins) => {
              const active = (settings.autoScroll?.durationMinutes ?? 15) === mins;
              return (
                <Pressable
                  key={`dur-${mins}`}
                  onPress={() => updateAutoScrollConfig({ durationMinutes: mins, configured: true })}
                  style={[
                    styles.choiceBtn,
                    getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : palette.textPrimary, fontWeight: '600', fontSize: 12 }}>
                    {mins === 0
                      ? strings.autoScroll.durationUnlimited
                      : strings.autoScroll.durationMinutes(mins)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {strings.autoScroll.bookmarksFirstLabel}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.autoScroll.bookmarksFirstHint(bookmarks.length)}
              </Text>
            </View>
            <Switch
              value={Boolean(settings.autoScroll?.bookmarksFirst)}
              onValueChange={(val) => updateAutoScrollConfig({ bookmarksFirst: val, configured: true })}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {strings.autoScroll.randomOrderLabel}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.autoScroll.randomOrderHint}
              </Text>
            </View>
            <Switch
              value={settings.autoScroll?.randomOrder ?? true}
              onValueChange={(val) => updateAutoScrollConfig({ randomOrder: val, configured: true })}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: '600' }}>
                {strings.autoScroll.loopLabel}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.autoScroll.loopHint}
              </Text>
            </View>
            <Switch
              value={settings.autoScroll?.loopAtEnd ?? true}
              onValueChange={(val) => updateAutoScrollConfig({ loopAtEnd: val, configured: true })}
              trackColor={{ false: palette.border, true: palette.coral }}
            />
          </View>

          <Text style={{ color: palette.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 4 }}>
            {strings.autoScroll.wakeLockNote}
          </Text>

          <Pressable
            onPress={async () => {
              await updateAutoScrollConfig({ configured: true });
              startAutoScroll();
              router.push('/(tabs)/scroll');
            }}
            style={[styles.actionBtn, getLiquidGlassButtonStyle('primary', palette.mode), { marginTop: 4 }]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
              {strings.autoScroll.startNowBtn}
            </Text>
          </Pressable>
        </View>

        {/* Sources & Privacy */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.my.sourcesTitle}</Text>
          <View style={styles.rowGap}>
            <Pressable
              onPress={() => setSourcesModalOpen(true)}
              style={[styles.actionBtn, { flex: 1 }, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 13 }}>
                {strings.my.sourcesBtn(rightsEntries.length)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPrivacyModalOpen(true)}
              style={[styles.actionBtn, { flex: 1 }, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13 }}>
                {strings.my.privacyBtn}
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={openOnboardingTutorial}
            accessibilityRole="button"
            style={[styles.actionBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
          >
            <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 13 }}>
              {strings.my.replayTutorialBtn}
            </Text>
          </Pressable>
        </View>

        {/* Backup & Delete */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.my.backupTitle}</Text>
          <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 19 }}>
            {strings.my.backupDesc}
          </Text>
          <View style={styles.rowGap}>
            <Pressable
              onPress={handleExport}
              style={[styles.actionBtn, { flex: 1 }, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 13 }}>{strings.my.exportBtn}</Text>
            </Pressable>
            <Pressable
              onPress={() => setRestoreModalOpen(true)}
              style={[styles.actionBtn, { flex: 1 }, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13 }}>{strings.my.restoreBtn}</Text>
            </Pressable>
          </View>
          <Pressable
            onPress={handleWipe}
            style={[styles.actionBtn, getLiquidGlassButtonStyle('danger', palette.mode)]}
          >
            <Text style={{ color: palette.danger, fontWeight: '700', fontSize: 13 }}>{strings.my.wipeBtn}</Text>
          </Pressable>
        </View>

        {/* Stage 8 Optional Feature Flags */}
        {flags.premium && (
          <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.appName} Plus</Text>
            {SUBSCRIPTION_PLANS_HYPOTHESIS.map((p) => (
              <Text key={p.id} style={{ color: palette.textPrimary, fontSize: 13 }}>
                • {p.label}: {p.priceKrw.toLocaleString()} / {p.period}
              </Text>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Sources Modal */}
      <Modal visible={sourcesModalOpen} animationType="slide" onRequestClose={() => setSourcesModalOpen(false)}>
        <View style={[styles.modalContainer, { backgroundColor: palette.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
            <Text style={[styles.modalTitle, { color: palette.primary }]}>{strings.my.sourcesModalTitle}</Text>
            <Pressable onPress={() => setSourcesModalOpen(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={palette.textPrimary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            {rightsEntries.map((entry) => (
              <View key={entry.editionId} style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
                <Text style={{ color: palette.primary, fontWeight: '700' }}>
                  {entry.editionId} ({entry.status})
                </Text>
                <Text style={{ color: palette.textPrimary, fontSize: 13 }}>
                  {strings.my.translatorLabel}: {entry.translator} · {strings.my.licenseLabel}: {entry.license}
                </Text>
                <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                  {strings.my.permShare}: {entry.allowShare ? strings.my.allowed : strings.my.restricted} ·{' '}
                  {strings.my.permTts}: {entry.allowTTS ? strings.my.allowed : strings.my.restricted} ·{' '}
                  {strings.my.permAi}: {entry.allowAIProcessing ? strings.my.allowed : strings.my.restricted}
                </Text>
                <Text style={{ color: palette.textSecondary, fontSize: 11 }}>{entry.permissionEvidence}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Privacy Modal */}
      <Modal visible={privacyModalOpen} animationType="slide" onRequestClose={() => setPrivacyModalOpen(false)}>
        <View style={[styles.modalContainer, { backgroundColor: palette.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
            <Text style={[styles.modalTitle, { color: palette.primary }]}>{strings.my.privacyModalTitle}</Text>
            <Pressable onPress={() => setPrivacyModalOpen(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={palette.textPrimary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.primary }]}>{strings.my.privacyHeading}</Text>
              <Text style={{ color: palette.textPrimary, fontSize: 14, lineHeight: 21 }}>
                {strings.my.privacyBody}
              </Text>
            </View>
            <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.primary }]}>{strings.my.ossHeading}</Text>
              <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 20 }}>
                Expo, React Native, React, TypeScript, expo-router, expo-sqlite, expo-speech, expo-notifications, @expo/vector-icons
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Restore Modal */}
      <Modal visible={restoreModalOpen} animationType="slide" onRequestClose={() => setRestoreModalOpen(false)}>
        <View style={[styles.modalContainer, { backgroundColor: palette.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
            <Text style={[styles.modalTitle, { color: palette.primary }]}>{strings.my.restoreModalTitle}</Text>
            <Pressable onPress={() => setRestoreModalOpen(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={palette.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.content}>
            <TextInput
              value={restoreJson}
              onChangeText={setRestoreJson}
              multiline
              placeholder={strings.my.restorePlaceholder}
              placeholderTextColor={palette.textSecondary}
              style={[
                styles.jsonInput,
                { color: palette.textPrimary, borderColor: palette.border, backgroundColor: palette.surfaceElevated },
              ]}
            />
            <Pressable
              onPress={handleRestore}
              style={[styles.actionBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>{strings.my.restoreExecBtn}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <PageBgPickerModal
        visible={pickerPageKey !== null}
        pageKey={pickerPageKey ?? 'my'}
        onClose={() => setPickerPageKey(null)}
      />
    </SafeAreaView>
  );
}

function StatBox({ label, value, color, subColor }: { label: string; value: number; color: string; subColor: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color, fontSize: 22, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: subColor, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 4, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: { width: 34, height: 34 },
  title: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderLeftWidth: 3,
    gap: 8,
    marginBottom: 4,
  },
  sectionBlock: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 4 },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  choiceBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContainer: { flex: 1, paddingTop: 48 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', flex: 1 },
  closeBtn: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jsonInput: {
    borderWidth: 1,
    borderRadius: LIQUID_RADIUS,
    padding: 10,
    minHeight: 180,
    textAlignVertical: 'top',
    fontSize: 12,
    marginBottom: 8,
  },
  pageBgGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  pageBgTile: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: LIQUID_RADIUS,
    minHeight: 44,
  },
  pageBgThumb: {
    width: 34,
    height: 34,
    borderRadius: 7,
  },
});
