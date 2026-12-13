import type {
  Annotation,
  AppLanguage,
  ArtworkPresetId,
  Edition,
  PageArtworkKey,
  ReadingPlan,
  RelatedLink,
  Segment,
  TtsTonePreset,
  Work,
} from '../domain/types';

export interface AppStrings {
  appName: string;
  appShort: string;
  brandSlogan: string;
  brandSubSlogan: string;
  tabs: {
    home: string;
    today: string;
    plans: string;
    scroll: string;
    library: string;
    practice: string;
    saved: string;
    my: string;
  };
  today: {
    journeyTitle: string;
    chooseText: string;
    verseByVerseBadge: string;
    resumeFrom: (ref: string) => string;
    continueReading: string;
    otherWaysTitle: string;
    plansCardTitle: string;
    plansCardSub: string;
    topicsCardTitle: string;
    topicsCardSub: string;
    savedRowTitle: string;
    savedRowSub: (saved: number, notes: number) => string;
    streakLabel: string;
    dailyStudyTitle: string;
    dailyStudyOrderBadge: (current: number, total: number) => string;
    prevVerse: string;
    nextVerse: string;
    studyBtn: string;
    openInScroll: string;
    savedTab: (count: number) => string;
    alarmTab: (count: number) => string;
  };
  scrollUi: {
    langBadge: string;
    swipeUpTitle: string;
    swipeUpSub: string;
    exploreDeeper: string;
    fullScreenView: string;
    pickerTitle: string;
    pickerWorkTab: string;
    pickerChapterTab: string;
    pickerEditionTab: string;
  };
  home: {
    sequential: string;
    topic: string;
    edition: string;
    loading: string;
    errorTitle: string;
    emptyFeed: string;
    endTopic: (topic: string) => string;
    endWork: (workTitle: string) => string;
    endDesc: string;
    chooseNext: string;
    editionModalTitle: string;
    topicModalTitle: string;
    missingSegment: string;
    fullscreenEnter: string;
    fullscreenExit: string;
    fullscreenHint: string;
    shareRestrictedAlertTitle: string;
    shareRestrictedAlertBody: string;
  };
  card: {
    paraphrasePrefix: string;
    readFull: string;
    readFullClose: string;
    originalLabel: string;
    details: string;
    showOriginal: string;
    hideOriginal: string;
    prev: string;
    next: string;
    like: string;
    liked: string;
    study: string;
    note: string;
    forward: string;
    viral: string;
    ttsPlay: string;
    ttsStop: string;
    missingEditionText: string;
    syntheticBadge: string;
  };
  library: {
    title: string;
    searchPlaceholder: string;
    searchCount: (n: number) => string;
    noResults: string;
    unitLabel: (n: number) => string;
    savedSectionTitle: string;
    savedSectionEmpty: string;
    savedViewAll: string;
    aboutSectionTitle: string;
    aboutManhaeTitle: string;
    aboutManhaeBody: string;
    aboutBookTitle: string;
    aboutBookBody: string;
    tabParts: string;
    tabSaved: (count: number) => string;
    tabAbout: string;
    traditions: {
      all: string;
      early_buddhism: string;
      mahayana: string;
      korean_treatise: string;
    };
  };
  practice: {
    title: string;
    subtitle: (count: number) => string;
    timerTitle: string;
    timerDesc: string;
    pause: string;
    restart: string;
    start: string;
    reset: string;
    plansTitle: string;
    daysUnit: string;
    startPlan: string;
    readDay: (day: number) => string;
    manualComplete: string;
    reminderLabel: string;
    reminderAlertTitle: string;
    selectorTitle: string;
    dayTabLabel: (days: number) => string;
    dailyTargetLabel: (count: number) => string;
    progressLabel: (done: number, total: number) => string;
    dayCounter: (day: number, total: number) => string;
    dayCompletedBadge: string;
    dayInProgressBadge: string;
    dayPassagesTitle: (day: number, count: number) => string;
    completeDayBtn: (day: number) => string;
    completedDayBtn: (day: number) => string;
    showMorePassages: (remaining: number) => string;
    showLessPassages: string;
    tabDayPassages: (day: number, count: number) => string;
    tabSavedStudy: (count: number) => string;
  };
  verseAlarm: {
    sectionTitle: string;
    addBtn: string;
    setForVerse: string;
    alarmSetBadge: (time: string) => string;
    emptyHint: string;
    modalTitle: string;
    modalSubtitle: string;
    timeLabel: string;
    hourLabel: string;
    minuteLabel: string;
    presetsLabel: string;
    saveBtn: string;
    deleteBtn: string;
    previewBtn: string;
    popupBadge: string;
    popupTitle: string;
    popupStudyBtn: string;
    popupListenBtn: string;
    popupStopBtn: string;
    popupCloseBtn: string;
    savedToast: (time: string) => string;
    webNote: string;
  };
  savedStudy: {
    sectionTitle: string;
    subtitle: (count: number) => string;
    emptyTitle: string;
    emptyHint: string;
    goScrollBtn: string;
    viewAllBtn: string;
    studyBtn: string;
    listenBtn: string;
    stopBtn: string;
    alarmBtn: string;
    openScrollBtn: string;
    showMore: (remaining: number) => string;
    showLess: string;
  };
  saved: {
    title: string;
    bookmarksTab: (n: number) => string;
    notesTab: (n: number) => string;
    allFolder: string;
    defaultFolder: string;
    emptyBookmarks: string;
    emptyNotes: string;
    folderLabel: (folder: string, date: string) => string;
    jumpToVerse: string;
    saveEdit: string;
    viewOriginal: string;
  };
  my: {
    title: string;
    languageTitle: string;
    koreanLabel: string;
    englishLabel: string;
    pwaTitle: string;
    pwaActive: string;
    pwaGuide: string;
    pwaInstallBtn: string;
    pwaGuideBtn: string;
    pwaToast: string;
    statsTitle: string;
    statRead: string;
    statSaved: string;
    statNotes: string;
    fontSizeTitle: (sp: number) => string;
    fontStyleAndLineTitle: string;
    sansLabel: string;
    serifLabel: string;
    lineNarrow: string;
    lineNormal: string;
    lineWide: string;
    themeTitle: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    reduceMotion: string;
    ttsSpeed: (rate: number) => string;
    ttsToneTitle: string;
    ttsTonePresets: Record<TtsTonePreset, string>;
    ttsPreviewBtn: string;
    ttsPreviewSample: string;
    ttsBgmDucking: string;
    ttsBgmDuckingHint: string;
    sourcesTitle: string;
    sourcesBtn: (n: number) => string;
    privacyBtn: string;
    replayTutorialBtn: string;
    backupTitle: string;
    backupDesc: string;
    exportBtn: string;
    restoreBtn: string;
    wipeBtn: string;
    wipeConfirmTitle: string;
    wipeConfirmBody: string;
    cancel: string;
    confirmDelete: string;
    exportedMsg: string;
    restoredMsg: string;
    wipedMsg: string;
    restoreModalTitle: string;
    restorePlaceholder: string;
    restoreExecBtn: string;
    restoreFailTitle: string;
    sourcesModalTitle: string;
    privacyModalTitle: string;
    privacyHeading: string;
    privacyBody: string;
    ossHeading: string;
    permShare: string;
    permTts: string;
    permAi: string;
    allowed: string;
    restricted: string;
    translatorLabel: string;
    licenseLabel: string;
    tabDisplay: string;
    tabAudio: string;
    tabData: string;
    tabInfo: string;
  };
  study: {
    title: string;
    bodyLabel: string;
    tabs: {
      easy: string;
      context: string;
      terms: string;
      related: string;
      practice: string;
      ai: string;
    };
    emptyAnnotations: string;
    emptyRelated: string;
    originalTitle: string;
    notePrefix: string;
    sourcePrefix: string;
    parallelBadge: string;
    thematicBadge: string;
    aiRestricted: string;
    aiPlaceholder: string;
    aiRun: string;
    aiRunning: string;
    aiBadgeMock: string;
    aiBadge: string;
    aiPracticePrefix: string;
    aiCitationsPrefix: string;
    aiMissingCorpus: string;
  };
  noteModal: {
    title: string;
    subtitleSuffix: string;
    bodyPlaceholder: string;
    tagsPlaceholder: string;
    saveBtn: string;
    updateBtn: string;
    existingTitle: (n: number) => string;
    empty: string;
    edit: string;
    del: string;
    unsavedTitle: string;
    unsavedBody: string;
    keepEditing: string;
    discard: string;
  };
  viralModal: {
    title: string;
    subtitle: string;
    presets: { scenic: string; hanji: string; forest: string; ink: string };
    restrictedBody: string;
    saveImage: string;
    shareCard: string;
    copyText: string;
    sendFriend: string;
    copiedMsg: string;
    savedImageMsg: string;
  };
  artwork: {
    changeBg: string;
    pickerTitle: string;
    pickerDesc: string;
    scrollBackdropTitle: string;
    scrollBackdropDesc: string;
    scrollBackdropToggle: string;
    perPageBgTitle: string;
    libraryBannerBadge: string;
    libraryBannerTitle: string;
    libraryBannerSub: (count: number) => string;
    plansBannerBadge: string;
    plansBannerTitle: string;
    savedBannerBadge: string;
    savedBannerTitle: string;
    savedBannerSub: (bookmarks: number, notes: number) => string;
    myBannerBadge: string;
    myBannerTitle: string;
    myBannerSub: (read: number, bookmarks: number, notes: number) => string;
    presetNames: Record<ArtworkPresetId, string>;
    pageNames: Record<PageArtworkKey, string>;
  };
  shortCard: {
    bgmOn: string;
    bgmOff: string;
    bgmTurnOn: string;
    bgmTurnOff: string;
    like: string;
    note: string;
    listen: string;
    study: string;
    share: string;
    fullTranslation: string;
    hideFullTranslation: string;
    originalLabel: string;
    swipeNextHint: string;
    draftBadge: string;
  };
  autoScroll: {
    tabLabel: string;
    tabActiveLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    sectionTitle: string;
    readAloudLabel: string;
    readAloudHint: string;
    postTtsDelayLabel: string;
    noTtsDelayLabel: string;
    bgmLabel: string;
    bgmHint: string;
    durationLabel: string;
    durationUnlimited: string;
    durationMinutes: (m: number) => string;
    secondsUnit: (s: number) => string;
    loopLabel: string;
    loopHint: string;
    randomOrderLabel: string;
    randomOrderHint: string;
    bookmarksFirstLabel: string;
    bookmarksFirstHint: (savedCount: number) => string;
    hideControlsBtn: string;
    tapToRevealNote: string;
    wakeLockNote: string;
    startNowBtn: string;
    saveOnlyBtn: string;
    stopBtn: string;
    runningBadge: string;
    finishedNotice: string;
  };
  onboarding: {
    welcomeSub: string;
    chooseLangTitle: string;
    chooseLangDesc: string;
    skipBtn: string;
    prevBtn: string;
    nextBtn: string;
    startTourBtn: string;
    startBtn: string;
    stepIndicator: (current: number, total: number) => string;
    tourSteps: {
      id:
        | 'settings'
        | 'picker'
        | 'share'
        | 'music'
        | 'listen'
        | 'like'
        | 'memo'
        | 'study'
        | 'tabToday'
        | 'tabPlans'
        | 'tabMeditate'
        | 'tabLibrary';
      icon: string;
      title: string;
      desc: string;
    }[];
    slides: {
      badge: string;
      title: string;
      desc: string;
      items: { icon: string; label: string; detail: string }[];
    }[];
  };
  topics: Record<string, string>;
}

const KO_STRINGS: AppStrings = {
  appName: '마음공덕',
  appShort: '마음공덕',
  brandSlogan: '마음을 비우고, 공덕을 채우다',
  brandSubSlogan: '하루 한 말씀, 하루 한 공덕',
  tabs: {
    home: '홈',
    today: '오늘',
    plans: '읽기 계획',
    scroll: '스크롤',
    library: '서재',
    practice: '수행',
    saved: '저장',
    my: 'My',
  },
  today: {
    journeyTitle: '만해 한용운의 『불교대전』',
    chooseText: '품별 탐색',
    verseByVerseBadge: '하루 한 말씀 · 하루 한 공덕',
    resumeFrom: (ref) => `${ref}에서 이어가기`,
    continueReading: '계속 읽기',
    otherWaysTitle: '마음을 맑히는 또 다른 길',
    plansCardTitle: '읽기 계획',
    plansCardSub: '7 · 9 · 30 · 100일',
    topicsCardTitle: '주제별 사유',
    topicsCardSub: '마음 · 자비 · 지혜',
    savedRowTitle: '저장한 구절 및 수행 일지',
    savedRowSub: (saved, notes) => `찜한 구절 ${saved}편 · 비공개 기록 ${notes}편`,
    streakLabel: '읽은 구절',
    dailyStudyTitle: '오늘의 한 문장 공부',
    dailyStudyOrderBadge: (cur, tot) => `순차 공부 · ${cur} / ${tot}`,
    prevVerse: '이전',
    nextVerse: '다음',
    studyBtn: '해설·원문 공부',
    openInScroll: '스크롤',
    savedTab: (count) => `찜한 구절 (${count})`,
    alarmTab: (count) => `말씀 알람 (${count})`,
  },
  scrollUi: {
    langBadge: 'KOR',
    swipeUpTitle: '위로 스와이프',
    swipeUpSub: '다음 구절로',
    exploreDeeper: '더 깊이 알아보기',
    fullScreenView: '전체 화면 보기',
    pickerTitle: '경전 · 장 · 판본 선택',
    pickerWorkTab: '경전',
    pickerChapterTab: '장/구절',
    pickerEditionTab: '판본',
  },
  home: {
    sequential: '순차',
    topic: '주제',
    edition: '판본',
    loading: '경전을 불러오는 중...',
    errorTitle: '오류',
    emptyFeed: '표시할 경전 구절이 없습니다.',
    endTopic: (topic) => `${topic} 주제 읽기를 마쳤습니다`,
    endWork: (title) => `${title} 끝까지 읽었습니다`,
    endDesc: '잠시 숨을 고르며 오늘 마음에 남았던 구절을 떠올려 보세요.',
    chooseNext: '다른 품 탐색하기',
    editionModalTitle: '번역 및 원문 판본 선택',
    topicModalTitle: '주제별 읽기 선택',
    missingSegment: '해당 구절을 찾을 수 없습니다.',
    fullscreenEnter: '주소창 없이 전체 화면',
    fullscreenExit: '전체 화면 종료',
    fullscreenHint: '모바일 브라우저에서 "앱 설치" 또는 "홈 화면에 추가"를 누르면 주소창 없이 실행됩니다.',
    shareRestrictedAlertTitle: '전달 안내',
    shareRestrictedAlertBody: '이 판본은 원문 본문 공유가 제한되어 출처 정보만 전달되었습니다.',
  },
  card: {
    paraphrasePrefix: '쉬운 말',
    readFull: '전체 읽기 모드',
    readFullClose: '전체 읽기 닫기',
    originalLabel: '원문',
    details: '자세히',
    showOriginal: '원문 보기',
    hideOriginal: '원문 닫기',
    prev: '이전',
    next: '다음',
    like: '찜',
    liked: '찜함',
    study: '해설',
    note: '기록',
    forward: '전달',
    viral: '바이럴',
    ttsPlay: '낭독',
    ttsStop: '정지',
    missingEditionText: '선택한 판본의 본문이 준비되지 않았습니다.',
    syntheticBadge: '시연용',
  },
  library: {
    title: '불교대전 탐색 및 검색',
    searchPlaceholder: '경전명, 구절 번호, 본문 검색',
    searchCount: (n) => `검색 결과 ${n}건`,
    noResults: '일치하는 구절이 없습니다.',
    unitLabel: (n) => `${n}구절`,
    savedSectionTitle: '내가 찜한 말씀',
    savedSectionEmpty: '스크롤 화면에서 ♥ 찜을 누르면 여기에 먼저 모아볼 수 있습니다.',
    savedViewAll: '전체 보기',
    aboutSectionTitle: '만해 한용운과 『불교대전』 소개',
    aboutManhaeTitle: '만해 한용운 선생 (1879~1944)',
    aboutManhaeBody:
      '독립운동가이자 시인, 근대 한국 불교 개혁을 이끈 선승입니다. 『조선불교유신론』과 시집 『님의 침묵』을 남겼으며, 어려운 한문 경전에 갇혀 있던 부처님의 가르침을 일반 대중이 일상에서 쉽게 읽고 실천할 수 있도록 평생 힘썼습니다.',
    aboutBookTitle: '『불교대전』 (1914년 초판 간행)',
    aboutBookBody:
      '만해 선생이 방대한 팔만대장경의 경·율·논 가운데 핵심 가르침만을 가려 뽑아 서품부터 구경품까지 전 9품으로 체계화한 불교 성전입니다. 마음공덕은 1914년 초판 원문을 바탕으로 현대인이 하루 한 말씀씩 사유하고 실천할 수 있도록 1,000편으로 정리했습니다.',
    tabParts: '불교대전 (9품)',
    tabSaved: (count) => `찜한 말씀 (${count})`,
    tabAbout: '만해·소개',
    traditions: {
      all: '전체',
      early_buddhism: '초기불교',
      mahayana: '대승불교',
      korean_treatise: '한국 찬술',
    },
  },
  practice: {
    title: '읽기 계획과 실천',
    subtitle: (c) => `기간별 읽기 계획을 선택해 하루의 말씀을 차분히 실천합니다. (누적 ${c}회)`,
    timerTitle: '고요한 호흡 명상 타이머',
    timerDesc: '오늘 읽은 구절을 떠올리며 3분간 호흡을 살핍니다.',
    pause: '일시 정지',
    restart: '다시 시작',
    start: '명상 시작',
    reset: '초기화',
    plansTitle: '읽기 계획 (7 / 9 / 30 / 100일)',
    daysUnit: '일',
    startPlan: '이 계획 시작하기',
    readDay: (d) => `${d}일차 스크롤 읽기`,
    manualComplete: '실천 완료',
    reminderLabel: '매일 아침 08:00 알림 (선택)',
    reminderAlertTitle: '알림 안내',
    selectorTitle: '기간별 읽기 계획 선택',
    dayTabLabel: (days) => `${days}일`,
    dailyTargetLabel: (count) => `하루 약 ${count}편`,
    progressLabel: (done, total) => `${done} / ${total}일 실천`,
    dayCounter: (day, total) => `${day}일차 / 전체 ${total}일`,
    dayCompletedBadge: '실천 완료',
    dayInProgressBadge: '실천 예정',
    dayPassagesTitle: (day, count) => `${day}일차 실천 말씀 (${count}편)`,
    completeDayBtn: (day) => `${day}일차 실천 완료`,
    completedDayBtn: (day) => `${day}일차 완료됨`,
    showMorePassages: (remaining) => `말씀 ${remaining}편 더 보기`,
    showLessPassages: '접기',
    tabDayPassages: (day, count) => `${day}일차 말씀 (${count})`,
    tabSavedStudy: (count) => `찜한 구절 (${count})`,
  },
  verseAlarm: {
    sectionTitle: '말씀 알람',
    addBtn: '알람 설정',
    setForVerse: '이 말씀 알람',
    alarmSetBadge: (time) => `알람 ${time}`,
    emptyHint: '원하는 시간에 오늘의 말씀이나 찜한 구절이 알람으로 뜨도록 지정해 보세요.',
    modalTitle: '말씀 알람 설정',
    modalSubtitle: '지정한 시간이 되면 선택한 말씀이 알람 화면으로 열립니다.',
    timeLabel: '알람 시각',
    hourLabel: '시',
    minuteLabel: '분',
    presetsLabel: '자주 쓰는 시각',
    saveBtn: '알람 저장',
    deleteBtn: '알람 삭제',
    previewBtn: '알람 미리보기',
    popupBadge: '지정된 말씀 알람',
    popupTitle: '오늘의 말씀이 도착했습니다',
    popupStudyBtn: '지금 공부하기',
    popupListenBtn: '낭독 듣기',
    popupStopBtn: '낭독 정지',
    popupCloseBtn: '닫기',
    savedToast: (time) => `${time} 말씀 알람을 저장했습니다.`,
    webNote: '앱이 열려 있을 때와 브라우저 알림 허용 시 지정 시각에 말씀 알람이 뜹니다.',
  },
  savedStudy: {
    sectionTitle: '찜한 구절 다시 공부하기',
    subtitle: (count) => `마음에 담아둔 ${count}편의 말씀을 다시 읽고 깊이 사유해 보세요.`,
    emptyTitle: '아직 찜한 구절이 없습니다',
    emptyHint: '오늘의 말씀이나 스크롤 화면에서 ♥ 찜을 누르면 여기에서 다시 공부할 수 있습니다.',
    goScrollBtn: '말씀 보러 가기',
    viewAllBtn: '전체 보관함',
    studyBtn: '공부하기',
    listenBtn: '낭독',
    stopBtn: '정지',
    alarmBtn: '알람',
    openScrollBtn: '스크롤',
    showMore: (remaining) => `찜한 구절 ${remaining}편 더 보기`,
    showLess: '접기',
  },
  saved: {
    title: '저장한 구절과 기록',
    bookmarksTab: (n) => `마음에 담은 구절 (${n})`,
    notesTab: (n) => `비공개 일지 (${n})`,
    allFolder: '전체',
    defaultFolder: '기본 모음',
    emptyBookmarks: '아직 마음에 담은 구절이 없습니다. 홈에서 찜 버튼을 눌러 저장해 보세요.',
    emptyNotes: '작성된 비공개 수행 일지가 없습니다.',
    folderLabel: (f, d) => `모음: ${f} · 저장일: ${d}`,
    jumpToVerse: '해당 구절로 이동 →',
    saveEdit: '수정 저장',
    viewOriginal: '원문 보기 →',
  },
  my: {
    title: '설정 및 개인정보',
    languageTitle: '앱 및 경전 언어',
    koreanLabel: '한국어',
    englishLabel: 'English',
    pwaTitle: '전체화면 앱 실행 (상단 주소창 제거)',
    pwaActive: '✓ 현재 주소창 없는 전체화면 앱 모드로 실행 중입니다.',
    pwaGuide:
      '브라우저 상단 주소창이나 사이트 바가 보인다면 기존 홈 화면 바로가기를 삭제한 뒤, Chrome "앱 설치" 또는 Safari "홈 화면에 추가"로 다시 설치해 주세요.',
    pwaInstallBtn: '홈 화면에 앱 설치하기',
    pwaGuideBtn: '전체화면 앱 설치 방법 보기',
    pwaToast: 'Android Chrome 메뉴의 "앱 설치" 또는 iOS Safari "홈 화면에 추가"를 사용해 주세요.',
    statsTitle: '나의 수행 발자취 (로컬 전용)',
    statRead: '읽은 구절',
    statSaved: '담은 구절',
    statNotes: '수행 일지',
    fontSizeTitle: (sp) => `본문 글자 크기 (5단계 · 현재 ${sp}sp)`,
    fontStyleAndLineTitle: '본문 글꼴 및 줄 간격',
    sansLabel: '고딕체',
    serifLabel: '명조체',
    lineNarrow: '좁게',
    lineNormal: '보통',
    lineWide: '넓게',
    themeTitle: '화면 테마',
    themeSystem: '시스템',
    themeLight: '라이트(한지)',
    themeDark: '다크(수묵)',
    reduceMotion: '모션 감소 (애니메이션 최소화)',
    ttsSpeed: (r) => `음성 낭독 속도: ${r.toFixed(2)}x`,
    ttsToneTitle: '낭독 보이스 음색 (중저음 남성 톤)',
    ttsTonePresets: {
      'deep-monk': '깊은 중저음',
      'warm-baritone': '따뜻한 저음',
      'calm-natural': '차분한 기본',
    },
    ttsPreviewBtn: '선택 음색 미리듣기',
    ttsPreviewSample: '자신 안에 있는 귀한 보물을 알지 못하면 밖에서만 찾게 된다.',
    ttsBgmDucking: '은은한 배경음악 고정 유지',
    ttsBgmDuckingHint: '말씀 낭독 중에도 배경음악 높낮이 변화 없이 부드럽고 낮게 유지합니다.',
    sourcesTitle: '출처 · 권리 · 개인정보',
    sourcesBtn: (n) => `수록 판본 출처 및 권리 안내 (${n}건)`,
    privacyBtn: '개인정보 처리방침 및 오픈소스 고지',
    replayTutorialBtn: '앱 사용 튜토리얼 다시 보기',
    backupTitle: '데이터 백업 및 삭제',
    backupDesc: '모든 읽기 기록과 수행 일지는 기기 내부에만 저장되며, 외부 서버로 전송되지 않습니다.',
    exportBtn: 'JSON으로 내보내기 (백업)',
    restoreBtn: 'JSON 백업에서 복원하기',
    wipeBtn: '모든 개인 데이터 삭제',
    wipeConfirmTitle: '모든 개인 데이터 삭제',
    wipeConfirmBody: '저장한 구절, 비공개 일지, 읽기 기록 및 설정이 영구 삭제됩니다. 계속하시겠습니까?',
    cancel: '취소',
    confirmDelete: '삭제',
    exportedMsg: '백업 JSON 파일을 다운로드했습니다.',
    restoredMsg: '백업 데이터를 복원했습니다.',
    wipedMsg: '모든 개인 데이터를 삭제했습니다.',
    restoreModalTitle: 'JSON 백업 복원',
    restorePlaceholder: '내보낸 백업 JSON 전체를 붙여넣으세요',
    restoreExecBtn: '백업 데이터 복원 실행',
    restoreFailTitle: '복원 실패',
    sourcesModalTitle: '수록 판본 출처 및 권리 안내',
    privacyModalTitle: '개인정보 처리방침 및 오픈소스 고지',
    privacyHeading: '개인정보 최소 수집 및 로컬 비공개 원칙',
    privacyBody:
      '본 앱은 비회원·오프라인 우선으로 작동하며, 사용자의 종교·사상·신념을 드러낼 수 있는 경전 읽기 기록, 북마크, 수행 일지를 외부 서버에 저장하지 않습니다. 광고 추적이나 맞춤형 광고 타기팅을 수행하지 않으며, AI 탐구 기능 이용 시에도 개인 일지는 전송되지 않습니다.',
    ossHeading: '오픈소스 고지',
    permShare: '공유',
    permTts: '음성',
    permAi: 'AI 근거',
    allowed: '허용',
    restricted: '제한',
    translatorLabel: '번역/편집',
    licenseLabel: '라이선스',
    tabDisplay: '화면·언어',
    tabAudio: '낭독·명상',
    tabData: '백업·기록',
    tabInfo: '정보·안내',
  },
  study: {
    title: '경전 탐구',
    bodyLabel: '경전 본문',
    tabs: {
      easy: '쉬운 해설',
      context: '배경',
      terms: '원어',
      related: '관련 경전',
      practice: '교리·실천',
      ai: 'AI 탐구',
    },
    emptyAnnotations: '검수된 해설이 아직 없습니다.',
    emptyRelated: '검수된 관련 경전이 아직 없습니다.',
    originalTitle: '원문',
    notePrefix: '유의',
    sourcePrefix: '출처',
    parallelBadge: '평행경',
    thematicBadge: '주제 유사 구절',
    aiRestricted: '이 판본은 저작자의 요청 또는 라이선스 조건상 AI 처리를 지원하지 않습니다.',
    aiPlaceholder: '이 구절에 대해 궁금한 점을 입력하세요 (비워두면 요약 생성)',
    aiRun: 'AI 심층 탐구 보기',
    aiRunning: '근거 확인 중...',
    aiBadgeMock: 'AI 보조 해설 · 개발용 모의 응답 (경전 원문이 아닙니다)',
    aiBadge: 'AI 보조 해설 (경전 원문이 아닙니다)',
    aiPracticePrefix: '실천',
    aiCitationsPrefix: '인용 근거',
    aiMissingCorpus: '승인된 판본 데이터가 없어 AI 탐구를 실행할 수 없습니다.',
  },
  noteModal: {
    title: '비공개 수행 기록',
    subtitleSuffix: '기기에만 저장',
    bodyPlaceholder: '이 구절을 읽고 떠오른 생각이나 오늘의 다짐을 적어보세요.',
    tagsPlaceholder: '태그 (쉼표로 구분, 예: 마음, 아침명상)',
    saveBtn: '비공개 기록 저장',
    updateBtn: '기록 수정 완료',
    existingTitle: (n) => `이 구절의 기존 기록 (${n})`,
    empty: '아직 작성된 기록이 없습니다.',
    edit: '수정',
    del: '삭제',
    unsavedTitle: '작성 중인 기록',
    unsavedBody: '저장하지 않은 내용이 있습니다. 닫으시겠습니까?',
    keepEditing: '계속 작성',
    discard: '닫기',
  },
  viralModal: {
    title: '마음 나누기 · 공유 카드',
    subtitle: '한 구절의 울림을 이미지 카드나 문구로 전해 보세요',
    presets: { scenic: '풍경 아트', hanji: '한지', forest: '산사', ink: '수묵' },
    restrictedBody: '[권리 제한 안내] 이 판본은 원문 본문 재배포가 제한되어 출처 링크만 공유할 수 있습니다.',
    saveImage: '카드 이미지 저장',
    shareCard: '카드 공유',
    copyText: '문구 복사',
    sendFriend: '지인에게 전달',
    copiedMsg: '구절과 출처가 클립보드에 복사되었습니다.',
    savedImageMsg: '공유용 카드 이미지를 저장했습니다.',
  },
  artwork: {
    changeBg: '배경 저장',
    pickerTitle: '페이지 배경 이미지',
    pickerDesc: '선택한 그림이 이 페이지의 배경 카드로 자동 저장됩니다.',
    scrollBackdropTitle: '스크롤 화면 배경 그림',
    scrollBackdropDesc: '경전 본문 뒤에 은은한 산사·산수 풍경 배경을 함께 표시합니다.',
    scrollBackdropToggle: '배경 그림 전환',
    perPageBgTitle: '페이지별 배경 이미지 설정',
    libraryBannerBadge: '오픈 경전 아카이브',
    libraryBannerTitle: '지혜의 산맥',
    libraryBannerSub: (count) => `만해 한용운 편찬 『불교대전』 전 ${count}품 수록`,
    plansBannerBadge: '매일 한 걸음',
    plansBannerTitle: '수행과 읽기 계획',
    savedBannerBadge: '개인 수행 보관함',
    savedBannerTitle: '마음에 간직한 말씀',
    savedBannerSub: (b, n) => `찜한 구절 ${b}개 · 비공개 일지 ${n}편`,
    myBannerBadge: '로컬 전용 안식처',
    myBannerTitle: '고요한 참선의 뜰',
    myBannerSub: (r, b, n) => `읽은 구절 ${r}회 · 찜 ${b} · 일지 ${n}`,
    presetNames: {
      'dawn-pagoda': '새벽 산사와 석탑',
      'lotus-pond': '연꽃 피는 아침 연못',
      'bamboo-path': '대나무 숲과 운해 길',
      'geumgang-peaks': '정선 · 금강전도',
      'autumn-temple': '안견 · 동정추월 산사',
      'monk-halo': '김홍도 · 연꽃 위 참선',
      'evening-bell': '안견 · 저녁 종소리 산사',
      'bd-candle': '어둠 밝히는 지혜의 촛불',
      'bd-buddha': '햇살 속 참선 부처님',
      'bd-moon': '호수에 비친 고요한 달빛',
      'bd-river': '안개 낀 산수와 강물',
      'bd-lantern': '산사 마당의 연등 물결',
      'bd-incense': '고목 법당과 피어오르는 향',
      'bd-bell': '새벽 안개 속 범종',
      'bd-pagoda': '천년 산사의 고요한 석탑',
      'bd-waterfall': '깊은 숲 청정한 폭포수',
      'bd-photo-01': '사진 · 아침 소나무 숲길',
      'bd-photo-02': '사진 · 설악의 단풍 계곡',
      'bd-photo-03': '사진 · 연못 위 맑은 연꽃',
      'bd-photo-04': '사진 · 고찰 마당 석등',
      'bd-photo-05': '사진 · 담양 대나무 숲',
      'bd-photo-06': '사진 · 연못에 비친 산사',
      'bd-photo-07': '사진 · 숲속 맑은 계곡물',
      'bd-photo-08': '사진 · 명상 싱잉볼',
      'bd-photo-09': '사진 · 겨울 눈 덮인 솔숲',
      'bd-photo-10': '사진 · 여명 운해 산맥',
      'bd-photo-11': '사진 · 밤하늘 사찰 연등',
      'bd-photo-12': '사진 · 황혼 고요한 호수',
      'bd-photo-13': '사진 · 법당 피어오르는 향',
      'bd-photo-14': '사진 · 가을 사찰 은행나무',
      'bd-photo-15': '사진 · 해인사 고요한 도량',
      'bd-photo-16': '사진 · 봄날 사찰 벚꽃과 석등',
      'bd-photo-17': '사진 · 이슬 맺힌 잎사귀',
      'bd-photo-18': '사진 · 숲 사이로 비친 달빛',
      'bd-photo-19': '사진 · 통도사 오층석탑',
      'bd-photo-20': '사진 · 동해 여명 바다',
    },
    pageNames: {
      today: '오늘',
      plans: '읽기 계획',
      scroll: '스크롤',
      library: '서재',
      saved: '저장함',
      my: '내 정보',
    },
  },
  shortCard: {
    bgmOn: '음악',
    bgmOff: '꺼짐',
    bgmTurnOn: '배경음악 켜기',
    bgmTurnOff: '배경음악 끄기',
    like: '찜',
    note: '메모',
    listen: '낭독',
    study: '원문',
    share: '공유',
    fullTranslation: '전체 번역 보기',
    hideFullTranslation: '짧은 말씀으로',
    originalLabel: '1914 원문 보기',
    swipeNextHint: '위로 스와이프 · 다음 말씀',
    draftBadge: '1914 원문 기반 의역',
  },
  autoScroll: {
    tabLabel: '명상하기',
    tabActiveLabel: '명상 중지',
    modalTitle: '명상하기 설정',
    modalSubtitle: '명상 시간, 배경음악, 말씀 낭독, 랜덤 순서를 정한 뒤 명상을 시작하세요.',
    sectionTitle: '명상하기 · 시간 설정',
    readAloudLabel: '말씀 낭독 사용',
    readAloudHint: '켜면 현재 카드 말씀을 읽어 준 뒤 다음 말씀으로 넘어갑니다.',
    postTtsDelayLabel: '낭독 종료 후 다음 말씀까지 대기',
    noTtsDelayLabel: '낭독 미사용 시 말씀당 대기 시간',
    bgmLabel: '배경음악 함께 재생',
    bgmHint: '명상하는 동안 고요한 배경음악을 순차 반복합니다.',
    durationLabel: '명상 시간 설정',
    durationUnlimited: '무제한',
    durationMinutes: (m) => `${m}분`,
    secondsUnit: (s) => `${s}초`,
    loopLabel: '마지막 카드 이후 이어서 반복',
    loopHint: '설정한 명상 시간이 남아 있으면 말씀을 계속 이어서 보여줍니다.',
    randomOrderLabel: '말씀 카드 랜덤 재생',
    randomOrderHint: '켜면 정해진 시간 동안 불교대전 말씀이 랜덤으로 나타납니다.',
    bookmarksFirstLabel: '내가 찜한 말씀 먼저 듣기',
    bookmarksFirstHint: (savedCount) =>
      savedCount > 0
        ? `켜면 저장한 말씀 ${savedCount}편을 먼저 보여준 뒤 나머지 말씀을 이어갑니다.`
        : '스크롤 화면에서 말씀을 찜하면 명상 시 가장 먼저 만날 수 있습니다.',
    hideControlsBtn: '몰입',
    tapToRevealNote: '명상 중에는 모든 메뉴와 버튼이 숨겨지며, 화면을 한 번 터치하면 다시 나타납니다.',
    wakeLockNote: '명상하기가 실행되는 동안에는 화면이 꺼지지 않도록 유지합니다.',
    startNowBtn: '명상 시작',
    saveOnlyBtn: '설정만 저장',
    stopBtn: '명상 종료',
    runningBadge: '명상 중',
    finishedNotice: '설정한 명상 시간이 완료되었습니다.',
  },
  onboarding: {
    welcomeSub: '하루 한 말씀, 하루 한 공덕',
    chooseLangTitle: '언어를 선택해 주세요',
    chooseLangDesc: '우측 상단 설정에서 언제든 바꿀 수 있습니다.',
    skipBtn: '건너뛰기',
    prevBtn: '이전',
    nextBtn: '다음',
    startTourBtn: '버튼 안내 보기',
    startBtn: '시작하기',
    stepIndicator: (c, t) => `${c} / ${t}`,
    tourSteps: [
      {
        id: 'settings',
        icon: 'settings-outline',
        title: '설정',
        desc: '언어, 테마, 글자 크기, 배경 그림, 낭독 음색과 백업을 언제든 바꿀 수 있습니다.',
      },
      {
        id: 'picker',
        icon: 'list-outline',
        title: '품 · 구절 선택',
        desc: '불교대전 제1품~제9품과 원하는 구절·주제별 피드로 바로 이동합니다.',
      },
      {
        id: 'share',
        icon: 'share-social-outline',
        title: '공유',
        desc: '현재 화면의 배경과 말씀 그대로 이미지 카드로 저장하거나 공유합니다.',
      },
      {
        id: 'music',
        icon: 'musical-notes',
        title: '배경음악',
        desc: '은은한 명상 배경음악을 한 번의 터치로 켜고 끌 수 있습니다.',
      },
      {
        id: 'listen',
        icon: 'volume-medium-outline',
        title: '말씀 낭독',
        desc: '화면에 나온 말씀을 차분한 중저음 보이스로 읽어 줍니다.',
      },
      {
        id: 'like',
        icon: 'heart-outline',
        title: '찜하기',
        desc: '마음에 남은 구절을 저장해 오늘·읽기 계획·서재에서 다시 공부할 수 있습니다.',
      },
      {
        id: 'memo',
        icon: 'bookmark-outline',
        title: '비공개 메모',
        desc: '구절을 읽고 떠오른 생각과 다짐을 기기 안에만 안전하게 기록합니다.',
      },
      {
        id: 'study',
        icon: 'book-outline',
        title: '원문 · 해설 공부',
        desc: '쉬운 해설, 1914년 초판 원문, AI 심층 탐구를 자세히 살펴봅니다.',
      },
      {
        id: 'tabToday',
        icon: 'heart-outline',
        title: '오늘',
        desc: '하루 한 문장 순차 공부, 지정 시각 말씀 알람, 찜한 구절 복습을 합니다.',
      },
      {
        id: 'tabPlans',
        icon: 'book-outline',
        title: '읽기 계획',
        desc: '7·9·30·100일 읽기 계획을 골라 일차별로 실천하고 찜한 말씀을 복습합니다.',
      },
      {
        id: 'tabMeditate',
        icon: 'flower-outline',
        title: '명상하기',
        desc: '시간·음악·낭독을 설정해 몰입 명상을 시작합니다. 화면을 터치하면 메뉴가 다시 보입니다.',
      },
      {
        id: 'tabLibrary',
        icon: 'library-outline',
        title: '서재',
        desc: '찜한 말씀 모아보기, 불교대전 전 9품 목차, 검색과 만해 선생 소개를 봅니다.',
      },
    ],
    slides: [],
  },
  topics: {
    마음: '마음',
    자비: '자비',
    지혜: '지혜',
    내려놓음: '내려놓음',
    '마음의 평온': '마음의 평온',
    '분노 다스리기': '분노 다스리기',
    '고통과 슬픔': '고통과 슬픔',
    인간관계: '인간관계',
    '삶과 죽음': '삶과 죽음',
    '행복과 감사': '행복과 감사',
    '인내와 용기': '인내와 용기',
    깨달음: '깨달음',
    수행: '수행',
    '잠들기 전': '잠들기 전',
    불교대전: '불교대전',
    마음공부: '마음공부',
    평온: '평온',
    청정: '청정',
    선행: '선행',
    불성: '불성',
    배움: '배움',
    실천: '실천',
    '배움과 실천': '배움과 실천',
    참선: '참선',
    가르침: '가르침',
    고통: '고통',
    갈등: '갈등',
    집착: '집착',
    무상: '무상',
    삶과죽음: '삶과 죽음',
    번뇌: '번뇌',
    믿음: '믿음',
    정진: '정진',
    발심: '발심',
    참회: '참회',
    신앙: '신앙',
    평화: '평화',
    공존: '공존',
    성장: '성장',
    분별: '분별',
    계정혜: '계·정·혜',
    진리: '진리',
    성찰: '성찰',
    인과: '인과',
    일상: '일상',
    평등: '평등',
    포용: '포용',
    바른길: '바른길',
    용서: '용서',
    현재: '현재',
    공: '공(空)',
    해탈: '해탈',
    진여: '진여',
  },
};

const EN_STRINGS: AppStrings = {
  appName: 'Mindful Merit',
  appShort: 'Mindful Merit',
  brandSlogan: 'Cultivate peace. Cultivate goodness.',
  brandSubSlogan: 'One teaching a day, one merit a day.',
  tabs: {
    home: 'Home',
    today: 'Today',
    plans: 'Plans',
    scroll: 'Scroll',
    library: 'Library',
    practice: 'Practice',
    saved: 'Saved',
    my: 'My',
  },
  today: {
    journeyTitle: 'Manhae Han Yong-un’s Bulgyodaejeon',
    chooseText: 'Browse Parts',
    verseByVerseBadge: 'One Teaching · One Merit',
    resumeFrom: (ref) => `Continue from ${ref}`,
    continueReading: 'Continue Reading',
    otherWaysTitle: 'More Ways to Grow',
    plansCardTitle: 'Reading Plans',
    plansCardSub: '7 · 9 · 30 · 100 Days',
    topicsCardTitle: 'Topic Meditations',
    topicsCardSub: 'Mind · Peace · Wisdom',
    savedRowTitle: 'Saved Verses & Journal',
    savedRowSub: (saved, notes) => `${saved} saved · ${notes} private notes`,
    streakLabel: 'Read count',
    dailyStudyTitle: 'Daily One-Passage Study',
    dailyStudyOrderBadge: (cur, tot) => `Sequential · ${cur} / ${tot}`,
    prevVerse: 'Prev',
    nextVerse: 'Next',
    studyBtn: 'Study & Original',
    openInScroll: 'Scroll',
    savedTab: (count) => `Saved (${count})`,
    alarmTab: (count) => `Alarms (${count})`,
  },
  scrollUi: {
    langBadge: 'ENG',
    swipeUpTitle: 'Swipe Up',
    swipeUpSub: 'Next Verse',
    exploreDeeper: 'Explore Deeper',
    fullScreenView: 'Full Passage View',
    pickerTitle: 'Choose Scripture · Chapter · Edition',
    pickerWorkTab: 'Scriptures',
    pickerChapterTab: 'Chapters',
    pickerEditionTab: 'Editions',
  },
  home: {
    sequential: 'Sequential',
    topic: 'Topics',
    edition: 'Edition',
    loading: 'Loading scriptures...',
    errorTitle: 'Error',
    emptyFeed: 'No passages available for this selection.',
    endTopic: (topic) => `Completed "${topic}" topic feed`,
    endWork: (title) => `You have reached the end of ${title}`,
    endDesc: 'Pause for a quiet breath and reflect on what resonated today.',
    chooseNext: 'Choose Another Text',
    editionModalTitle: 'Select Translation or Original',
    topicModalTitle: 'Choose a Topic Feed',
    missingSegment: 'Unable to find that passage.',
    fullscreenEnter: 'Fullscreen without address bar',
    fullscreenExit: 'Exit fullscreen',
    fullscreenHint: 'Use "Install App" or "Add to Home Screen" in your mobile browser to launch without any browser bar.',
    shareRestrictedAlertTitle: 'Share Notice',
    shareRestrictedAlertBody: 'This edition restricts body text sharing, so only the citation link was shared.',
  },
  card: {
    paraphrasePrefix: 'Plain Note',
    readFull: 'Full-Screen Reader',
    readFullClose: 'Close Reader',
    originalLabel: 'Original',
    details: 'Details',
    showOriginal: 'Show Original',
    hideOriginal: 'Hide Original',
    prev: 'Prev',
    next: 'Next',
    like: 'Save',
    liked: 'Saved',
    study: 'Study',
    note: 'Journal',
    forward: 'Forward',
    viral: 'Card',
    ttsPlay: 'Listen',
    ttsStop: 'Stop',
    missingEditionText: 'This edition does not have text for this passage yet.',
    syntheticBadge: 'Demo',
  },
  library: {
    title: 'Scriptures & Search',
    searchPlaceholder: 'Search titles, verse numbers, or text',
    searchCount: (n) => `${n} results found`,
    noResults: 'No matching passages found.',
    unitLabel: (n) => `${n} passages`,
    savedSectionTitle: 'Saved Passages',
    savedSectionEmpty: 'Tap the heart button on Scroll to see your favorite passages right here first.',
    savedViewAll: 'View All',
    aboutSectionTitle: 'About Manhae Han Yong-un & Bulgyodaejeon',
    aboutManhaeTitle: 'Master Manhae Han Yong-un (1879–1944)',
    aboutManhaeBody:
      'A revered Seon (Zen) Buddhist monk, reformer, poet, and Korean independence leader. Best known for The Silence of Love and On the Revitalization of Korean Buddhism, he devoted his life to bringing Buddhist wisdom out of arcane classical volumes into everyday human life.',
    aboutBookTitle: 'Bulgyodaejeon (The Great Buddhist Canon, 1914)',
    aboutBookBody:
      'Compiled and first published in 1914, Manhae distilled essential teachings across the entire Tripiṭaka—sūtras, vinaya, and treatises—into nine accessible parts. Mindful Merit curates 1,000 passages grounded in this 1914 edition for calm daily reflection and practice.',
    tabParts: 'All 9 Parts',
    tabSaved: (count) => `Saved (${count})`,
    tabAbout: 'About',
    traditions: {
      all: 'All',
      early_buddhism: 'Early Buddhism',
      mahayana: 'Mahāyāna',
      korean_treatise: 'Korean Treatises',
    },
  },
  practice: {
    title: 'Reading Plans & Practice',
    subtitle: (c) => `Choose a 7, 9, 30, or 100-day plan and practice step by step. (${c} read)`,
    timerTitle: 'Quiet Breath Timer',
    timerDesc: 'Sit quietly for 3 minutes and reflect on today’s passage.',
    pause: 'Pause',
    restart: 'Restart',
    start: 'Start Timer',
    reset: 'Reset',
    plansTitle: 'Reading Plans (7 / 9 / 30 / 100 Days)',
    daysUnit: 'days',
    startPlan: 'Start This Plan',
    readDay: (d) => `Read Day ${d} in Scroll`,
    manualComplete: 'Mark Done',
    reminderLabel: 'Daily 08:00 AM Reminder (Optional)',
    reminderAlertTitle: 'Reminder Notice',
    selectorTitle: 'Choose a Reading Plan',
    dayTabLabel: (days) => `${days} Days`,
    dailyTargetLabel: (count) => `~${count} passages/day`,
    progressLabel: (done, total) => `${done} / ${total} days done`,
    dayCounter: (day, total) => `Day ${day} of ${total}`,
    dayCompletedBadge: 'Completed',
    dayInProgressBadge: 'Upcoming',
    dayPassagesTitle: (day, count) => `Day ${day} Passages (${count})`,
    completeDayBtn: (day) => `Complete Day ${day}`,
    completedDayBtn: (day) => `Day ${day} Completed`,
    showMorePassages: (remaining) => `Show ${remaining} more passages`,
    showLessPassages: 'Show less',
    tabDayPassages: (day, count) => `Day ${day} (${count})`,
    tabSavedStudy: (count) => `Saved (${count})`,
  },
  verseAlarm: {
    sectionTitle: 'Verse Alarms',
    addBtn: 'Set Alarm',
    setForVerse: 'Verse Alarm',
    alarmSetBadge: (time) => `Alarm ${time}`,
    emptyHint: 'Schedule a time so your chosen teaching pops up as a calm daily alarm.',
    modalTitle: 'Set Verse Alarm',
    modalSubtitle: 'At your chosen time, this passage will open as a dedicated alarm card.',
    timeLabel: 'Alarm Time',
    hourLabel: 'Hour',
    minuteLabel: 'Min',
    presetsLabel: 'Quick Times',
    saveBtn: 'Save Alarm',
    deleteBtn: 'Remove Alarm',
    previewBtn: 'Preview Alarm',
    popupBadge: 'Scheduled Verse Alarm',
    popupTitle: 'Your Scheduled Teaching Has Arrived',
    popupStudyBtn: 'Study Now',
    popupListenBtn: 'Listen',
    popupStopBtn: 'Stop',
    popupCloseBtn: 'Close',
    savedToast: (time) => `Saved verse alarm for ${time}.`,
    webNote: 'Appears in-app at the scheduled time and via browser notifications when permitted.',
  },
  savedStudy: {
    sectionTitle: 'Review Saved Passages',
    subtitle: (count) => `Revisit and study your ${count} saved passages anytime.`,
    emptyTitle: 'No saved passages yet',
    emptyHint: 'Tap Save on Today or Scroll to collect passages for deeper review here.',
    goScrollBtn: 'Explore Passages',
    viewAllBtn: 'All Saved',
    studyBtn: 'Study',
    listenBtn: 'Listen',
    stopBtn: 'Stop',
    alarmBtn: 'Alarm',
    openScrollBtn: 'Scroll',
    showMore: (remaining) => `Show ${remaining} more saved`,
    showLess: 'Show less',
  },
  saved: {
    title: 'Saved Verses & Journal',
    bookmarksTab: (n) => `Saved (${n})`,
    notesTab: (n) => `Private Journal (${n})`,
    allFolder: 'All',
    defaultFolder: 'Default',
    emptyBookmarks: 'No saved passages yet. Tap the heart icon on Home to save one.',
    emptyNotes: 'No private reflection notes yet.',
    folderLabel: (f, d) => `Collection: ${f} · Saved: ${d}`,
    jumpToVerse: 'Go to Passage →',
    saveEdit: 'Save Changes',
    viewOriginal: 'Open Passage →',
  },
  my: {
    title: 'Settings & Privacy',
    languageTitle: 'App & Scripture Language',
    koreanLabel: '한국어',
    englishLabel: 'English',
    pwaTitle: 'Full-Screen App Mode (No Browser Bar)',
    pwaActive: '✓ Running in standalone full-screen app mode.',
    pwaGuide:
      'If a top domain bar appears on mobile, remove any old shortcut and reinstall using Chrome "Install app" or Safari "Add to Home Screen".',
    pwaInstallBtn: 'Install App to Home Screen',
    pwaGuideBtn: 'How to Launch Full-Screen',
    pwaToast: 'Use "Install app" in Chrome menu or "Add to Home Screen" in iOS Safari.',
    statsTitle: 'Reading Footprint (Local Only)',
    statRead: 'Read',
    statSaved: 'Saved',
    statNotes: 'Notes',
    fontSizeTitle: (sp) => `Text Size (5 Steps · Current ${sp}sp)`,
    fontStyleAndLineTitle: 'Font Style & Line Spacing',
    sansLabel: 'Sans',
    serifLabel: 'Serif',
    lineNarrow: 'Tight',
    lineNormal: 'Normal',
    lineWide: 'Relaxed',
    themeTitle: 'Appearance',
    themeSystem: 'System',
    themeLight: 'Light (Paper)',
    themeDark: 'Dark (Ink)',
    reduceMotion: 'Reduce Motion',
    ttsSpeed: (r) => `Speech Rate: ${r.toFixed(2)}x`,
    ttsToneTitle: 'Narration Voice Tone (Deep Male)',
    ttsTonePresets: {
      'deep-monk': 'Deep Bass',
      'warm-baritone': 'Warm Low',
      'calm-natural': 'Calm Base',
    },
    ttsPreviewBtn: 'Preview Selected Voice',
    ttsPreviewSample: 'If you do not recognize the treasure within yourself, you will keep searching outside.',
    ttsBgmDucking: 'Steady Soft Background Music',
    ttsBgmDuckingHint: 'Keeps background music smoothly low without volume jumps during narration.',
    sourcesTitle: 'Sources · Rights · Privacy',
    sourcesBtn: (n) => `Scripture Sources & Licenses (${n})`,
    privacyBtn: 'Privacy Policy & Open Source Notices',
    replayTutorialBtn: 'Replay App Tutorial',
    backupTitle: 'Backup & Data Removal',
    backupDesc: 'All reading logs and journal notes stay strictly on your device and are never sent to external servers.',
    exportBtn: 'Export JSON Backup',
    restoreBtn: 'Restore from JSON Backup',
    wipeBtn: 'Delete All Personal Data',
    wipeConfirmTitle: 'Delete All Personal Data',
    wipeConfirmBody: 'All saved verses, private notes, progress, and settings will be permanently deleted. Continue?',
    cancel: 'Cancel',
    confirmDelete: 'Delete',
    exportedMsg: 'Downloaded backup JSON file.',
    restoredMsg: 'Restored backup data.',
    wipedMsg: 'All personal data deleted.',
    restoreModalTitle: 'Restore JSON Backup',
    restorePlaceholder: 'Paste your exported backup JSON here',
    restoreExecBtn: 'Restore Backup',
    restoreFailTitle: 'Restore Failed',
    sourcesModalTitle: 'Scripture Sources & Licenses',
    privacyModalTitle: 'Privacy Policy & Open Source',
    privacyHeading: 'Privacy-First Local Storage',
    privacyBody:
      'This app works offline without accounts. Your reading history, bookmarks, and private reflections stay on your device. No ad tracking or profiling is performed, and private notes are never transmitted during AI study.',
    ossHeading: 'Open Source Acknowledgments',
    permShare: 'Share',
    permTts: 'TTS',
    permAi: 'AI Study',
    allowed: 'Allowed',
    restricted: 'Restricted',
    translatorLabel: 'Translator',
    licenseLabel: 'License',
    tabDisplay: 'Display',
    tabAudio: 'Audio·Zen',
    tabData: 'Data',
    tabInfo: 'Info',
  },
  study: {
    title: 'Scripture Study',
    bodyLabel: 'Passage Text',
    tabs: {
      easy: 'Summary',
      context: 'Context',
      terms: 'Terms',
      related: 'Related',
      practice: 'Practice',
      ai: 'AI Study',
    },
    emptyAnnotations: 'No reviewed commentary is available for this passage yet.',
    emptyRelated: 'No reviewed related passages are linked yet.',
    originalTitle: 'Original Text',
    notePrefix: 'Note',
    sourcePrefix: 'Source',
    parallelBadge: 'Parallel Passage',
    thematicBadge: 'Thematic Link',
    aiRestricted: 'AI processing is disabled for this edition by translator request or license terms.',
    aiPlaceholder: 'Ask a question about this passage (leave blank for summary)',
    aiRun: 'Run Grounded AI Study',
    aiRunning: 'Checking sources...',
    aiBadgeMock: 'AI Study Aid · Dev Mock (Not canonical scripture)',
    aiBadge: 'AI Study Aid (Not canonical scripture)',
    aiPracticePrefix: 'Reflection',
    aiCitationsPrefix: 'Citations',
    aiMissingCorpus: 'Approved source corpus is unavailable for AI study.',
  },
  noteModal: {
    title: 'Private Reflection Journal',
    subtitleSuffix: 'Stored locally only',
    bodyPlaceholder: 'Write a personal reflection or intention inspired by this passage.',
    tagsPlaceholder: 'Tags (comma-separated, e.g. mindfulness, gratitude)',
    saveBtn: 'Save Private Note',
    updateBtn: 'Save Changes',
    existingTitle: (n) => `Notes for this passage (${n})`,
    empty: 'No notes recorded yet.',
    edit: 'Edit',
    del: 'Delete',
    unsavedTitle: 'Unsaved Changes',
    unsavedBody: 'You have unsaved text. Discard and close?',
    keepEditing: 'Keep Writing',
    discard: 'Discard',
  },
  viralModal: {
    title: 'Share Verse Card',
    subtitle: 'Share a passage as an image card or formatted quote',
    presets: { scenic: 'Scenic Art', hanji: 'Paper', forest: 'Forest', ink: 'Ink' },
    restrictedBody: '[Rights Notice] Redistribution of this text body is restricted; only the source citation can be shared.',
    saveImage: 'Save Card Image',
    shareCard: 'Share Card',
    copyText: 'Copy Quote',
    sendFriend: 'Forward',
    copiedMsg: 'Quote and citation copied to clipboard.',
    savedImageMsg: 'Saved shareable card image (PNG).',
  },
  artwork: {
    changeBg: 'Set Art',
    pickerTitle: 'Page Background Art',
    pickerDesc: 'Your chosen artwork is saved locally for this page.',
    scrollBackdropTitle: 'Scroll Scenic Background',
    scrollBackdropDesc: 'Display subtle temple & landscape artwork softly behind Scroll verses.',
    scrollBackdropToggle: 'Toggle scenic backdrop',
    perPageBgTitle: 'Per-Page Background Artwork',
    libraryBannerBadge: 'Open Scripture Canon',
    libraryBannerTitle: 'Peaks of Wisdom',
    libraryBannerSub: (count) => `All ${count} parts of Master Han Yong-un’s Bulgyodaejeon`,
    plansBannerBadge: 'Daily Rhythm',
    plansBannerTitle: 'Mindful Reading Plans',
    savedBannerBadge: 'Personal Archive',
    savedBannerTitle: 'Treasured Passages',
    savedBannerSub: (b, n) => `${b} bookmarks · ${n} journal notes`,
    myBannerBadge: 'Offline Sanctuary',
    myBannerTitle: 'Quiet Practice Space',
    myBannerSub: (r, b, n) => `${r} reads · ${b} saved · ${n} notes`,
    presetNames: {
      'dawn-pagoda': 'Dawn Pagoda Path',
      'lotus-pond': 'Morning Lotus Courtyard',
      'bamboo-path': 'Misty Bamboo Trail',
      'geumgang-peaks': 'Jeong Seon · Geumgang Peaks',
      'autumn-temple': 'An Gyeon · Autumn Mist Temple',
      'monk-halo': 'Kim Hong-do · Halo on Lotus Cloud',
      'evening-bell': 'An Gyeon · Evening Temple Bell',
      'bd-candle': 'Warm Candle of Wisdom',
      'bd-buddha': 'Sunlit Meditating Buddha',
      'bd-moon': 'Moonlight Over Still Water',
      'bd-river': 'Misty Peaks & Still River',
      'bd-lantern': 'Twilight Temple Lotus Lanterns',
      'bd-incense': 'Morning Sunbeams & Incense',
      'bd-bell': 'Dawn Bronze Temple Bell',
      'bd-pagoda': 'Ancient Stone Pagoda',
      'bd-waterfall': 'Pure Mountain Waterfall',
      'bd-photo-01': 'Photo · Morning Pine Forest Path',
      'bd-photo-02': 'Photo · Autumn Mountain Valley',
      'bd-photo-03': 'Photo · Morning Lotus Blossom',
      'bd-photo-04': 'Photo · Temple Courtyard Stone Lantern',
      'bd-photo-05': 'Photo · Quiet Bamboo Grove',
      'bd-photo-06': 'Photo · Temple Pond Reflection',
      'bd-photo-07': 'Photo · Forest Mountain Stream',
      'bd-photo-08': 'Photo · Meditation Singing Bowl',
      'bd-photo-09': 'Photo · Snowy Winter Pine Woods',
      'bd-photo-10': 'Photo · Dawn Clouds Over Peaks',
      'bd-photo-11': 'Photo · Evening Temple Lotus Lanterns',
      'bd-photo-12': 'Photo · Twilight Mountain Lake',
      'bd-photo-13': 'Photo · Rising Temple Incense',
      'bd-photo-14': 'Photo · Autumn Ginkgo Courtyard',
      'bd-photo-15': 'Photo · Haeinsa Temple Sanctuary',
      'bd-photo-16': 'Photo · Spring Cherry Blossoms at Temple',
      'bd-photo-17': 'Photo · Morning Dewdrops on Leaf',
      'bd-photo-18': 'Photo · Moonlight Through Tall Pines',
      'bd-photo-19': 'Photo · Tongdosa Stone Pagoda',
      'bd-photo-20': 'Photo · East Sea Dawn Horizon',
    },
    pageNames: {
      today: 'Today',
      plans: 'Plans',
      scroll: 'Scroll',
      library: 'Library',
      saved: 'Saved',
      my: 'My',
    },
  },
  shortCard: {
    bgmOn: 'Music',
    bgmOff: 'Muted',
    bgmTurnOn: 'Turn on background music',
    bgmTurnOff: 'Turn off background music',
    like: 'Like',
    note: 'Memo',
    listen: 'Listen',
    study: 'Study',
    share: 'Share',
    fullTranslation: 'Full Translation',
    hideFullTranslation: 'Short Quote',
    originalLabel: '1914 Original Text',
    swipeNextHint: 'Swipe up for next passage',
    draftBadge: '1914 Canon Draft',
  },
  autoScroll: {
    tabLabel: 'Meditate',
    tabActiveLabel: 'End',
    modalTitle: 'Meditation Setup',
    modalSubtitle: 'Choose duration, background music, narration, and random order before beginning.',
    sectionTitle: 'Meditation & Timer Settings',
    readAloudLabel: 'Read Teaching Aloud',
    readAloudHint: 'Reads the displayed quote aloud, then waits before advancing.',
    postTtsDelayLabel: 'Wait after narration finishes',
    noTtsDelayLabel: 'Wait per card (without narration)',
    bgmLabel: 'Play Background Music',
    bgmHint: 'Loops serene instrumental tracks during meditation.',
    durationLabel: 'Meditation Duration',
    durationUnlimited: 'Unlimited',
    durationMinutes: (m) => `${m} min`,
    secondsUnit: (s) => `${s}s`,
    loopLabel: 'Continue looping until timer ends',
    loopHint: 'Keeps advancing through passages while remaining time lasts.',
    randomOrderLabel: 'Random Passage Order',
    randomOrderHint: 'Shows passages in shuffled random order during meditation.',
    bookmarksFirstLabel: 'Play Saved Passages First',
    bookmarksFirstHint: (savedCount) =>
      savedCount > 0
        ? `Plays your ${savedCount} saved passages first before continuing through the canon.`
        : 'Save passages with the heart button on Scroll to hear them first in meditation.',
    hideControlsBtn: 'Zen',
    tapToRevealNote: 'All buttons and menus hide during meditation. Tap anywhere once to reveal them.',
    wakeLockNote: 'Keeps your screen awake automatically while meditation is active.',
    startNowBtn: 'Start Meditation',
    saveOnlyBtn: 'Save Settings',
    stopBtn: 'End',
    runningBadge: 'Meditate',
    finishedNotice: 'Your meditation session has finished.',
  },
  onboarding: {
    welcomeSub: 'One teaching a day, one merit a day.',
    chooseLangTitle: 'Choose Your Language',
    chooseLangDesc: 'You can change this anytime in Settings at the top right.',
    skipBtn: 'Skip',
    prevBtn: 'Back',
    nextBtn: 'Next',
    startTourBtn: 'Show Button Guide',
    startBtn: 'Get Started',
    stepIndicator: (c, t) => `${c} / ${t}`,
    tourSteps: [
      {
        id: 'settings',
        icon: 'settings-outline',
        title: 'Settings',
        desc: 'Adjust language, theme, text size, artwork, narration voice, and local backup anytime.',
      },
      {
        id: 'picker',
        icon: 'list-outline',
        title: 'Part & Passage Picker',
        desc: 'Jump directly to any of the 9 parts of Bulgyodaejeon, chapters, or topic feeds.',
      },
      {
        id: 'share',
        icon: 'share-social-outline',
        title: 'Share Card',
        desc: 'Save or share the current passage and background artwork as a clean image card.',
      },
      {
        id: 'music',
        icon: 'musical-notes',
        title: 'Background Music',
        desc: 'Toggle soft meditative background music on or off with a single tap.',
      },
      {
        id: 'listen',
        icon: 'volume-medium-outline',
        title: 'Voice Narration',
        desc: 'Listen to the displayed teaching read aloud in a calm, deep voice.',
      },
      {
        id: 'like',
        icon: 'heart-outline',
        title: 'Save Passage',
        desc: 'Bookmark resonant teachings to review them in Today, Plans, and Library.',
      },
      {
        id: 'memo',
        icon: 'bookmark-outline',
        title: 'Private Journal',
        desc: 'Record personal reflections and intentions stored strictly on your device.',
      },
      {
        id: 'study',
        icon: 'book-outline',
        title: 'Study & Original Text',
        desc: 'Explore commentary, the 1914 classical original text, and grounded AI study.',
      },
      {
        id: 'tabToday',
        icon: 'heart-outline',
        title: 'Today',
        desc: 'Study one sequential passage daily, schedule verse alarms, and review saved quotes.',
      },
      {
        id: 'tabPlans',
        icon: 'book-outline',
        title: 'Reading Plans',
        desc: 'Follow 7, 9, 30, or 100-day plans step by step and revisit saved teachings.',
      },
      {
        id: 'tabMeditate',
        icon: 'flower-outline',
        title: 'Meditate',
        desc: 'Set timer, music, and narration for immersive meditation. Tap the screen to reveal menus.',
      },
      {
        id: 'tabLibrary',
        icon: 'library-outline',
        title: 'Library',
        desc: 'Browse saved teachings, all 9 parts of Bulgyodaejeon, search, and Manhae’s story.',
      },
    ],
    slides: [],
  },
  topics: {
    마음: 'Mind',
    자비: 'Compassion',
    지혜: 'Wisdom',
    내려놓음: 'Letting Go',
    '마음의 평온': 'Inner Peace',
    '분노 다스리기': 'Taming Anger',
    '고통과 슬픔': 'Suffering & Grief',
    인간관계: 'Relationships',
    '삶과 죽음': 'Life & Death',
    '행복과 감사': 'Joy & Gratitude',
    '인내와 용기': 'Patience & Courage',
    깨달음: 'Awakening',
    수행: 'Practice',
    '잠들기 전': 'Before Sleep',
    불교대전: 'Bulgyodaejeon',
    마음공부: 'Mind Cultivation',
    평온: 'Serenity',
    청정: 'Purity',
    선행: 'Wholesome Deeds',
    불성: 'Buddha-Nature',
    배움: 'Learning & Study',
    실천: 'Living Practice',
    '배움과 실천': 'Study & Practice',
    참선: 'Seon Meditation',
    가르침: 'Dharma Teaching',
    고통: 'Suffering',
    갈등: 'Conflict',
    집착: 'Attachment',
    무상: 'Impermanence',
    삶과죽음: 'Life & Death',
    번뇌: 'Afflictions',
    믿음: 'Confidence',
    정진: 'Diligence',
    발심: 'Aspiration',
    참회: 'Reflection',
    신앙: 'Faith & Trust',
    평화: 'Peace',
    공존: 'Coexistence',
    성장: 'Growth',
    분별: 'Discernment',
    계정혜: 'Precepts · Stillness · Wisdom',
    진리: 'Truth',
    성찰: 'Contemplation',
    인과: 'Cause & Effect',
    일상: 'Everyday Life',
    평등: 'Equality',
    포용: 'Embrace',
    바른길: 'Right Path',
    용서: 'Forgiveness',
    현재: 'Present Moment',
    공: 'Emptiness',
    해탈: 'Liberation',
    진여: 'Suchness',
  },
};

export function getStrings(lang: AppLanguage): AppStrings {
  return lang === 'en' ? EN_STRINGS : KO_STRINGS;
}

export function getLocalizedWorkTitle(work: Work, lang: AppLanguage): string {
  return lang === 'en' && work.titleEn ? work.titleEn : work.title;
}

export function getLocalizedWorkSubtitle(work: Work, lang: AppLanguage): string | undefined {
  return lang === 'en' && work.subtitleEn ? work.subtitleEn : work.subtitle;
}

export function getLocalizedWorkDescription(work: Work, lang: AppLanguage): string | undefined {
  return lang === 'en' && work.descriptionEn ? work.descriptionEn : work.description;
}

export function getLocalizedSourceRef(segment: Segment, lang: AppLanguage): string {
  return lang === 'en' && segment.sourceRefEn ? segment.sourceRefEn : segment.sourceRef;
}

export function getLocalizedEditionLabel(edition: Edition, lang: AppLanguage): string {
  return lang === 'en' && edition.labelEn ? edition.labelEn : edition.label;
}

export function getLocalizedTranslator(edition: Edition, lang: AppLanguage): string {
  return lang === 'en' && edition.translatorEn ? edition.translatorEn : edition.translator;
}

export function getLocalizedPlanTitle(plan: ReadingPlan, lang: AppLanguage): string {
  return lang === 'en' && plan.titleEn ? plan.titleEn : plan.title;
}

export function getLocalizedPlanDesc(plan: ReadingPlan, lang: AppLanguage): string {
  return lang === 'en' && plan.descriptionEn ? plan.descriptionEn : plan.description;
}

export function getLocalizedAnnotation(
  ann: Annotation,
  lang: AppLanguage
): { title?: string; body: string; source: string; uncertaintyNote?: string } {
  if (lang === 'en') {
    const enNote =
      ann.uncertaintyNoteEn ??
      (ann.id.startsWith('ann-bd-')
        ? 'Draft rendered from the 1914 Han Yong-un edition without copying modern translations.'
        : ann.uncertaintyNote && !/[\uAC00-\uD7A3]/.test(ann.uncertaintyNote)
          ? ann.uncertaintyNote
          : undefined);
    return {
      title: ann.titleEn ?? ann.title,
      body: ann.bodyEn ?? ann.body,
      source: ann.sourceEn ?? ann.source,
      uncertaintyNote: enNote,
    };
  }
  return {
    title: ann.title,
    body: ann.body,
    source: ann.source,
    uncertaintyNote: ann.uncertaintyNote,
  };
}

export function getLocalizedRelatedLink(link: RelatedLink, lang: AppLanguage): { targetTitle: string; targetRef: string; evidence: string } {
  if (lang === 'en') {
    return {
      targetTitle: link.targetTitleEn ?? link.targetTitle,
      targetRef: link.targetRefEn ?? link.targetRef,
      evidence: link.evidenceEn ?? link.evidence,
    };
  }
  return { targetTitle: link.targetTitle, targetRef: link.targetRef, evidence: link.evidence };
}

export function getLocalizedTopicLabel(topicId: string, lang: AppLanguage): string {
  return lang === 'en' ? (EN_STRINGS.topics[topicId] ?? topicId) : (KO_STRINGS.topics[topicId] ?? topicId);
}
