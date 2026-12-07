# API

별도 REST API 서버는 없습니다. Route Handler 3개와 어드민 Server Action이 전부입니다.

## Route Handler

| 경로              | 메서드 | 내용                                                                                                                                                                                                                                  |
| ----------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/feed.xml`       | GET    | `CHANGELOG.md`를 읽어 최근 30개 릴리스를 RSS 2.0으로 냅니다(`src/app/feed.xml/route.ts`).                                                                                                                                             |
| `/api/keep-alive` | GET    | Vercel Cron(매일)이 부릅니다. Cloudflare 데모 배포에는 크론을 걸지 않았습니다. `CRON_SECRET`이 있으면 `Authorization: Bearer <값>`을 확인하고(틀리면 401), DB에 닿는지 확인한 뒤 하루 지난 로그인 실패 기록을 지웁니다. 실패하면 500. |
| `/api/monitoring` | POST   | 브라우저 Sentry SDK의 터널입니다. 우리 DSN으로 가는 envelope(200KB 이하)만 Sentry로 넘기고 다른 DSN이면 400, DSN이 없으면 404입니다.                                                                                                  |

## Server Action

| 슬라이스                   | 액션                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `features/admin-auth`      | `loginAction`(비밀번호·데모), `logoutAction`                                        |
| `_pages/admin-pantheons`   | `savePantheonAction`, `deletePantheonAction`                                        |
| `_pages/admin-figures`     | `saveFigureAction`, `deleteFigureAction`                                            |
| `_pages/admin-genealogies` | `saveGenealogyAction`                                                               |
| `_pages/admin-exhibits`    | `saveExhibitAction`(이미지 업로드 포함), `deleteExhibitAction`                      |
| `_pages/admin-relics`      | `saveRelicAction`, `deleteRelicAction`                                              |
| `_pages/admin-motifs`      | `saveMotifAction`, `deleteMotifAction`                                              |
| `_pages/admin-works`       | `saveWorkAction`, `deleteWorkAction`, `addWorkImageAction`, `removeWorkImageAction` |

어드민의 저장·삭제·로그인 액션입니다. 각 슬라이스의 `api/`에 있고, 저장 액션은 `checkWritePermission()`으로 권한을 확인한 뒤 엔티티 zod 스키마(`model/schema.ts`)로 입력을 검사합니다. 오류는 `formError`·`fieldError`·`fieldErrorsState`·`duplicateKeyError` 도우미로 칸마다 돌려주고, 성공하면 `finishAdminAction`이 캐시(`updateTag`)를 갱신하고 목록으로 돌아갑니다(`?saved=`·`?deleted=`). 이미지가 있는 액션은 그림을 올린 뒤 DB 저장에 실패하면 올린 그림을 지웁니다(보상 삭제). 화면 밖에서 불러 쓰는 주소는 위 Route Handler뿐이고, Server Action은 화면의 폼만 부릅니다. 데모 로그인은 저장이 서버에서 막힙니다.
