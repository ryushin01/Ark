# 운영 매뉴얼

## 확인할 곳

- 운영 화면: https://ark-ryushin01.vercel.app/ 와 `/admin`, `/feed.xml`
- GitHub Actions: CI와 Release 실행 결과(`gh run list`)
- Vercel 배포 상태와 로그, Sentry(`NEXT_PUBLIC_SENTRY_DSN`을 켰을 때)
- 서버 기록과 화면의 오류 식별자(`error.digest`)를 맞춰 봅니다.

## 시나리오별 조치

### 배포가 실패했거나 반영이 안 됨

1. Actions에서 Release 실행의 어느 단계에서 멈췄는지 봅니다.
2. 원인을 고친 뒤 Release를 main에서 손으로 다시 실행합니다(`workflow_dispatch`). 그 커밋의 CI가 통과했을 때만 진행하고, DB는 이미 반영돼 있으면 배포만 다시 합니다.
3. 훅은 배포를 접수만 하므로 빌드 결과는 Vercel에서 확인합니다.

### 공개 화면에 "오프라인 데이터로 표시 중" 안내가 뜸

Supabase에 닿지 않는 상태입니다(요청마다 5초 제한). Supabase 프로젝트 상태·`SUPABASE_URL`·`SUPABASE_SECRET_KEY`를 확인합니다. 쓰기는 대신하지 않으므로 어드민 저장은 복구 뒤에 다시 합니다. `/api/keep-alive` 크론이 매일 DB 연결을 확인합니다.

### 어드민 세션이 의심스러움

세션은 서버에 저장하지 않습니다. Vercel의 `ADMIN_PASSWORD`를 바꿔 다시 배포하면 이전 세션이 모두 끊깁니다. 로그인 잠금은 15분에 5번 실패 기준이며 하루 지난 기록은 크론이 지웁니다.

### 그림이 안 나옴(402)

`next/image` 변형 폭을 늘리면 Vercel 무료 플랜 이미지 최적화 한도에 닿을 수 있습니다. 배포 뒤 운영에서 그림이 나오는지 확인하고, 같은 파일 이름으로 그림만 바꾸면 캐시(31일) 때문에 이전 그림이 보이므로 파일 이름도 바꿉니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`의 수정 항목과 필요하면 `docs/adr/`에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
