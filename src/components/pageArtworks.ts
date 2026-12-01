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
  'bd-photo-01': {
    id: 'bd-photo-01',
    source: require('../../assets/images/bd-photo-01.jpg') as ImageSourcePropType,
    licenseNote: 'Morning Pine Forest Path (Photo)',
  },
  'bd-photo-02': {
    id: 'bd-photo-02',
    source: require('../../assets/images/bd-photo-02.jpg') as ImageSourcePropType,
    licenseNote: 'Autumn Mountain Valley, Korea (CC BY 3.0)',
  },
  'bd-photo-03': {
    id: 'bd-photo-03',
    source: require('../../assets/images/bd-photo-03.jpg') as ImageSourcePropType,
    licenseNote: 'Lotus Blossom in Pond (CC BY 4.0)',
  },
  'bd-photo-04': {
    id: 'bd-photo-04',
    source: require('../../assets/images/bd-photo-04.jpg') as ImageSourcePropType,
    licenseNote: 'Sinheungsa Stone Lantern (CC0)',
  },
  'bd-photo-05': {
    id: 'bd-photo-05',
    source: require('../../assets/images/bd-photo-05.jpg') as ImageSourcePropType,
    licenseNote: 'Damyang Bamboo Forest (CC BY-SA 4.0)',
  },
  'bd-photo-06': {
    id: 'bd-photo-06',
    source: require('../../assets/images/bd-photo-06.jpg') as ImageSourcePropType,
    licenseNote: 'Bulguksa Banya-yeonji Pond (CC BY-SA 4.0)',
  },
  'bd-photo-07': {
    id: 'bd-photo-07',
    source: require('../../assets/images/bd-photo-07.jpg') as ImageSourcePropType,
    licenseNote: 'Forest Mountain Stream (Photo)',
  },
  'bd-photo-08': {
    id: 'bd-photo-08',
    source: require('../../assets/images/bd-photo-08.jpg') as ImageSourcePropType,
    licenseNote: 'Meditation Singing Bowl (CC BY-SA 4.0)',
  },
  'bd-photo-09': {
    id: 'bd-photo-09',
    source: require('../../assets/images/bd-photo-09.jpg') as ImageSourcePropType,
    licenseNote: 'Winter Pine Forest in Snow (CC BY 3.0)',
  },
  'bd-photo-10': {
    id: 'bd-photo-10',
    source: require('../../assets/images/bd-photo-10.jpg') as ImageSourcePropType,
    licenseNote: 'Yebin Mountain Dawn Mist (CC BY 3.0)',
  },
  'bd-photo-11': {
    id: 'bd-photo-11',
    source: require('../../assets/images/bd-photo-11.jpg') as ImageSourcePropType,
    licenseNote: 'Evening Temple Lotus Lanterns (Photo)',
  },
  'bd-photo-12': {
    id: 'bd-photo-12',
    source: require('../../assets/images/bd-photo-12.jpg') as ImageSourcePropType,
    licenseNote: 'Twilight Mountain Lake Reflection (CC BY 4.0)',
  },
  'bd-photo-13': {
    id: 'bd-photo-13',
    source: require('../../assets/images/bd-photo-13.jpg') as ImageSourcePropType,
    licenseNote: 'Temple Incense Smoke (CC BY-SA 4.0)',
  },
  'bd-photo-14': {
    id: 'bd-photo-14',
    source: require('../../assets/images/bd-photo-14.jpg') as ImageSourcePropType,
    licenseNote: 'Autumn Ginkgo at Temple (CC BY-SA 3.0)',
  },
  'bd-photo-15': {
    id: 'bd-photo-15',
    source: require('../../assets/images/bd-photo-15.jpg') as ImageSourcePropType,
    licenseNote: 'Haeinsa Temple Sanctuary (CC0)',
  },
  'bd-photo-16': {
    id: 'bd-photo-16',
    source: require('../../assets/images/bd-photo-16.jpg') as ImageSourcePropType,
    licenseNote: 'Gyeongju Spring Cherry Blossoms (CC BY 2.0)',
  },
  'bd-photo-17': {
    id: 'bd-photo-17',
    source: require('../../assets/images/bd-photo-17.jpg') as ImageSourcePropType,
    licenseNote: 'Morning Dewdrops on Leaf (CC BY-SA 4.0)',
  },
  'bd-photo-18': {
    id: 'bd-photo-18',
    source: require('../../assets/images/bd-photo-18.jpg') as ImageSourcePropType,
    licenseNote: 'Moonlight Through Tall Pines (CC BY 4.0)',
  },
  'bd-photo-19': {
    id: 'bd-photo-19',
    source: require('../../assets/images/bd-photo-19.jpg') as ImageSourcePropType,
    licenseNote: 'Tongdosa Five-Story Pagoda (CC0)',
  },
  'bd-photo-20': {
    id: 'bd-photo-20',
    source: require('../../assets/images/bd-photo-20.jpg') as ImageSourcePropType,
    licenseNote: 'Jeongdongjin East Sea Dawn (CC BY-SA 3.0)',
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
  'bd-photo-01',
  'bd-photo-02',
  'bd-photo-03',
  'bd-photo-04',
  'bd-photo-05',
  'bd-photo-06',
  'bd-photo-07',
  'bd-photo-08',
  'bd-photo-09',
  'bd-photo-10',
  'bd-photo-11',
  'bd-photo-12',
  'bd-photo-13',
  'bd-photo-14',
  'bd-photo-15',
  'bd-photo-16',
  'bd-photo-17',
  'bd-photo-18',
  'bd-photo-19',
  'bd-photo-20',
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
  | 'geumgang'
  | 'photo01'
  | 'photo02'
  | 'photo03'
  | 'photo04'
  | 'photo05'
  | 'photo06'
  | 'photo07'
  | 'photo08'
  | 'photo09'
  | 'photo10'
  | 'photo11'
  | 'photo12'
  | 'photo13'
  | 'photo14'
  | 'photo15'
  | 'photo16'
  | 'photo17'
  | 'photo18'
  | 'photo19'
  | 'photo20',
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
  photo01: {
    image: ARTWORK_PRESETS['bd-photo-01'].source,
    panelBg: '#2F3A2F',
    accentText: '#E2E6D5',
    subText: '#D6DACB',
  },
  photo02: {
    image: ARTWORK_PRESETS['bd-photo-02'].source,
    panelBg: '#3E362E',
    accentText: '#E6DDD0',
    subText: '#D9CFC2',
  },
  photo03: {
    image: ARTWORK_PRESETS['bd-photo-03'].source,
    panelBg: '#2F3D37',
    accentText: '#F0DDE2',
    subText: '#DFD2D7',
  },
  photo04: {
    image: ARTWORK_PRESETS['bd-photo-04'].source,
    panelBg: '#3B3935',
    accentText: '#E4DFD4',
    subText: '#D7D2C8',
  },
  photo05: {
    image: ARTWORK_PRESETS['bd-photo-05'].source,
    panelBg: '#2D3C31',
    accentText: '#DAE6D2',
    subText: '#CFDAC9',
  },
  photo06: {
    image: ARTWORK_PRESETS['bd-photo-06'].source,
    panelBg: '#2E3B34',
    accentText: '#D9E4DB',
    subText: '#CED9D0',
  },
  photo07: {
    image: ARTWORK_PRESETS['bd-photo-07'].source,
    panelBg: '#2A3834',
    accentText: '#D4E2DC',
    subText: '#C8D6D1',
  },
  photo08: {
    image: ARTWORK_PRESETS['bd-photo-08'].source,
    panelBg: '#3D3529',
    accentText: '#EADDC4',
    subText: '#DDD0B9',
  },
  photo09: {
    image: ARTWORK_PRESETS['bd-photo-09'].source,
    panelBg: '#343B40',
    accentText: '#E2E8EE',
    subText: '#D5DCE3',
  },
  photo10: {
    image: ARTWORK_PRESETS['bd-photo-10'].source,
    panelBg: '#2D3648',
    accentText: '#E6D9CE',
    subText: '#D8CDD0',
  },
  photo11: {
    image: ARTWORK_PRESETS['bd-photo-11'].source,
    panelBg: '#242B3A',
    accentText: '#F2D6B3',
    subText: '#E2CEB9',
  },
  photo12: {
    image: ARTWORK_PRESETS['bd-photo-12'].source,
    panelBg: '#2E3944',
    accentText: '#DCE3EC',
    subText: '#CFD7E2',
  },
  photo13: {
    image: ARTWORK_PRESETS['bd-photo-13'].source,
    panelBg: '#382E26',
    accentText: '#E8D8C3',
    subText: '#DACBB8',
  },
  photo14: {
    image: ARTWORK_PRESETS['bd-photo-14'].source,
    panelBg: '#3E3728',
    accentText: '#ECE0BF',
    subText: '#DFD4B8',
  },
  photo15: {
    image: ARTWORK_PRESETS['bd-photo-15'].source,
    panelBg: '#343A34',
    accentText: '#E0E3D7',
    subText: '#D3D7CB',
  },
  photo16: {
    image: ARTWORK_PRESETS['bd-photo-16'].source,
    panelBg: '#363B34',
    accentText: '#EEDEE2',
    subText: '#DFD3D7',
  },
  photo17: {
    image: ARTWORK_PRESETS['bd-photo-17'].source,
    panelBg: '#2D3A30',
    accentText: '#DCE6D8',
    subText: '#CFD9CC',
  },
  photo18: {
    image: ARTWORK_PRESETS['bd-photo-18'].source,
    panelBg: '#222A2B',
    accentText: '#DCE4E2',
    subText: '#CFD7D6',
  },
  photo19: {
    image: ARTWORK_PRESETS['bd-photo-19'].source,
    panelBg: '#363834',
    accentText: '#E4DFD4',
    subText: '#D7D2C8',
  },
  photo20: {
    image: ARTWORK_PRESETS['bd-photo-20'].source,
    panelBg: '#2F3844',
    accentText: '#E5DFDC',
    subText: '#D7D2D1',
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
    return pickFromPool(
      ['photo12', 'photo20', 'photo07', 'photo17', 'photo05', 'moon', 'waterfall', 'eveningBell', 'bamboo'],
      segment,
      workId
    );
  }
  if (has('배움', '실천', '가르침', '믿음', '신앙', '발심', '성장')) {
    return pickFromPool(
      ['photo11', 'photo13', 'photo04', 'photo19', 'photo08', 'lantern', 'candle', 'incense', 'bell'],
      segment,
      workId
    );
  }
  if (has('마음공부', '선행', '불성', '수행', '정진', '참회', '계정혜', '마음')) {
    return pickFromPool(
      ['photo01', 'photo08', 'photo15', 'photo18', 'photo09', 'buddha', 'incense', 'pagoda', 'dawn'],
      segment,
      workId
    );
  }
  if (has('지혜', '생사', '삶과죽음', '삶과 죽음', '무상', '번뇌', '진리', '평등', '집착', '갈등', '고통', '용서', '인과', '분별', '성찰')) {
    return pickFromPool(
      ['photo02', 'photo10', 'photo06', 'photo14', 'photo07', 'river', 'waterfall', 'pagoda', 'geumgang'],
      segment,
      workId
    );
  }
  if (has('자비', '행복', '평화', '공존', '포용', '행복과 감사', '인간관계')) {
    return pickFromPool(
      ['photo03', 'photo16', 'photo11', 'photo14', 'photo20', 'lotus', 'lantern', 'bell', 'autumn'],
      segment,
      workId
    );
  }

  const allCycle: PaletteKey[] = [
    'photo01',
    'photo02',
    'photo03',
    'photo04',
    'photo05',
    'photo06',
    'photo07',
    'photo08',
    'photo09',
    'photo10',
    'photo11',
    'photo12',
    'photo13',
    'photo14',
    'photo15',
    'photo16',
    'photo17',
    'photo18',
    'photo19',
    'photo20',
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
