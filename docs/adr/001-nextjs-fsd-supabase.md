# ADR-001: Next.js App Router + Feature-Sliced Design + Supabase 선택

## 1. 배경 및 문제 상황

신화 자료를 공개 웹과 어드민에서 보여 주고 고치는 앱입니다. 서버 렌더링으로 검색 노출과 첫 화면 속도를 확보해야 하고, 백엔드 값이 없어도 clone 직후 데모로 동작해야 합니다.

## 2. 검토한 대안

- 폴더를 기능 구분 없이 `components/`·`lib/`로 나누는 구조
- 별도 API 서버 + SPA

## 3. 결정 사항

- Next.js App Router(서버 컴포넌트·Server Action)로 공개 웹과 어드민을 한 앱에 둡니다.
- 폴더는 Feature-Sliced Design v2.1로 나누고 Steiger·ESLint로 층 규칙을 검사합니다.
- 데이터는 Supabase(Postgres·Storage)를 쓰되, 값이 없으면 메모리 목업과 시드로 대체합니다.

## 4. 선택 이유

- 서버 컴포넌트와 캐시로 공개 화면을 빠르게 그리고, Server Action으로 별도 API 없이 저장합니다.
- 층 규칙을 도구로 검사해 구조가 무너지지 않습니다.
- 대체 동작 덕분에 비밀값 없이 데모·E2E·오프라인 검사가 됩니다.

## 5. 트레이드오프 및 주의사항

- Supabase에 닿지 않을 때 쓰기는 대신하지 않으므로 어드민 저장은 실패합니다.
- 목업과 운영 DB 사이에서 코드에서 사라진 행은 자동으로 지워지지 않으니 마이그레이션으로 지웁니다.

## 6. 이후 변경

- 2026-12-06(1.8.11): 호스팅을 Vercel에서 Cloudflare Workers(`@opennextjs/cloudflare`)로 옮겼습니다. Vercel 팀이 무료 사용량을 넘겨 2027-01-05까지 일시 중지되었기 때문입니다. 위 결정(Next.js App Router, FSD, Supabase와 목업 대체)은 그대로이고, 공개 배포는 Supabase 값 없이 메모리 목업으로 도는 데모가 되었습니다. 이 구조가 가능했던 것은 5절의 대체 동작 덕분입니다. 절차와 되돌리는 방법은 `docs/DEPLOYMENT.md`에 있습니다.
