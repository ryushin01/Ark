/** 피드 전체(채널)의 정보 */
export type RssChannel = {
  title: string;
  /** 사이트 대표 주소 (절대 주소) */
  link: string;
  description: string;
  language: string;
  /** YYYY-MM-DD */
  lastBuildDate: string;
  /** 이 피드 자신의 주소 (절대 주소) */
  selfUrl: string;
};

/** 피드의 글 한 건 */
export type RssItem = {
  title: string;
  /** 절대 주소 */
  link: string;
  /** 바뀌지 않는 고유 값 (주소 형식이 아니어도 됩니다) */
  guid: string;
  /** YYYY-MM-DD */
  pubDate: string;
  /** 순수 텍스트. 마크업은 이스케이프됩니다. */
  description: string;
};

/** 항목 목록은 배열(동기)도, 비동기 제너레이터도 받습니다. */
type RssItems = Iterable<RssItem> | AsyncIterable<RssItem>;

/** XML 1.0이 허용하지 않는 제어 문자입니다(탭·줄바꿈·캐리지 리턴은 허용). 들어 있으면 문서 전체가 깨집니다. */
const FORBIDDEN_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

/**
 * 글자를 XML 안에 안전하게 넣을 수 있게 바꿉니다(이스케이프).
 * `<`나 `&`를 그대로 넣으면 태그나 엔티티로 해석되어 문서가 깨지거나 내용이 끼어들 수 있습니다.
 */
export function escapeXml(value: string): string {
  return (
    value
      .replace(FORBIDDEN_CONTROL, "")
      // &를 가장 먼저 바꿔야 합니다. 뒤에 하면 방금 만든 &lt;의 &까지 다시 바뀝니다.
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
  );
}

/**
 * YYYY-MM-DD를 RSS가 요구하는 RFC 822 날짜(UTC 자정)로 바꿉니다. 예) "Sun, 06 Dec 2026 00:00:00 GMT"
 * 지금 시각은 쓰지 않아 빌드마다 같은 결과가 나옵니다.
 */
export function toRfc822(isoDate: string): string {
  // 형식부터 확인합니다. 잘못된 값은 조용히 넘기지 않고 오류로 알립니다.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate))
    throw new Error(`날짜는 YYYY-MM-DD여야 합니다: ${isoDate}`);
  // 끝에 Z를 붙여 UTC로 해석합니다(붙이지 않으면 실행하는 컴퓨터의 시간대를 따릅니다).
  const date = new Date(`${isoDate}T00:00:00Z`);
  // "2026-13-40"처럼 형식은 맞지만 없는 날짜면 Invalid Date가 되고, getTime()이 NaN입니다.
  if (Number.isNaN(date.getTime())) throw new Error(`올바른 날짜가 아닙니다: ${isoDate}`);
  return date.toUTCString();
}

/** 절대 주소(http:// 또는 https://)가 아니면 오류를 냅니다. 피드 리더는 상대 주소를 풀지 못합니다. */
function assertAbsolute(url: string, label: string) {
  if (!/^https?:\/\//.test(url)) throw new Error(`${label}은(는) 절대 주소여야 합니다: ${url}`);
}

/** 항목 하나를 <item>…</item> 글자로 만듭니다. */
function renderItem(item: RssItem): string {
  assertAbsolute(item.link, "항목 링크");
  // 줄마다 배열에 담아 줄바꿈으로 잇습니다. 긴 템플릿 문자열보다 읽고 고치기 쉽습니다.
  return [
    "<item>",
    `<title>${escapeXml(item.title)}</title>`,
    `<link>${escapeXml(item.link)}</link>`,
    // isPermaLink="false": guid가 주소가 아니라 그냥 고유 글자라는 뜻입니다.
    `<guid isPermaLink="false">${escapeXml(item.guid)}</guid>`,
    `<pubDate>${toRfc822(item.pubDate)}</pubDate>`,
    `<description>${escapeXml(item.description)}</description>`,
    "</item>\n",
  ].join("\n");
}

/**
 * RSS 2.0 문서를 머리 → 항목 하나씩 → 꼬리 순서로 나눠 내보내는 비동기 제너레이터입니다.
 * 항목이 많아도 문서 전체를 한 번에 만들지 않습니다.
 */
export async function* rssChunks(
  channel: RssChannel,
  items: RssItems,
): AsyncGenerator<string, void, undefined> {
  assertAbsolute(channel.link, "채널 링크");
  assertAbsolute(channel.selfUrl, "피드 주소");
  // 1) 머리: XML 선언과 채널 정보
  yield [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${escapeXml(channel.title)}</title>`,
    `<link>${escapeXml(channel.link)}</link>`,
    `<description>${escapeXml(channel.description)}</description>`,
    `<language>${escapeXml(channel.language)}</language>`,
    `<lastBuildDate>${toRfc822(channel.lastBuildDate)}</lastBuildDate>`,
    `<atom:link href="${escapeXml(channel.selfUrl)}" rel="self" type="application/rss+xml"/>\n`,
  ].join("\n");
  // 2) 항목: `for await`는 동기 목록(배열)과 비동기 목록을 모두 돌 수 있습니다.
  for await (const item of items) yield renderItem(item);
  // 3) 꼬리: 열어 둔 태그를 닫습니다.
  yield "</channel>\n</rss>\n";
}

/** 조각을 모두 이어 붙여 RSS 문서 한 덩어리로 만듭니다. */
export async function renderRss(channel: RssChannel, items: RssItems): Promise<string> {
  let xml = "";
  for await (const chunk of rssChunks(channel, items)) xml += chunk;
  return xml;
}
