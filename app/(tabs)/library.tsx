import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageBgPickerModal } from '../../src/components/PageBgPickerModal';
import { ScenicHeroCard } from '../../src/components/ScenicHeroCard';
import { resolvePageArtwork, resolveWorkArtwork } from '../../src/components/pageArtworks';
import { getLiquidGlassButtonStyle, KEEP_ALL_TEXT_PROPS, KEEP_ALL_TEXT_STYLE, LIQUID_RADIUS } from '../../src/components/theme';
import type { SearchResultItem } from '../../src/data/repository';
import { useApp } from '../../src/features/app/AppProvider';
import {
  getLocalizedEditionLabel,
  getLocalizedSourceRef,
  getLocalizedWorkDescription,
  getLocalizedWorkSubtitle,
  getLocalizedWorkTitle,
} from '../../src/i18n/strings';

export default function LibraryScreen() {
  const router = useRouter();
  const {
    palette,
    appLanguage,
    strings,
    settings,
    works,
    currentWork,
    sectionsForCurrentWork,
    feedItems,
    bookmarks,
    search,
    selectWorkAndSegment,
    navigateToSegmentById,
  } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[] | null>(null);
  const [bgPickerOpen, setBgPickerOpen] = useState(false);

  const libraryHeroSource = resolvePageArtwork('library', settings).source;
  const primaryWork = currentWork ?? works[0] ?? null;

  const sectionStats = React.useMemo(() => {
    const countMap = new Map<string, number>();
    const firstSegMap = new Map<string, string>();
    for (const fi of feedItems) {
      const sid = fi.segment.sectionId;
      countMap.set(sid, (countMap.get(sid) ?? 0) + 1);
      if (!firstSegMap.has(sid)) {
        firstSegMap.set(sid, fi.segment.id);
      }
    }
    return { countMap, firstSegMap };
  }, [feedItems]);

  const feedItemBySegId = React.useMemo(() => {
    const map = new Map<string, (typeof feedItems)[number]>();
    for (const fi of feedItems) {
      map.set(fi.segment.id, fi);
    }
    return map;
  }, [feedItems]);

  const savedPreviewRows = React.useMemo(() => {
    return bookmarks.slice(0, 8).map((bm) => {
      const matched = feedItemBySegId.get(bm.segmentId);
      const preview = matched
        ? appLanguage === 'ko'
          ? matched.segmentText?.paraphrase ?? matched.segmentText?.text ?? ''
          : matched.segmentText?.text ?? matched.segmentText?.paraphrase ?? ''
        : '';
      const sourceRef = matched ? getLocalizedSourceRef(matched.segment, appLanguage) : bm.segmentId;
      return {
        bookmark: bm,
        sourceRef,
        preview,
      };
    });
  }, [appLanguage, bookmarks, feedItemBySegId]);

  useEffect(() => {
    if (!query.trim()) return;
    let cancelled = false;
    search(query).then((found) => {
      if (!cancelled) setResults(found);
    });
    return () => {
      cancelled = true;
    };
  }, [appLanguage, query, search]);

  const handleSearch = async (text: string) => {
    setQuery(text);
    if (!text.trim()) {
      setResults(null);
      return;
    }
    const found = await search(text);
    setResults(found);
  };

  const renderHighlighted = (text: string, q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return <Text style={{ color: palette.textPrimary }}>{text}</Text>;
    const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
    if (idx < 0) return <Text style={{ color: palette.textPrimary }}>{text}</Text>;
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + trimmed.length);
    const after = text.slice(idx + trimmed.length);
    return (
      <Text style={{ color: palette.textPrimary }}>
        {before}
        <Text style={{ backgroundColor: palette.highlightBg, fontWeight: '700' }}>{match}</Text>
        {after}
      </Text>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{strings.library.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable
              onPress={() => router.push('/saved')}
              style={[styles.savedShortcutBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Ionicons name="bookmark-outline" size={14} color={palette.coral} />
              <Text style={{ color: palette.textPrimary, fontSize: 12, fontWeight: '700' }}>
                {strings.tabs.saved}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/my')}
              accessibilityLabel={strings.tabs.my}
              style={[styles.profileBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
            >
              <Ionicons name="person-circle-outline" size={20} color={palette.textPrimary} />
            </Pressable>
          </View>
        </View>
        <View style={[styles.searchBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Ionicons name="search-outline" size={20} color={palette.textSecondary} />
          <TextInput
            value={query}
            onChangeText={handleSearch}
            placeholder={strings.library.searchPlaceholder}
            placeholderTextColor={palette.textSecondary}
            accessibilityLabel={strings.library.searchPlaceholder}
            style={[styles.searchInput, { color: palette.textPrimary }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => handleSearch('')} accessibilityLabel="Clear">
              <Ionicons name="close-circle" size={20} color={palette.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {results !== null ? (
        <ScrollView contentContainerStyle={styles.list}>
          <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
            {strings.library.searchCount(results.length)}
          </Text>
          {results.length === 0 ? (
            <View style={[styles.emptyBox, { borderBottomColor: palette.border }]}>
              <Text style={{ color: palette.textSecondary }}>{strings.library.noResults}</Text>
            </View>
          ) : (
            results.map((r) => (
              <Pressable
                key={`${r.segment.id}-${r.edition.id}`}
                onPress={async () => {
                  await selectWorkAndSegment(r.work.id, r.segment.id, 'sequential');
                  router.push('/(tabs)/scroll');
                }}
                style={[styles.listRow, { borderBottomColor: palette.border }]}
              >
                <Text style={{ color: palette.coral, fontWeight: '700', fontSize: 13 }}>
                  {getLocalizedWorkTitle(r.work, appLanguage)} · {getLocalizedSourceRef(r.segment, appLanguage)}
                </Text>
                <View style={{ marginTop: 4 }}>{renderHighlighted(r.segmentText.text, query)}</View>
                <Text style={{ color: palette.textSecondary, fontSize: 11, marginTop: 6 }}>
                  {getLocalizedEditionLabel(r.edition, appLanguage)}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          <ScenicHeroCard
            source={libraryHeroSource}
            badgeText={strings.artwork.libraryBannerBadge}
            title={
              primaryWork ? getLocalizedWorkTitle(primaryWork, appLanguage) : strings.artwork.libraryBannerTitle
            }
            subtitle={strings.artwork.libraryBannerSub(sectionsForCurrentWork.length || 9)}
            changeArtLabel={strings.artwork.changeBg}
            onPressChangeArt={() => setBgPickerOpen(true)}
            height={186}
            cardBg={palette.card}
            cardBorder={palette.border}
          />

          {/* Saved / Bookmarked Passages First */}
          <View style={[styles.savedSectionBlock, { borderBottomColor: palette.border }]}>
            <View style={styles.savedSectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="heart" size={16} color={palette.coral} />
                <Text style={{ color: palette.textPrimary, fontSize: 16, fontWeight: '800' }}>
                  {strings.library.savedSectionTitle}
                </Text>
                <View style={[styles.countBadge, { borderColor: palette.border }]}>
                  <Text style={{ color: palette.coral, fontSize: 11, fontWeight: '700' }}>
                    {bookmarks.length}
                  </Text>
                </View>
              </View>
              {bookmarks.length > 0 && (
                <Pressable
                  onPress={() => router.push('/saved')}
                  accessibilityRole="button"
                  style={[styles.viewAllBtn, getLiquidGlassButtonStyle('secondary', palette.mode)]}
                >
                  <Text style={{ color: palette.coral, fontSize: 11, fontWeight: '700' }}>
                    {strings.library.savedViewAll}
                  </Text>
                </Pressable>
              )}
            </View>

            {savedPreviewRows.length === 0 ? (
              <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 6 }}>
                {strings.library.savedSectionEmpty}
              </Text>
            ) : (
              savedPreviewRows.map(({ bookmark, sourceRef, preview }) => (
                <Pressable
                  key={`${bookmark.segmentId}-${bookmark.createdAt}`}
                  onPress={async () => {
                    await navigateToSegmentById(bookmark.segmentId);
                    router.push('/(tabs)/scroll');
                  }}
                  accessibilityRole="button"
                  style={[styles.savedRowItem, { borderTopColor: palette.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.coral, fontSize: 12, fontWeight: '700' }}>
                      {sourceRef}
                    </Text>
                    {preview ? (
                      <Text
                        style={{ color: palette.textPrimary, fontSize: 14, lineHeight: 20, marginTop: 2 }}
                        numberOfLines={2}
                      >
                        {preview}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={palette.textSecondary} />
                </Pressable>
              ))
            )}
          </View>

          {primaryWork && (
            <View style={[styles.workHeaderBlock, { borderBottomColor: palette.border }]}>
              <View style={styles.workRow}>
                <Image
                  source={resolveWorkArtwork(primaryWork.id).source}
                  style={styles.workThumb}
                  resizeMode="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.textPrimary, fontSize: 17, fontWeight: '700' }}>
                    {getLocalizedWorkTitle(primaryWork, appLanguage)}
                  </Text>
                  {getLocalizedWorkSubtitle(primaryWork, appLanguage) && (
                    <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                      {getLocalizedWorkSubtitle(primaryWork, appLanguage)}
                    </Text>
                  )}
                </View>
                <View style={[styles.countBadge, { borderColor: palette.border }]}>
                  <Text style={{ color: palette.coral, fontSize: 11, fontWeight: '700' }}>
                    {strings.library.unitLabel(primaryWork.totalSegments)}
                  </Text>
                </View>
              </View>
              {getLocalizedWorkDescription(primaryWork, appLanguage) && (
                <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 8 }}>
                  {getLocalizedWorkDescription(primaryWork, appLanguage)}
                </Text>
              )}
            </View>
          )}

          {/* Editorial Introduction: Manhae Han Yong-un & Bulgyodaejeon */}
          <View style={[styles.aboutBlock, { borderBottomColor: palette.border }]}>
            <View style={styles.aboutHeaderRow}>
              <Ionicons name="book-outline" size={16} color={palette.coral} />
              <Text style={[styles.aboutSectionTitle, { color: palette.textPrimary }]}>
                {strings.library.aboutSectionTitle}
              </Text>
            </View>

            <View style={[styles.aboutItem, { borderLeftColor: palette.coral }]}>
              <Text style={[styles.aboutItemTitle, { color: palette.textPrimary }]}>
                {strings.library.aboutManhaeTitle}
              </Text>
              <Text
                {...KEEP_ALL_TEXT_PROPS}
                style={[styles.aboutItemBody, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
              >
                {strings.library.aboutManhaeBody}
              </Text>
            </View>

            <View style={[styles.aboutItem, { borderLeftColor: palette.accent }]}>
              <Text style={[styles.aboutItemTitle, { color: palette.textPrimary }]}>
                {strings.library.aboutBookTitle}
              </Text>
              <Text
                {...KEEP_ALL_TEXT_PROPS}
                style={[styles.aboutItemBody, KEEP_ALL_TEXT_STYLE, { color: palette.textSecondary }]}
              >
                {strings.library.aboutBookBody}
              </Text>
            </View>
          </View>

          {sectionsForCurrentWork.map((sec) => {
            const count = sectionStats.countMap.get(sec.id) ?? 0;
            const firstSegId = sectionStats.firstSegMap.get(sec.id);
            const secTitle = appLanguage === 'en' && sec.titleEn ? sec.titleEn : sec.title;
            const secSourceDisplay = (() => {
              if (!sec.sourceRef) return undefined;
              if (appLanguage !== 'en') return sec.sourceRef;
              const m = sec.sourceRef.match(/\((\d+)~(\d+)쪽\)/);
              if (m) return `1914 Bulgyodaejeon · pp. ${m[1]}–${m[2]}`;
              return undefined;
            })();
            return (
              <Pressable
                key={sec.id}
                onPress={async () => {
                  if (primaryWork) {
                    await selectWorkAndSegment(primaryWork.id, firstSegId, 'sequential');
                    router.push('/(tabs)/scroll');
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={secTitle}
                style={[styles.listRow, { borderBottomColor: palette.border }]}
              >
                <View style={styles.workRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.textPrimary, fontSize: 15, fontWeight: '700' }}>
                      {secTitle}
                    </Text>
                    {secSourceDisplay && (
                      <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                        {secSourceDisplay}
                      </Text>
                    )}
                  </View>
                  <View style={styles.countBadgeRow}>
                    <View
                      style={[
                        styles.countBadge,
                        { borderColor: palette.border },
                      ]}
                    >
                      <Text style={{ color: palette.coral, fontSize: 11, fontWeight: '700' }}>
                        {strings.library.unitLabel(count)}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={palette.textSecondary} />
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <PageBgPickerModal
        visible={bgPickerOpen}
        pageKey="library"
        onClose={() => setBgPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingVertical: 12, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 20, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: LIQUID_RADIUS,
    paddingHorizontal: 10,
    minHeight: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  list: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  workHeaderBlock: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  aboutBlock: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  aboutHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aboutSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  aboutItem: {
    borderLeftWidth: 2.5,
    paddingLeft: 10,
    gap: 3,
  },
  aboutItemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  aboutItemBody: {
    fontSize: 12,
    lineHeight: 19,
  },
  savedSectionBlock: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  savedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  viewAllBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: LIQUID_RADIUS,
  },
  savedRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  listRow: {
    paddingVertical: 12,
    paddingHorizontal: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  savedShortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: LIQUID_RADIUS,
  },
  profileBtn: {
    width: 34,
    height: 34,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  workThumb: { width: 48, height: 48, borderRadius: LIQUID_RADIUS },
  countBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emptyBox: { paddingVertical: 24, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
});
