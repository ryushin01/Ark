# 시퀀스 다이어그램

Ark의 주요 흐름입니다. 코드 위치는 `src/` 기준입니다.

## 1. 공개 화면 조회

신·계열·자료 화면은 서버 컴포넌트가 캐시된 조회 함수를 부릅니다. 엔티티마다 목록 하나(`getFigures` 등)를 캐시하고, 한 건 조회(`getFigure`)는 그 목록에서 골라냅니다. Supabase 환경 변수가 없으면 같은 모양의 메모리 목업이 답하고, 있는데 닿지 않으면 읽기만 시드로 대신합니다.

```mermaid
sequenceDiagram
    actor 방문자
    participant 브라우저
    participant 화면 as 서버 컴포넌트<br/>(_pages/figure)
    participant 조회 as getFigures<br/>(entities/figure, "use cache")
    participant 저장소 as Repository<br/>(shared/api/repository.server)
    participant DB as Supabase Postgres
    participant 목업 as 메모리 목업(시드)

    방문자->>브라우저: /figures/zeus 열기
    브라우저->>화면: 요청
    Note over 화면: 신·자료·계열·계보·유물 목록을<br/>Promise.all로 한꺼번에 읽음
    화면->>조회: getFigure(zeus) → getFigures()
    alt 캐시에 있음 (태그 figures)
        조회-->>화면: 캐시된 목록에서 고른 신
    else 캐시 없음
        조회->>저장소: list()
        alt 환경 변수 없음
            저장소->>목업: list
            목업-->>저장소: 시드 데이터
        else Supabase 설정됨
            저장소->>DB: select * (요청마다 5초 제한)
            alt 응답함
                DB-->>저장소: 행
                Note over 조회: setListCacheLife → 몇 시간 캐시
            else 닿지 않음·오류
                저장소->>목업: list (읽기만 대신함)
                목업-->>저장소: 시드 데이터
                Note over 조회: 몇 분만 캐시, 화면에<br/>오프라인 데이터 안내
            end
        end
        저장소-->>조회: 모델(fromRow)
        조회-->>화면: 신
    end
    화면-->>브라우저: HTML 스트리밍
```

## 2. 어드민 로그인

```mermaid
sequenceDiagram
    actor 관리자
    participant 폼 as 로그인 폼
    participant 액션 as loginAction<br/>(features/admin-auth)
    participant 제한 as 로그인 제한<br/>(shared/auth/login-throttle)
    participant 쿠키 as 세션 쿠키

    관리자->>폼: 비밀번호 입력 또는 "데모 계정으로 둘러보기"
    폼->>액션: Server Action
    alt 데모 계정
        액션->>쿠키: role=demo 서명 토큰
        액션-->>관리자: 원래 보려던 화면으로 이동
    else 비밀번호
        액션->>제한: 최근 실패 횟수
        alt 15분 안에 5번 실패
            액션-->>폼: 잠김 안내
        else 비밀번호 틀림
            액션->>제한: 실패 기록
            액션-->>폼: 남은 횟수 안내
        else 맞음
            액션->>제한: 실패 기록 지우기
            액션->>쿠키: role=admin 서명 토큰
            액션-->>관리자: 원래 보려던 화면으로 이동
        end
    end
```

## 3. 어드민 저장과 공개 화면 갱신

```mermaid
sequenceDiagram
    actor 관리자
    participant 폼 as 신 편집 폼
    participant 액션 as saveFigureAction<br/>(_pages/admin-figures)
    participant 권한 as checkWritePermission
    participant 검증 as zod 스키마
    participant 저장소 as Repository
    participant 캐시 as Next 캐시

    관리자->>폼: 저장
    폼->>액션: FormData
    액션->>권한: 세션 확인
    alt 로그인이 끝났거나 데모 계정
        권한-->>폼: 저장하지 않았다는 안내
    else 관리자
        액션->>검증: safeParse
        alt 형식 오류
            검증-->>폼: 칸별 오류와 입력값 유지
        else 통과
            액션->>저장소: 신화 계열 확인 후 insert / update
            alt 같은 주소 이름이 있음
                저장소-->>폼: duplicate 안내
            else 저장됨
                액션->>캐시: updateTag("figures")
                액션-->>관리자: 목록으로 이동(?saved=)
                Note over 캐시: 다음 공개 화면 요청은 새 데이터로 다시 그림
            end
        end
    end
```

## 4. 이미지 업로드와 보상 삭제

파일 저장소(Storage)와 데이터베이스는 한 번에 묶어 처리할 수 없어, 그림을 먼저 올리고 DB 저장에 실패하면 올린 그림을 지웁니다. 자료(`saveExhibitAction`)와 작품 이미지(`addWorkImageAction`)가 같은 순서를 따릅니다. 작품 이미지는 목록(jsonb 한 칸)에 붙이므로, 올린 뒤 저장 직전에 다시 읽은 목록에 더합니다(`changeWorkImages`, 그사이 다른 관리자의 추가·삭제를 지우지 않게).

```mermaid
sequenceDiagram
    actor 관리자
    participant 액션 as saveExhibitAction<br/>(_pages/admin-exhibits)
    participant 처리 as uploadImage<br/>(shared/api/image-storage)
    participant sharp
    participant 스토리지 as Supabase Storage<br/>(images 버킷)
    participant 저장소 as Repository

    관리자->>액션: 이미지 파일과 설명·출처
    Note over 액션: 권한 → 파일 형식·크기(4MB) → zod → 신·중복 확인
    액션->>처리: uploadImage(file, exhibits/id-시각.jpg)
    alt Supabase 미연결
        처리-->>액션: 업로드할 수 없다는 안내
    else
        처리->>sharp: 회전 보정, 긴 변 1600px, JPEG 80
        sharp-->>처리: 버퍼, 너비, 높이
        처리->>스토리지: upload(path)
        스토리지-->>처리: 공개 주소
        처리-->>액션: src, width, height
        액션->>저장소: insert / update
        alt 저장 실패·중복·이미 삭제됨
            액션->>스토리지: 방금 올린 그림 지우기(보상 삭제)
            액션-->>관리자: 오류 안내와 입력값 유지
        else 저장됨
            opt 그림을 바꾼 경우
                액션->>스토리지: 옛 그림 지우기(DB가 새 그림을 가리킨 뒤)
            end
            액션-->>관리자: 캐시 갱신 후 목록으로 이동(?saved=)
        end
    end
```

## 5. 병합에서 배포까지

`main`에 병합하면 화면 배포(Deploy)와 운영 DB 반영(Release)이 따로 돕니다.

```mermaid
sequenceDiagram
    actor 개발자
    participant GitHub as GitHub(main)
    participant CI as CI 워크플로
    participant Deploy as Deploy 워크플로
    participant Worker as Cloudflare Worker<br/>(ark-ryushin01)
    participant Release as Release 워크플로
    participant DB as 운영 Supabase

    개발자->>GitHub: PR squash 병합
    par 화면 배포
        GitHub->>Deploy: push
        Deploy->>Deploy: pnpm cf:deploy (OpenNext 빌드)
        Deploy->>Worker: wrangler deploy
        Note over Worker: 비밀 값 없이 메모리 목업으로 도는 공개 데모
    and 검사
        GitHub->>CI: push
        CI->>CI: static · build · e2e · visual · lighthouse · upload
    end
    CI-->>Release: 통과하면 시작(workflow_run)
    Release->>Release: 오래된 실행이면 건너뜀
    Release->>DB: 마이그레이션(supabase db push)
    Release->>DB: 콘텐츠 반영(seed-sync, release_state와 한 트랜잭션)
    개발자->>GitHub: 태그·릴리스 vX.Y.Z (본문은 CHANGELOG 절)
```

## 6. 신 찾기: 주소에 담는 검색 상태

검색어와 거르기는 React 상태가 아니라 주소(`?q=&continent=&kind=`)에 둡니다. 결과를 공유하거나 뒤로 가기로 돌아올 수 있습니다.

```mermaid
sequenceDiagram
    actor 방문자
    participant 입력 as 검색 입력·거르기 버튼
    participant 화면 as FigureSearch<br/>(useSyncExternalStore)
    participant 주소 as window.location / history
    participant 모델 as parseSearch · matches<br/>(_pages/figure-search/model)

    방문자->>입력: "ㅈㅇㅅ" 입력
    입력->>화면: 검색어를 바꿈
    화면->>주소: history.replaceState로 ?q= 갱신 (기록을 쌓지 않음)
    화면->>주소: ark-search 알림 이벤트
    주소-->>화면: 구독한 값이 바뀜 → 다시 그리기
    화면->>모델: parseSearch(location.search)
    모델-->>화면: 검색어·대륙·분류 (모르는 값은 기본값)
    화면->>모델: matches(item, query) (초성·입력 중인 글자 고려)
    모델-->>화면: 걸러진 목록
    화면-->>방문자: 카드 목록과 결과 개수 안내(role=status)
    방문자->>주소: 뒤로·앞으로 가기(popstate)
    주소-->>화면: 그 주소의 검색 상태로 다시 그리기
```

(서버 모드로 운영할 때) 매일 한 번 크론이 `/api/keep-alive`를 불러 무료 Supabase 프로젝트가 잠들지 않게 하고, 하루 지난 로그인 실패 기록을 지웁니다. Cloudflare 공개 데모는 Supabase를 쓰지 않아 크론을 걸지 않았습니다.
