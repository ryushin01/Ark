/** 사이트 공통 정보입니다. 여러 곳(메타데이터, sitemap, 피드, 바닥글)이 같은 값을 쓰도록 한곳에 모았습니다. */
export const SITE = {
  /** 짧은 이름. 제목 템플릿("%s — Ark")에 들어갑니다. */
  name: "Ark",
  /** 운영 주소. 공유 이미지·sitemap의 절대 주소를 만듭니다. */
  url: "https://ark-ryushin01.ryushin01.workers.dev",
  /** 소스 저장소. 소식 피드(/feed.xml)의 항목이 릴리스 페이지로 이어집니다. */
  repo: "https://github.com/ryushin01/Ark",
  /** 홈 화면의 <title> */
  title: "Ark — 세계 신화 도서관",
  /** 검색 결과와 공유 카드에 보이는 설명 */
  description:
    "그리스, 북유럽, 이집트, 메소포타미아, 인도, 중국, 일본, 한국, 켈트, 마야, 아즈텍 등 여러 문명권의 신과 영웅, 몬스터를 조각상·회화·유물 자료로 살펴보고, 신화 속 유물을 비밀 전시실에 모은 세계 신화 도서관입니다.",
  // `as const`: 값을 읽기 전용으로 고정합니다. SITE.name의 타입이 string이 아니라 정확히 "Ark"가 됩니다.
} as const;
