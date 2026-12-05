# 외부 연동

| 대상                       | 쓰임                                                                                      | 설정(이름만)                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Supabase(Postgres·Storage) | 계열·신·자료·유물 데이터와 업로드 이미지. 값이 없으면 메모리 목업                         | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`(서버 전용), 운영 DB 비밀번호는 `.env.prod-secrets` |
| Vercel                     | 운영 호스팅, Cron(`/api/keep-alive`), 배포 훅                                             | GitHub 비밀 값 `VERCEL_DEPLOY_HOOK_URL`                                                  |
| Sentry(선택)               | 브라우저·서버 오류 수집                                                                   | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_DSN`                                                   |
| Wikimedia Commons          | 자료 이미지 원본과 저작자·라이선스(`scripts/commons-sources.json`, `pnpm images:resolve`) | 없음                                                                                     |

- 서버 코드는 `src/shared/api`(`supabase.server.ts`, `repository.server.ts`)에서만 Supabase를 부릅니다. 닿지 않으면 읽기를 시드로 대신하고 안내를 띄웁니다.
- 운영 DB 변경은 `supabase/migrations`의 마이그레이션과 `scripts/seed-sync.mts`로만 합니다(Release 워크플로, `SUPABASE_DB_URL`).
- 새 자료 이미지는 퍼블릭 도메인·CC0만 쓰고, 출처는 `docs/credits.md`에 모읍니다.
