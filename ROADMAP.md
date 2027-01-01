# 로드맵

현재 버전은 `package.json`의 `version`과 `CHANGELOG.md`를 따릅니다. 아래는 이 저장소의 기록과 문서에서 확인한 방향입니다.

## 완료한 것

- 신화 도서관 공개 웹(신·영웅·몬스터 색인, 계열, 자료), 비밀 전시실(`/vault`), 분야별 신(`/deities`, 1.16.0), 원형 비교(`/archetypes`, 1.9.0), 어드민(`/admin`)
- Supabase 연동과 메모리 목업·시드 대체 동작, 오프라인 E2E
- 번들 크기·Lighthouse 예산, Storybook, 시각 회귀·Web Vitals 검사
- 릴리스 자동화: `main`에 병합하면 Deploy 워크플로가 Cloudflare Workers에 배포하고, Release 워크플로가 운영 DB에 마이그레이션과 콘텐츠를 반영
- 호스팅을 Vercel에서 Cloudflare Workers로 이전(2026-12-06, 1.8.11). 되돌리는 방법은 `docs/DEPLOYMENT.md`
- 소스 정리와 줄별 설명 주석(1.9.1)
- 비밀 전시실 찾기·거르기(1.10.0), 신들의 계보 나무 그림(1.11.0), 원형 비교를 다섯 전통·다섯 모티프로 확장(1.12.0)과 어드민에서 고치기(1.14.0), 신 찾기의 맞은 글자 강조·정렬(1.13.0)
- 브라우저 묶음에서 zod 제거(1.12.1, JS 394.8 → 364.2 kB), DB에서 읽은 행 검사(1.13.2), 로컬 E2E 안정화
- 신 상세 구조화 데이터(JSON-LD `Article`·`BreadcrumbList`)와 웹 앱 매니페스트(`/manifest.webmanifest`)(1.15.0)

## 진행·예정

- 영향 아카이브(`/archive`)는 작품 이미지의 저작권을 확인하기 전까지 기능 플래그(`NEXT_PUBLIC_FEATURE_ARCHIVE`)로 꺼 둡니다. 확인한 작품부터 `status: "draft"`를 풉니다.
- 새 자료는 퍼블릭 도메인·CC0만 추가합니다.
- 메이저 의존성(TypeScript 7, ESLint 10, `@types/node` 26)은 호환 플러그인이 나온 뒤 직접 올립니다.

## 하지 않기로 한 것

`docs/DEVELOPMENT.md`의 "하지 않기로 한 것" 절을 따릅니다.
