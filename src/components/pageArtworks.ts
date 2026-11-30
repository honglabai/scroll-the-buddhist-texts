import type { ImageSourcePropType } from 'react-native';
import type { AppSettings, ArtworkPresetId, PageArtworkKey, Segment } from '../domain/types';

export interface ArtworkPresetEntry {
  id: ArtworkPresetId;
  source: ImageSourcePropType;
  licenseNote: string;
}

export interface ShortsCardVisualTheme {
  image: ImageSourcePropType;
  panelBg: string;
  accentText: string;
  subText: string;
}

export const ARTWORK_PRESETS: Record<ArtworkPresetId, ArtworkPresetEntry> = {
  'dawn-pagoda': {
    id: 'dawn-pagoda',
    source: require('../../assets/images/journey-hero.jpg') as ImageSourcePropType,
    licenseNote: 'Curated Temple Dawn Art',
  },
  'lotus-pond': {
    id: 'lotus-pond',
    source: require('../../assets/images/ways-plans.jpg') as ImageSourcePropType,
    licenseNote: 'Curated Lotus Courtyard Art',
  },
  'bamboo-path': {
    id: 'bamboo-path',
    source: require('../../assets/images/ways-topics.jpg') as ImageSourcePropType,
    licenseNote: 'Curated Bamboo Grove Art',
  },
  'geumgang-peaks': {
    id: 'geumgang-peaks',
    source: require('../../assets/images/page-library.jpg') as ImageSourcePropType,
    licenseNote: 'Jeong Seon · Geumgangjeon (Public Domain)',
  },
  'autumn-temple': {
    id: 'autumn-temple',
    source: require('../../assets/images/page-saved.jpg') as ImageSourcePropType,
    licenseNote: 'An Gyeon · Autumn Moon & Temple (CC0)',
  },
  'monk-halo': {
    id: 'monk-halo',
    source: require('../../assets/images/page-my.jpg') as ImageSourcePropType,
    licenseNote: 'Kim Hong-do · Yeombulseoseungdo (Public Domain)',
  },
  'evening-bell': {
    id: 'evening-bell',
    source: require('../../assets/images/page-bell.jpg') as ImageSourcePropType,
    licenseNote: 'An Gyeon · Evening Bell at Misty Temple (CC0)',
  },
  'bd-candle': {
    id: 'bd-candle',
    source: require('../../assets/images/bd-candle.jpg') as ImageSourcePropType,
    licenseNote: 'A Candle in the Dark (CC BY-SA 3.0)',
  },
  'bd-buddha': {
    id: 'bd-buddha',
    source: require('../../assets/images/bd-buddha.jpg') as ImageSourcePropType,
    licenseNote: 'Buseoksa Seated Buddha (CC0)',
  },
  'bd-moon': {
    id: 'bd-moon',
    source: require('../../assets/images/bd-moon.jpg') as ImageSourcePropType,
    licenseNote: 'Moon and the Lake (CC BY-SA 4.0)',
  },
  'bd-river': {
    id: 'bd-river',
    source: require('../../assets/images/bd-river.jpg') as ImageSourcePropType,
    licenseNote: 'Mist & Peaks at River (CC BY-SA 3.0)',
  },
  'bd-lantern': {
    id: 'bd-lantern',
    source: require('../../assets/images/bd-lantern.jpg') as ImageSourcePropType,
    licenseNote: 'Curated Temple Lantern Art',
  },
  'bd-incense': {
    id: 'bd-incense',
    source: require('../../assets/images/bd-incense.jpg') as ImageSourcePropType,
    licenseNote: 'Curated Temple Incense Art',
  },
  'bd-bell': {
    id: 'bd-bell',
    source: require('../../assets/images/bd-bell.jpg') as ImageSourcePropType,
    licenseNote: 'Curated Dawn Temple Bell Art',
  },
  'bd-pagoda': {
    id: 'bd-pagoda',
    source: require('../../assets/images/bd-pagoda.jpg') as ImageSourcePropType,
    licenseNote: 'Bulguksa Stone Pagoda (CC0)',
  },
  'bd-waterfall': {
    id: 'bd-waterfall',
    source: require('../../assets/images/bd-waterfall.jpg') as ImageSourcePropType,
    licenseNote: 'Cheondang Falls, Seoraksan (CC0)',
  },
};

export const ARTWORK_PRESET_IDS: ArtworkPresetId[] = [
  'dawn-pagoda',
  'lotus-pond',
  'bamboo-path',
  'bd-buddha',
  'bd-lantern',
  'bd-incense',
  'bd-bell',
  'bd-pagoda',
  'bd-waterfall',
  'bd-moon',
  'bd-river',
  'bd-candle',
  'geumgang-peaks',
  'autumn-temple',
  'monk-halo',
  'evening-bell',
];

export const DEFAULT_PAGE_ARTWORK: Record<PageArtworkKey, ArtworkPresetId> = {
  today: 'dawn-pagoda',
  plans: 'lotus-pond',
  scroll: 'bamboo-path',
  library: 'geumgang-peaks',
  saved: 'autumn-temple',
  my: 'monk-halo',
};

export const WORK_ARTWORK_MAP: Record<string, ArtworkPresetId> = {
  'work-bulgyodaejeon': 'bd-buddha',
  'work-diamond': 'dawn-pagoda',
  'work-heart': 'evening-bell',
  'work-cheonsu': 'monk-halo',
  'work-dhp': 'lotus-pond',
  'work-kp': 'bamboo-path',
  'work-sn56-11': 'autumn-temple',
  'work-snp': 'bd-river',
  'work-iti': 'bd-moon',
  'work-ud': 'bamboo-path',
};

export function resolveWorkArtwork(workId?: string): ArtworkPresetEntry {
  const id = (workId && WORK_ARTWORK_MAP[workId]) || 'dawn-pagoda';
  return ARTWORK_PRESETS[id];
}

export function resolvePageArtwork(
  pageKey: PageArtworkKey,
  settings: AppSettings,
  workId?: string
): ArtworkPresetEntry {
  const overrideId = settings.pageArtworkOverrides?.[pageKey];
  if (overrideId && ARTWORK_PRESETS[overrideId]) {
    return ARTWORK_PRESETS[overrideId];
  }
  if ((pageKey === 'today' || pageKey === 'scroll') && workId && WORK_ARTWORK_MAP[workId]) {
    return ARTWORK_PRESETS[WORK_ARTWORK_MAP[workId]];
  }
  return ARTWORK_PRESETS[DEFAULT_PAGE_ARTWORK[pageKey]];
}

const SHORTS_PALETTES: Record<
  | 'candle'
  | 'moon'
  | 'buddha'
  | 'river'
  | 'lotus'
  | 'bamboo'
  | 'dawn'
  | 'lantern'
  | 'incense'
  | 'bell'
  | 'pagoda'
  | 'waterfall'
  | 'autumn'
  | 'eveningBell'
  | 'geumgang',
  ShortsCardVisualTheme
> = {
  candle: {
    image: ARTWORK_PRESETS['bd-candle'].source,
    panelBg: '#4E463B',
    accentText: '#DCE0CC',
    subText: '#DCD6CA',
  },
  moon: {
    image: ARTWORK_PRESETS['bd-moon'].source,
    panelBg: '#404852',
    accentText: '#CED8E3',
    subText: '#CFD6DF',
  },
  buddha: {
    image: ARTWORK_PRESETS['bd-buddha'].source,
    panelBg: '#2B4234',
    accentText: '#CBE0CD',
    subText: '#D2DDD3',
  },
  river: {
    image: ARTWORK_PRESETS['bd-river'].source,
    panelBg: '#444841',
    accentText: '#D6DDD0',
    subText: '#D4D9CE',
  },
  lotus: {
    image: ARTWORK_PRESETS['lotus-pond'].source,
    panelBg: '#324438',
    accentText: '#D8DEC8',
    subText: '#D7DCD1',
  },
  bamboo: {
    image: ARTWORK_PRESETS['bamboo-path'].source,
    panelBg: '#364438',
    accentText: '#D5DEC9',
    subText: '#D6DCD0',
  },
  dawn: {
    image: ARTWORK_PRESETS['dawn-pagoda'].source,
    panelBg: '#48453B',
    accentText: '#DEDAC7',
    subText: '#DAD7CA',
  },
  lantern: {
    image: ARTWORK_PRESETS['bd-lantern'].source,
    panelBg: '#2E3446',
    accentText: '#F0D9B5',
    subText: '#E2D8C8',
  },
  incense: {
    image: ARTWORK_PRESETS['bd-incense'].source,
    panelBg: '#3D3228',
    accentText: '#E6D6BE',
    subText: '#DCD0BE',
  },
  bell: {
    image: ARTWORK_PRESETS['bd-bell'].source,
    panelBg: '#3A3E36',
    accentText: '#E3DEC8',
    subText: '#D8D4C2',
  },
  pagoda: {
    image: ARTWORK_PRESETS['bd-pagoda'].source,
    panelBg: '#364044',
    accentText: '#D6E0DC',
    subText: '#CED8D5',
  },
  waterfall: {
    image: ARTWORK_PRESETS['bd-waterfall'].source,
    panelBg: '#2D3F38',
    accentText: '#CFE2D9',
    subText: '#C9DAD2',
  },
  autumn: {
    image: ARTWORK_PRESETS['autumn-temple'].source,
    panelBg: '#3B352D',
    accentText: '#E2D8C7',
    subText: '#D7CFC0',
  },
  eveningBell: {
    image: ARTWORK_PRESETS['evening-bell'].source,
    panelBg: '#35393D',
    accentText: '#D8DCE0',
    subText: '#CDD2D7',
  },
  geumgang: {
    image: ARTWORK_PRESETS['geumgang-peaks'].source,
    panelBg: '#3B3F3B',
    accentText: '#DBE0D8',
    subText: '#D0D6CE',
  },
};

type PaletteKey = keyof typeof SHORTS_PALETTES;

function pickFromPool(pool: PaletteKey[], segment: Segment, workId?: string): ShortsCardVisualTheme {
  const seed = Math.abs((segment.ordinal - 1) + (workId ? workId.charCodeAt(workId.length - 1) : 0));
  return SHORTS_PALETTES[pool[seed % pool.length]];
}

export function resolveSegmentCardTheme(segment: Segment, workId?: string): ShortsCardVisualTheme {
  const topics = segment.topics ?? [];
  const has = (...keys: string[]) => keys.some((k) => topics.includes(k));

  if (has('평온', '청정', '공', '해탈', '진여', '내려놓음', '현재', '마음의 평온')) {
    return pickFromPool(['moon', 'waterfall', 'eveningBell', 'bamboo'], segment, workId);
  }
  if (has('배움', '실천', '가르침', '믿음', '신앙', '발심', '성장')) {
    return pickFromPool(['lantern', 'candle', 'incense', 'bell'], segment, workId);
  }
  if (has('마음공부', '선행', '불성', '수행', '정진', '참회', '계정혜', '마음')) {
    return pickFromPool(['buddha', 'incense', 'pagoda', 'dawn'], segment, workId);
  }
  if (has('지혜', '생사', '삶과죽음', '삶과 죽음', '무상', '번뇌', '진리', '평등', '집착', '갈등', '고통', '용서', '인과', '분별', '성찰')) {
    return pickFromPool(['river', 'waterfall', 'pagoda', 'geumgang'], segment, workId);
  }
  if (has('자비', '행복', '평화', '공존', '포용', '행복과 감사', '인간관계')) {
    return pickFromPool(['lotus', 'lantern', 'bell', 'autumn'], segment, workId);
  }

  const allCycle: PaletteKey[] = [
    'buddha',
    'lantern',
    'waterfall',
    'incense',
    'bell',
    'moon',
    'pagoda',
    'candle',
    'river',
    'lotus',
    'bamboo',
    'dawn',
    'autumn',
    'eveningBell',
    'geumgang',
  ];
  return pickFromPool(allCycle, segment, workId);
}
