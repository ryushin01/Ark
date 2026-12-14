import { SITE } from "@/shared/config";

// Next.js가 정해 둔 웹 앱 매니페스트의 모양(타입)입니다.
import type { MetadataRoute } from "next";

/**
 * /manifest.webmanifest의 내용을 만듭니다. 휴대폰·데스크톱에서 "홈 화면에 추가"했을 때
 * 쓸 이름·색·아이콘을 브라우저에 알려 주는 파일입니다. Next.js가 <head>에 링크를 넣어 줍니다.
 */
export function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.name,
    description: SITE.description,
    lang: "ko",
    start_url: "/",
    // 사이트 안에 뒤로 가기 버튼이 없으므로 브라우저의 최소 조작부(뒤로·새로 고침)를 남깁니다.
    display: "minimal-ui",
    // 종이색 바탕(globals.css의 --paper)에 맞춥니다. 앱이 뜨는 동안의 바탕과 창 머리 색입니다.
    background_color: "#f9f9f9",
    theme_color: "#f9f9f9",
    icons: [
      // 벡터 아이콘 하나로 모든 크기를 맡습니다.
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      // SVG 아이콘을 받지 않는 기기를 위한 PNG(홈 화면 아이콘과 같은 그림)
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
