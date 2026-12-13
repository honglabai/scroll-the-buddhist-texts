# Google Play 런칭 체크리스트 & Android App Bundle (.aab) 빌드 가이드

## 1. 제작 완료된 런칭 세트 파일 목록

모든 파일은 [`store-launch/google-play/`](file:///Users/kobujang/Desktop/cording/scroll-the-buddhist-texts/store-launch/google-play/)에 규격대로 준비되어 있습니다.

| 구분 | 파일 경로 | 규격 | 비고 |
|---|---|---|---|
| **앱 아이콘** | `graphics/app-icon-512.png` | `512 × 512 px` PNG (≤ 1MB) | 기존 `assets/icon.png` 기반 |
| **그래픽 이미지 (한)** | `graphics/feature-graphic-ko-1024x500.png` | `1024 × 500 px` 24-bit RGB PNG | 기존 연꽃 랜딩 + 앱 아이콘 + 실화면 |
| **그래픽 이미지 (영)** | `graphics/feature-graphic-en-1024x500.png` | `1024 × 500 px` 24-bit RGB PNG | 글로벌(en-US) 등록용 |
| **휴대전화 스크린샷 (한)** | `screenshots/phone-ko/01..08.png` (8장) | `1080 × 1920 px` (9:16) | 스크롤·명상·오늘·알람·계획·탐구·서재·설정 |
| **휴대전화 스크린샷 (영)** | `screenshots/phone-en/01..06.png` (6장) | `1080 × 1920 px` (9:16) | 글로벌 스토어용 |
| **10인치 태블릿 스크린샷** | `screenshots/tablet-10inch/01..04.png` (4장) | `1920 × 1200 px` (16:10) | 대화면/태블릿 등록용 (Nano Banana 3 배경) |
| **NB3 원본 마스터 아트워크** | `nb3-masters/nb3_*.jpg` (6장) | 고해상도 16:9 · 9:16 | 추가 배너·광고·SNS 홍보용 원본 |
| **스토어 문구 (한/영)** | `01_STORE_LISTING_KO.md`, `02_STORE_LISTING_EN.md` | 글자 수 제한 준수 | 앱명·간단설명·자세한설명·출시노트 |
| **개인정보처리방침** | `03_PRIVACY_POLICY.md` + `public/privacy.html` | 한/영 병기 | 웹 배포 시 `/privacy.html` 바로 호스팅 |
| **정책 신고 가이드** | `04_DATA_SAFETY_AND_CONTENT_RATING.md` | 데이터 보안·IARC·권한 | 콘솔 설문 그대로 입력 가능 |

---

## 2. Android App Bundle (`.aab`) 빌드 절차 (EAS Build)

Google Play는 `.apk`가 아닌 서명된 **`.aab` (Android App Bundle)** 업로드를 필수로 요구합니다.

1. **EAS CLI 설치 및 로그인**
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. **`eas.json` 초기 설정 (최초 1회)**
   ```bash
   cd /Users/kobujang/Desktop/cording/scroll-the-buddhist-texts
   eas build:configure
   ```
   - `production` 프로필의 `android.buildType`이 `"app-bundle"`인지 확인합니다.
   - `app.json`의 `expo.android.versionCode`를 첫 출시는 `1`로 지정하고, 업데이트마다 `2, 3, ...`으로 증가시킵니다.
3. **프로덕션 `.aab` 빌드 실행**
   ```bash
   eas build --platform android --profile production
   ```
   - Expo가 Google Play App Signing용 업로드 키스토어를 안전하게 자동 생성·관리합니다.
   - 빌드 완료 후 다운로드 링크에서 `application-xxxx.aab` 파일을 받습니다.

---

## 3. Google Play Console 등록 순서

1. **앱 만들기**: 앱 이름 `마음공덕 – 불교 명상과 힐링`, 기본 언어 `한국어`, 앱/무료 선택.
2. **앱 콘텐츠 (정책 신고)**: `04_DATA_SAFETY_AND_CONTENT_RATING.md` 기준으로 개인정보처리방침 URL, 광고 없음, 앱 액세스, 콘텐츠 등급(IARC), 타겟층(만 13세 이상), 데이터 보안(`수집 안 함`) 순서대로 완료.
3. **기본 스토어 등록정보 (한국어 + 영어 추가)**:
   - 한국어(`ko-KR`): `01_STORE_LISTING_KO.md` 문구 + `app-icon-512.png` + `feature-graphic-ko-1024x500.png` + `screenshots/phone-ko/` 8장 + `screenshots/tablet-10inch/` 4장 업로드.
   - 영어(`en-US`) 번역 추가: `02_STORE_LISTING_EN.md` 문구 + `feature-graphic-en-1024x500.png` + `screenshots/phone-en/` 6장 업로드.
4. **테스트 트랙 배포 (개인 개발자 계정 필수 요건 확인)**:
   - 2023년 11월 이후 생성된 Google Play 개인 개발자 계정은 프로덕션 심사 전 **비공개 테스트(Closed Testing) — 테스터 12명 이상, 14일 연속 옵트인** 완료가 필요합니다.
   - 먼저 **내부 테스트(Internal Testing)**에 `.aab`를 올려 실기기 설치·동작을 검증한 뒤 **비공개 테스트**를 시작하세요.
5. **프로덕션 출시 제출**:
   - 비공개 테스트 요건 충족 후 **프로덕션 → 새 버전 만들기**에서 `.aab` 선택, `01_STORE_LISTING_KO.md`의 출시 노트 입력 후 심사 제출!
