# 배포

## 환경

| 환경 | 주소                              | 비고                                                                      |
| ---- | --------------------------------- | ------------------------------------------------------------------------- |
| 운영 | https://ark-ryushin01.vercel.app/ | Vercel 프로젝트 `ark`, 어드민 `/admin`, Storybook `/storybook/index.html` |
| 로컬 | http://localhost:3000             | `pnpm dev`, Supabase는 `pnpm db:start`(Docker)                            |

`vercel.json`의 `git.deploymentEnabled`로 main을 포함한 모든 브랜치의 Git 배포를 꺼 두었고 PR 미리보기도 없습니다. Vercel Cron이 매일 03:00(UTC)에 `/api/keep-alive`를 부릅니다.

## 환경 변수(이름만)

- 서버 전용: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`, `SENTRY_DSN`(선택)
- 공개: `NEXT_PUBLIC_FEATURE_ARCHIVE`, `NEXT_PUBLIC_SENTRY_DSN`(빌드 때 들어가므로 바꾸면 다시 배포)
- GitHub 비밀 값: `SUPABASE_DB_URL`, `VERCEL_DEPLOY_HOOK_URL`. 운영 DB 비밀번호는 `.env.prod-secrets`(`pnpm db:push`만 읽음)

## 배포 전 점검

`pnpm check`(CI와 같은 검사 전부: lint, lint:css, lint:fsd, format:check, typecheck, test:coverage, test:storybook, build, size, e2e, visual, vitals, lighthouse).

## 배포 절차

1. PR을 squash 병합합니다. main의 CI가 통과하면 `.github/workflows/release.yml`이 자동으로 돕니다.
2. 순서: 오래된 실행 거르기 → 운영 DB 마이그레이션 → 콘텐츠 반영(`scripts/seed-sync.mts`) → Vercel 배포 훅.
3. 병합 커밋의 배포가 READY인지, 운영 주소가 200인지 확인합니다.
4. 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

Vercel Hobby는 계정 전체 하루 100회 배포 한도가 있습니다. 걸리면 병합·릴리스까지만 하고 다음 날 Release를 손으로 다시 실행합니다.

## 되돌리기

- Vercel 대시보드에서 이전 배포를 운영으로 승격(Promote)하거나, 문제를 되돌리는 PR을 병합합니다.
- 마이그레이션은 되돌리는 마이그레이션을 새로 만들어 올립니다(`supabase/migrations`). 운영 DB에서 행을 지우는 일은 먼저 확인을 받습니다.
