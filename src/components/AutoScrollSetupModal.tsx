import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AutoScrollConfig } from '../domain/types';
import { useApp } from '../features/app/AppProvider';
import { getLiquidGlassButtonStyle, LIQUID_RADIUS, MIN_TOUCH_SIZE } from './theme';

const POST_TTS_DELAY_OPTIONS = [1, 3, 5, 8, 10, 15];
const NO_TTS_DELAY_OPTIONS = [5, 8, 10, 15, 20, 30];
const DURATION_OPTIONS = [5, 10, 15, 30, 60, 0];

const DEFAULT_DRAFT: AutoScrollConfig = {
  configured: false,
  readAloud: true,
  postTtsDelaySec: 5,
  noTtsDelaySec: 8,
  bgmEnabled: true,
  durationMinutes: 15,
  loopAtEnd: true,
  randomOrder: true,
  bookmarksFirst: false,
};

export function AutoScrollSetupModal({
  visible,
  onClose,
  onStart,
}: {
  visible: boolean;
  onClose: () => void;
  onStart?: () => void;
}) {
  const { palette, strings, settings, bookmarks, updateAutoScrollConfig, startAutoScroll } = useApp();
  const insets = useSafeAreaInsets();
  const [draftOverrides, setDraftOverrides] = useState<Partial<AutoScrollConfig>>({});

  const draft: AutoScrollConfig = {
    ...DEFAULT_DRAFT,
    ...(settings.autoScroll ?? {}),
    ...draftOverrides,
  };

  const setDraft = (updater: (prev: AutoScrollConfig) => AutoScrollConfig) => {
    setDraftOverrides((prev) => {
      const current: AutoScrollConfig = {
        ...DEFAULT_DRAFT,
        ...(settings.autoScroll ?? {}),
        ...prev,
      };
      return updater(current);
    });
  };

  const handleClose = () => {
    setDraftOverrides({});
    onClose();
  };

  const handleSaveOnly = async () => {
    await updateAutoScrollConfig({ ...draft, configured: true });
    setDraftOverrides({});
    onClose();
  };

  const handleStartNow = async () => {
    await updateAutoScrollConfig({ ...draft, configured: true });
    setDraftOverrides({});
    onClose();
    if (onStart) {
      onStart();
    } else {
      startAutoScroll();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: palette.card, paddingBottom: 24 + Math.max(insets.bottom, 0) }]}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {strings.autoScroll.modalTitle}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                {strings.autoScroll.modalSubtitle}
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={24} color={palette.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* 1. Meditation Duration */}
            <View style={[styles.block, { borderBottomColor: palette.border }]}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary, marginBottom: 10 }]}>
                {strings.autoScroll.durationLabel}
              </Text>
              <View style={styles.chipRow}>
                {DURATION_OPTIONS.map((mins) => {
                  const selected = draft.durationMinutes === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() => setDraft((prev) => ({ ...prev, durationMinutes: mins }))}
                      style={[
                        styles.chip,
                        getLiquidGlassButtonStyle(selected ? 'primary' : 'secondary', palette.mode),
                      ]}
                      accessibilityRole="button"
                    >
                      <Text
                        style={{
                          color: selected ? '#FFFFFF' : palette.textPrimary,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        {mins === 0
                          ? strings.autoScroll.durationUnlimited
                          : strings.autoScroll.durationMinutes(mins)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 2. Background Music */}
            <View style={[styles.switchRow, { borderBottomColor: palette.border }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {strings.autoScroll.bgmLabel}
                </Text>
                <Text style={[styles.rowHint, { color: palette.textSecondary }]}>
                  {strings.autoScroll.bgmHint}
                </Text>
              </View>
              <Switch
                value={draft.bgmEnabled}
                onValueChange={(val) => setDraft((prev) => ({ ...prev, bgmEnabled: val }))}
                trackColor={{ false: palette.border, true: palette.coral }}
              />
            </View>

            {/* 3. Read Aloud & Wait Timing */}
            <View style={[styles.switchRow, { borderBottomColor: palette.border }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {strings.autoScroll.readAloudLabel}
                </Text>
                <Text style={[styles.rowHint, { color: palette.textSecondary }]}>
                  {strings.autoScroll.readAloudHint}
                </Text>
              </View>
              <Switch
                value={draft.readAloud}
                onValueChange={(val) => setDraft((prev) => ({ ...prev, readAloud: val }))}
                trackColor={{ false: palette.border, true: palette.coral }}
              />
            </View>

            <View style={[styles.block, { borderBottomColor: palette.border }]}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary, marginBottom: 10 }]}>
                {draft.readAloud
                  ? strings.autoScroll.postTtsDelayLabel
                  : strings.autoScroll.noTtsDelayLabel}
              </Text>
              <View style={styles.chipRow}>
                {(draft.readAloud ? POST_TTS_DELAY_OPTIONS : NO_TTS_DELAY_OPTIONS).map((sec) => {
                  const selected = draft.readAloud
                    ? draft.postTtsDelaySec === sec
                    : draft.noTtsDelaySec === sec;
                  return (
                    <Pressable
                      key={sec}
                      onPress={() =>
                        setDraft((prev) =>
                          prev.readAloud
                            ? { ...prev, postTtsDelaySec: sec }
                            : { ...prev, noTtsDelaySec: sec }
                        )
                      }
                      style={[
                        styles.chip,
                        getLiquidGlassButtonStyle(selected ? 'primary' : 'secondary', palette.mode),
                      ]}
                      accessibilityRole="button"
                    >
                      <Text
                        style={{
                          color: selected ? '#FFFFFF' : palette.textPrimary,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        {strings.autoScroll.secondsUnit(sec)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 4. Play Saved Passages First */}
            <View style={[styles.switchRow, { borderBottomColor: palette.border }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {strings.autoScroll.bookmarksFirstLabel}
                </Text>
                <Text style={[styles.rowHint, { color: palette.textSecondary }]}>
                  {strings.autoScroll.bookmarksFirstHint(bookmarks.length)}
                </Text>
              </View>
              <Switch
                value={Boolean(draft.bookmarksFirst)}
                onValueChange={(val) => setDraft((prev) => ({ ...prev, bookmarksFirst: val }))}
                trackColor={{ false: palette.border, true: palette.coral }}
              />
            </View>

            {/* 5. Random Passage Order */}
            <View style={[styles.switchRow, { borderBottomColor: palette.border }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {strings.autoScroll.randomOrderLabel}
                </Text>
                <Text style={[styles.rowHint, { color: palette.textSecondary }]}>
                  {strings.autoScroll.randomOrderHint}
                </Text>
              </View>
              <Switch
                value={draft.randomOrder ?? true}
                onValueChange={(val) => setDraft((prev) => ({ ...prev, randomOrder: val }))}
                trackColor={{ false: palette.border, true: palette.coral }}
              />
            </View>

            <View style={[styles.infoRow, { borderBottomColor: palette.border }]}>
              <Ionicons name="eye-off-outline" size={15} color={palette.coral} />
              <Text style={[styles.infoText, { color: palette.textSecondary }]}>
                {strings.autoScroll.tapToRevealNote}
              </Text>
            </View>

            <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
              <Ionicons name="sunny-outline" size={15} color={palette.coral} />
              <Text style={[styles.infoText, { color: palette.textSecondary }]}>
                {strings.autoScroll.wakeLockNote}
              </Text>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSaveOnly}
              style={[
                styles.secondaryBtn,
                getLiquidGlassButtonStyle('secondary', palette.mode),
              ]}
              accessibilityRole="button"
            >
              <Text style={{ color: palette.textPrimary, fontWeight: '700', fontSize: 13 }}>
                {strings.autoScroll.saveOnlyBtn}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleStartNow}
              style={[styles.primaryBtn, getLiquidGlassButtonStyle('primary', palette.mode)]}
              accessibilityRole="button"
            >
              <Ionicons name="flower-outline" size={16} color="#FFFFFF" />
              <Text
                style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {strings.autoScroll.startNowBtn}
              </Text>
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
    backgroundColor: 'rgba(15, 16, 14, 0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '88%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(128,128,128,0.4)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingBottom: 20,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  block: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowHint: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  footer: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  primaryBtn: {
    flex: 1.5,
    minHeight: 40,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
