# 운영 매뉴얼

## 확인할 곳

- 운영 화면: https://ark-ryushin01.ryushin01.workers.dev/ 와 `/admin`, `/feed.xml`
- GitHub Actions: CI, Deploy(화면 배포), Release(운영 DB 반영) 실행 결과(`gh run list`, `gh run list -w deploy.yml`)
- Cloudflare 대시보드의 Worker `ark-ryushin01` 상태·로그(`wrangler tail ark-ryushin01`), Sentry(`NEXT_PUBLIC_SENTRY_DSN`을 켰을 때)
- 서버 기록과 화면의 오류 식별자(`error.digest`)를 맞춰 봅니다.

## 시나리오별 조치

### 배포가 실패했거나 반영이 안 됨

1. Actions에서 Release 실행의 어느 단계에서 멈췄는지 봅니다.
2. 원인을 고친 뒤 Release를 main에서 손으로 다시 실행합니다(`workflow_dispatch`). 그 커밋의 CI가 통과했을 때만 진행하고, DB는 이미 반영돼 있으면 배포만 다시 합니다.
3. 화면 배포는 Deploy 워크플로(`deploy.yml`)를 `main`에서 수동 실행해 다시 합니다. Release 워크플로는 운영 DB 반영까지만 합니다.

### 배포한 뒤 문제가 생김(되돌리기)

고치기보다 되돌리기가 먼저입니다.

1. 화면: `wrangler deployments list --name ark-ryushin01`로 지금 버전을 확인하고, `wrangler versions list --name ark-ryushin01`에서 이전 버전을 골라 `wrangler rollback <버전 ID> --name ark-ryushin01`로 되돌립니다. 또는 문제 커밋을 `git revert`한 PR을 병합하면 Deploy 워크플로가 다시 배포합니다(`main`에 직접 푸시하지 않음).
2. 운영 DB(서버 모드): 되돌리는 마이그레이션을 새로 만들어 올립니다(`supabase/migrations`). 운영 DB에서 행을 지우는 일은 먼저 확인을 받습니다.
3. 되돌린 뒤 운영 주소·`/admin`·`/feed.xml`이 200인지 확인합니다. 자세한 내용은 [배포 · 되돌리기](DEPLOYMENT.md#되돌리기).

### 공개 화면에 "오프라인 데이터로 표시 중" 안내가 뜸

Supabase에 닿지 않는 상태입니다(요청마다 5초 제한). Supabase 프로젝트 상태·`SUPABASE_URL`·`SUPABASE_SECRET_KEY`를 확인합니다. 쓰기는 대신하지 않으므로 어드민 저장은 복구 뒤에 다시 합니다. (서버 모드에서) Vercel Cron이 매일 부르는 `/api/keep-alive`가 DB 연결을 확인합니다. 지금 Cloudflare 공개 데모는 Supabase를 쓰지 않아 크론을 걸지 않았습니다([배포](DEPLOYMENT.md)).

### 1101·1102(CPU 한도) 오류가 남

Workers 무료는 요청당 CPU 10ms입니다. `wrangler tail ark-ryushin01 --format json`에서 `cpuTime`이 큰 경로를 찾아, 그 화면을 정적(미리 그리기)으로 바꾸거나 계산을 줄입니다. Worker 크기는 압축 전 64MiB까지라 지금(gzip 약 2.9MB) 여유가 크지만, 번들이 커지면 시작 시간(1초 한도)이 늘어납니다.

### 어드민 세션이 의심스러움

세션은 서버에 저장하지 않습니다. (서버 모드) 운영 환경의 `ADMIN_PASSWORD`를 바꿔 다시 배포하면 이전 세션이 모두 끊깁니다. 로그인 잠금은 15분에 5번 실패 기준이며 하루 지난 기록은 (서버 모드의) `/api/keep-alive` 크론이 지웁니다.

### 그림이 안 나옴

`shared/lib/original-images.ts` 목록에 없는 그림은 `/_next/image` 최적화를 타서, Vercel 무료 한도(402)나 Workers의 Images 바인딩 부재로 안 나올 수 있습니다. 새 자료 id를 목록에 넣고 배포 뒤 운영에서 그림이 나오는지 확인하고, 같은 파일 이름으로 그림만 바꾸면 캐시(31일) 때문에 이전 그림이 보이므로 파일 이름도 바꿉니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`의 수정 항목과 필요하면 `docs/adr/`에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
