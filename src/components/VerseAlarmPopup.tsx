import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../features/app/AppProvider';
import { getLocalizedSourceRef, getLocalizedTopicLabel } from '../i18n/strings';
import { formatAlarmTime } from '../services/notificationService';
import { StudyModal } from './StudyModal';
import {
  getFontSize,
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
  MIN_TOUCH_SIZE,
} from './theme';

export function VerseAlarmPopup() {
  const router = useRouter();
  const {
    palette,
    settings,
    appLanguage,
    strings,
    activeAlarmTrigger,
    dismissActiveAlarm,
    toggleTts,
    stopTts,
    ttsActiveSegmentId,
    navigateToSegmentById,
  } = useApp();

  const [studyOpen, setStudyOpen] = useState(false);

  if (!activeAlarmTrigger) return null;

  const { alarm, item } = activeAlarmTrigger;
  const quote = (item.segmentText?.paraphrase ?? item.segmentText?.text ?? '').trim();
  const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);
  const primaryTopic = item.segment.topics[0]
    ? getLocalizedTopicLabel(item.segment.topics[0], appLanguage)
    : undefined;
  const isSpeaking = ttsActiveSegmentId === item.segment.id;
  const fontFamily =
    settings.fontStyle === 'serif' ? (Platform.OS === 'ios' ? 'Georgia' : 'serif') : undefined;
  const fontSize = getFontSize(settings.fontScaleLevel);

  const handleClose = () => {
    setStudyOpen(false);
    void stopTts();
    dismissActiveAlarm();
  };

  return (
    <>
      <Modal visible={Boolean(activeAlarmTrigger)} transparent animationType="fade" onRequestClose={handleClose}>
        <View style={styles.overlay}>
          <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.accent }]}>
            <View style={styles.topRow}>
              <View style={[styles.timeBadge, { backgroundColor: palette.highlightBg }]}>
                <Ionicons name="alarm" size={14} color={palette.primary} />
                <Text style={[styles.timeBadgeText, { color: palette.primary }]}>
                  {strings.verseAlarm.popupBadge} · {formatAlarmTime(alarm.hour, alarm.minute)}
                </Text>
              </View>
              <Pressable
                onPress={handleClose}
                style={[styles.closeIconBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                accessibilityRole="button"
                accessibilityLabel={strings.verseAlarm.popupCloseBtn}
              >
                <Ionicons name="close" size={16} color={palette.textPrimary} />
              </Pressable>
            </View>

            <Text style={[styles.heading, { color: palette.textSecondary }]}>
              {strings.verseAlarm.popupTitle}
            </Text>

            {primaryTopic ? (
              <View style={[styles.topicPill, { borderColor: palette.border }]}>
                <Text style={[styles.topicText, { color: palette.primary, fontFamily }]}>{primaryTopic}</Text>
              </View>
            ) : null}

            <Text
              style={[
                styles.quoteText,
                KEEP_ALL_TEXT_STYLE,
                {
                  color: palette.textPrimary,
                  fontFamily,
                  fontSize,
                  lineHeight: Math.round(fontSize * 1.52),
                },
              ]}
              {...KEEP_ALL_TEXT_PROPS}
            >
              {quote}
            </Text>

            <Text style={[styles.sourceText, { color: palette.textSecondary }]}>{sourceRef}</Text>

            <View style={styles.btnRow}>
              <Pressable
                onPress={() => setStudyOpen(true)}
                style={[styles.primaryBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
                accessibilityRole="button"
              >
                <Ionicons name="book-outline" size={16} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>{strings.verseAlarm.popupStudyBtn}</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  void toggleTts(item, quote);
                }}
                style={[
                  styles.secondaryBtn,
                  getLiquidGlassButtonStyle(isSpeaking ? 'primary' : 'secondary', palette.mode),
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={isSpeaking ? 'stop-circle-outline' : 'volume-high-outline'}
                  size={16}
                  color={isSpeaking ? '#FFFFFF' : palette.textPrimary}
                />
                <Text style={[styles.secondaryBtnText, { color: isSpeaking ? '#FFFFFF' : palette.textPrimary }]}>
                  {isSpeaking ? strings.verseAlarm.popupStopBtn : strings.verseAlarm.popupListenBtn}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleClose}
              style={[styles.dismissLink, { borderTopColor: palette.border }]}
              accessibilityRole="button"
            >
              <Text style={[styles.dismissText, { color: palette.textSecondary }]}>
                {strings.verseAlarm.popupCloseBtn}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <StudyModal
        visible={studyOpen}
        item={item}
        onClose={() => setStudyOpen(false)}
        onNavigateToSegment={async (segId) => {
          setStudyOpen(false);
          dismissActiveAlarm();
          await navigateToSegmentById(segId);
          router.push('/(tabs)/scroll');
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 16, 14, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 10,
    alignItems: 'center',
    gap: 10,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  timeBadgeText: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  topicPill: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topicText: { fontSize: 12.5, fontWeight: '700' },
  quoteText: {
    textAlign: 'center',
    fontWeight: '600',
    paddingVertical: 4,
  },
  sourceText: {
    fontSize: 12.5,
    textAlign: 'center',
    marginBottom: 4,
  },
  btnRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    minHeight: MIN_TOUCH_SIZE,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  secondaryBtn: {
    minHeight: MIN_TOUCH_SIZE,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 14,
  },
  secondaryBtnText: { fontSize: 13.5, fontWeight: '700' },
  dismissLink: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
    paddingTop: 10,
    paddingBottom: 4,
    alignItems: 'center',
  },
  dismissText: { fontSize: 13, fontWeight: '600' },
});
