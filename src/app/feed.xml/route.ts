// `/feed.xml`(소식 피드, RSS 2.0)의 Route Handler입니다.
// route.ts에서 GET이라는 이름으로 내보낸 함수가 그 주소의 GET 요청을 처리합니다. 내용은 `_app/seo/feed.ts`에 있습니다.
export { feed as GET } from "@/_app";
