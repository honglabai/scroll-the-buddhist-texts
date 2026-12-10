import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageBgPickerModal } from '../../src/components/PageBgPickerModal';
import { ScenicHeroCard } from '../../src/components/ScenicHeroCard';
import { resolvePageArtwork, resolveWorkArtwork } from '../../src/components/pageArtworks';
import { getLiquidGlassButtonStyle, LIQUID_RADIUS } from '../../src/components/theme';
import { useApp } from '../../src/features/app/AppProvider';
import { getLocalizedPlanDesc, getLocalizedPlanTitle } from '../../src/i18n/strings';

export default function PracticeScreen() {
  const router = useRouter();
  const {
    palette,
    appLanguage,
    strings,
    settings,
    plans,
    planProgressMap,
    readEventsCount,
    startPlan,
    getPlanItems,
    completePlanDay,
    togglePlanReminder,
    selectWorkAndSegment,
  } = useApp();

  // Simple reflection timer (3 minutes = 180s)
  const [meditationSec, setMeditationSec] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const plansHeroArt = resolvePageArtwork('plans', settings).source;

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setMeditationSec((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{strings.practice.title}</Text>
          <Pressable
            onPress={() => router.push('/my')}
            accessibilityRole="button"
            accessibilityLabel={strings.tabs.my}
            style={[styles.profileBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
          >
            <Ionicons name="person-circle-outline" size={20} color={palette.textPrimary} />
          </Pressable>
        </View>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {strings.practice.subtitle(readEventsCount)}
        </Text>

        <ScenicHeroCard
          source={plansHeroArt}
          badgeText={strings.artwork.plansBannerBadge}
          title={strings.artwork.plansBannerTitle}
          subtitle={strings.practice.subtitle(readEventsCount)}
          changeArtLabel={strings.artwork.changeBg}
          onPressChangeArt={() => setBgPickerOpen(true)}
          height={186}
          cardBg={palette.card}
          cardBorder={palette.border}
        />

        {/* Breathing / Reflection Timer */}
        <View style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{strings.practice.timerTitle}</Text>
              <Text style={{ color: palette.textSecondary, fontSize: 13, marginTop: 4 }}>
                {strings.practice.timerDesc}
              </Text>
            </View>
            <Text style={[styles.timerText, { color: palette.coral }]}>{formatTimer(meditationSec)}</Text>
          </View>
          <View style={styles.timerActions}>
            <Pressable
              onPress={() => {
                if (meditationSec === 0) setMeditationSec(180);
                setTimerRunning((v) => !v);
              }}
              style={[styles.btn, getLiquidGlassButtonStyle('primary', palette.mode)]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                {timerRunning
                  ? strings.practice.pause
                  : meditationSec === 0
                    ? strings.practice.restart
                    : strings.practice.start}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setTimerRunning(false);
                setMeditationSec(180);
              }}
              style={[styles.btnOutline, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Text style={{ color: palette.textPrimary, fontWeight: '600', fontSize: 13 }}>{strings.practice.reset}</Text>
            </Pressable>
          </View>
        </View>

        {/* Reading Plans */}
        <Text style={[styles.sectionHeader, { color: palette.textPrimary }]}>{strings.practice.plansTitle}</Text>
        {plans.map((plan) => {
          const prog = planProgressMap[plan.id];
          const completedCount = prog?.completedDays.length ?? 0;
          const pct = Math.min(100, Math.round((completedCount / plan.durationDays) * 100));
          const nextDay = completedCount + 1;

          return (
            <View key={plan.id} style={[styles.sectionBlock, { borderBottomColor: palette.border }]}>
              <View style={styles.rowBetween}>
                <Image
                  source={resolveWorkArtwork(plan.workId).source}
                  style={styles.planThumb}
                  resizeMode="cover"
                />
                <Text style={[styles.cardTitle, { color: palette.textPrimary, flex: 1 }]}>
                  {getLocalizedPlanTitle(plan, appLanguage)}
                </Text>
                <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 12 }}>
                  {completedCount} / {plan.durationDays}
                  {strings.practice.daysUnit} ({pct}%)
                </Text>
              </View>
              <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 19 }}>
                {getLocalizedPlanDesc(plan, appLanguage)}
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: palette.border }]}>
                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: palette.coral }]} />
              </View>

              {!prog ? (
                <Pressable
                  onPress={() => startPlan(plan.id)}
                  style={[styles.btn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                    {strings.practice.startPlan}
                  </Text>
                </Pressable>
              ) : (
                <View style={{ gap: 8 }}>
                  <View style={styles.timerActions}>
                    <Pressable
                      onPress={async () => {
                        const items = await getPlanItems(plan.id);
                        const dayItem = items.find((i) => i.dayNumber === nextDay) ?? items[0];
                        if (dayItem?.segmentIds[0]) {
                          await selectWorkAndSegment(plan.workId, dayItem.segmentIds[0], 'sequential');
                          router.push('/(tabs)/scroll');
                        }
                      }}
                      style={[styles.btn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                    >
                      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                        {strings.practice.readDay(nextDay)}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={async () => {
                        const items = await getPlanItems(plan.id);
                        const dayItem = items.find((i) => i.dayNumber === nextDay);
                        await completePlanDay(plan.id, nextDay, dayItem?.segmentIds ?? []);
                      }}
                      style={[styles.btnOutline, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                    >
                      <Ionicons name="checkmark" size={15} color={palette.coral} />
                      <Text style={{ color: palette.coral, fontWeight: '600', fontSize: 13 }}>
                        {strings.practice.manualComplete}
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.rowBetween}>
                    <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
                      {strings.practice.reminderLabel}
                    </Text>
                    <Switch
                      value={prog.reminderEnabled}
                      onValueChange={async (val) => {
                        const msg = await togglePlanReminder(plan.id, val, 8, 0);
                        if (msg) Alert.alert(strings.practice.reminderAlertTitle, msg);
                      }}
                      trackColor={{ false: palette.border, true: palette.coral }}
                    />
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      <PageBgPickerModal
        visible={bgPickerOpen}
        pageKey="plans"
        onClose={() => setBgPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 8, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  profileBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 4 },
  sectionHeader: { fontSize: 16, fontWeight: '800', marginTop: 12 },
  sectionBlock: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  timerText: { fontSize: 24, fontWeight: '800' },
  timerActions: { flexDirection: 'row', gap: 6 },
  btn: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnOutline: {
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  planThumb: { width: 42, height: 42, borderRadius: LIQUID_RADIUS },
});
