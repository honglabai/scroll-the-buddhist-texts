import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { VerseAlarm } from '../domain/types';
import { useApp, type FeedItem } from '../features/app/AppProvider';
import { getLocalizedSourceRef, getLocalizedTopicLabel } from '../i18n/strings';
import { formatAlarmTime } from '../services/notificationService';
import {
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
  MIN_TOUCH_SIZE,
} from './theme';

const QUICK_TIMES: { hour: number; minute: number }[] = [
  { hour: 7, minute: 0 },
  { hour: 8, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 19, minute: 0 },
  { hour: 21, minute: 30 },
  { hour: 22, minute: 0 },
];

export function VerseAlarmModal({
  visible,
  item,
  existingAlarm,
  onClose,
  onSaved,
}: {
  visible: boolean;
  item: FeedItem | null;
  existingAlarm?: VerseAlarm | null;
  onClose: () => void;
  onSaved?: (alarm: VerseAlarm) => void;
}) {
  const { palette, appLanguage, strings, upsertVerseAlarm, deleteVerseAlarm, triggerVerseAlarmPreview } =
    useApp();
  const insets = useSafeAreaInsets();

  const [hour, setHour] = useState(8);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (existingAlarm) {
        setHour(existingAlarm.hour);
        setMinute(existingAlarm.minute);
      } else {
        setHour(8);
        setMinute(0);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [visible, existingAlarm]);

  if (!item) return null;

  const quote = (item.segmentText?.paraphrase ?? item.segmentText?.text ?? '').trim();
  const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);
  const primaryTopic = item.segment.topics[0]
    ? getLocalizedTopicLabel(item.segment.topics[0], appLanguage)
    : undefined;

  const stepHour = (delta: number) => setHour((h) => (h + delta + 24) % 24);
  const stepMinute = (delta: number) => setMinute((m) => (m + delta + 60) % 60);

  const handleSave = async () => {
    const saved = await upsertVerseAlarm({
      id: existingAlarm?.id,
      segmentId: item.segment.id,
      hour,
      minute,
      enabled: true,
    });
    if (saved.scheduleWarning) {
      Alert.alert(strings.verseAlarm.modalTitle, saved.scheduleWarning);
    }
    onSaved?.(saved);
    onClose();
  };

  const handlePreview = async () => {
    const saved = await upsertVerseAlarm({
      id: existingAlarm?.id,
      segmentId: item.segment.id,
      hour,
      minute,
      enabled: true,
    });
    if (saved.scheduleWarning) {
      Alert.alert(strings.verseAlarm.modalTitle, saved.scheduleWarning);
    }
    onSaved?.(saved);
    onClose();
    setTimeout(() => {
      void triggerVerseAlarmPreview(saved);
    }, 180);
  };

  const handleDelete = async () => {
    if (!existingAlarm) return;
    await deleteVerseAlarm(existingAlarm.id);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
              paddingBottom: Math.max(insets.bottom, 0),
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.textPrimary }]}>{strings.verseAlarm.modalTitle}</Text>
              <Text
                style={[styles.subtitle, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
                {...KEEP_ALL_TEXT_PROPS}
              >
                {strings.verseAlarm.modalSubtitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
              accessibilityRole="button"
              accessibilityLabel={strings.verseAlarm.popupCloseBtn}
            >
              <Ionicons name="close" size={18} color={palette.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {/* Target Verse Preview */}
            <View style={[styles.verseBox, { borderBottomColor: palette.border }]}>
              <View style={styles.verseMetaRow}>
                {primaryTopic ? (
                  <View style={[styles.topicPill, { borderColor: palette.border }]}>
                    <Text style={[styles.topicText, { color: palette.primary }]}>{primaryTopic}</Text>
                  </View>
                ) : null}
                <Text style={[styles.sourceText, { color: palette.textSecondary }]} numberOfLines={1}>
                  {sourceRef}
                </Text>
              </View>
              <Text
                style={[styles.verseQuote, KEEP_ALL_TEXT_STYLE, { color: palette.textPrimary }]}
                numberOfLines={3}
                {...KEEP_ALL_TEXT_PROPS}
              >
                {quote}
              </Text>
            </View>

            {/* Time Stepper */}
            <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>{strings.verseAlarm.timeLabel}</Text>
            <View style={styles.timeStepperRow}>
              <View style={styles.stepperCol}>
                <Pressable
                  onPress={() => stepHour(1)}
                  style={[styles.stepBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-up" size={18} color={palette.textPrimary} />
                </Pressable>
                <Text style={[styles.timeDigits, { color: palette.textPrimary }]}>
                  {String(hour).padStart(2, '0')}
                </Text>
                <Text style={[styles.unitLabel, { color: palette.textSecondary }]}>{strings.verseAlarm.hourLabel}</Text>
                <Pressable
                  onPress={() => stepHour(-1)}
                  style={[styles.stepBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-down" size={18} color={palette.textPrimary} />
                </Pressable>
              </View>

              <Text style={[styles.colon, { color: palette.primary }]}>:</Text>

              <View style={styles.stepperCol}>
                <Pressable
                  onPress={() => stepMinute(5)}
                  style={[styles.stepBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-up" size={18} color={palette.textPrimary} />
                </Pressable>
                <Text style={[styles.timeDigits, { color: palette.textPrimary }]}>
                  {String(minute).padStart(2, '0')}
                </Text>
                <Text style={[styles.unitLabel, { color: palette.textSecondary }]}>{strings.verseAlarm.minuteLabel}</Text>
                <Pressable
                  onPress={() => stepMinute(-5)}
                  style={[styles.stepBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-down" size={18} color={palette.textPrimary} />
                </Pressable>
              </View>
            </View>

            {/* Quick Presets */}
            <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
              {strings.verseAlarm.presetsLabel}
            </Text>
            <View style={styles.presetGrid}>
              {QUICK_TIMES.map((preset) => {
                const active = preset.hour === hour && preset.minute === minute;
                return (
                  <Pressable
                    key={`${preset.hour}-${preset.minute}`}
                    onPress={() => {
                      setHour(preset.hour);
                      setMinute(preset.minute);
                    }}
                    style={[
                      styles.presetChip,
                      getLiquidGlassButtonStyle(active ? 'primary' : 'secondary', palette.mode),
                    ]}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.presetText, { color: active ? '#FFFFFF' : palette.textPrimary }]}>
                      {formatAlarmTime(preset.hour, preset.minute)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text
              style={[styles.noteText, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
              {...KEEP_ALL_TEXT_PROPS}
            >
              {strings.verseAlarm.webNote}
            </Text>

            {/* Actions */}
            <View style={styles.actionsCol}>
              <Pressable
                onPress={handleSave}
                style={[styles.primaryBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                accessibilityRole="button"
              >
                <Ionicons name="alarm-outline" size={17} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {strings.verseAlarm.saveBtn} ({formatAlarmTime(hour, minute)})
                </Text>
              </Pressable>

              <View style={styles.secondaryRow}>
                <Pressable
                  onPress={handlePreview}
                  style={[styles.secondaryBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                  accessibilityRole="button"
                >
                  <Ionicons name="notifications-outline" size={15} color={palette.primary} />
                  <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                    {strings.verseAlarm.previewBtn}
                  </Text>
                </Pressable>

                {existingAlarm ? (
                  <Pressable
                    onPress={handleDelete}
                    style={[styles.secondaryBtn, getLiquidGlassButtonStyle('danger', palette.mode)]}
                    accessibilityRole="button"
                  >
                    <Ionicons name="trash-outline" size={15} color={palette.danger} />
                    <Text style={[styles.secondaryBtnText, { color: palette.danger }]}>
                      {strings.verseAlarm.deleteBtn}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 16, 14, 0.56)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '86%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 17, fontWeight: '800' },
  subtitle: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
  verseBox: {
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  verseMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topicPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topicText: { fontSize: 11, fontWeight: '700' },
  sourceText: { fontSize: 12, flex: 1 },
  verseQuote: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  sectionLabel: { fontSize: 12, fontWeight: '700' },
  timeStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 4,
  },
  stepperCol: {
    alignItems: 'center',
    gap: 4,
    minWidth: 74,
  },
  stepBtn: {
    width: 56,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeDigits: {
    fontSize: 34,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  unitLabel: { fontSize: 11, fontWeight: '600', marginTop: -4 },
  colon: { fontSize: 30, fontWeight: '800', marginBottom: 12 },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  noteText: { fontSize: 11.5, lineHeight: 16 },
  actionsCol: { gap: 8, marginTop: 4 },
  primaryBtn: {
    minHeight: MIN_TOUCH_SIZE,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
});
