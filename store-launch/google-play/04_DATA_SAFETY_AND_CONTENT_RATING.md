# Google Play Console 필수 정책 신고 작성 가이드 (데이터 보안 · 콘텐츠 등급 · 앱 콘텐츠)

Google Play Console의 **정책 → 앱 콘텐츠 (App Content)** 각 항목에 아래 그대로 선택해 제출하면 됩니다.

---

## 1. 개인정보처리방침 (Privacy Policy)
- **URL**: `https://maeumgongdeok.honglabai.com/privacy.html` *(또는 배포된 Vercel 도메인 `/privacy.html`)*
- 웹 빌드 시 [public/privacy.html](file:///Users/kobujang/Desktop/cording/scroll-the-buddhist-texts/public/privacy.html)이 자동 포함되어 바로 호스팅됩니다.

## 2. 앱 액세스 (App Access)
- **선택**: `특별한 액세스 권한 없이 모든 기능을 사용할 수 있습니다.` (All functionality is available without special access)
- **이유**: 회원가입·로그인·유료 페이월 없이 모든 기능을 즉시 사용 가능합니다.

## 3. 광고 (Ads)
- **선택**: `아니오, 앱에 광고가 포함되어 있지 않습니다.` (No, my app does not contain ads)

## 4. 콘텐츠 등급 (Content Rating · IARC)
- **이메일**: `honglabai@gmail.com`
- **앱 카테고리**: `참고, 뉴스 또는 교육` 또는 `기타 모든 앱 유형` (Reference, News, or Educational / All Other App Types)
- **설문 응답**:
  - 폭력·공포·성적 내용·욕설·약물·도박: **모두 아니오**
  - 사용자 간 실시간 텍스트/음성 채팅 또는 콘텐츠 공유 게시판: **아니오** *(로컬 메모 및 OS 공유 시트만 사용)*
  - 디지털 상품 구매 / 위치 공유: **아니오**
- **예상 결과 등급**: **전체 이용가 (한국 GRAC ALL / IARC 3+ / ESRB Everyone)**

## 5. 타겟층 및 콘텐츠 (Target Audience)
- **권장 타겟 연령층**: `만 13~15세`, `만 16~17세`, `만 18세 이상` 선택 (**만 13세 미만 미선택 권장**)
  - *참고*: 만 13세 미만을 포함하면 Google Play **가족 정책(Families Policy)** 심사가 추가됩니다. 일반 성인·청소년 대상 명상·경전 읽기 앱이므로 **13세 이상** 선택이 표준입니다.
- **어린이에게 의도치 않게 어필할 수 있나요?**: `아니오`

## 6. 데이터 보안 (Data Safety)
- **앱에서 필수 사용자 데이터 유형을 수집하거나 공유하나요?**: **`아니오 (No)`**
  - 모든 북마크, 비공개 메모, 읽기 진행률, 알람, 설정은 오직 기기 로컬 저장소(SQLite / LocalStorage)에만 저장되며 개발자 서버나 제3자 SDK로 전송되지 않습니다.
  - 따라서 **계정 삭제 URL**이나 별도 데이터 수집 항목 선언이 필요하지 않습니다.

## 7. 기타 앱 콘텐츠 선언 체크리스트
| 항목 | 선택값 | 비고 |
|---|---|---|
| **뉴스 앱** | 아니오 | 경전·명상 앱 |
| **COVID-19 접촉자 추적 및 상태 앱** | 아니오 | 해당 없음 |
| **건강 앱 (Health Apps)** | 아니오 *(또는 '해당 사항 없음')* | 의료 진단·치료·생체 측정 기능이 없는 종교·명상 독서 앱 |
| **정부 앱 (Government Apps)** | 아니오 | 개인 개발자(`honglabai`) 제작 |
| **금융 기능 (Financial Features)** | 아니오 | 결제·금융 기능 없음 |
| **AI 생성 콘텐츠 (AI-Generated Content)** | 앱 내 'AI 탐구' 보조 기능 안내 참고 | 현재 `AIStudyService`는 외부 LLM API 호출 없이 승인된 경전 본문 기반의 로컬 요약·근거 모드로 동작하며, 화면에 *"AI 보조 해설 (경전 원문이 아닙니다)"* 고지가 명시되어 있습니다. 향후 외부 생성형 AI API를 연동할 경우 해당 신고 항목을 `예`로 업데이트하세요. |

## 8. Android 권한 사용 요약
- `POST_NOTIFICATIONS` (Android 13+, 선택): 사용자가 직접 설정한 **말씀 알람** 및 **읽기 계획 아침 알림**을 로컬로 발송할 때만 요청합니다.
- `WAKE_LOCK` (명상하기 중 선택 동작): 명상 세션이 진행되는 동안만 화면 자동 꺼짐을 방지합니다.
- 민감 권한(카메라·마이크·위치·연락처·전화·SMS·외부 저장소 전체 접근) **일체 미사용**.
