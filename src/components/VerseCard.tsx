import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { canReadWithTTS } from '../domain/readingRules';
import type { AppLanguage, FontScaleLevel } from '../domain/types';
import type { FeedItem } from '../features/app/AppProvider';
import {
  getLocalizedEditionLabel,
  getLocalizedSourceRef,
  getLocalizedTopicLabel,
  getLocalizedWorkTitle,
  getStrings,
} from '../i18n/strings';
import { resolveSegmentCardTheme } from './pageArtworks';
import {
  getFontSize,
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
  MIN_TOUCH_SIZE,
  OUTLINED_WHITE_TEXT_STYLE,
  type ThemePalette,
} from './theme';

interface VerseCardProps {
  item: FeedItem;
  index: number;
  total: number;
  cardHeight: number;
  topInset: number;
  bottomInset?: number;
  extraTopOffset?: number;
  palette: ThemePalette;
  appLanguage?: AppLanguage;
  fontScaleLevel: FontScaleLevel;
  fontStyle: 'sans' | 'serif';
  lineHeightMultiplier: number;
  isBookmarked: boolean;
  noteCount: number;
  isTtsActive: boolean;
  isBgmEnabled?: boolean;
  scenicBackdropActive?: boolean;
  immersive?: boolean;
  canGoNext: boolean;
  onNext: () => void;
  onToggleBgm?: () => void;
  onToggleBookmark: () => void;
  onOpenStudy: () => void;
  onOpenNote: () => void;
  onOpenViralCard: () => void;
  onToggleTts: (spokenText: string) => void;
}

export function VerseCard({
  item,
  index,
  total,
  cardHeight,
  topInset,
  bottomInset = 68,
  extraTopOffset = 0,
  palette,
  appLanguage = 'ko',
  fontScaleLevel,
  fontStyle,
  lineHeightMultiplier,
  isBookmarked,
  noteCount,
  isTtsActive,
  isBgmEnabled = true,
  immersive = false,
  canGoNext,
  onNext,
  onToggleBgm,
  onToggleBookmark,
  onOpenStudy,
  onOpenNote,
  onOpenViralCard,
  onToggleTts,
}: VerseCardProps) {
  const [longReadOpen, setLongReadOpen] = useState(false);
  const [showFullTranslation, setShowFullTranslation] = useState(false);

  const strings = getStrings(appLanguage);
  const baseFontSize = getFontSize(fontScaleLevel);
  const fontFamily =
    fontStyle === 'serif'
      ? Platform.select({
          ios: 'AppleMyungjo',
          android: 'serif',
          web: appLanguage === 'en' ? '"Noto Serif", Georgia, serif' : '"Noto Serif KR", Georgia, serif',
        })
      : Platform.select({
          web:
            appLanguage === 'en'
              ? 'system-ui, -apple-system, sans-serif'
              : '"Noto Sans KR", system-ui, sans-serif',
        });

  const hasParaphrase = Boolean(item.segmentText?.paraphrase?.trim());
  const fullTranslationText = item.segmentText?.text ?? strings.card.missingEditionText;
  const primaryQuoteText =
    !showFullTranslation && item.segmentText?.paraphrase
      ? item.segmentText.paraphrase
      : fullTranslationText;

  const isVeryLong = primaryQuoteText.length > 130 || primaryQuoteText.includes('\n');
  const displayFontSize =
    primaryQuoteText.length <= 42
      ? Math.min(27, baseFontSize + 2)
      : primaryQuoteText.length <= 95
        ? Math.min(23, baseFontSize - 1)
        : primaryQuoteText.length <= 150
          ? Math.max(15, Math.min(18, baseFontSize - 4))
          : 14;
  const displayLineHeight = Math.round(displayFontSize * Math.min(1.5, Math.max(1.36, lineHeightMultiplier)));

  const ttsAllowed = canReadWithTTS(item.rights);
  const workTitle = getLocalizedWorkTitle(item.work, appLanguage);
  const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);
  const originalEditionLabel = item.originalEdition
    ? getLocalizedEditionLabel(item.originalEdition, appLanguage)
    : '';

  const primaryTopicRaw = item.segment.topics[0] ?? '수행';
  const topicLabel = getLocalizedTopicLabel(primaryTopicRaw, appLanguage);
  const cardTheme = resolveSegmentCardTheme(item.segment, item.work.id);

  const progressPct = total > 0 ? Math.min(100, Math.round(((index + 1) / total) * 100)) : 0;
  const isCompact = cardHeight < 650;
  const topHeaderClearance = topInset + 52 + extraTopOffset;

  return (
    <View style={[styles.fullContainer, { height: cardHeight }]}>
      {/* Full-Screen App Background Artwork extending behind top controls and transparent bottom bar */}
      <Image source={cardTheme.image} style={styles.fullBleedBgImage} resizeMode="cover" />
      {Platform.OS === 'web' ? (
        <View
          pointerEvents="none"
          style={[
            styles.fullBleedScrim,
            {
              backgroundImage:
                'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.20) 32%, rgba(0,0,0,0.46) 66%, rgba(0,0,0,0.72) 100%)',
            } as unknown as Record<string, unknown>,
          ]}
        />
      ) : (
        <View
          pointerEvents="none"
          style={[styles.fullBleedScrim, { backgroundColor: 'rgba(10, 14, 12, 0.44)' }]}
        />
      )}

      {/* Discreet Counter + Draft Status Pill below Floating Top Bar */}
      {!immersive && (
        <View pointerEvents="none" style={[styles.cardTopOverlayRow, { top: topHeaderClearance + 2 }]}>
          <View style={[styles.counterBadge, getLiquidGlassButtonStyle('darkGlass', 'dark')]}>
            <Text style={[styles.counterBadgeText, OUTLINED_WHITE_TEXT_STYLE]}>
              {index + 1} / {total}
            </Text>
          </View>
          {hasParaphrase && (
            <View style={[styles.draftBadge, getLiquidGlassButtonStyle('darkGlass', 'dark')]}>
              <Text style={[styles.draftBadgeText, OUTLINED_WHITE_TEXT_STYLE]}>
                {strings.shortCard.draftBadge}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Full-Screen Content Stage */}
      <View
        style={[
          styles.contentStage,
          immersive
            ? {
                paddingLeft: 24,
                paddingRight: 24,
                paddingTop: topInset + 24,
                paddingBottom: 24,
              }
            : {
                paddingTop: topHeaderClearance + 42,
                paddingBottom: bottomInset + 36,
              },
        ]}
      >
        <View style={styles.centeredPassage}>
          {/* Topic Subtitle */}
          <Text
            style={[styles.topicCaption, OUTLINED_WHITE_TEXT_STYLE]}
            numberOfLines={1}
          >
            {topicLabel}
          </Text>

          {/* Centered Hero Scripture Passage / Teaching — Full text without '...' truncation */}
          <ScrollView
            style={{
              maxHeight: Math.max(200, cardHeight - topHeaderClearance - bottomInset - 190),
              width: '100%',
            }}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            <Pressable
              onPress={() => setLongReadOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`${topicLabel}. ${primaryQuoteText}`}
              style={styles.quotePressable}
            >
              <Text
                {...KEEP_ALL_TEXT_PROPS}
                style={[
                  styles.quoteBody,
                  KEEP_ALL_TEXT_STYLE,
                  OUTLINED_WHITE_TEXT_STYLE,
                  {
                    fontSize: displayFontSize,
                    lineHeight: displayLineHeight,
                    fontFamily,
                  },
                ]}
              >
                {primaryQuoteText}
              </Text>
            </Pressable>
          </ScrollView>

          {/* Source Reference & Page Attribution */}
          <Text
            {...KEEP_ALL_TEXT_PROPS}
            style={[styles.sourceCitation, KEEP_ALL_TEXT_STYLE, OUTLINED_WHITE_TEXT_STYLE]}
          >
            {sourceRef}
          </Text>

          {/* Quick Inline Expansion Chips (Full Translation / Full Modal / Original Text) */}
          {!immersive && (
            <View style={styles.inlineToggleRow}>
              {hasParaphrase && (
                <Pressable
                  onPress={() => setShowFullTranslation((v) => !v)}
                  accessibilityRole="button"
                  style={[styles.inlineChip, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
                >
                  <Text style={[styles.inlineChipText, OUTLINED_WHITE_TEXT_STYLE]}>
                    {showFullTranslation
                      ? strings.shortCard.hideFullTranslation
                      : strings.shortCard.fullTranslation}
                  </Text>
                </Pressable>
              )}
              {(isVeryLong || Boolean(item.originalText)) && (
                <Pressable
                  onPress={() => setLongReadOpen(true)}
                  accessibilityRole="button"
                  style={[styles.inlineChip, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
                >
                  <Text style={[styles.inlineChipText, OUTLINED_WHITE_TEXT_STYLE]}>
                    {item.originalText
                      ? strings.shortCard.originalLabel
                      : strings.scrollUi.fullScreenView}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Bottom-Center Next Passage / Vertical Swipe Affordance above Transparent Tab Bar */}
        {!immersive && canGoNext && (
          <Pressable
            onPress={onNext}
            accessibilityRole="button"
            accessibilityLabel={strings.shortCard.swipeNextHint}
            style={[styles.bottomSwipeCue, { bottom: bottomInset + 8 }]}
          >
            <Ionicons name="chevron-up" size={16} color="#FFFFFF" style={{ marginBottom: -4 }} />
            <Text style={[styles.bottomSwipeText, OUTLINED_WHITE_TEXT_STYLE]}>
              {strings.shortCard.swipeNextHint}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Right-Side Vertical Viral & Engagement Rail (Music Toggle at Top) */}
      {!immersive && (
        <View
          style={[
            styles.rightViralRail,
            {
              bottom: bottomInset + (isCompact ? 8 : 14),
              gap: isCompact ? 5 : 8,
            },
          ]}
        >
        {onToggleBgm && (
          <ShortsActionButton
            icon={isBgmEnabled ? 'musical-notes' : 'volume-mute-outline'}
            label={isBgmEnabled ? strings.shortCard.bgmOn : strings.shortCard.bgmOff}
            iconColor={isBgmEnabled ? '#98E8B9' : '#FFFFFF'}
            compact={isCompact}
            onPress={onToggleBgm}
            accessibilityLabel={isBgmEnabled ? strings.shortCard.bgmTurnOff : strings.shortCard.bgmTurnOn}
          />
        )}

        <ShortsActionButton
          icon={isBookmarked ? 'heart' : 'heart-outline'}
          label={strings.shortCard.like}
          iconColor={isBookmarked ? '#FF7566' : '#FFFFFF'}
          compact={isCompact}
          onPress={onToggleBookmark}
          accessibilityLabel={isBookmarked ? strings.card.liked : strings.card.like}
        />

        <ShortsActionButton
          icon={noteCount > 0 ? 'bookmark' : 'bookmark-outline'}
          label={strings.shortCard.note}
          iconColor={noteCount > 0 ? '#F3CE84' : '#FFFFFF'}
          badge={noteCount > 0 ? noteCount : undefined}
          badgeColor={palette.coral}
          compact={isCompact}
          onPress={onOpenNote}
          accessibilityLabel={strings.card.note}
        />

        <ShortsActionButton
          icon={isTtsActive ? 'stop-circle' : 'volume-medium-outline'}
          label={strings.shortCard.listen}
          iconColor={isTtsActive ? '#FF7566' : '#FFFFFF'}
          dimmed={!ttsAllowed}
          compact={isCompact}
          onPress={() => onToggleTts(primaryQuoteText)}
          accessibilityLabel={isTtsActive ? strings.card.ttsStop : strings.card.ttsPlay}
        />

        <ShortsActionButton
          icon="book-outline"
          label={strings.shortCard.study}
          iconColor="#FFFFFF"
          compact={isCompact}
          onPress={onOpenStudy}
          accessibilityLabel={strings.study.title}
        />

        <ShortsActionButton
          icon="share-social-outline"
          label={strings.shortCard.share}
          iconColor="#FFFFFF"
          compact={isCompact}
          onPress={onOpenViralCard}
          accessibilityLabel={strings.card.forward}
        />

        <View style={[styles.percentBadge, getLiquidGlassButtonStyle('darkGlass', 'dark')]} accessibilityLabel={`${progressPct}%`}>
          <Text style={[styles.percentBadgeText, OUTLINED_WHITE_TEXT_STYLE]}>{progressPct}%</Text>
        </View>
      </View>
      )}

      {/* Full Passage + 1914 Original Text Reader Modal */}
      <Modal
        visible={longReadOpen}
        animationType="slide"
        onRequestClose={() => setLongReadOpen(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: palette.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
            <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
              {workTitle} · {sourceRef}
            </Text>
            <Pressable
              onPress={() => setLongReadOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={strings.card.readFullClose}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={24} color={palette.textPrimary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            {hasParaphrase && (
              <View style={[styles.modalSectionBox, { borderLeftColor: palette.coral }]}>
                <Text style={{ color: palette.coral, fontSize: 12, fontWeight: '700', marginBottom: 4 }}>
                  {strings.shortCard.draftBadge} · {topicLabel}
                </Text>
                <Text
                  {...KEEP_ALL_TEXT_PROPS}
                  style={[
                    KEEP_ALL_TEXT_STYLE,
                    { color: palette.textPrimary, fontSize: 18, fontWeight: '700', lineHeight: 27 },
                  ]}
                >
                  {item.segmentText?.paraphrase}
                </Text>
              </View>
            )}

            <Text
              {...KEEP_ALL_TEXT_PROPS}
              style={[
                styles.modalVerseText,
                KEEP_ALL_TEXT_STYLE,
                {
                  color: palette.textPrimary,
                  fontSize: baseFontSize,
                  lineHeight: Math.round(baseFontSize * lineHeightMultiplier),
                  fontFamily,
                },
              ]}
            >
              {fullTranslationText}
            </Text>

            {item.originalText && (
              <View style={[styles.originalModalBox, { borderTopColor: palette.border }]}>
                <Text style={{ color: palette.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
                  {strings.card.originalLabel} · {originalEditionLabel}
                </Text>
                <Text style={{ color: palette.textPrimary, fontSize: 16, lineHeight: 26 }}>
                  {item.originalText.text}
                </Text>
              </View>
            )}

            <Pressable
              onPress={() => {
                setLongReadOpen(false);
                onOpenStudy();
              }}
              style={[styles.modalStudyCta, getLiquidGlassButtonStyle('primary', palette.mode)]}
            >
              <Ionicons name="book-outline" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>
                {strings.scrollUi.exploreDeeper}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function ShortsActionButton({
  icon,
  label,
  iconColor,
  badge,
  badgeColor,
  dimmed,
  compact,
  onPress,
  accessibilityLabel,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  iconColor: string;
  badge?: number;
  badgeColor?: string;
  dimmed?: boolean;
  compact?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const size = compact ? 36 : 40;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
      style={[styles.shortsBtnCol, dimmed && { opacity: 0.45 }]}
    >
      <View
        style={[
          styles.shortsIconCircle,
          getLiquidGlassButtonStyle('darkGlass', 'dark'),
          {
            width: size,
            height: size,
            borderRadius: LIQUID_RADIUS,
          },
        ]}
      >
        <Ionicons name={icon} size={compact ? 18 : 20} color={iconColor} />
        {typeof badge === 'number' && badge > 0 && (
          <View style={[styles.badgeDot, { backgroundColor: badgeColor ?? '#C95B4B' }]}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.shortsBtnLabel, OUTLINED_WHITE_TEXT_STYLE]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fullContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0E1512',
  },
  fullBleedBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  fullBleedScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardTopOverlayRow: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  counterBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  counterBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  draftBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  draftBadgeText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 10,
    fontWeight: '600',
  },
  contentStage: {
    flex: 1,
    paddingLeft: 18,
    paddingRight: 72,
    paddingTop: 6,
    paddingBottom: 38,
    justifyContent: 'center',
  },
  centeredPassage: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  topicCaption: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  quotePressable: {
    width: '100%',
    alignItems: 'center',
  },
  quoteBody: {
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
  },
  sourceCitation: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 2,
  },
  inlineToggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  inlineChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
  },
  inlineChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  bottomSwipeCue: {
    position: 'absolute',
    left: 18,
    right: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  bottomSwipeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  rightViralRail: {
    position: 'absolute',
    right: 10,
    alignItems: 'center',
    zIndex: 10,
  },
  shortsBtnCol: {
    alignItems: 'center',
    gap: 2,
  },
  shortsIconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  shortsBtnLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  badgeDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  percentBadge: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  percentBadgeText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 10,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    paddingTop: 48,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  closeBtn: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    padding: 20,
    gap: 16,
    paddingBottom: 48,
  },
  modalSectionBox: {
    paddingLeft: 12,
    paddingVertical: 4,
    borderLeftWidth: 3,
  },
  modalVerseText: {
    fontWeight: '500',
  },
  originalModalBox: {
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  modalStudyCta: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
});
