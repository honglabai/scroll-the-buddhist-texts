import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Image,
  ImageBackground,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { canShareSegmentText } from '../domain/readingRules';
import { useApp, type FeedItem } from '../features/app/AppProvider';
import {
  getLocalizedEditionLabel,
  getLocalizedSourceRef,
  getLocalizedTopicLabel,
  getLocalizedTranslator,
  getLocalizedWorkTitle,
} from '../i18n/strings';
import { buildSharePayload } from '../services/shareService';
import { resolveSegmentCardTheme } from './pageArtworks';
import {
  getLiquidGlassButtonStyle,
  KEEP_ALL_TEXT_PROPS,
  KEEP_ALL_TEXT_STYLE,
  LIQUID_RADIUS,
  MIN_TOUCH_SIZE,
  OUTLINED_WHITE_TEXT_STYLE,
} from './theme';

type CardStylePreset = 'scenic' | 'hanji' | 'ink' | 'forest';

const CARD_PRESETS: Record<
  CardStylePreset,
  { label: string; bg: string; text: string; accent: string; sub: string; border: string }
> = {
  scenic: {
    label: '풍경 아트',
    bg: '#23201B',
    text: '#FFFFFF',
    accent: '#E8C584',
    sub: '#E5DFD2',
    border: '#C95B4B',
  },
  hanji: {
    label: '한지',
    bg: '#F5F2EB',
    text: '#1F1D1A',
    accent: '#C95B4B',
    sub: '#6F6A61',
    border: '#D6CEBA',
  },
  forest: {
    label: '산사',
    bg: '#23382F',
    text: '#F7F4EC',
    accent: '#E2C285',
    sub: '#C2D0C5',
    border: '#3C584C',
  },
  ink: {
    label: '수묵',
    bg: '#151C19',
    text: '#F2EFE6',
    accent: '#D4B47C',
    sub: '#A4B2A8',
    border: '#2D3A34',
  },
};

function resolveWebImageUri(src: ImageSourcePropType): string | null {
  if (typeof src === 'string') return src;
  if (src && typeof src === 'object' && 'uri' in src && typeof src.uri === 'string') {
    return src.uri;
  }
  const resolver = (
    Image as unknown as {
      resolveAssetSource?: (s: ImageSourcePropType) => { uri?: string };
    }
  ).resolveAssetSource;
  return resolver ? resolver(src)?.uri ?? null : null;
}

function loadHtmlImage(uri: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = uri;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawOutlinedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillColor: string,
  outlineWidth: number
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
  ctx.lineWidth = outlineWidth;
  ctx.strokeText(text, x, y);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = fillColor;
  ctx.fillText(text, x, y);
  ctx.restore();
}

async function renderQuoteCardPngWeb(params: {
  preset: CardStylePreset;
  artSource?: ImageSourcePropType;
  topicLabel: string;
  brandHeading: string;
  workTitle: string;
  sourceRef: string;
  bodyText: string;
  attribution: string;
}): Promise<{ blob: Blob; dataUrl: string; fileName: string } | null> {
  if (typeof document === 'undefined') return null;
  const style = CARD_PRESETS[params.preset];
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.preset === 'scenic' && params.artSource) {
    const uri = resolveWebImageUri(params.artSource);
    const loaded = uri ? await loadHtmlImage(uri) : null;
    if (loaded) {
      const scale = Math.max(canvas.width / loaded.width, canvas.height / loaded.height);
      const dw = loaded.width * scale;
      const dh = loaded.height * scale;
      ctx.drawImage(loaded, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    }
    const scrim = ctx.createLinearGradient(0, 0, 0, canvas.height);
    scrim.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
    scrim.addColorStop(0.32, 'rgba(0, 0, 0, 0.20)');
    scrim.addColorStop(0.66, 'rgba(0, 0, 0, 0.46)');
    scrim.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let fontSize =
      params.bodyText.length <= 42
        ? 70
        : params.bodyText.length <= 95
          ? 58
          : params.bodyText.length <= 150
            ? 46
            : params.bodyText.length <= 220
              ? 38
              : 32;
    ctx.font = `700 ${fontSize}px "Noto Sans KR", system-ui, sans-serif`;
    let lines = wrapLines(ctx, params.bodyText, canvas.width - 176);
    while (lines.length > 14 && fontSize > 26) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px "Noto Sans KR", system-ui, sans-serif`;
      lines = wrapLines(ctx, params.bodyText, canvas.width - 176);
    }
    const lineHeight = Math.round(fontSize * 1.44);

    const topicGap = 54;
    const sourceGap = 58;
    const blockHeight = lines.length * lineHeight;
    const centerY = canvas.height * 0.5;
    const firstLineY = centerY - blockHeight / 2 + lineHeight / 2;

    ctx.font = '700 36px "Noto Sans KR", system-ui, sans-serif';
    drawOutlinedCenteredText(
      ctx,
      params.topicLabel,
      canvas.width / 2,
      firstLineY - lineHeight / 2 - topicGap,
      '#FFFFFF',
      7
    );

    ctx.font = `700 ${fontSize}px "Noto Sans KR", system-ui, sans-serif`;
    lines.forEach((line, idx) => {
      drawOutlinedCenteredText(ctx, line, canvas.width / 2, firstLineY + idx * lineHeight, '#FFFFFF', 10);
    });

    ctx.font = '600 36px "Noto Sans KR", system-ui, sans-serif';
    drawOutlinedCenteredText(
      ctx,
      params.sourceRef,
      canvas.width / 2,
      firstLineY + (lines.length - 1) * lineHeight + lineHeight / 2 + sourceGap,
      '#F7F4EC',
      7
    );
  } else {
    ctx.strokeStyle = style.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, canvas.width - 112, canvas.height - 112);

    ctx.fillStyle = style.accent;
    ctx.font = '600 34px sans-serif';
    ctx.fillText(params.brandHeading, 110, 165);

    ctx.fillStyle = style.sub;
    ctx.font = '600 32px sans-serif';
    ctx.fillText(`${params.workTitle} · ${params.sourceRef}`, 110, 235);

    ctx.fillStyle = style.text;
    let plainFontSize = params.bodyText.length <= 120 ? 50 : params.bodyText.length <= 200 ? 40 : 34;
    ctx.font = `600 ${plainFontSize}px sans-serif`;
    let lines = wrapLines(ctx, params.bodyText, canvas.width - 220);
    while (lines.length > 16 && plainFontSize > 26) {
      plainFontSize -= 2;
      ctx.font = `600 ${plainFontSize}px sans-serif`;
      lines = wrapLines(ctx, params.bodyText, canvas.width - 220);
    }
    const plainLineHeight = Math.round(plainFontSize * 1.55);
    const startY = Math.max(360, 900 - Math.round((lines.length * plainLineHeight) / 2));
    lines.forEach((line, idx) => {
      ctx.fillText(line, 110, startY + idx * plainLineHeight);
    });

    ctx.fillStyle = style.sub;
    ctx.font = '400 28px sans-serif';
    ctx.fillText(params.attribution, 110, canvas.height - 140);
  }

  const fileName = `maeumgongdeok-${params.sourceRef.replace(/\s+/g, '-')}.png`;
  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  return { blob, dataUrl, fileName };
}

export function ViralShareModal({
  visible,
  item,
  onClose,
}: {
  visible: boolean;
  item: FeedItem | null;
  onClose: () => void;
}) {
  const { appLanguage, strings } = useApp();
  const insets = useSafeAreaInsets();
  const [preset, setPreset] = useState<CardStylePreset>('scenic');
  const [feedback, setFeedback] = useState<string | null>(null);

  const shareInfo = useMemo(() => {
    if (!item || !item.segmentText) return null;
    return buildSharePayload({
      work: item.work,
      segment: item.segment,
      edition: item.edition,
      segmentText: item.segmentText,
      rights: item.rights,
      appLanguage,
    });
  }, [appLanguage, item]);

  if (!item || !item.segmentText) return null;

  const workTitle = getLocalizedWorkTitle(item.work, appLanguage);
  const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);
  const edLabel = getLocalizedEditionLabel(item.edition, appLanguage);
  const translator = getLocalizedTranslator(item.edition, appLanguage);

  const allowText = canShareSegmentText(item.rights);
  const cardTheme = CARD_PRESETS[preset];
  const rawBody = item.segmentText.paraphrase ?? item.segmentText.text;
  const cardBody = allowText ? rawBody : strings.viralModal.restrictedBody;
  const attribution = `${edLabel} · ${translator}`;
  const brandHeading = appLanguage === 'en' ? 'Mindful Merit' : '마음공덕 · Mindful Merit';
  const topicLabel = getLocalizedTopicLabel(item.segment.topics[0] ?? '수행', appLanguage);
  const workArtSource = resolveSegmentCardTheme(item.segment, item.work.id).image;

  const triggerWebDownload = (dataUrl: string, fileName: string) => {
    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    link.click();
  };

  const renderWebCard = () =>
    renderQuoteCardPngWeb({
      preset,
      artSource: workArtSource,
      topicLabel,
      brandHeading,
      workTitle,
      sourceRef,
      bodyText: cardBody,
      attribution,
    });

  const handleCopy = async () => {
    const textToCopy = shareInfo?.message ?? `${workTitle} · ${sourceRef}`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(textToCopy);
      setFeedback(strings.viralModal.copiedMsg);
      return;
    }
    await Share.share({ title: shareInfo?.title ?? workTitle, message: textToCopy });
  };

  const handleNativeOrWebShare = async () => {
    if (Platform.OS === 'web') {
      const rendered = await renderWebCard();
      if (rendered && typeof navigator !== 'undefined') {
        const file = new File([rendered.blob], rendered.fileName, { type: 'image/png' });
        const nav = navigator as Navigator & {
          canShare?: (data: ShareData) => boolean;
        };
        if (nav.share && nav.canShare?.({ files: [file] })) {
          try {
            await nav.share({
              files: [file],
              title: `${workTitle} · ${sourceRef}`,
            });
            return;
          } catch {
            // User cancelled or file-share aborted; fall through to download
          }
        }
        triggerWebDownload(rendered.dataUrl, rendered.fileName);
        setFeedback(strings.viralModal.savedImageMsg);
        return;
      }
    }
    const message = shareInfo?.message ?? `${workTitle} · ${sourceRef}`;
    await Share.share({
      title: shareInfo?.title ?? workTitle,
      message,
    });
  };

  const handleSaveCardImage = async () => {
    if (Platform.OS === 'web') {
      const rendered = await renderWebCard();
      if (rendered) {
        triggerWebDownload(rendered.dataUrl, rendered.fileName);
        setFeedback(strings.viralModal.savedImageMsg);
      }
      return;
    }
    await handleNativeOrWebShare();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: 20 + Math.max(insets.bottom, 0) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{strings.viralModal.title}</Text>
              <Text style={styles.subtitle}>{strings.viralModal.subtitle}</Text>
            </View>
            <Pressable
              onPress={() => {
                setFeedback(null);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.noteModal.discard}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={24} color="#F2EFE6" />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ gap: 14 }}>
            {/* Theme Picker */}
            <View style={styles.presetRow}>
              {(Object.keys(CARD_PRESETS) as CardStylePreset[]).map((key) => {
                const active = preset === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setPreset(key)}
                    style={[
                      styles.presetChip,
                      getLiquidGlassButtonStyle(active ? 'primary' : 'darkGlass', 'dark'),
                    ]}
                  >
                    <Text style={{ color: '#F2EFE6', fontWeight: '700', fontSize: 12 }}>
                      {strings.viralModal.presets[key]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Preview Card */}
            {preset === 'scenic' ? (
              <ImageBackground
                source={workArtSource}
                style={[styles.previewCard, styles.scenicPreviewCard]}
                imageStyle={{ borderRadius: 16 }}
                resizeMode="cover"
              >
                <View
                  style={[
                    styles.scenicPreviewScrim,
                    Platform.OS === 'web'
                      ? ({
                          backgroundImage:
                            'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.20) 32%, rgba(0,0,0,0.46) 66%, rgba(0,0,0,0.72) 100%)',
                          backgroundColor: 'transparent',
                        } as unknown as Record<string, unknown>)
                      : undefined,
                  ]}
                />
                <View style={styles.scenicPreviewContent}>
                  <Text style={[styles.scenicTopic, OUTLINED_WHITE_TEXT_STYLE]} numberOfLines={1}>
                    {topicLabel}
                  </Text>
                  <Text
                    {...KEEP_ALL_TEXT_PROPS}
                    style={[styles.scenicBody, KEEP_ALL_TEXT_STYLE, OUTLINED_WHITE_TEXT_STYLE]}
                  >
                    {cardBody}
                  </Text>
                  <Text style={[styles.scenicSource, OUTLINED_WHITE_TEXT_STYLE]}>
                    {sourceRef}
                  </Text>
                </View>
              </ImageBackground>
            ) : (
              <View
                style={[
                  styles.previewCard,
                  { backgroundColor: cardTheme.bg, borderColor: cardTheme.accent },
                ]}
              >
                <View style={styles.cardTop}>
                  <Ionicons name="flower-outline" size={18} color={cardTheme.accent} />
                  <Text style={{ color: cardTheme.accent, fontWeight: '700', fontSize: 12 }}>
                    {brandHeading}
                  </Text>
                </View>
                <Text style={{ color: cardTheme.sub, fontSize: 12, fontWeight: '600' }}>
                  {workTitle} · {sourceRef}
                </Text>
                <Text {...KEEP_ALL_TEXT_PROPS} style={[styles.previewBody, { color: cardTheme.text }]}>
                  {cardBody}
                </Text>
                <Text style={{ color: cardTheme.sub, fontSize: 11 }}>{attribution}</Text>
              </View>
            )}

            {feedback && (
              <Text style={{ color: '#D4B47C', fontSize: 13, textAlign: 'center', fontWeight: '600' }}>
                {feedback}
              </Text>
            )}

            {/* Action Buttons */}
            <View style={styles.btnGrid}>
              <Pressable
                onPress={handleSaveCardImage}
                accessibilityRole="button"
                accessibilityLabel={strings.viralModal.saveImage}
                style={[styles.primaryBtn, getLiquidGlassButtonStyle('primary', 'dark')]}
              >
                <Ionicons name="image-outline" size={16} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {Platform.OS === 'web' ? strings.viralModal.saveImage : strings.viralModal.shareCard}
                </Text>
              </Pressable>

              <View style={styles.secondaryRow}>
                <Pressable
                  onPress={handleCopy}
                  accessibilityRole="button"
                  accessibilityLabel={strings.viralModal.copyText}
                  style={[styles.secondaryBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
                >
                  <Ionicons name="copy-outline" size={16} color="#F2EFE6" />
                  <Text style={styles.secondaryBtnText}>{strings.viralModal.copyText}</Text>
                </Pressable>

                <Pressable
                  onPress={handleNativeOrWebShare}
                  accessibilityRole="button"
                  accessibilityLabel={strings.viralModal.sendFriend}
                  style={[styles.secondaryBtn, getLiquidGlassButtonStyle('darkGlass', 'dark')]}
                >
                  <Ionicons name="paper-plane-outline" size={16} color="#F2EFE6" />
                  <Text style={styles.secondaryBtnText}>{strings.viralModal.sendFriend}</Text>
                </Pressable>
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
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#19221F',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderTopColor: '#2F403A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: { color: '#F2EFE6', fontSize: 18, fontWeight: '800' },
  subtitle: { color: '#B9C7BC', fontSize: 12, marginTop: 3 },
  closeBtn: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetRow: { flexDirection: 'row', gap: 6 },
  presetChip: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCard: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 22,
    gap: 12,
  },
  scenicPreviewCard: {
    overflow: 'hidden',
    borderWidth: 0,
    minHeight: 280,
    justifyContent: 'center',
  },
  scenicPreviewContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 18,
  },
  scenicTopic: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  scenicBody: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 29,
    fontWeight: '700',
    textAlign: 'center',
  },
  scenicSource: {
    color: '#F7F4EC',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  scenicPreviewScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16, 18, 15, 0.58)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  previewBody: {
    ...KEEP_ALL_TEXT_STYLE,
    fontSize: 19,
    lineHeight: 29,
    fontWeight: '600',
    marginVertical: 6,
  },
  btnGrid: { gap: 6, marginTop: 4, paddingBottom: 12 },
  secondaryRow: { flexDirection: 'row', gap: 6 },
  primaryBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  secondaryBtn: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: LIQUID_RADIUS,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: { color: '#F2EFE6', fontWeight: '700', fontSize: 13 },
});
