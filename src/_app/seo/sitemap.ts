// 서버에서만 쓰는 데이터 읽기 함수들입니다.
import { getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { getRelics } from "@/entities/relic/index.server";
import { features, SITE } from "@/shared/config";

// Next.js가 정해 둔 sitemap의 모양(타입)입니다.
import type { MetadataRoute } from "next";

/** 상대 경로를 운영 주소가 붙은 절대 주소로 바꿉니다. 예) "/figures" → "https://…/figures" */
const url = (path: string) => new URL(path, SITE.url).toString();

/**
 * /sitemap.xml의 내용을 만듭니다. 검색 엔진에 "이 사이트의 공개 화면 주소"를 알려 주는 목록입니다.
 * 어드민과 숨긴 아카이브는 넣지 않습니다.
 */
export async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 세 가지를 동시에 읽습니다. await를 세 번 차례로 쓰면 하나가 끝나야 다음이 시작되지만(워터폴),
  // Promise.all은 한꺼번에 시작해 가장 느린 것만큼만 기다립니다.
  const [pantheons, figures, relics] = await Promise.all([
    getPantheons(),
    getFigures(),
    getRelics(),
  ]);
  return [
    // priority는 0~1의 상대적 중요도, changeFrequency는 "얼마나 자주 바뀌는지"에 대한 힌트입니다.
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/figures"), changeFrequency: "weekly", priority: 0.7 },
    // ...(전개)로 배열을 펼쳐 넣습니다. 계열마다 주소 하나씩입니다.
    // `as const`: "monthly"를 그냥 string이 아니라 정해진 값 중 하나로 알려 줍니다.
    ...pantheons.map((pantheon) => ({
      url: url(`/pantheons/${pantheon.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    // 신·인물마다 주소 하나씩
    ...figures.map((figure) => ({
      url: url(`/figures/${figure.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: url("/deities"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/archetypes"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/vault"), changeFrequency: "monthly", priority: 0.7 },
    // 유물마다 주소 하나씩
    ...relics.map((relic) => ({
      url: url(`/vault/${relic.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    // 아카이브는 기능 플래그가 켜졌을 때만 넣습니다. 꺼져 있으면 빈 배열을 펼쳐 아무것도 더하지 않습니다.
    ...(features.archive ? [{ url: url("/archive"), changeFrequency: "monthly" as const }] : []),
  ];
}
