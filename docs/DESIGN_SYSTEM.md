# 디자인 시스템

Ark에는 화면 축마다 다른 세 가지 겉모습이 있습니다. 토큰과 글꼴은 서로 섞어 쓰지 않습니다.

| 축          | 범위                      | 모티프                                             | 토큰이 있는 곳                        |
| ----------- | ------------------------- | -------------------------------------------------- | ------------------------------------- |
| 신화 도서관 | 공개 웹 전체              | 악보: 흰 종이, 검은 잉크, 가로 오선, 검은 세로 띠  | `src/_app/styles/globals.css`         |
| 비밀 전시실 | `/vault`, `/vault/[slug]` | 어두운 전시실: 무한 캔버스, 네 귀퉁이 정보         | `src/_pages/vault/ui/vault-theme.css` |
| 어드민      | `/admin`                  | 도록: 밝은 회색 종이, 큰 세리프 제목, Radix Themes | `src/shared/ui/admin/admin-theme.css` |

컴포넌트는 Storybook에서 봅니다. 운영: https://ark-ryushin01.ryushin01.workers.dev/storybook/ · 로컬: `pnpm storybook`(http://localhost:6006)

## 1. 신화 도서관

### 색

| 토큰                    | 값                | 쓰임                                              |
| ----------------------- | ----------------- | ------------------------------------------------- |
| `--paper`               | `#f9f9f9`         | 종이(바탕)                                        |
| `--ink`                 | `#131313`         | 잉크(글자, 세로 띠)                               |
| `--rule`                | 잉크 14%          | 오선, 구분선                                      |
| `--page-bg`·`--page-fg` | `--paper`·`--ink` | 지금 면의 바탕·글자. 면이 바뀌면 이 둘만 바뀝니다 |
| `--image-placeholder`   | 잉크 6%           | 그림을 받기 전의 자리 색                          |

- 어두운 면(전체 화면 메뉴 등)은 `.theme-dark` 클래스를 붙입니다. `--page-bg`·`--page-fg`가 뒤바뀌고 `--rule`은 종이색 16%가 됩니다.
- 강조색은 없습니다. 고른 상태는 색이 아니라 손으로 그린 타원(`HandCircle`)으로 표시합니다.
- 글자와 바탕의 대비는 4.5:1 이상을 지킵니다(axe가 검사).

### 글자

| 토큰             | 글꼴(앞에서부터)                                             | 쓰임              |
| ---------------- | ------------------------------------------------------------ | ----------------- |
| `--font-display` | IM Fell French Canon SC(영문) → Ark Batang(한글) → 명조 계열 | 제목(h1~h3)       |
| `--font-sans`    | Courier Prime(영문·숫자) → Ark Batang(한글) → 명조 계열      | 본문, 표기        |
| `--font-hand`    | Nanum Pen Notes → 운영체제 손글씨                            | 손글씨 주석(장식) |

- 크기: `--text-sm` 0.875rem, `--text-base` 1rem, `--text-lg` 1.125rem, `--text-2xl` 1.5rem, `--text-3xl` 1.875rem, `--text-5xl` 3rem, `--text-display` 7rem
- 기준 글자 크기(`html`)는 화면 폭에 따라 15~18px, 1700px 이상에서는 22px까지 커집니다. 크기는 rem으로 적습니다.
- 바탕은 굵기가 400 하나뿐입니다. `font-synthesis: none`으로 가짜 굵게를 막고, 제목의 위계는 크기와 영문 글꼴로 나눕니다.
- 한글은 `word-break: keep-all`로 낱말 중간에서 끊지 않습니다.
- 글꼴 파일을 만드는 법과 출처는 `docs/DEVELOPMENT.md`의 "글꼴"과 README의 "웹 폰트"에 있습니다.

### 간격과 배치

| 토큰              | 값                                     | 쓰임                         |
| ----------------- | -------------------------------------- | ---------------------------- |
| `--rail`          | `2.75rem`                              | 세로 띠의 폭(터치 대상 44px) |
| `--rail-inset`    | `0.625rem`                             | 세로 띠와 화면 가장자리 사이 |
| `--gutter`        | `1rem`, 768px 이상은 세로 띠 폭 + 여백 | 화면 좌우 여백               |
| `--grid-gap`      | `1.25rem`                              | 12열 그리드의 틈             |
| `--header-height` | `3.25rem`, 768px 이상은 `0.5rem`       | 위쪽 띠의 높이(작은 화면)    |

- 전역 클래스: `.px-global`(좌우 여백), `.grid-default`(12열 그리드), `.staff`(오선 배경), `.sr-only`(화면 낭독기만 읽는 글)
- 화면 폭 기준은 768px 하나입니다. 그보다 좁으면 위쪽 띠, 넓으면 양옆 세로 띠입니다.

### 움직임

| 토큰              | 값                                 |
| ----------------- | ---------------------------------- |
| `--ease-magic`    | `cubic-bezier(0.33, 0, 0, 1)`      |
| `--ease-out-expo` | `cubic-bezier(0.19, 1, 0.22, 1)`   |
| `--ease-quart`    | `cubic-bezier(0.41, 0.35, 0.2, 1)` |

등장·전환 애니메이션은 이 세 곡선만 씁니다.

- 화면 전환은 SSGOI(`_app/transitions/config.ts`): 계층 안으로 들어가면 drill, 같은 깊이는 fade
- 움직임은 모두 끌 수 있습니다. 운영체제의 동작 줄이기 또는 세로 띠의 "움직임" 설정(`<html data-motion="off">`)을 끄면 등장 효과, 악보 무대의 스크롤 연출, 부드러운 스크롤(Lenis), 화면 전환이 멈춥니다(`useMotionOff`).
- 등장 효과의 숨김 상태는 `html.js`일 때만 적용합니다. 자바스크립트가 없으면 내용이 처음부터 보입니다.

### 공용 컴포넌트(`src/shared/ui`)

| 컴포넌트                                           | 내용                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------- |
| `RevealText`                                       | 화면에 들어오면 떠오르는 글. `mode="words"`는 단어마다(제목), 기본은 문단 |
| `RevealImage`                                      | 화면에 들어오고 다 받으면 위에서 아래로 드러나는 자료 그림                |
| `SafeImage`                                        | 받지 못한 그림을 같은 크기의 흐린 자리 표시로 바꾸는 `next/image`         |
| `Divider`                                          | 왼쪽에서 오른쪽으로 펼쳐지는 1px 구분선(장식)                             |
| `FilterGroup`                                      | 하나를 고르는 버튼 묶음(`aria-pressed`, 고른 것에 타원)                   |
| `HandNote`·`HandCircle`·`HandScribble`·`HandArrow` | 손글씨 주석과 손으로 그린 표시(장식, `aria-hidden`). 주석 설정으로 끕니다 |
| `CreditLine`                                       | 저작자 · 라이선스 · 원본 링크                                             |
| `Logo`                                             | A 모양 로고. 글자색(`currentColor`)을 따릅니다                            |
| `VisuallyHidden`                                   | 화면 낭독기만 읽는 글                                                     |

- 위젯(`src/widgets`): `site-header`(세로 띠·전체 화면 메뉴), `site-footer`(인용과 출처 링크), `figure-grid`(신 카드 목록)
- 도우미(`src/shared/lib`): 클래스 잇기 `cx`, CSS 변수를 `style`에 넣는 `cssVars`, 두 자리 번호 `pad2`

## 2. 비밀 전시실

`.vault-theme` 안쪽에만 적용합니다(`VaultPage`, `RelicPage`가 `vault-theme.css`를 가져옵니다).

| 토큰              | 값                                      | 쓰임                       |
| ----------------- | --------------------------------------- | -------------------------- |
| `--vault-bg`      | `#0a0a0a`                               | 바탕                       |
| `--vault-fg`      | `#f2f0ea`                               | 글자                       |
| `--vault-muted`   | `#aeaba3`                               | 보조 글자                  |
| `--vault-cream`   | `#efe3c6`                               | 유물의 큰 이름             |
| `--vault-line`    | 흰색 16%                                | 구분선                     |
| `--vault-display` | Big Shoulders Display(영문), 도현(한글) | 제목                       |
| `--vault-sans`    | Pretendard                              | 본문                       |
| `--vault-text`    | `clamp(0.75rem, 1.1vw, 1.25rem)`        | 네 귀퉁이 정보의 글자 크기 |

- 캔버스 배치는 `_pages/vault/model/canvas.ts`가 "열 폭" 단위로 계산합니다(틈 0.037, 10열).
- 움직임을 끄거나 자바스크립트가 없으면 같은 목록이 정적인 벽돌형 목록이 됩니다.
- 구성은 `docs/DEVELOPMENT.md`의 "비밀 전시실"에 자세히 있습니다.

## 3. 어드민

Radix Themes(`accentColor="gray"`, `radius="none"`) 위에 `admin-theme.css`로 색과 글꼴만 덮어씁니다. 공개 사이트의 토큰은 쓰지 않습니다.

| 토큰             | 값                                    | 쓰임                           |
| ---------------- | ------------------------------------- | ------------------------------ |
| `--admin-paper`  | `#ededed`                             | 바탕                           |
| `--admin-ink`    | `#1d1d1d`                             | 글자, 강조(Radix `--accent-9`) |
| `--admin-rule`   | 잉크 18%                              | 표와 카드의 선                 |
| `--admin-serif`  | Spectral(영문·숫자)                   | 제목                           |
| `--admin-gutter` | `clamp(1.25rem, 6.9vw, 6.25rem)`      | 좌우 여백                      |
| `--admin-ease`   | `cubic-bezier(0.215, 0.61, 0.355, 1)` | 제목이 떠오름                  |

한글은 나눔스퀘어 네오(400·700)입니다.

공용 부품(`src/shared/ui/admin`):

| 부품                                                  | 내용                                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------------- |
| `PageHeader`                                          | 화면 제목(h1 하나). `hero`는 대시보드처럼 가운데 큰 제목              |
| `TextInput`·`TextAreaInput`·`SelectInput`·`FileInput` | 레이블·안내·오류가 `aria-describedby`·`aria-invalid`로 연결된 입력 칸 |
| `FieldGroup`                                          | 체크박스·라디오 묶음(`fieldset` + `legend`)                           |
| `FormStatus`                                          | 저장 결과 안내. 오류면 안내로 초점을 옮깁니다                         |
| `ConfirmDeleteButton`                                 | 확인 대화상자를 거치는 삭제                                           |
| `Notice`                                              | 저장·삭제 뒤 목록 위의 안내(`role="status"`)                          |
| `EditLinkCell`                                        | 목록 표 끝의 "고치기" 링크(이름에 대상 이름을 넣음)                   |

틀은 `widgets/admin-shell`(머리글·메뉴·바닥글)입니다.

## 4. 접근성 기준

- 네이티브 요소를 먼저 씁니다. 메뉴와 전시 목록은 `<dialog>`의 `showModal()`입니다.
- 키보드 초점은 항상 보입니다(`:focus-visible`, 2px 외곽선). 터치 대상은 44px 이상입니다.
- 장식(손글씨, 번호, 화살표)은 `aria-hidden`, 그림의 대체 텍스트는 내용을 설명합니다. 이름이 옆에 글자로 있는 그림은 `alt=""`입니다.
- 바뀌는 안내는 `role="status"`(급하면 `role="alert"`)로 알립니다.
- 자동 검사: `eslint-plugin-jsx-a11y`, Storybook a11y(위반은 오류), Playwright axe. 새 화면은 KWCAG 2.2 항목을 직접 점검합니다.

## 5. 새 화면을 만들 때

1. 어느 축인지 정하고 그 축의 토큰만 씁니다. 값을 직접 적지 않습니다.
2. `shared/ui`·`widgets`에 맞는 것이 있으면 그것을 씁니다. 한 화면에서만 쓰는 UI는 그 화면 슬라이스의 `ui`에 둡니다.
3. 움직임이 있으면 `useMotionOff`(또는 CSS의 `prefers-reduced-motion`과 `data-motion`)로 끌 수 있게 하고, 자바스크립트 없이도 내용이 보이게 합니다.
4. 스토리를 추가하고 `pnpm test:storybook`, E2E(`e2e/all-pages.spec.ts`의 화면 목록)에 넣습니다.
5. 화면 글자가 바뀌면 `pnpm fonts`로 한글 화면 글자 파일을 다시 만듭니다.
