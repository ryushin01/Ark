# 보안 정책

## 취약점 제보

- GitHub의 **Security → Report a vulnerability**(비공개 보안 권고)로 알려 주세요. 공개 이슈에는 올리지 마세요.
- 재현 방법과 영향 범위를 적어 주시면 확인한 뒤 수정 버전을 릴리스하고 `CHANGELOG.md`에 남깁니다.

## 지원 버전

가장 최근에 릴리스한 버전(`package.json`의 `version`)만 고칩니다.

## 비밀값 관리

- `.env.local`, `.env.prod-secrets`는 커밋하지 않습니다(`.gitignore`). 이름만 `.env.example`에 둡니다.
- 서버 전용: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`, `SENTRY_DSN`. `NEXT_PUBLIC_*`에는 비밀값을 넣지 않습니다(`NEXT_PUBLIC_FEATURE_ARCHIVE`, `NEXT_PUBLIC_SENTRY_DSN`만 공개 값).
- 운영 값은 Cloudflare·Vercel 환경 변수와 GitHub 비밀 값(`SUPABASE_DB_URL`, `VERCEL_DEPLOY_HOOK_URL`, 배포용 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`)에만 둡니다. 미리보기에는 `ADMIN_PASSWORD`를 두지 않습니다.

## 인증과 입력 검증

- 어드민은 HMAC 서명 쿠키(`ark_admin`, httpOnly, path `/admin`, 24시간)로 인증하고, `src/proxy.ts`가 로그인하지 않은 요청을 막습니다. 저장하는 Server Action은 `checkWritePermission()`으로 권한을 다시 확인합니다.
- 비밀번호 로그인은 15분 안에 5번 틀리면 잠깁니다(실패 기록은 IP의 SHA-256 해시만 저장). 데모 로그인은 저장이 서버에서 막힙니다.
- 입력은 엔티티의 zod 스키마(`model/schema.ts`)로 검사합니다.

## 응답 헤더와 서드파티

- `next.config.ts`의 `headers()`가 모든 응답에 CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`를 붙입니다(`/storybook/`만 `SAMEORIGIN`). E2E가 헤더와 CSP 위반을 검사합니다.
- Sentry에는 오류 내용만 보내고 사용자 정보·쿠키·헤더·쿼리 문자열은 모으지 않습니다. 브라우저는 같은 출처 터널 `/api/monitoring`으로 보내며, 우리 DSN이 아니면 400으로 거절합니다.
- 의존성은 Dependabot(npm 주 1회, 14일 지난 버전만, 메이저 제외)이 PR로 올리고, 검사를 통과한 것만 ryushin01 커밋으로 병합합니다.
