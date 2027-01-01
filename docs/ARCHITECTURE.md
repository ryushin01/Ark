# 아키텍처

## 구성

- Next.js 16(App Router, Cache Components), React 19, TypeScript strict. 화면 축은 공개 웹(홈 `/`, 신과 영웅 찾기 `/figures`, 신 `/figures/[slug]`, 계열 `/pantheons/[slug]`, 분야별 신 `/deities`, 원형 비교 `/archetypes`, 비밀 전시실 `/vault`·`/vault/[slug]`, 기능 플래그로 숨긴 `/archive`)과 같은 앱의 `/admin`입니다.
- 데이터는 Supabase(Postgres·Storage)입니다. `SUPABASE_URL`이 없으면 메모리 목업, 있는데 닿지 않으면(요청마다 5초 제한) 읽기만 시드로 대신하고 "오프라인 데이터로 표시 중" 안내를 띄웁니다. 쓰기는 대신하지 않습니다.
- 스타일은 CSS 모듈, 어드민만 Radix Themes. 화면 전환은 SSGOI입니다. 토큰과 공용 컴포넌트는 `docs/DESIGN_SYSTEM.md`에 있습니다.
- 운영은 Cloudflare Workers(`@opennextjs/cloudflare`)의 공개 데모입니다(`docs/DEPLOYMENT.md`).

## 폴더 구조(Feature-Sliced Design v2.1)

층 순서 `_app → _pages → widgets → features → entities → shared`. 슬라이스는 자기보다 아래 층만, 다른 슬라이스는 공개 API(`index.ts`)로만 가져옵니다. ESLint `no-restricted-imports`와 Steiger(`pnpm lint:fsd`)가 검사합니다.

- `src/app/`의 라우트 파일은 `_pages`를 다시 내보내기만 합니다.
- 서버 전용 코드는 `index.server.ts`, 어드민용 `_app`은 `index.admin.ts`로 따로 내보냅니다(공개 사이트가 Radix CSS를 받지 않게).

## 데이터 흐름

- 공개 데이터는 서버 컴포넌트에서 읽고 캐시합니다. 엔티티마다 목록 하나를 `"use cache"`로 캐시하고(`getFigures` 등, 이름표 `cacheTag`), 한 건·조건 조회는 그 목록에서 골라냅니다. 화면은 필요한 목록을 `Promise.all`로 한꺼번에 읽고, 신·자료를 서로 찾을 때는 미리 묶은 표(`groupBy`·`keyBy`·`Map`)를 씁니다.
- 캐시 수명은 평소 몇 시간, Supabase를 읽지 못해 시드로 대신했을 때는 몇 분입니다(`shared/api`의 `setListCacheLife`).
- 서버 컴포넌트가 클라이언트 컴포넌트에 넘기는 값은 쓰는 것만 고릅니다(`toThumb`·`toShown`, 폼에는 `{ slug, name }`만). 넘긴 값이 그대로 HTML과 함께 전송되기 때문입니다.
- 어드민 저장은 Server Action이 권한 확인 → zod 검사 → 관계 검사 → 저장 순서로 처리하고 `updateTag`로 캐시를 갱신합니다.
- 소식 피드 `/feed.xml`은 `CHANGELOG.md`를 읽어 만듭니다(절 제목 형식 `## x.y.z - YYYY-MM-DD` 유지).
- 탈것·동반자 데이터(`entities/figure/model/bonds.ts`)는 ZERO가 직접 읽으므로 모양을 바꾸면 ZERO에도 알립니다.

## 브라우저에서 도는 부분

- 움직임(악보 무대, 무한 캔버스)은 React 상태가 아니라 `requestAnimationFrame`으로 DOM 스타일을 직접 바꿉니다. 프레임마다 다시 그리지 않기 위해서입니다.
- React 밖의 값(주소의 검색 조건, 움직임·주석 설정, 서울 시각, 넘겨받음 여부)은 `useSyncExternalStore`로 읽습니다(`useMotionOff`, `useHydrated`, `usePreference`, `FigureSearch`).
- effect 안에서 최신 값을 읽어야 하는 곳은 `useEffectEvent`를 씁니다(`ScrollRestoration`). 이벤트 리스너는 `AbortController` 하나로 한꺼번에 뗍니다.
- 모달(메뉴, 전시 목록)은 네이티브 `<dialog>`의 `showModal()`입니다.

## 주요 설계 결정

`docs/adr/`를 봅니다. 자세한 구현 설명은 `docs/DEVELOPMENT.md`에 있습니다.
