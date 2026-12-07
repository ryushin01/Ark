// shared/feed의 공개 API입니다.
// 읽는 쪽: CHANGELOG.md를 버전 절 단위로 읽고 순수 텍스트로 다듬습니다.
export { changelogEntries, type ChangelogEntry, summarize, toPlainText } from "./changelog";
// 쓰는 쪽: RSS 2.0 문서를 만듭니다.
export { escapeXml, renderRss, type RssChannel, rssChunks, type RssItem, toRfc822 } from "./rss";
