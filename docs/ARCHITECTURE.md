# 아키텍처

## 구성

- Next.js 16(App Router), React 19, TypeScript strict. 화면 축은 공개 웹(비밀 전시실 포함)과 같은 앱의 `/admin`입니다.
- 데이터는 Supabase(Postgres·Storage)입니다. `SUPABASE_URL`이 없으면 메모리 목업, 있는데 닿지 않으면(요청마다 5초 제한) 읽기만 시드로 대신하고 "오프라인 데이터로 표시 중" 안내를 띄웁니다. 쓰기는 대신하지 않습니다.
- 스타일은 CSS 모듈, 어드민만 Radix Themes. 화면 전환은 SSGOI입니다.

## 폴더 구조(Feature-Sliced Design v2.1)

층 순서 `_app → _pages → widgets → features → entities → shared`. 슬라이스는 자기보다 아래 층만, 다른 슬라이스는 공개 API(`index.ts`)로만 가져옵니다. ESLint `no-restricted-imports`와 Steiger(`pnpm lint:fsd`)가 검사합니다.

- `src/app/`의 라우트 파일은 `_pages`를 다시 내보내기만 합니다.
- 서버 전용 코드는 `index.server.ts`, 어드민용 `_app`은 `index.admin.ts`로 따로 내보냅니다(공개 사이트가 Radix CSS를 받지 않게).

## 데이터 흐름

- 공개 데이터는 서버 컴포넌트에서 읽고 캐시합니다. 어드민 저장은 Server Action이 zod로 검사한 뒤 저장하고 `updateTag`로 캐시를 갱신합니다.
- 소식 피드 `/feed.xml`은 `CHANGELOG.md`를 읽어 만듭니다(절 제목 형식 `## x.y.z - YYYY-MM-DD` 유지).
- 탈것·동반자 데이터(`entities/figure/model/bonds.ts`)는 ZERO가 직접 읽으므로 모양을 바꾸면 ZERO에도 알립니다.

## 주요 설계 결정

`docs/adr/`를 봅니다. 자세한 구현 설명은 `docs/development.md`에 있습니다.
