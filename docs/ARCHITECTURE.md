# ARCHITECTURE — Scroll the Buddhist Texts

## 1. 기술 스택
- **프레임워크**: Expo (SDK 58) + React Native + TypeScript
- **네비게이션**: Expo Router (`app/(tabs)/` + 모달/상세 라우트)
- **로컬 데이터**:
  - 네이티브(Android/iOS): `expo-sqlite` (공개 경전 DB `scripture_public.db`와 개인 데이터 DB `personal_private.db` 물리적 분리, 쓰기 직렬화 및 중단 복구 가능한 진도 이관 적용)
  - 웹/테스트: `InMemoryRepository` + 브라우저 `localStorage` 어댑터 (쓰기 실패 롤백/오류 표시 및 멀티 탭 `storage` 이벤트 동기화 지원, 네이티브 SQLite FTS 가정 금지)
- **음성**: `expo-audio` (로컬 캐시 우선 스튜디오 낭독) + `expo-speech` 폴백 (허용 판본만 지원, 취소 토큰 및 앱 백그라운드/종료 시 정지)
- **알림**: `expo-notifications` (선택적 로컬 알림, 권한/예약 실패 시 상태 동기화, 백업 복원·전체 삭제 시 OS 예약 정리; 잠금 화면에 구절 요약이 노출될 수 있음을 인지)
- **공유 및 백업**: React Native `Share` / `expo-sharing` (권리 플래그 확인 후 공유). 백업 내보내기는 로컬 평문 JSON 형식이며, 복원 시 공통 스키마 검증(`backupValidation.ts`)을 통과해야 기존 데이터를 대체합니다.

## 2. 디렉터리 구조
```text
app/                # Expo Router 화면 (tabs, study, search, reader)
src/
  components/       # VerseCard, SourceLabel, BottomBar, ThemeTokens
  features/         # reader, library, study, journal, plans, settings, ai, extensions
  domain/           # types, reading rules, licenses, featureFlags
  data/             # repository interfaces, sqlite/native, web/memory adapters, migrations
  services/         # share, tts, notifications, sync, ai
assets/
  content/          # approved seed packs + rights manifest
scripts/            # validate-content.ts, import/normalize/package scripts
tests/              # unit, integration, e2e-performance
docs/               # PRD, ARCHITECTURE, CONTENT_POLICY, TEST_PLAN, CHANGELOG, ...
```

## 3. 데이터 모델 및 생명주기 분리
- **공개 경전 데이터**: `works`, `editions`, `sections`, `segments`, `segment_texts`, `segment_alignment`, `licenses`, `annotations`, `related_links`
- **개인 데이터(로컬 비공개 기본)**: `bookmarks`, `notes`, `reading_progress`, `reading_events`, `plans`, `plan_items`, `plan_progress`, `settings`
- **안정성 규칙**:
  - 모든 `segment_id`는 판본/콘텐츠 업데이트에도 불변 유지, 일대다/다대일 매핑은 `segment_alignment`에 기록
  - 트랜잭션 마이그레이션 적용, 업데이트 시 개인 데이터 파괴적 초기화 금지
  - Unicode NFC 정규화 적용
