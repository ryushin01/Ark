/**
 * _app 층의 공개 API입니다. `src/app/`의 라우트 파일들이 여기서 가져다 다시 내보냅니다.
 * 어드민 레이아웃은 index.admin.ts에 따로 있습니다(공개 사이트가 Radix CSS를 받지 않게).
 */
// 모든 화면의 뼈대와 기본 <head> 정보
export { metadata, RootLayout } from "./layouts/RootLayout";
// 공개 사이트 공통 레이아웃
export { SiteLayout } from "./layouts/SiteLayout";
// 검색 엔진·피드 리더·브라우저용 파일을 만드는 함수들 (/feed.xml, /manifest.webmanifest, /robots.txt, /sitemap.xml)
export { feed } from "./seo/feed";
export { manifest } from "./seo/manifest";
export { robots } from "./seo/robots";
export { sitemap } from "./seo/sitemap";
