import { SITE } from "@/shared/config";

// Next.js가 정해 둔 robots.txt의 모양(타입)입니다.
import type { MetadataRoute } from "next";

/**
 * /robots.txt의 내용을 만듭니다. 검색 로봇에게 "어디를 읽어도 되는지" 알려 주는 파일입니다.
 * 객체를 돌려주면 Next.js가 텍스트 파일로 바꿔 줍니다.
 */
export function robots(): MetadataRoute.Robots {
  return {
    // 모든 로봇(*)에게: 전체를 허용하되 어드민과 API는 읽지 말라고 합니다.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    // 사이트 지도의 절대 주소를 알려 줍니다.
    sitemap: new URL("/sitemap.xml", SITE.url).toString(),
  };
}
