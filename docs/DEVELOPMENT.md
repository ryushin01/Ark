# 개발 가이드

## 구조: Feature-Sliced Design v2.1

계층은 위에서 아래로 `_app → _pages → widgets → features → entities → shared` 순서입니다. 슬라이스는 자기보다 아래 계층만 가져오고, 다른 슬라이스는 공개 API(`index.ts`)로만 가져옵니다. 두 규칙은 `eslint.config.mjs`의 `no-restricted-imports`가 검사하고, 슬라이스 구성은 Steiger(`pnpm lint:fsd`, `steiger.config.mjs`)가 검사합니다.

- Next.js의 `src/app/`에 있는 라우트 파일은 `_pages`를 다시 내보내기만 합니다. 동적 라우트는 `params`를 풀어 넘기는 정도만 둡니다.
- 서버 전용 코드(조회·저장, 스키마)가 있는 슬라이스는 `index.server.ts`로 따로 내보냅니다. 클라이언트 컴포넌트는 `index.ts`(타입, 상수, UI)만 가져옵니다.
- `_app`은 공개 사이트용 `index.ts`와 어드민용 `index.admin.ts`로 나눕니다. 어드민 레이아웃이 Radix Themes CSS(압축 전 약 680KB)를 가져오므로, 한 파일로 내보내면 공개 사이트도 이 CSS를 받게 됩니다.
- Next.js `app` 폴더와 겹치지 않게 FSD의 app·pages 계층은 `_app`, `_pages`로 씁니다. 그래서 Steiger의 `fsd/typo-in-layer-name`만 끄고, 라우트 폴더 `src/app/`은 검사에서 뺍니다.
- 한 페이지에서만 쓰는 UI와 Server Action은 그 페이지 슬라이스의 `ui`·`api`에 둡니다(예: 홈의 연대기, 어드민 편집 폼). 두 곳 이상에서 쓰게 되면 `widgets`·`features`로 올립니다.

| 계층       | 슬라이스                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `_app`     | `layouts`(루트·사이트·어드민), `scroll`(부드러운 스크롤, 스크롤 위치 되돌리기), `transitions`(화면 전환), `seo`, `styles`                                                                                                                                                                                                                                                                                   |
| `_pages`   | `home`(악보 무대, 계열 목록, 신 색인), `pantheon`, `figure`(자료 목록), `figure-search`(신 찾기), `compare/deities`(분야별 신), `compare/archetypes`(원형 비교. 슬라이스가 20개를 넘지 않게 견주는 화면 둘을 묶음), `archive`(스와이프 갤러리), `vault`(비밀 전시실 무한 캔버스·유물 상세·이야기 듣기), `error`, `not-found`, `admin-error`, `admin-loading`, `admin-*`(목록과 편집 폼, 저장 Server Action) |
| `widgets`  | `site-header`, `site-footer`, `figure-grid`(신 카드 목록: 계열 상세·신 찾기), `admin-shell`                                                                                                                                                                                                                                                                                                                 |
| `features` | `admin-auth`                                                                                                                                                                                                                                                                                                                                                                                                |
| `entities` | `pantheon`(신화 계열), `figure`(신·인물), `exhibit`(소장 자료), `work`(영향받은 작품), `genealogy`(계보), `relic`(신화 속 유물), `motif`(원형 비교의 모티프)                                                                                                                                                                                                                                                |
| `shared`   | `ui`(Divider, FilterGroup, 손글씨 주석, RevealText, RevealImage, VisuallyHidden), `ui/admin`(어드민 입력 부품), `lib`(훅, 폼 도우미, 이미지 출처, 모니터링), `api`(저장소: Supabase·목업), `auth`(세션, 로그인 제한), `feed`(RSS·변경 기록 읽기), `config`                                                                                                                                                  |

## 디자인

공개 사이트는 mariavasilyeva.com의 악보 모티프를 참고해 신화 도서관에 맞게 옮겼습니다. 이미지, 문구, 글꼴은 가져오지 않았습니다. 어드민은 Radix Themes 그대로입니다.

| 요소        | 내용                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| 세로 띠     | 넓은 화면 양옆의 검은 띠(`widgets/site-header`). 작은 화면에서는 위쪽 띠. 메뉴는 전체 화면 `dialog`입니다.   |
| 악보 무대   | 홈 첫 화면(`_pages/home/ui/ScoreStage`). 스크롤하면 자료 필름이 흐르고 재생선 위 계열이 콜라주로 펼쳐집니다. |
| 오선        | `.staff` 전역 클래스와 `--rule` 줄                                                                           |
| 손글씨 주석 | `shared/ui/hand`. 장식이라 `aria-hidden`이고 세로 띠의 주석 설정으로 끕니다.                                 |

| 토큰                                              | 값                    | 쓰임                  |
| ------------------------------------------------- | --------------------- | --------------------- |
| `--paper` / `--ink`                               | `#f9f9f9` / `#131313` | 종이와 잉크           |
| `--rule`                                          | 잉크 14%              | 오선, 구분선          |
| `--rail`                                          | `2.75rem`             | 세로 띠 폭(터치 44px) |
| `--ease-magic`, `--ease-out-expo`, `--ease-quart` | cubic-bezier          | 등장·전환 애니메이션  |

### 비밀 전시실

비밀 전시실(`/vault`, `/vault/[slug]`)은 CSS Design Awards 2026-04-05 Website of the Day인 Indrajaal의 화면 구성(무한 캔버스, 네 귀퉁이 정보, 흐린 배경의 상세)을 참고해 다시 만들었습니다. 레퍼런스의 이미지, 문구, 로고, 코드는 가져오지 않았고, 내용은 Ark의 유물 자료입니다. 나머지 화면과 달리 어두운 바탕(`#0a0a0a`)과 전시실 전용 글꼴(`vault-theme.css`: Big Shoulders Display 800·900, 한글 도현, 본문 Pretendard)을 쓰며, 이 글꼴은 전시실 화면에서만 받습니다.

- 캔버스(`VaultCanvas`, 배치 `model/canvas.ts`): 타일을 10열에 돌려 담아 열마다 높이가 다른 벽돌형으로 깔고, 길이는 모두 열 폭 단위로 셉니다. 첫 위치는 서버에서 CSS 변수(`--x`, `--y`, `--h`)로 그려 두어 자바스크립트를 받기 전에도 같은 화면이 보이고(CLS 0), 넘겨받은 뒤에는 `requestAnimationFrame`이 끌기(관성)·휠·방향키·버튼 이동을 그립니다. 가로는 세계 폭, 세로는 열 높이로 감아 끝없이 이어집니다. WebGL은 쓰지 않습니다.
- 타일은 전시 순서대로 놓인 순서 있는 목록의 링크라 화면 낭독기와 Tab으로 모두 닿고, 초점을 받은 타일이 화면 밖이면 가운데로 옮깁니다. 끌고 난 뒤의 클릭은 링크로 가지 않습니다. `/vault#유물` 주소로 열면 그 타일을 가운데에 둡니다.
- 캔버스는 `html.js`이고 움직임이 켜져 있을 때만 CSS가 켭니다(`prefers-reduced-motion: no-preference`와 `data-motion`). 움직임을 끄면 같은 목록이 정적인 벽돌형 목록과 바닥글이 되어 페이지를 그대로 스크롤합니다.
- 전시 목록(`VaultIndex`)에서 찾는 말(이름·영문 이름·지닌 이·계열, 초성과 입력 중인 글자 포함)·갈래·신화 계열로 거릅니다. 상태는 주소 `?q=&kind=&pantheon=`에 두고(`model/filter.ts`, `ui/use-vault-filter.ts`의 `useSyncExternalStore`), 목록과 캔버스가 같은 주소를 구독합니다. 캔버스는 맞지 않는 타일에 `data-dim`을 달아 그림을 어둡게 하고 맞는 첫 타일을 가운데로 옮기며, "거르는 중" 안내(`role="status"`)와 지우기 버튼을 보여 줍니다. 움직임을 끈 정적인 목록에서도 같습니다. 한글 찾기 도우미(`normalize`, `includesKorean`)는 신 찾기와 함께 쓰도록 `shared/lib/text/korean-search.ts`에 있습니다.
- 타일 그림은 첫 화면 밖이면 `loading="lazy"`입니다. 다만 캔버스는 `overflow: clip`으로 잘려 있어 브라우저가 미리 받는 여유를 주지 않으므로, 화면 바로 밖 한 열(`PRELOAD_MARGIN`) 이내로 온 타일은 `render()`가 `loading`을 `eager`로 바꿔 미리 받습니다.
- 캔버스는 화면 높이에 고정되고 휠을 직접 받으므로 `data-lenis-prevent`로 Lenis가 휠을 가져가지 않게 합니다.
- 유물 상세의 이야기 듣기(`LorePlayer`)는 브라우저 음성 합성(Web Speech API, `ko-KR`)으로 이름·기원·힘·대가를 읽습니다. 긴 글을 한 번에 읽히면 일부 브라우저가 15초쯤에서 멈추므로 문장 단위로 나눠 차례로 넣습니다. 전체 시간은 1초에 7자로 어림하고, 진행은 읽은 글자 위치(`onboundary`)로 셉니다. 음성 합성을 지원하지 않으면 버튼 대신 안내를 보여 줍니다.

### 글꼴

제목 영문은 IM Fell French Canon SC 400, 본문과 표기의 영문·숫자는 Courier Prime(`@fontsource`, SIL OFL, 글자 묶음별 조각)을 씁니다. 한글은 제목·본문 모두 바탕(Batang, HanYang I&C, google/fonts의 SIL OFL판)입니다. `pnpm fonts`(`scripts/build-fonts.mjs`, 설정 `scripts/fonts/config.json`)가 원본(`scripts/fonts/batang/Batang-Regular.woff2`, 한글·기호 범위만 남긴 파일)에서 두 가지를 만듭니다. 하나는 소스의 문자열·JSX 글자에 쓰인 한글·기호만 담은 화면 글자 파일(`src/_app/styles/fonts/batang.css`, 약 200KB)로 `globals.css`가 첫 화면 CSS와 함께 싣고, 다른 하나는 Google Fonts와 같은 글자 묶음으로 나눈 나머지 조각(`public/fonts/batang-rest.css`)으로 `RestFonts`가 페이지를 다 받고 1초 뒤 한가할 때 붙입니다. 데이터베이스에만 있는 글자나 검색어처럼 화면 글자 파일에 없는 글자는 조각이 붙은 뒤 바탕으로 바뀝니다. 화면 글자가 바뀌면 `pnpm fonts`를 다시 실행하고, 단위 테스트(`pnpm fonts --check`)가 빠진 글자를 잡습니다. 바탕은 굵기가 400 하나뿐이라, `font-synthesis: none`으로 브라우저가 가짜 굵게를 만들지 않게 하고 한글 제목도 400으로 그립니다. 제목의 위계는 크기와 영문 IM Fell French Canon SC로 나눕니다. 어드민은 영문·숫자 Spectral(`@fontsource/spectral`, 400·500·700)과 한글 나눔스퀘어 네오(설정 `scripts/fonts/config-admin.json`, 화면 글자 파일 `src/shared/ui/admin/fonts/admin-sans.css`, 나머지 조각 `public/fonts/admin-sans-rest.css`를 `AdminLayout`의 `RestFonts`가 붙임, 400·700, SIL OFL, 예약 이름 규칙에 따라 줄인 파일 이름표를 Ark Admin Sans로 바꿈)입니다. `pnpm fonts`가 두 설정을 모두 돌립니다(이름 바꾸기에 `pip install fonttools brotli` 필요).

- 손글씨(Nanum Pen Script)는 주석에 쓰는 글자만 담은 `src/_app/styles/fonts/nanum-pen-notes.woff2`(8KB)입니다. 주석에 새 글자를 쓰면 `pyftsubset NanumPenScript-Regular.ttf --text="…" --flavor=woff2`로 다시 만듭니다.
- 첫 화면 밖의 목록은 `content-visibility: auto`로 화면 가까이 올 때만 그립니다. 그려지지 않은 글자의 글꼴 조각은 받지 않습니다.
- 필름과 콜라주의 작은 이미지에는 퍼블릭 도메인·CC0 자료만 씁니다. 대표 자료는 라이선스와 관계없이 씁니다(출처는 아래 '출처 표기').
- 등장 애니메이션의 시작 상태(숨김)는 `html.js`일 때만 적용합니다. 루트 레이아웃의 인라인 스크립트가 첫 페인트 전에 `js` 클래스와 저장된 설정(`data-annotations`, `data-motion`)을 붙입니다.
- `prefers-reduced-motion: reduce`이거나 움직임 설정을 끄면 등장 애니메이션, 악보 무대의 스크롤 연출, Lenis, 화면 전환을 모두 끕니다(`useMotionOff`). 이때 필름은 직접 가로 스크롤합니다.
- 화면 전환은 SSGOI가 맡습니다. 규칙은 `_app/transitions/config.ts`, 제공자는 `PageTransitions`이고, 라우트 경계(`SsgoiRouteBoundary`)는 `SiteLayout`의 `main`(relative, z-index 0, overflow-x: clip) 안에 둡니다. 설정 객체는 컴포넌트 밖에 둡니다(렌더마다 새로 만들면 엔진이 다시 만들어져 스크롤 위치를 잃습니다).
  - SSGOI는 `prefers-reduced-motion`을 스스로 읽지 않으므로 움직임을 끄면 전환이 없는 설정으로 바꿉니다.
  - 스크롤은 Lenis가 맡으므로 SSGOI의 입력 잠금(`scrollLock`)을 끄고, 전환하는 동안 Lenis를 멈춥니다(`useSsgoiTransition`). 페이지를 옮길 때 맨 위로 보내는 일은 SSGOI가 합니다.
  - `cacheComponents`는 이전 화면을 지우지 않고 숨겨 두었다가 다시 보여 주므로 대개 보던 자리가 남지만, 같은 경로의 다른 화면(신 → 다른 신)이나 새로고침한 뒤에는 남지 않습니다. 그래서 `_app/scroll/ScrollRestoration`이 주소(경로+검색어)별 스크롤 위치를 세션 저장소에 남기고, 뒤로·앞으로 가면(`popstate`, 또는 `back_forward`로 문서를 새로 불러오면) 화면 전환이 끝난 뒤 그 자리로 되돌립니다. 전환 중에는 저장하지 않고, 사용자가 직접 스크롤하면 되돌리기를 멈춥니다. React가 화면을 넘겨받기 전의 일은 처리기가 듣지 못하므로, 넘겨받는 순간 두 가지를 봅니다. 지금 주소가 문서를 처음 연 주소(`loadedKey`)와 다르고 Next의 기록 항목이면 넘겨받기 전에 뒤로·앞으로 간 것이라 저장된 자리로 되돌리고(새로고침 직후 바로 뒤로 가기), 아니면 지금 자리를 한 번 기록합니다(넘겨받기 전에 스크롤하고 바로 링크를 누르기). 둘 다 느린 기기에서 목록 자리를 잃던 문제였습니다(1.0.0).
  - SSGOI 7.5.0은 문서의 첫 화면(새로고침, 주소로 바로 열기)에 짝이 되는 이전 화면이 없으면 첫 프레임에 '맨 위에서 열기'를 적용해, 브라우저가 되살린 스크롤 위치를 지웁니다(실측 2390 → 0). `patches/@ssgoi__core@7.5.0.patch`(`pnpm-workspace.yaml`의 `patchedDependencies`)로 첫 화면은 스크롤을 옮기지 않고 위치만 기록합니다. 이 패치는 7.5.0에만 맞으므로 SSGOI를 올리면 새 버전에서 고쳐졌는지 E2E '새로고침해도 보던 자리를 지킨다'로 확인하고, 패치를 빼거나 다시 만듭니다.
  - 다른 프로젝트에서는 움직임을 끌 때 규칙을 비우거나(`transitions: []`) 나머지 이동을 `on: "/**"` 규칙으로 두면 뒤로 가도 보던 자리를 잃었습니다. Ark는 위의 `ScrollRestoration`이 막고 있어 그대로 둡니다(실측: 뒤로 가기 4214 → 4214, 1500 → 1500, E2E로 확인).
- 지연 로딩 이미지는 `clip-path`로 완전히 잘라 두면 브라우저가 불러오지 않습니다. 시작 상태는 `opacity`로만 숨깁니다.

## 데이터와 이미지

- 탈것·동반자는 계보와 달리 DB가 아닌 코드 데이터(`entities/figure/model/bonds.ts`)입니다. ZERO가 `sync:ark`로 이 파일을 직접 읽으므로 모양(`{ rider, partner, relation: "mount" | "companion", note? }`)을 바꾸면 ZERO에도 알립니다.

지금은 각 엔티티의 `api/mock-data.ts`를 씁니다. 조회 함수는 `"use cache"`와 `cacheTag`로 캐시하므로, 저장 기능을 붙일 때는 Server Action에서 `updateTag`로 갱신합니다.

자료 이미지는 `scripts/commons-sources.json`에 Commons 파일 이름을 적고 `pnpm images:resolve`로 받습니다.

- 라이선스가 퍼블릭 도메인·CC0·CC BY·CC BY-SA가 아니면 실패합니다.
- 새 자료는 퍼블릭 도메인·CC0만 씁니다. Commons의 '퍼블릭 도메인' 표시만 믿지 않고 파일의 라이선스 틀을 읽어 확인합니다.
  - 그림·판화·삽화: 작가가 죽은 지 70년이 지났는지(지금은 1955년 이전 사망) 확인합니다. 미국에서만 보호 기간이 끝난 그림(`PD-US-expired` 같은 미국 틀만 있음)이나 근거 없이 `PD-scan`만 붙은 그림은 한국·유럽에서 아직 보호받을 수 있습니다. 작가가 누구인지 알 수 없으면 1900년 이전 작품만 씁니다.
  - 조각·부조·유물 사진: 작품이 오래되었어도 사진에는 따로 저작권이 있으므로, 사진 자체가 퍼블릭 도메인·CC0(촬영자의 `cc-zero`·`PD-self`, 박물관 공개 자료의 CC0)인지 봅니다. '퍼블릭 도메인'으로 표시되어도 사진 틀이 CC BY인 파일이 있습니다.
  - 1.1.0에서 이 기준에 맞지 않는 기존 자료 6점(엘버리·보야지안 삽화 등)을 뺐고, 운영 DB에서는 마이그레이션(`20261120120000_remove_unlicensed_exhibits.sql`)으로 지웠습니다. 배포 워크플로는 코드에서 사라진 행을 지우지 않기 때문입니다.
- Commons가 요청 제한(429)이나 서버 오류를 돌려주면 `Retry-After`만큼 기다렸다 다시 요청합니다.
- 이미지는 긴 변 1600px 이하 JPEG로 `public/images/exhibits/`에 저장합니다. Wikimedia 원본을 화면에서 직접 불러오면 요청 제한(429)에 걸리기 때문입니다.
- 저작자·라이선스·원본 주소는 `src/entities/exhibit/api/mock/commons-images.json`에 저장됩니다. 화면에는 적지 않고 README의 출처와 `docs/credits.md`에 모읍니다(아래 '출처 표기').
- 대체 텍스트는 실제 이미지를 보고 `exhibit/api/mock-data.ts`에 직접 씁니다.
- 클라이언트 컴포넌트에 넘기는 데이터는 HTML에 그대로 실립니다(RSC 페이로드). 그림만 그리는 곳(홈의 콜라주·필름·인덱스 미리보기, 신 카드)은 `toThumb`로 주소와 가로세로(`ThumbImage`)만, 대체 텍스트와 함께 보여 주는 자료 이미지(`RevealImage`)는 `toShown`으로 출처를 뺀 값(`ShownImage`)만 넘깁니다.
- 이미 받은 이미지는 다시 받지 않습니다. 모두 다시 받으려면 `pnpm images:resolve --fresh`를 씁니다.

### 출처 표기

그림·글꼴 같은 외부 자료의 출처는 화면이 아니라 README에 밝힙니다(모든 프로젝트 공통 규칙).

- README의 `## 출처`: 자료 묶음과 글꼴의 저작자·사용 허락·원본을 한 표로 적습니다. 공개 화면의 바닥글에 있는 '자료 출처' 링크가 이 표로 잇습니다.
- `docs/credits.md`: 자료 그림 한 점마다의 저작자·사용 허락·원본입니다. `pnpm credits`가 자료 데이터(`exhibit/api/mock-data.ts`, `mock/commons-images.json`)에서 만들고, 직접 고치지 않으며 Prettier에서도 뺍니다.
- 자료를 더하거나 출처를 고쳤으면(`pnpm images:resolve` 다음) `pnpm credits`로 목록을 다시 만듭니다. 목록이 데이터와 어긋나면 `scripts/credits.test.ts`가 실패합니다.
- 예외: 데이터베이스에만 있는 이미지는 README에 목록을 둘 수 없어 화면에 출처(`CreditLine`)를 함께 보여 줍니다.
  - 작품 일러스트: 작품 갤러리(`SwipeGallery`)에서 이미지마다 권리 표기와 원본을 보여 주고, 올릴 때 권리 표기와 출처 주소를 반드시 받습니다.
  - 어드민에서 더하거나 이미지·출처를 고친 자료 그림: `unlistedCredit`(`entities/exhibit`)이 시드 데이터와 id·이미지 주소·출처를 비교해 목록에 없는 자료를 찾고, 신 화면의 자료 정보·계열 대표 그림·홈 무대에 그 자료의 출처만 보여 줍니다. 저장소 데이터에 옮겨 `pnpm credits`로 목록을 다시 만들면 화면에서도 빠집니다.

### 소개 글의 출처

신·계열 소개는 나무위키 등 여러 자료로 사실을 확인한 뒤 직접 쓴 글입니다. 나무위키 문장은 옮기지 않습니다. 나무위키는 CC BY-NC-SA 2.0 KR이라 옮기면 같은 라이선스를 따라야 하고, 검증되지 않은 서술이 있을 수 있기 때문입니다. 해석이 갈리는 자료는 자료의 `note`에 다른 견해를 함께 적습니다. 예를 들어 버니 부조, 님루드 부조, 사자를 제압하는 영웅이 그렇습니다.

### 신·인물의 분류

신·인물은 `kind`로 나눕니다. 신(`god`), 영웅(`hero`: 신이 아닌 인물), 몬스터(`monster`), 그 밖의 존재(`other`: 마녀·악마·정령·수호물)입니다. 건국 시조와 실존 인물은 후대에 신으로 모셔졌더라도 영웅으로 분류합니다(예: 단군, 동명성왕, 최영).

몬스터는 `grade`로 등급을 나눕니다. 몬스터는 반드시 등급이 있어야 하고, 몬스터가 아니면 `grade`는 비어 있어야 합니다. 둘 다 DB 제약 `figures_monster_grade_check`가 막으므로, 몬스터를 넣을 때는 등급을 함께 넣습니다.

| 등급   | 값       | 기준                                                                  | 예                                     |
| ------ | -------- | --------------------------------------------------------------------- | -------------------------------------- |
| 신수   | `divine` | 초월적인 존재인 신에 육박하는 존재                                    | 티폰, 펜리르, 요르문간드, 아펩         |
| 영수   | `spirit` | 사람에 준하는 사고를 하거나, 여러 문화권에서 소개되고 추앙받는 존재   | 슬레이프니르, 페가수스, 베누, 스핑크스 |
| 몬스터 | `common` | 그 밖의 모든 하등한 존재. 화면에는 등급 없이 ‘몬스터’로만 표시합니다. | 케르베로스, 히드라, 미노타우로스       |

### 신들의 계보

계보는 `genealogies` 테이블에 계열마다 한 줄(따른 문헌과 계보 JSON)로 두고, 어드민의 ‘계보’ 메뉴에서 고칩니다. 저장할 때 JSON 형식과, 계보 속 신 주소가 Ark에 있는지 검사합니다. 처음 데이터는 `entities/genealogy/api/mock-data.ts`이며 시드로 넣습니다. 계열 화면의 ‘신들의 계보’와 신 화면의 ‘가족’(부모·배우자·자식·형제자매, `findRelatives`)이 이 데이터를 씁니다. 사람마다 혼인(`unions`: 배우자와 자식)을 붙이고, Ark에 있는 신·인물이면 `slug`를 적어 그 화면으로 잇습니다. 문헌마다 다른 전승은 `note`에 적습니다. `e2e/genealogy.spec.ts`가 모든 `slug`가 Ark 데이터에 있는지 확인합니다.

계열 화면의 계보는 두 가지로 봅니다(`_pages/pantheon/ui/GenealogyViews.tsx`, React `<Activity>`로 전환). 기본은 중첩 목록이고, ‘나무로 보기’를 누르면 세대가 왼쪽에서 오른쪽으로 흐르는 나무 그림(`GenealogyDiagram`)이 됩니다. 배치는 순수 함수 `model/tree-layout.ts`가 칸·줄 단위로 계산하고(잎은 한 줄씩, 부모는 첫 자식과 같은 줄), 선만 SVG로 그리며(점선은 혼인, 실선은 자식, 화면 낭독기에는 숨김) 이름표는 HTML 목록이라 링크와 초점 표시가 그대로 동작합니다. 이름표마다 "로키의 배우자" 같은 관계를 화면 낭독기용 글자로 붙입니다. 넓은 계보는 그림 상자 안에서만 옆으로 넘기고, 자바스크립트가 없으면 버튼을 숨기고 목록만 보여 줍니다. 두 보기 모두 서버에서 만들어 넘기므로 브라우저로 가는 스크립트는 전환 컴포넌트뿐입니다.

### 원형 비교

분야별 신(`/deities`, 1.16.0)은 신의 `domains`(관장하는 영역) 낱말을 `entities/figure/model/fields.ts`의 분야 22개에 맞춰 나눕니다. 테이블이나 칸을 더하지 않았으므로 어드민에서 영역을 고치면 분야도 바뀝니다. 시드에 새 낱말을 쓰면 단위 테스트(`fields.test.ts`)가 어느 분야에도 없다고 알려 주니, 분야의 `words`에 더하거나 성품·이야기를 뜻하는 낱말이면 테스트의 `NOT_FIELDS`에 적습니다.

원형 비교(`/archetypes`)의 모티프는 `motifs` 테이블에 모티프마다 한 줄로 두고(이름, 공통 원형, 닮은 점·다른 점과 전통별 이야기는 jsonb), 어드민의 ‘원형 비교’ 메뉴에서 만들고 고치고 지웁니다(1.14.0). 견주는 전통 다섯(그리스·북유럽·한국 무속·메소포타미아·인도)은 화면의 열과 계열 링크를 정하므로 코드(`entities/motif/model/types.ts`의 `TRADITIONS`)에 고정해 둡니다. 어드민 폼은 전통마다 `<fieldset>`으로 묶은 네 칸(이야기 이름·줄거리·나오는 이·전하는 글)이고, 칸 이름은 `entryField`가 `episode_greek`처럼 만듭니다(`model/fields.ts`, zod 없이 폼과 서버가 함께 씀). 입력 검사 `parseMotifInput`은 모든 전통의 이야기를 채웠는지 보고, 오류를 그 칸 이름으로 돌려줍니다. 처음 데이터는 `entities/motif/api/mock-data.ts`이며 시드로 넣습니다.

### 출처를 적는 신·인물

1.17.0에 더한 신·영웅 89명은 `entities/figure/api/mock-data-sourced.ts`에 두고, 사람마다 이야기가 전하는 글(`source`)과 참고 주소(`reference`)를 함께 적습니다. 신 화면은 `figureSource(slug)`로 읽어 소개 글 아래에 보여 줍니다. DB에는 칸을 더하지 않았으므로 어드민에서 고치거나 새로 만든 인물에는 나오지 않습니다. 앞으로 시드에 더하는 인물도 이 파일에 출처와 함께 적습니다.

### 계열을 고르는 기준

계열은 가장 이른 문헌의 연도(`eraYear`) 순서로 놓고, 대륙(`continent`: 아시아·유럽·아프리카·아메리카·오세아니아)으로 거를 수 있습니다. 나무위키 「신화/목록」을 바탕으로 넓혔지만, 다음은 넣지 않았습니다.

- 퍼블릭 도메인·CC 라이선스의 자료 이미지를 한 점도 찾지 못한 계열 (예: 아칸 신화). 계열마다 대표 자료가 있어야 하기 때문입니다.
- 이미지가 신과 무관하거나(축제 사진, 풍경), 현대 창작물만 있는 경우. 이런 신은 자료 없이 소개만 둡니다 (예: 라이마, 바하근, 암마, 마우-리사). 신 카드(`FigureGrid`)에는 그림 대신 악보의 오선 위에 영문 이름 첫 글자를 외곽선으로 새긴 기본 그림을 보여 줍니다(비밀 전시실의 빈 진열장과 같은 방식). 기본 그림은 자료가 아니므로 자료 수와 출처 목록에 넣지 않습니다.
- 현대 종교의 신앙 대상이나, 공동체가 외부 공개를 원하지 않는 전승

목업 데이터를 바꾸면 `pnpm db:seed:generate`로 `supabase/seed.sql`을 다시 만들고, 로컬은 `pnpm db:reset`으로 넣습니다. 운영은 main에 합치면 배포 워크플로가 코드에서 바뀐 행만 넣습니다(아래 "운영 배포"). 빈 운영 DB를 처음 채울 때만 `psql`로 `supabase/seed.sql`을 실행합니다. 시드는 이미 있는 행을 건너뜁니다(`on conflict do nothing`).

## 어드민

`/admin`은 Radix Themes만으로 만들었습니다. 공개 사이트의 디자인 토큰을 쓰지 않습니다.

| 역할   | 로그인                    | 할 수 있는 일                                                                                              |
| ------ | ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 관리자 | `ADMIN_PASSWORD` 비밀번호 | 계열·신·자료·유물·모티프·작품 만들기·고치기·삭제, 계보 고치기, 자료·작품 이미지 올리기                     |
| 데모   | 버튼 하나                 | 모든 화면 보기. 저장은 서버에서 막습니다. 배포본에서 방문자가 공개 데이터를 바꾸지 못하게 하려는 것입니다. |

- 비밀번호 로그인은 같은 곳에서 15분 안에 5번 틀리면 잠깁니다. 실패 기록은 `admin_login_attempts` 테이블(IP는 SHA-256 해시만)에 남고, 성공하면 지웁니다. 하루 지난 기록은 크론이 지웁니다. 데모 로그인은 제한하지 않습니다.
- 세션은 HMAC 서명 쿠키(`ark_admin`, path `/admin`, httpOnly, 24시간)입니다. 24시간은 시간 제한 안내가 필요 없는 길이입니다(KWCAG 6.2.1). `src/proxy.ts`가 로그인하지 않은 요청을 로그인 화면으로 보내고, 저장하는 Server Action은 `checkWritePermission()`으로 권한을 다시 확인합니다. 서명 키에는 `ADMIN_SESSION_SECRET`과 함께 관리자 비밀번호를 섞습니다. 세션을 서버에 저장하지 않아 로그아웃만으로는 이미 나간 토큰을 거둘 수 없으므로, 의심되면 운영 환경의 `ADMIN_PASSWORD`를 바꿔 다시 배포하면 이전 세션이 모두 끊깁니다.
- 입력값은 엔티티의 zod 스키마(`model/schema.ts`)로 검사합니다. 주소 이름과 비워 둘 수 있는 칸은 `shared/lib`의 `slugField`·`SLUG_PATTERN`·`optionalText`를 씁니다. 오류가 나면 칸마다 `aria-invalid`와 오류 메시지를 연결하고, 오류 요약으로 초점을 옮깁니다. 입력한 값은 그대로 남깁니다.
- 미리보기 배포에는 `ADMIN_PASSWORD`를 두지 않아 저장할 수 없습니다. 운영과 같은 데이터베이스를 읽기 때문입니다.
- 모든 저장·삭제·로그인 폼은 두 번 보내지 않습니다. `isPending`은 다음 렌더에야 바뀌어 빠른 연속 클릭을 막지 못하므로, `shared/lib`의 `useSubmitLock`이 보내는 순간 `useRef`로 잠그고(`<form action={action} onSubmit={lock}>`, 잠겨 있으면 submit 기본 동작을 막아 React가 액션을 부르지 않음) 실패했을 때만 풉니다. 같은 화면에 머무는 작품 이미지 추가는 성공해도 풉니다. 삭제 확인 버튼(`ConfirmDeleteButton`)도 같은 방식입니다. 단위 테스트(더블 클릭)와 어드민 E2E(신 만들기를 더블 클릭해도 Server Action 요청 1번)가 지킵니다.
- 저장 액션의 오류 상태와 마무리는 공통 도우미를 씁니다. `formError`(폼 전체), `fieldError`(한 칸), `fieldErrorsState`(여러 칸, 고칠 칸 수 요약), `duplicateKeyError`(주소 이름·id 중복과 고치는 방법), `finishAdminAction`(캐시 갱신과 목록 이동, `shared/lib/index.server`). 폼 쪽은 `fieldProps`(칸마다 `name`·`defaultValue`·오류를 만들어 줌, 오류가 나도 입력값 유지)와 `shared/ui/admin`의 `FieldGroup`(체크박스·라디오 묶음의 `fieldset`·`legend`)을 함께 씁니다.
- 저장하면 `updateTag`로 캐시를 갱신합니다. 미리 그린 공개 페이지는 저장 뒤 첫 요청에 이전 내용을 보여 주고, 곧바로 새 내용으로 다시 그립니다.
- 작품 이미지 추가·삭제는 `changeWorkImages`(`entities/work`)가 저장 직전에 캐시를 거치지 않고 다시 읽은 목록에 적용합니다. 화면이 읽어 둔 목록으로 통째로 덮어쓰면 그사이 다른 관리자의 추가·삭제가 사라지기 때문입니다(1.15.4). 읽기와 쓰기 사이의 짧은 틈은 남아 있고, 그것까지 막으려면 DB 함수(마이그레이션)가 필요합니다.
- 로그인하지 않고 어드민 주소로 오면, 로그인한 뒤 그 화면으로 돌아갑니다. 돌아갈 주소는 `/admin` 아래 경로만 받습니다.
- 계열은 만들고 고치고 지울 수 있습니다. 신이 속한 계열은 지울 수 없습니다.
- 다른 데이터가 가리키는 항목은 지우지 않습니다. 자료나 작품이 연결된 신, 계열의 대표 자료로 쓰는 자료가 그렇습니다.
- 목록 표의 '고치기' 칸은 `shared/ui/admin`의 `EditLinkCell`을 씁니다. 링크 이름에 대상 이름을 넣어 줄마다 구별합니다.
- 어드민 디자인(1.7.0)은 De Gaspé Beaubien Museum 사이트의 구성을 참고합니다. 밝은 회색 종이(#ededed)·먹색 글자(#1d1d1d)·바탕 세리프 큰 제목·알약 버튼·가운데 자간 넓은 메뉴·먹색 바닥글입니다. 컴포넌트는 Radix Themes 그대로이고, 색·모양은 `shared/ui/admin/admin-theme.css`에서 Radix 변수(`--accent-*`, `--gray-11·12`, `--focus-8`)와 클래스(`.rt-Button` 등)를 덮어써 맞춥니다. 머리글·바닥글은 `widgets/admin-shell`, 제목은 `PageHeader`(`hero`는 대시보드).
- 명도 대비: 1.7.0 어드민 개편은 사용자 지시로 레퍼런스 색을 그대로 쓰고 글자 대비(4.5:1)를 따지지 않습니다. 그래서 어드민 화면 E2E(`e2e/admin.spec.ts`, `e2e/offline.spec.ts`의 어드민 부분)만 axe `color-contrast`를 끕니다. 공개 사이트는 그대로 4.5:1을 지킵니다. 키보드·`:focus-visible`·레이블·역할과 이름 같은 다른 접근성 규칙은 모두 검사합니다.

## 데이터: Supabase

각 엔티티의 `api/table.ts`는 `createRepository`(`shared/api`)로 저장소를 만듭니다. `SUPABASE_URL`과 `SUPABASE_SECRET_KEY`가 있으면 Supabase 테이블을, 없으면 메모리 목업 테이블을 씁니다. 목업은 서버를 다시 시작하면 시드로 돌아갑니다.

| 항목           | 내용                                                                                                                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 스키마         | `supabase/migrations/`. `pantheons`, `figures`, `exhibits`, `works`. 계열의 대표 자료는 지연 외래 키입니다.                                                                                                    |
| RLS            | 누구나 읽기(작품은 공개 상태만). 쓰기 정책이 없으므로 공개 키로는 쓸 수 없습니다. 서버는 secret key로 쓰고, 그 전에 앱의 어드민 세션을 확인합니다.                                                             |
| Storage        | 공개 버킷 `images`. 업로드는 sharp로 긴 변 1600px JPEG로 줄여 `exhibits/`, `works/`에 올립니다. 4MB까지 받습니다(Vercel 함수 본문 한도 4.5MB). 자료를 지우거나 이미지를 바꾸면 이전 파일도 지웁니다.           |
| 시드           | `pnpm db:seed:generate`가 목업 데이터로 `supabase/seed.sql`을 만들고, `supabase db push --remote --include-seed`로 넣습니다. 시드 이미지는 앱의 `/images/exhibits/`에 있습니다.                                |
| 일시 정지 방지 | 무료 프로젝트는 7일 동안 요청이 없으면 멈춥니다. Vercel Cron(`vercel.json`, v1.8.10 이전·Vercel로 되돌릴 때)이 매일 `/api/keep-alive`를 부릅니다. Cloudflare 데모 배포는 Supabase를 쓰지 않아 크론이 없습니다. |

### 이미지 변환

`next/image`의 너비는 `imageSizes` 32·64·256·384, `deviceSizes` 640·750·828·1080·1200·1600만 씁니다(`next.config.ts`). 원본이 긴 변 1600px 이하라 1920·2048·3840은 만들지 않고(큰 화면도 원본과 같은 1600을 받음), 쓰지 않는 48·96·128을 뺐습니다. 1600px 이하에서 고르는 너비는 기본값과 같아 어떤 화면도 이전보다 큰 그림을 받지 않습니다. 너비 종류가 적을수록 Vercel이 변환하는 횟수(무료 플랜 한도)와 목록 화면 HTML의 `srcset`이 줄어듭니다. 변환한 그림은 31일 동안 캐시하므로(`minimumCacheTTL`), 같은 파일 이름으로 그림만 바꾸면 최대 31일 동안 이전 그림이 보입니다. 시드 그림을 바꿀 때는 파일 이름도 바꿉니다.

### DB 타입

`pnpm db:types`가 로컬 DB 스키마로 `src/shared/api/database.types.ts`를 만듭니다. 각 엔티티의 `api/table.ts`는 이 타입으로 행↔모델 변환(`toRow`, `fromRow`)을 검사하므로, 컬럼 이름이 틀리거나 필수 컬럼을 빠뜨리면 타입 검사에서 걸립니다. 마이그레이션을 바꾸면 `pnpm db:types`를 다시 실행합니다.

타입으로는 값까지 확인할 수 없습니다(DB의 `text`는 그냥 `string`, `jsonb`는 아무 JSON). 그래서 `fromRow`는 정해진 값(분류·갈래·대륙·매체·상태)과 jsonb(그림, 계보)를 zod로 실제 검사합니다(`shared/api/row-schemas.server.ts`의 `enumOf`·`archiveImageSchema`, 계보는 `genealogyNodesSchema`). 맞지 않는 행은 저장소(`repository.server.ts`의 `readRow`)가 그 행만 건너뛰고 `[data] … 모양이 맞지 않는 행을 건너뜁니다` 기록을 남깁니다. 시드가 이 규칙을 통과하는지는 `scripts/data-integrity.test.ts`가 봅니다.

### 로컬과 운영 분리

| 환경                | 데이터베이스                            | 설정 파일                                          |
| ------------------- | --------------------------------------- | -------------------------------------------------- |
| 로컬 개발·로컬 빌드 | 로컬 Supabase (`pnpm db:start`, Docker) | `.env.local` (로컬 주소와 로컬 기본 키)            |
| 공개 데모 (Workers) | 없음(메모리 목업, 시드)                 | 비밀 값을 넣지 않음                                |
| 운영 서버 모드      | Supabase 프로젝트 `ark`                 | 호스팅의 환경 변수(Vercel로 되돌릴 때)             |
| 운영 마이그레이션   | Supabase 프로젝트 `ark`                 | `.env.prod-secrets` (Next.js가 자동으로 읽지 않음) |

로컬에서 저장하거나 업로드해도 운영 데이터는 바뀌지 않습니다. 운영 비밀 값은 Next.js가 읽지 않는 `.env.prod-secrets`에만 두고, `pnpm db:push`만 이 파일을 읽습니다. 두 파일 모두 커밋하지 않습니다.

마이그레이션은 `supabase migration new <이름>`으로 만들고, 로컬은 `supabase migration up`(또는 `pnpm db:reset`), 운영은 main에 합치면 배포 워크플로가 적용합니다(아래 "운영 배포"). 급할 때만 `pnpm db:push`로 직접 적용합니다.

### Supabase에 닿지 않을 때

Supabase 클라이언트는 요청마다 5초 시간 제한을 둡니다(`shared/api/supabase.server.ts`). 저장소의 읽기(`list`, `find`)가 네트워크 오류·시간 초과·오류 응답으로 실패하면 같은 테이블의 메모리 목업(시드)으로 대신 돌려주고 그 테이블을 "대체 중"으로 표시합니다(`shared/api/data-source.server.ts`). 대신한 결과는 몇 분만 캐시해(`cacheLife("minutes")`, 평소는 `"hours"`) 다시 연결되면 곧 실제 데이터로 돌아갑니다. 다음에 읽기가 성공하면 표시를 지웁니다. 공개 사이트(`_app/layouts/DataFallbackNotice`)와 어드민(`AdminPanelLayout`)은 대체 중이면 "오프라인 데이터로 표시 중" 안내를 `role="status"`로 보여 줍니다. 공개 사이트의 안내는 데이터를 직접 읽지 않고 그 서버에서 앞서 읽기가 실패했는지만 봅니다. 레이아웃이 데이터를 기다리면 저장 뒤 공개 화면을 다시 그릴 때 정적 생성이 깨지기 때문입니다(`usePathname` 오류). 쓰기는 대신하지 않고 그대로 실패합니다(목업에 쓰면 운영 데이터와 어긋나므로). 시드 그림은 앱의 `/images/exhibits/`에 있어 대체 중에도 그림이 보입니다. 어드민에서 올린 그림(Storage)은 대체 중에는 받지 못하므로, 모든 그림을 그리는 `SafeImage`(`shared/ui/safe-image`)가 깨진 그림 대신 저장소 안의 흐린 자리 표시(`public/images/placeholder.svg`)를 같은 크기로 보여 줍니다(대체 텍스트는 그대로, `data-image-fallback` 표시). 새 그림 자리는 `next/image` 대신 `SafeImage`를 씁니다.

단위 테스트(`vitest.config.mts`)와 E2E 서버(`playwright.config.ts`)는 Supabase 환경 변수를 빈 값으로 덮어써 목업을 씁니다. README 스크린샷(`pnpm screenshots`)만 로컬 Supabase를 씁니다.

## 환경 변수

| 이름                          | 필요한 곳 | 내용                                                                                         |
| ----------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`                | 서버 모드 | Supabase 주소. 없으면 메모리 목업으로 동작합니다.                                            |
| `SUPABASE_SECRET_KEY`         | 서버 모드 | 서버 전용 키(RLS를 거치지 않음). 브라우저로 보내지 않습니다.                                 |
| `ADMIN_PASSWORD`              | 저장할 때 | 관리자 비밀번호. 없으면 데모 로그인만 됩니다.                                                |
| `ADMIN_SESSION_SECRET`        | 운영      | 세션 서명 키. 운영 환경에서 비밀번호만 있고 이 값이 없으면 로그인을 막습니다. 개발은 기본값. |
| `CRON_SECRET`                 | 선택      | 있으면 `/api/keep-alive`가 `Authorization: Bearer <값>`인 요청만 받습니다.                   |
| `NEXT_PUBLIC_FEATURE_ARCHIVE` | 선택      | 아래 기능 플래그                                                                             |
| `NEXT_PUBLIC_SENTRY_DSN`      | 선택      | 브라우저·서버 오류 수집을 켭니다(빌드 때 들어감). 아래 "모니터링"                            |
| `SENTRY_DSN`                  | 선택      | 서버 오류만 다른 Sentry 프로젝트로 보낼 때(`.env.example`에는 없음)                          |

`ADMIN_SESSION_SECRET`과 `ADMIN_PASSWORD`가 모두 없고 개발·테스트 환경이 아니면(공개 데모) 공개된 데모 전용 키로 demo 세션만 인정합니다(`shared/auth/session.ts`).

## 오류 화면과 보안 헤더

| 파일                                                         | 감싸는 범위                                                          |
| ------------------------------------------------------------ | -------------------------------------------------------------------- |
| `src/app/(site)/error.tsx`                                   | 공개 사이트. "다시 시도"(`retry`)와 처음 화면 링크                   |
| `src/app/admin/error.tsx`, `src/app/admin/(panel)/error.tsx` | 어드민 로그인과 관리 화면 (Radix Themes)                             |
| `src/app/global-error.tsx`                                   | 루트 레이아웃까지 실패했을 때. 전역 스타일 없이 인라인 스타일로 그림 |

오류 내용은 화면에 보이지 않고, 서버 기록과 맞춰 볼 수 있는 식별자(`error.digest`)만 보입니다. 공개 데이터는 캐시되어 있어 데이터베이스가 잠시 멈춰도 공개 화면은 대부분 그대로 나옵니다.

`next.config.ts`의 `headers()`로 모든 응답에 CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`를 붙입니다. CSP는 nonce를 쓰면 모든 페이지를 요청마다 그려야 하므로 nonce 없는 방식을 쓰고, Next.js의 인라인 스크립트 때문에 `'unsafe-inline'`을 허용합니다. 외부 스크립트, 다른 사이트의 프레임 삽입, 다른 주소로의 폼 전송은 막습니다. E2E가 헤더와 CSP 위반(콘솔)을 검사합니다.

`/storybook/` 아래만 미리보기 iframe을 위해 `X-Frame-Options: SAMEORIGIN`과 `frame-ancestors 'self'`를 쓰고, Storybook UI의 내장 글꼴을 위해 `font-src`에 `data:`를 더합니다.

## Storybook 배포

`pnpm build`는 Storybook을 먼저 `public/storybook`에 빌드한 뒤 앱을 빌드합니다. 그래서 디자인 시스템이 앱과 같은 주소의 `/storybook`에 함께 배포되고, 공개 사이트 바닥글의 **디자인 시스템(Storybook)** 링크로 들어갑니다.

- 정적 파일이라 폴더 주소로는 열리지 않아 `/storybook`을 `/storybook/index.html`로 보냅니다(`next.config.ts`의 `redirects`). Cloudflare 정적 자산은 `index.html` 주소를 폴더 주소(`/storybook/`)로 되돌려 열어 줍니다. Storybook의 보안 헤더는 `public/_headers`에 있습니다.
- 이때 `pnpm build-storybook`(앱 빌드가 먼저 부르는 스크립트)으로 빌드할 때는 `public` 폴더를 복사하지 않습니다. 같은 주소에서 열리므로 스토리의 `/images`는 앱의 파일을 그대로 씁니다(결과물 약 50MB → 20MB).
- 개발 서버(`pnpm dev`)에는 빌드 결과물이 없어 바닥글 링크가 Storybook 개발 서버(`http://localhost:6006`)로 갑니다.
- Paseo처럼 프로젝트 아이콘을 자동으로 찾는 도구는 `src/`를 보지 않고 `public/`을 하위 폴더까지 뒤지므로, `public/` 바로 아래에 아이콘이 없으면 `public/storybook/favicon.svg`(Storybook 로고)를 고를 수 있습니다(예전에는 이름순으로 앞선 `public/brand/logo.png` 덕분에 피했지만, 1.2.0에서 로고를 인라인 SVG로 바꾸며 그 파일을 지웠음). 그래서 `public/` 바로 아래에 사이트 아이콘과 같은 `favicon.png`를 둡니다(사이트는 쓰지 않음). 사이트 아이콘은 `src/app`의 `icon.svg`·`favicon.ico`·`apple-icon.png`이고, 그 가운데 PNG이면서 밝은·어두운 바탕 모두에서 보이는 `apple-icon.png`(종이색 바탕의 A)를 복사합니다. 아이콘을 바꾸면 함께 복사하고, `src/app/public-favicon.test.ts`가 두 파일이 같은지 확인합니다.

## SEO

`src/_app/seo/`의 `sitemap`(계열·신 주소), `robots`(어드민·API 제외)를 `src/app/sitemap.ts`, `robots.ts`가 내보냅니다. 기본 공유 이미지는 `src/app/opengraph-image.jpg`이고, 계열·신 화면은 대표 자료 이미지를 공유 이미지로 씁니다. 운영 주소는 `shared/config/site.ts`의 `SITE.url`입니다.

신 상세 화면은 구조화 데이터(JSON-LD)를 `<script type="application/ld+json">`로 냅니다(`_pages/figure/model/structured-data.ts`, 이동 경로 `BreadcrumbList`와 소개 `Article`). 글 속의 `<`는 `jsonLdText`가 이스케이프합니다. 웹 앱 매니페스트는 `src/_app/seo/manifest.ts`를 `src/app/manifest.ts`가 내보내며(`/manifest.webmanifest`), 아이콘은 `src/app`의 기존 파일을 가리킵니다(테스트가 파일이 있는지 확인).

### 소식 피드(`/feed.xml`)

- `src/_app/seo/feed.ts`가 `CHANGELOG.md`(`## x.y.z - YYYY-MM-DD` 절)를 위에서부터 읽어 최근 30개 릴리스를 RSS 2.0으로 만들고, `src/app/feed.xml/route.ts`가 내보냅니다. 유물·인물 항목에는 추가 시점이 없어서 날짜가 있는 변경 기록을 소식으로 씁니다. 항목의 링크는 GitHub 릴리스(`SITE.repo`)입니다.
- 글 만들기는 제너레이터로 나눕니다. `shared/feed/changelog.ts`의 `changelogEntries`(async generator)가 절을 하나씩 돌려주고 필요한 만큼만 읽으며, `shared/feed/rss.ts`의 `rssChunks`(async generator)가 문서를 머리 → 항목 → 꼬리 조각으로 냅니다. 날짜는 지금 시각이 아니라 변경 기록의 날짜(UTC 자정)를 써서 빌드마다 결과가 같습니다.
- 응답은 `"use cache"`와 `cacheLife("max")`로 빌드할 때 정적으로 만들어지며(빌드 결과 `○ /feed.xml`), `next.config.ts`의 `outputFileTracingIncludes`가 `CHANGELOG.md`를 이 경로의 배포 함수에 함께 넣습니다. 새 버전을 올리면 CHANGELOG에 절을 더하는 것만으로 피드에 반영됩니다(별도 갱신 명령 없음).
- 모든 화면 `<head>`의 `<link rel="alternate" type="application/rss+xml">`은 `RootLayout`이 직접 넣습니다. 화면마다 `metadata.alternates`(canonical)를 따로 두면 레이아웃의 `alternates`를 덮어쓰기 때문에 metadata로는 넣지 않습니다.
- 공유 이미지 주소는 `/opengraph-image.jpg?<해시>`입니다(`.png` 주소는 없음). `e2e/feed-og.spec.ts`가 홈·신 상세·`/vault`의 `og:image`가 실제 이미지로 응답하는지, 피드가 RSS로 응답하는지 봅니다.

## CI와 의존성

검사 목록은 `scripts/check.mjs` 한 곳에 있습니다. 로컬에서 `pnpm check`를 돌리면 CI와 같은 검사를 차례로 돌리고(단계별 시간 표 포함), `pnpm check static build`처럼 묶음을 골라 돌릴 수 있습니다. CI(`.github/workflows/ci.yml`)는 작업마다 묶음 하나를 부릅니다.

| 묶음         | 단계                                                                     | CI 작업                                   |
| ------------ | ------------------------------------------------------------------------ | ----------------------------------------- |
| `static`     | lint → lint:fsd → format:check → typecheck → test:coverage → 커버리지 표 | `Lint · Format · Typecheck · Test`(필수)  |
| `build`      | test:storybook → build → size                                            | `Storybook test · Build · Size`           |
| `e2e`        | test:e2e(CI는 Playwright 인수로 세 조각)                                 | `E2E (공개 1/2·공개 2/2·어드민·오프라인)` |
| `visual`     | test:visual                                                              | `Visual · Web Vitals`(Playwright Docker)  |
| `vitals`     | test:vitals                                                              | `Visual · Web Vitals`                     |
| `lighthouse` | lhci(로컬은 `--upload.target=filesystem`)                                | `Lighthouse`                              |

- **빌드 한 번:** `build` 작업이 `.next`(캐시 폴더 제외)와 `public/storybook`을 `build.tgz` 결과물(보관 1일)로 넘기고, E2E·시각 회귀·Lighthouse는 다시 빌드하지 않고 받아 씁니다. `upload` 작업만 로컬 Supabase 주소로 따로 빌드합니다.
- **캐시:** pnpm 저장소(`setup-node`의 `cache: pnpm`), `.next/cache`(`actions/cache`, 의존성·소스 해시), Playwright 브라우저(`~/.cache/ms-playwright`, Playwright 버전별, 맞으면 시스템 의존성만 설치). 토큰이 필요한 원격 캐시는 쓰지 않습니다.
- **실행 정리:** 같은 브랜치에 새 커밋이 오면 이전 실행을 취소합니다(`concurrency`). 바뀐 파일이 Markdown뿐이면 E2E·시각 회귀·Lighthouse·업로드를 건너뜁니다(`changes` 작업).
- **E2E 조각:** 공개 화면 검사(`chromium`)를 `--shard`로 둘로 나누고, 어드민·오프라인은 따로 돕니다(`--no-deps`). 조각마다 자기 서버를 띄우므로 어드민이 바꾼 메모리 데이터가 공개 화면 검사에 섞이지 않습니다.
- **리포트:** 커버리지 표와 검사 단계별 시간은 작업 요약(`$GITHUB_STEP_SUMMARY`)에 적습니다. Playwright 리포트·차이 이미지·Lighthouse 결과는 실패할 때만 올리고 7일 보관합니다.
- **필수 검사:** main 보호 규칙은 `Lint · Format · Typecheck · Test`와 `Build · E2E`(`result` 작업)를 요구합니다. `result`는 `changes`·`build`·`e2e`·`upload` 가운데 실패·취소가 있으면 실패하고 건너뜀은 통과로 봅니다. 시각 회귀·Lighthouse는 필수가 아닙니다.
- Release 워크플로(Migrate · Sync content · Deploy)의 순서와 조건은 그대로입니다(main의 CI가 성공하면 돎).

Dependabot(`.github/dependabot.yml`)이 같은 메이저 안의 패치·마이너 업데이트를 주 1회(npm), 월 1회(Actions) PR로 올립니다. 출시 후 14일이 지난 버전만 제안합니다.

메이저 업데이트는 직접 합니다. 2026-11-08 기준으로 다음은 올리지 않았습니다.

- **TypeScript 7:** typescript-eslint가 TypeScript 6.1 미만만 지원합니다. 지원하는 6.0까지 올렸습니다. (Next.js 빌드는 7을 지원)
- **ESLint 10:** `eslint-config-next`가 쓰는 import·jsx-a11y·react 플러그인이 ESLint 9까지만 지원합니다.
- **`@types/node` 26:** 실행 환경이 Node.js 22(`.nvmrc`)라 타입도 22에 맞춥니다.

## 하지 않기로 한 것

- **시드 이미지를 Storage로 옮기기:** 저장소의 `public/images/exhibits/`(580점. 긴 변 1600px 이하 JPEG라 다시 압축해도 줄지 않음)에 둡니다. 옮기면 CI와 E2E가 운영 Storage에 네트워크로 의존하게 됩니다.
- **Storybook을 다른 곳에 배포하기:** 운영 배포본에 `public/storybook`(약 15MB)이 들어가지만 정적 파일이라 사이트 속도와는 관계없고, 빌드도 몇 초면 끝납니다. 옮기면 스토리가 쓰는 앱의 `/images`를 따로 올리거나 주소를 바꿔야 해서 그대로 둡니다(0.28.0 점검).
- **홈 콜라주에 `fetchpriority="high"`:** Lighthouse의 'LCP 요청 발견' 항목은 홈의 LCP 그림(첫 계열 콜라주)에 이 속성이 없다고 0점을 줍니다. 그러나 콜라주 5장에 붙이면 CSS·글꼴(바탕 210KB)과 대역폭을 다퉈 모바일 LCP가 1.9초 → 3.0초로 늦어져(로컬 프로덕션 빌드, 실제 스로틀링 3회 중앙값, 1.0.0) 붙이지 않습니다. 운영에서 이미지 CDN 캐시가 데워진 뒤 재면 Lighthouse의 추정 LCP가 4초대로 크게 나올 수 있는데, 실제 측정값(observed)은 1초 안팎입니다.
- **저장 직후 첫 요청의 이전 페이지:** 공개 페이지는 미리 그린 페이지라, 저장 뒤 첫 요청은 이전 내용이고 다음 요청부터 새 내용입니다. 없애려면 요청마다 그려야 해 정적 페이지의 속도 이점을 잃습니다.

## 기능 플래그

| 환경 변수                     | 기본값 | 내용                                                                                                                    |
| ----------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_FEATURE_ARCHIVE` | 꺼짐   | `true`이면 영향 아카이브(`/archive`), 메뉴 항목, 신 상세의 관련 작품을 보여 줍니다. 꺼져 있으면 `/archive`는 404입니다. |

영향 아카이브의 작품 이미지는 저작권자가 있으므로 저장소에 넣지 않습니다. 확인하지 못한 작품 정보는 `status: "draft"`로 두어 공개 화면에 내보내지 않습니다.

## 접근성 (KWCAG 2.2)

- 본문 바로가기, `lang="ko"`, 원제의 `lang` 지정, 제목 구조, 브레드크럼(`aria-current`)
- 작은 화면 메뉴는 네이티브 `<dialog>`(`showModal`)로 초점 가두기와 Esc 닫기를 처리합니다.
- 스와이프 갤러리는 터치 밀기 외에 이전·다음 버튼과 쪽 번호(`aria-live`)를 둡니다.
- 터치 대상은 44px 이상, 키보드 초점은 항상 보입니다.
- 장식 이미지(첫 화면, 미리보기)는 대체 텍스트를 비우고, 자료 이미지는 내용을 설명합니다.

KWCAG 2.2 33개 항목은 직접 점검했습니다(0.5.0). 이미지 위의 큰 글자 대비, 영문 이름의 `lang`, 어드민 화면별 제목, 세션 24시간, 링크 밑줄, 랜드마크 이름을 이때 고쳤습니다. HTML 검사(html-validate)에서 남는 항목은 프레임워크·라이브러리 출력이라 그대로 둡니다. React Server Action 폼의 `action=""`, 이미지 미리 불러오기 `<link>`(표준상 `imagesrcset`이 있으면 `href`를 생략할 수 있음), Radix 체크박스 그룹의 숨은 input이 여기에 해당합니다.

axe 검사는 스토리 테스트와 E2E에서 실행합니다. 스토리 테스트의 Storybook 설정은 `@storybook/addon-vitest`가 자동으로 적용합니다(별도 setup 파일 없음). axe를 통과해도 KWCAG 준수는 아니므로, 새 화면은 검사 항목을 직접 점검합니다.

## 테스트

| 종류            | 위치                        | 명령                                  |
| --------------- | --------------------------- | ------------------------------------- |
| 단위            | `src/**/*.test.ts(x)`       | `pnpm test`                           |
| 스토리          | `src/**/*.stories.tsx`      | `pnpm test:storybook`                 |
| E2E             | `e2e/site.spec.ts`          | `pnpm build && pnpm test:e2e`         |
| 오프라인 E2E    | `e2e/offline.spec.ts`       | `pnpm build && pnpm test:e2e:offline` |
| 상태별 접근성   | `e2e/a11y-states.spec.ts`   | `pnpm build && pnpm test:e2e`         |
| 시각 회귀       | `e2e/visual.spec.ts`        | `pnpm build && pnpm test:visual`      |
| Web Vitals      | `e2e/vitals.spec.ts`        | `pnpm build && pnpm test:vitals`      |
| 커버리지        | 단위 테스트                 | `pnpm test:coverage`                  |
| README 스크린샷 | `e2e/readme.screenshots.ts` | `pnpm build && pnpm screenshots`      |

E2E는 프로덕션 빌드에서 375·768·1440px의 가로 넘침, axe(WCAG 2.2 AA), 본문 바로가기, 메뉴 키보드 동작, 아카이브 플래그를 검사합니다. 어드민 E2E는 로그인, 데모 저장 차단, 만들기→공개 화면 반영→삭제 흐름을 검사합니다. 메모리 저장소를 바꾸므로 공개 사이트 검사가 끝난 뒤 순서대로 실행합니다(`admin` 프로젝트). 테스트용 비밀번호는 `playwright.config.ts`의 `webServer.env`에 있습니다. 서버는 4100 포트에서 띄우고, 다른 작업이 그 포트를 쓰고 있으면 `E2E_PORT=4123 pnpm test:e2e`처럼 바꿉니다.

로컬에서 E2E용 빌드는 `pnpm check build`로 만듭니다. 이 Mac의 `.env.local`은 로컬 Supabase를 가리키는데, 그것이 꺼진 채 `pnpm build`를 하면 "오프라인 데이터로 표시 중" 안내가 붙은 화면이 미리 만들어지고, Supabase 없이 뜨는 E2E 서버가 화면을 다시 만드는 순간 안내가 사라져 화면 높이가 달라집니다. 그래서 스크롤 위치를 견주는 테스트(새로고침·뒤로 가기 뒤 보던 자리)가 가끔 실패했습니다. `scripts/check.mjs`는 빌드 단계에 Supabase 값을 비워 넘기고(CI와 `E2E_USE_LOCAL_SUPABASE`는 제외), `e2e/global-setup.ts`는 빌드 결과물에 그 안내가 들어 있으면 테스트를 시작하지 않고 다시 빌드하라고 알려 줍니다.

오프라인 E2E(`offline` 프로젝트, `pnpm test:e2e`에 포함)는 브라우저에서 localhost 밖으로 나가는 요청을 모두 막고(`route.abort`), 비밀 값 없이 띄운 메모리 목업 서버와 `SUPABASE_URL`을 닿지 않는 주소(`https://supabase.invalid`)로 둔 두 번째 서버(포트 `E2E_PORT + 1`)에서 같은 검사를 돌립니다. 공개 화면 10곳(홈·신 찾기·필터 주소 공유·계열·계보·인물 상세 둘·비밀 전시실·유물 상세·404)과 작은 화면, 흐름 3개(대륙 필터 → 계열 → 계보 → 신 상세, 검색 → 주소 다시 열기 → 상세, 전시 목록 → 유물 상세), 어드민 데모 입장·대시보드·목록 7개·편집 7개·새 항목 2개, 피드·사이트맵·robots, Storybook에서 내용이 있는지, 오류 화면·끝나지 않는 로딩(`aria-busy`)·깨진 그림·화면 스크립트 오류·외부 요청이 없는지, axe 위반이 없는지 봅니다. 자료 그림 요청을 모두 막은 상태에서는 그림이 자리 표시로 바뀌는지도 봅니다. 두 번째 서버는 빌드 때 만든 캐시를 쓰므로 공개 화면에서는 Supabase를 부르지 않을 수 있어, "오프라인 데이터로 표시 중" 안내는 단위 테스트(`DataFallbackNotice.test.tsx`, `repository.fallback.server.test.ts`)가 확인합니다.

### 커버리지

`pnpm test:coverage`는 단위 테스트를 `@vitest/coverage-v8`로 재고(`coverage/`, HTML 포함), `pnpm coverage:summary`가 전체와 로직 계층의 표를 냅니다. 로직 계층(`shared/lib`, 슬라이스의 `model`·`api`)은 줄·문·함수·분기 모두 80%를 넘어야 하고, 전체는 기준선(`vitest.config.mts`의 `thresholds`, 1.8.5에서 잰 값) 아래로 내려가면 실패합니다. 값이 오르면 기준선을 올리고 내리지 않습니다. 시드 데이터·생성한 DB 타입·층과 슬라이스의 공개 API(다시 내보내기만 하는 `index`)는 재지 않습니다.

서버 코드 테스트는 `// @vitest-environment node`와 `vi.mock("server-only")`를 씁니다. 가짜 Supabase(`shared/api/index.test-utils.ts`)는 메모리 행으로 select·insert·update·delete를 흉내 내 엔티티 저장소의 행 ↔ 모델 변환까지 지나가게 하고, 어드민 액션 테스트는 `shared/auth/index.test-utils.ts`의 가짜 쿠키·실제 서명 세션으로 권한 흐름을 검사합니다. 도우미 파일은 `index.`로 시작해 Steiger가 공개 API로 봅니다.

### 시각 회귀

`pnpm test:visual`은 주요 화면 9곳(홈, 신 찾기, 신 상세, 계열, 비밀 전시실, 유물 상세, 404, 어드민 로그인, 어드민 대시보드)을 데스크톱(1280×800)·모바일(375×800)로, Storybook의 모든 스토리를 800×600으로 찍어 `e2e/__screenshots__/`의 기준 이미지와 비교합니다(`toHaveScreenshot`, 차이 0.2%까지 허용). 움직임은 `prefers-reduced-motion`(SSGOI 화면 전환·Lenis·드러남 효과가 꺼짐)과 애니메이션·전환 끄기로 멈추고, 글꼴(`document.fonts.ready`)과 그림을 다 받을 때까지 기다리며, 시계(`time`)는 가립니다.

기준 이미지는 Linux CI와 같은 Playwright 공식 Docker 이미지(`mcr.microsoft.com/playwright:v1.65.2-noble`, `Visual · Web Vitals` 작업)에서 만든 것이라, macOS에서는 테스트가 스스로 건너뜁니다. 화면을 일부러 바꿨으면 CI가 실패하며 올린 결과물(`playwright-report-visual`)의 `…-actual.png`를 기준 이미지 자리에 넣어 커밋합니다. 로컬에서 Linux 브라우저로 돌리려면 Docker(예: colima)에서 Playwright 서버를 띄우고 연결합니다(Apple Silicon은 CPU 구조가 달라 아주 작은 차이가 날 수 있으니 CI를 기준으로 봅니다).

```sh
docker run --rm -d -p 3333:3333 --init mcr.microsoft.com/playwright:v1.65.2-noble \
  npx -y playwright@1.65.2 run-server --port 3333 --host 0.0.0.0
PW_TEST_CONNECT_WS_ENDPOINT=ws://127.0.0.1:3333/ PW_TEST_CONNECT_EXPOSE_NETWORK='<loopback>' pnpm test:visual
```

### Web Vitals와 백엔드 부하

`pnpm test:vitals`는 무거운 화면 4곳(홈 악보 무대, 신 찾기, 비밀 전시실, 인물 상세)을 열고 한 번 조작한 뒤(대륙 필터, 검색 입력, 전시 목록 열기, 화면 설정) 앱이 쓰는 `web-vitals`로 LCP·CLS·INP를 재서 좋음 기준(LCP 2.5초, CLS 0.1, INP 0.2초)을 넘지 않는지 봅니다. 잰 값은 테스트 주석(`web-vitals`)으로 리포트에 남습니다. 한글은 Playwright가 키 이벤트 없이 글자만 넣어 "사용자 입력 직후" 예외가 적용되지 않으므로 검색은 영문 이름으로 입력합니다.

`pnpm load:local-db`는 로컬 Supabase(`SUPABASE_URL`이 127.0.0.1·localhost일 때만, 아니면 바로 멈춤)의 공개 화면 테이블 6개를 동시 20개 × 5번 읽어 p50·p95·최대 응답 시간을 냅니다. CI는 `upload` 작업의 러너 안 로컬 Supabase에서 돌려 작업 요약에 적습니다. 운영 DB에는 부하를 주지 않습니다.

### 상태별 접근성

`e2e/a11y-states.spec.ts`는 처음 연 화면이 아니라 조작한 뒤의 상태(대륙 필터, 작은 화면 메뉴 대화상자, 검색·분류 필터 결과, 결과 없음, 전시 목록 대화상자, 주석·움직임 끔, 어드민 로그인 오류, 데모 저장 차단 안내)에서 axe 위반이 없는지 봅니다. Storybook 스토리는 a11y 애드온이 위반을 오류로 처리해(`.storybook/preview.tsx`의 `a11y.test: "error"`) `pnpm test:storybook`이 실패합니다.

## 첫 화면 등장 효과 앞당기기

`RevealText`·`RevealImage`(떠오르는 글·그림)는 React가 화면을 넘겨받은 뒤(hydration) `useInView`로 시작해, 휴대폰에서 첫 문단이 1초 넘게 숨어 있었습니다(LCP 지연). `_app/layouts/EarlyReveal`의 인라인 스크립트가 본문 뒤에서 먼저 돌아, 화면에 들어온 `[data-reveal]` 요소에 `data-revealed`를 붙입니다(그림은 다 받은 뒤). CSS는 `.inView`·`.shown`과 같게 보여 주므로 효과는 그대로입니다. 본문은 스트리밍으로 스크립트보다 늦게 숨긴 영역에 도착했다가 제자리로 옮겨지므로, MutationObserver로 새로 들어오는 요소까지 관찰합니다. React가 넘겨받으면 `EarlyRevealHandoff`가 관찰을 끝내 메모리에 남기지 않습니다. 서버 HTML에 없는 속성이 붙으므로 두 컴포넌트는 `suppressHydrationWarning`을 씁니다. 자바스크립트 번들을 받지 못해도 글·그림이 드러납니다(E2E).

측정(로컬 프로덕션 빌드, Lighthouse 모바일·실제 스로틀링, 3회 중앙값, 0.28.0): 신 찾기 LCP 4.2초 → 1.8초(성능 70 → 84), 신 상세 4.9초 → 2.4초(81 → 97), 계열 3.9초 → 1.8초(85 → 98). 신 찾기는 첫 줄 카드 이미지를 지연 로딩하지 않는 것(`FigureGrid`의 `eagerCount`)도 함께 바꿨습니다. CI의 Lighthouse는 데스크톱만 재므로, 모바일은 이렇게 따로 잽니다.

## 품질 예산

- **번들 분석:** `pnpm analyze`가 어떤 모듈이 어느 경로의 번들에 실리는지 보여 주는 화면을 띄웁니다. Turbopack 빌드라 webpack용 `@next/bundle-analyzer`는 쓰지 않고 Next.js 내장 `next analyze`를 씁니다(결과만 저장하려면 `pnpm analyze --output`).
- **번들 크기:** `pnpm size`가 전체 JS 400 kB, CSS 145 kB(gzip)를 넘으면 실패합니다. 기준은 `.size-limit.json`에 있습니다. 브라우저에서 도는 코드가 엔티티의 `index.ts`에서 무엇이든 가져오면 그 파일이 내보내는 값이 모두 묶음에 들어올 수 있으므로, zod 입력 규칙(`model/schema.ts`)의 값은 `index.server.ts`에서만 내보내고 `index.ts`에서는 `export type`만 씁니다(`scripts/client-entry.test.ts`가 검사).
- **Lighthouse:** `pnpm lhci`가 첫 화면·인물 목록·인물 상세·신화권·비밀 전시실·유물 상세(`/vault`, `/vault/mjolnir`)가 데스크톱 기준 성능 90·접근성 100·권장 사항 95·SEO 90점, LCP 2.5초·TBT 200ms·CLS 0.1 이하인지 3번씩 재서 확인합니다. 기준은 `lighthouserc.json`에 있습니다.
- **접근성 린트:** `eslint-config-next`는 jsx-a11y 규칙을 몇 개만 켭니다. 플러그인은 이미 등록되어 있어 `eslint.config`에서 recommended 규칙만 더해 모두 켭니다.

두 검사 모두 프로덕션 빌드가 먼저 있어야 하며, CI는 빌드 뒤에 돌립니다.

## 모니터링

브라우저에서 화면을 그리기 전에 모니터링을 켜고, Sentry와 web-vitals는 나중에 따로 받습니다. Sentry는 페이지를 다 받은 뒤(load) 브라우저가 한가할 때 받고, load가 10초 안에 오지 않으면 그때 바로 받습니다.

| 환경 변수                | 내용                                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SENTRY_DSN` | 있으면 처리하지 못한 오류와 나쁜(poor) Web Vitals를 Sentry로 보냅니다. 없으면 Sentry를 번들에 넣지 않고, 개발 모드에서 Web Vitals를 콘솔에만 찍습니다 |
| `SENTRY_DSN`             | (선택) 서버 오류를 다른 Sentry 프로젝트로 보낼 때만 씁니다. 없으면 `NEXT_PUBLIC_SENTRY_DSN`으로 보냅니다                                              |

- Sentry에는 오류 내용만 보내고 사용자 정보·쿠키·헤더·쿼리 문자열, 방문 기록(세션), 이동·클릭 기록(브레드크럼), 콘솔 기록은 모으지 않습니다. 오류에 붙는 콜백 인수, Error가 아닌 일반 객체로 거부된 Promise의 필드 값(`extra.__serialized__`), 주소의 `#` 뒤도 보내기 전에 지웁니다. Sentry를 받기 전에 난 오류는 모아 두었다가 처리되지 않은 오류로 보냅니다.
- 쓰는 함수만 `sentry.ts`에서 다시 내보내 약 31 kB(gzip)로 받습니다. 오류 화면(`_pages/error`, `_pages/admin-error`)에서 잡은 오류도 `reportError`로 보냅니다. 모듈 전체를 불러오면 리플레이·피드백까지 들어가 140 kB가 됩니다.
- 브라우저는 Sentry로 바로 보내지 않고 같은 출처의 터널 `/api/monitoring`으로 보냅니다(`tunnel`). 서버가 받아 Sentry로 넘기므로 CSP는 `connect-src 'self'` 그대로이고, 광고 차단기에도 덜 막힙니다. 터널은 우리 DSN으로 가는 envelope(200KB 이하)만 넘기고, 다른 DSN이면 400으로 거절해 아무 프로젝트로나 보내 주는 중계기가 되지 않습니다. DSN이 없으면 404입니다.
- 서버 오류(서버 컴포넌트, Route Handler, Server Action, proxy)는 `src/instrumentation.ts`의 `onRequestError`가 envelope을 직접 만들어 보냅니다(`@sentry/nextjs` 없이 fetch 한 번). 경로(쿼리 문자열 제외), 메서드, 라우트 파일, 오류 이름·메시지·스택, `digest`만 보내고 요청 헤더·쿠키는 보내지 않습니다.
- Sentry 무료(Developer) 플랜으로 충분합니다. 운영에서 켜려면 Sentry 프로젝트(플랫폼 Next.js)를 만들고 DSN을 운영 환경 변수(Cloudflare는 Deploy 워크플로의 `env`, Vercel은 프로젝트 환경 변수) `NEXT_PUBLIC_SENTRY_DSN`에 넣은 뒤 다시 배포합니다(`NEXT_PUBLIC_`은 빌드 때 들어감).

## 운영 배포

2026-12-06부터 화면은 Cloudflare Workers에 올립니다(`main` 병합 때 Deploy 워크플로가 `pnpm cf:deploy`)(`docs/DEPLOYMENT.md`). 아래 Release 워크플로의 Vercel 배포 훅(4단계)은 Vercel 팀 일시 중지로 `if: false`로 꺼 두었고, 마이그레이션·콘텐츠 반영만 돕니다. Vercel일 때는 main에 푸시해도 Vercel이 바로 배포하지 않았습니다(`vercel.json`의 `git.deploymentEnabled`에서 main도 끔). main의 CI가 통과하면 `.github/workflows/release.yml`이 다음 순서로 운영에 반영합니다. 새 테이블·새 데이터를 미리 그리는 빌드가 빈 DB를 읽어 실패하던 문제(`generateStaticParams`가 빈 목록)와, 합친 직후 손으로 시드를 넣어야 하던 일을 없앴습니다.

1. **오래된 실행 거르기:** 운영 DB의 반영 기록(`release_state`)이 이번 커밋의 조상이 아니면(CI가 늦게 끝난 오래된 커밋) 운영을 되돌리지 않도록 아무것도 하지 않습니다.
2. **마이그레이션:** `supabase db push --remote=<운영 DB 주소>`
3. **콘텐츠 반영:** `scripts/seed-sync.mts`가 반영 기록의 커밋과 이번 커밋의 목업 데이터를 비교해, 새로 생겼거나 값이 바뀐 행만 upsert하고 **같은 트랜잭션에서** 반영 기록을 이번 커밋으로 고칩니다. 반영과 기록이 함께 성공하거나 함께 실패하므로 둘이 어긋나지 않습니다. 바뀌지 않은 행은 건드리지 않아 어드민에서 고친 행은 남습니다. 단, 어드민에서 고친 행을 코드에서도 고치면 코드 값으로 바뀝니다. 코드에서 사라진 행은 지우지 않고 작업 요약에 적기만 합니다.
4. **배포:** Vercel 배포 훅을 부릅니다. 훅은 커밋이 아니라 main 브랜치에 묶여 있어 main의 최신 커밋을 배포하므로, main이 이미 다음 커밋으로 넘어갔으면 배포는 그 커밋의 실행에 맡깁니다(그 커밋은 아직 마이그레이션 전일 수 있음). 그 커밋의 CI가 실패하면 고친 커밋이 합쳐질 때 함께 배포됩니다. 훅은 배포를 접수만 하므로 빌드 결과는 Vercel에서 확인합니다.

배포가 실패했으면 Actions에서 Release를 손으로 다시 실행합니다(`workflow_dispatch`, main에서만). 그 커밋의 CI(main 푸시)가 통과했을 때만 진행하고, DB는 이미 반영되어 바뀌는 행이 없으므로 배포만 다시 합니다. 이전 커밋의 목업 파일이 있는데 읽지 못하면 실패로 끝내, 모든 행을 새 행으로 잘못 보고 덮어쓰지 않게 합니다.

반영 기록 표(`supabase/migrations/20261116120000_release_state.sql`)는 RLS만 켜고 정책을 두지 않아 공개 키로는 읽거나 쓸 수 없습니다. 첫 기준은 0.7.0(a9347f7)입니다. 0.8.0에서 고친 자료 4점의 저작자 표기가 운영 DB에 들어가지 않았던 것(시드가 이미 있는 행을 건너뜀)을 첫 반영에서 바로잡습니다. 나머지 행은 2026-11-16에 운영 DB와 코드를 읽기 전용으로 비교해 같음을 확인했습니다. 코드와 다르게 어드민에서 고친 행이나 손으로 넣은 값은 비교 대상이 아니므로, 다시 맞추고 싶으면 운영 DB를 읽기 전용으로 내려받아 비교합니다.

| GitHub 비밀 값           | 내용                                                                          |
| ------------------------ | ----------------------------------------------------------------------------- |
| `SUPABASE_DB_URL`        | 운영 DB 주소(세션 풀러, 비밀번호 포함). `.env.prod-secrets`의 비밀번호로 만듦 |
| `VERCEL_DEPLOY_HOOK_URL` | `vercel deploy-hooks create github-release --git-branch main`으로 만든 주소   |

CI의 `upload` 작업은 로컬 DB에 모든 행을 덮어쓰는 SQL(`seed-sync.mts --all --record`)을 두 번 넣어 반영 SQL과 기록이 실제로 도는지 확인합니다.

PR 미리보기 배포는 Vercel의 하루 배포 한도를 아끼려고 꺼 두었습니다. 미리보기가 꼭 필요하면 그 브랜치를 `deploymentEnabled`에 잠시 넣습니다.
