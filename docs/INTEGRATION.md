# 외부 연동

| 대상                       | 쓰임                                                                                                                                          | 설정(이름만)                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Supabase(Postgres·Storage) | 계열·신·자료·유물·작품·계보·모티프 데이터와 업로드 이미지. 값이 없으면 메모리 목업                                                            | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`(서버 전용), 운영 DB 비밀번호는 `.env.prod-secrets`      |
| Cloudflare Workers         | 운영 호스팅(`main` 병합 때 Deploy 워크플로가 `pnpm cf:deploy`). 2026-12-06 Vercel 일시 중지로 이전                                            | GitHub 비밀 값 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`(Worker에는 비밀 값을 넣지 않음) |
| Vercel(일시 중지)          | 이전 운영 호스팅, Cron(`/api/keep-alive`), 배포 훅. 2027-01-05 이후 되돌릴 수 있음                                                            | GitHub 비밀 값 `VERCEL_DEPLOY_HOOK_URL`                                                       |
| Sentry(선택)               | 브라우저·서버 오류 수집                                                                                                                       | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_DSN`                                                        |
| ZERO(다른 저장소)          | ZERO의 `sync:ark`가 탈것·동반자 데이터 `src/entities/figure/model/bonds.ts`를 파일째 읽음. 모양을 바꾸면 ZERO에 알리고 동기화 워크플로를 돌림 | 없음                                                                                          |
| Wikimedia Commons          | 자료 이미지 원본과 저작자·라이선스(`scripts/commons-sources.json`, `pnpm images:resolve`)                                                     | 없음                                                                                          |

- 서버 코드는 `src/shared/api`(`supabase.server.ts`, `repository.server.ts`)에서만 Supabase를 부릅니다. 닿지 않으면 읽기를 시드로 대신하고 안내를 띄웁니다.
- 운영 DB 변경은 `supabase/migrations`의 마이그레이션과 `scripts/seed-sync.mts`로만 합니다(Release 워크플로, `SUPABASE_DB_URL`).
- 새 자료 이미지는 퍼블릭 도메인·CC0만 쓰고, 출처는 `docs/credits.md`에 모읍니다.
