# 배포

2026-12-06부터 운영은 **Cloudflare Workers**입니다. Vercel 팀 `ryushin0s-projects`가 무료 사용량(Fluid Active CPU 4시간)을 넘겨 2027-01-05까지 일시 중지되어 옮겼습니다. 되돌리는 방법은 아래 "Vercel로 되돌리는 방법"입니다.

## 환경

| 환경 | 주소                                         | 비고                                                                                     |
| ---- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 운영 | https://ark-ryushin01.ryushin01.workers.dev/ | Cloudflare Worker `ark-ryushin01`, 어드민 `/admin`(데모 로그인), Storybook `/storybook/` |
| 로컬 | http://localhost:3000                        | `pnpm dev`, Supabase는 `pnpm db:start`(Docker)                                           |

- 어댑터는 `@opennextjs/cloudflare`(`open-next.config.ts`, `wrangler.jsonc`)입니다. 미리 그린 페이지는 정적 자산에서 읽고(KV·R2 없음), 자료 그림·Storybook·`_next/static`은 Worker 앞의 정적 자산으로 나갑니다.
- 공개 데모라 Supabase·어드민 비밀번호 값을 넣지 않습니다. 메모리 목업(시드)으로 돌고, 어드민은 **데모 계정으로 둘러보기**만 됩니다(저장은 막힘). `ADMIN_SESSION_SECRET`·`ADMIN_PASSWORD`가 모두 없으면 공개 키로 demo 토큰만 인정하고, 이 키로 만든 admin 토큰은 거부합니다.
- 보안 헤더는 `next.config.ts`의 `headers()`가 Worker 응답에, `public/_headers`가 Storybook 정적 파일에 붙입니다(`upgrade-insecure-requests`는 `pnpm cf:build`가 `UPGRADE_INSECURE_REQUESTS=1`을 줄 때만).
- 일 크론(`/api/keep-alive`)은 Supabase를 쓰지 않으므로 걸지 않았습니다. 라우트는 서버 모드를 위해 남겨 두었습니다.
- Workers 무료 한도: 하루 요청 10만, 요청당 CPU 10ms, 메모리 128MB, 시작 1초, Worker 크기 압축 전 64MiB(압축 크기 한도는 없음, [공식 한도](https://developers.cloudflare.com/workers/platform/limits/)). 현재 gzip 약 2.9MB입니다. 번들이 크면 시작 시간이 늘어나므로 의존성·서버 코드를 늘리면 `wrangler deploy --dry-run`의 "Total Upload" 값을 확인하세요.

## 환경 변수(이름만)

- 서버 전용(Cloudflare 데모 배포에는 넣지 않음): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`, `SENTRY_DSN`(선택)
- 공개: `NEXT_PUBLIC_FEATURE_ARCHIVE`, `NEXT_PUBLIC_SENTRY_DSN`(빌드 때 들어가므로 바꾸면 다시 배포)
- GitHub 비밀 값: `SUPABASE_DB_URL`(Release 워크플로), `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`(Deploy 워크플로), `VERCEL_DEPLOY_HOOK_URL`(꺼 둔 Vercel 배포 훅). 운영 DB 비밀번호는 `.env.prod-secrets`(`pnpm db:push`만 읽음)

## 배포 전 점검

`pnpm check`(CI와 같은 검사 전부: lint, lint:css, lint:fsd, format:check, typecheck, test:coverage, test:storybook, build, size, e2e, visual, vitals, lighthouse).

## 배포 절차

1. PR을 squash 병합합니다. main의 CI가 통과하면 `.github/workflows/release.yml`이 운영 DB 마이그레이션과 콘텐츠 반영(`scripts/seed-sync.mts`)까지 합니다. Vercel 배포 훅 단계는 `if: false`로 꺼 두었습니다.
2. `main` 푸시로 `.github/workflows/deploy.yml`이 `pnpm cf:deploy`(= `pnpm cf:build` + `wrangler deploy`)를 돌립니다(`gh run list -w deploy.yml`). 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Workers 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 무엇이 없는지 알리고 실패합니다. GitHub `production` 환경은 `main`에서만 쓸 수 있습니다. 손으로 올릴 때는 Deploy를 `main`에서 수동 실행하거나(다른 브랜치를 고르면 건너뜀), 이 Mac의 깨끗한 worktree(`.env.local` 없음, OpenNext가 로컬 `.env` 파일을 Worker에 넣을 수 있음)에서 `pnpm cf:deploy`(`wrangler login` 필요)를 돌립니다. 미리 보려면 `pnpm cf:preview`.
3. 운영 주소가 200이고 보안 헤더가 붙는지, 주요 화면을 여러 번 불러 1101·1102·5xx가 없는지 확인합니다. 요청별 CPU 시간은 `wrangler tail ark-ryushin01 --format json`의 `cpuTime`(ms)으로 봅니다.
4. 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

Workers 배포는 횟수 한도가 따로 없습니다. (Vercel Hobby의 하루 100회 한도는 Vercel로 돌아간 뒤에만 해당)

## 되돌리기

- Workers: `wrangler versions list`로 이전 버전을 찾아 `wrangler rollback`으로 되돌리거나, 문제를 되돌리는 PR을 병합하면 Deploy 워크플로가 다시 배포합니다.
- 마이그레이션은 되돌리는 마이그레이션을 새로 만들어 올립니다(`supabase/migrations`). 운영 DB에서 행을 지우는 일은 먼저 확인을 받습니다.

## Vercel로 되돌리는 방법

Vercel 팀이 풀리는 2027-01-05 이후, 서버 모드(Supabase·어드민 비밀번호 있는 운영)로 되돌릴 때입니다. 서버 코드는 지우지 않았고, 값이 없을 때만 데모로 돕니다.

1. 마지막 Vercel 판은 태그 `v1.8.10`입니다. 이후 코드 변경은 그대로 두고, 아래 파일만 그 태그에서 가져옵니다: `git checkout v1.8.10 -- vercel.json`(Git 배포를 끄고 매일 03:00 `/api/keep-alive` 크론을 거는 설정).
2. `.github/workflows/release.yml`의 `Deploy (Vercel deploy hook)` 단계에서 `if: false &&`를 지웁니다.
3. Vercel 프로젝트 `ark`의 환경 변수(`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`)가 남아 있는지 확인하고, 배포 훅(`VERCEL_DEPLOY_HOOK_URL`)을 부릅니다. 서버 모드에서만 어드민 저장이 됩니다.
4. 운영 주소를 `https://ark-ryushin01.vercel.app`으로 되돌릴 때는 `src/shared/config/site.ts`의 `url`을 바꾸고, 문서·README의 주소를 맞춥니다. ZERO·EverSync 등 다른 저장소는 이 주소를 읽지 않습니다.
5. 확인한 뒤 Worker를 지우거나(`wrangler delete`) 그대로 두어도 됩니다. Workers 배포 스크립트(`cf:*`)와 `wrangler.jsonc`, `open-next.config.ts`는 지우지 않아도 Vercel 빌드에 영향이 없습니다.
