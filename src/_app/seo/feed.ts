// cacheLife: "use cache"로 캐시한 결과를 얼마나 오래 둘지 정하는 Next.js 함수입니다.
import { cacheLife } from "next/cache";
// Node.js의 파일 읽기(Promise 버전)와 경로 도구입니다. `node:` 접두사는 "Node 내장 모듈"이라는 표시입니다.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { SITE } from "@/shared/config";
// 변경 기록을 읽는 쪽(changelogEntries 등)과 RSS 문서를 만드는 쪽(renderRss)은 shared/feed에 있습니다.
import { changelogEntries, renderRss, summarize, toPlainText } from "@/shared/feed";

import type { RssItem } from "@/shared/feed";

/** 피드에 싣는 최근 릴리스 수 */
const FEED_LIMIT = 30;

/**
 * CHANGELOG를 위에서부터 읽어 최근 릴리스 몇 건만 피드 항목으로 만듭니다.
 * `async function*`은 비동기 제너레이터입니다. 값을 한꺼번에 배열로 만들지 않고 yield로 하나씩 내보내며,
 * 받는 쪽이 그만 받으면 여기서도 멈춥니다. 그래서 뒤쪽의 오래된 절은 읽지 않습니다.
 */
async function* releaseItems(markdown: string): AsyncGenerator<RssItem, void, undefined> {
  // 지금까지 내보낸 항목 수
  let count = 0;
  // for await: 비동기 제너레이터가 내주는 값을 하나씩 받아 옵니다.
  for await (const entry of changelogEntries(markdown)) {
    // 그 버전의 첫 줄을 짧게 줄인 요약입니다.
    const summary = summarize(entry.lines);
    // 항목 하나를 내보내고, 받는 쪽이 다음 값을 달라고 할 때까지 여기서 멈춰 있습니다.
    yield {
      // 예) "v1.9.0 — 원형 비교 화면 추가"
      title: summary ? `v${entry.version} — ${summary}` : `v${entry.version}`,
      // 누르면 GitHub의 그 릴리스 페이지로 갑니다.
      link: `${SITE.repo}/releases/tag/v${entry.version}`,
      // 피드 리더가 "이미 본 글"을 구분하는 고유 값입니다. 한번 정하면 바꾸지 않습니다.
      guid: `ark-release-v${entry.version}`,
      pubDate: entry.date,
      // 마크다운 기호를 지운 본문입니다.
      description: entry.lines.map(toPlainText).join("\n"),
    };
    // 한도에 닿으면 끝냅니다. (++count: 먼저 1을 더한 뒤 비교)
    if (++count >= FEED_LIMIT) return;
  }
}

/** 변경 기록 문서(마크다운)로 RSS 2.0 문서를 만듭니다. 파일을 읽지 않는 순수 함수라 테스트하기 쉽습니다. */
export async function renderChangelogFeed(markdown: string): Promise<string> {
  // 맨 위의 절(가장 최근 버전) 하나만 받아 옵니다. next()는 { value, done }을 돌려줍니다.
  const latest = await changelogEntries(markdown).next();
  // 버전 절이 하나도 없으면 피드를 만들 수 없으니 빌드를 실패시켜 바로 알게 합니다.
  if (latest.done) throw new Error("CHANGELOG.md에 버전 절이 없습니다.");
  return renderRss(
    {
      title: SITE.title,
      link: SITE.url,
      description: `${SITE.name}의 새 버전 소식(변경 기록)입니다.`,
      language: "ko",
      // "지금 시각"이 아니라 최근 릴리스 날짜를 씁니다. 그래야 빌드할 때마다 같은 문서가 나옵니다.
      lastBuildDate: latest.value.date,
      // 피드가 자기 주소를 밝히는 값입니다(RSS 권장 사항).
      selfUrl: new URL("/feed.xml", SITE.url).toString(),
    },
    // 항목은 제너레이터를 그대로 넘깁니다. renderRss가 하나씩 받아 가며 씁니다.
    releaseItems(markdown),
  );
}

/**
 * 변경 기록 파일을 읽어 피드 문서를 만들고 캐시합니다.
 * 캐시 덕분에 빌드할 때 한 번 만들어 정적 응답으로 내보내고, 배포 환경에서 파일을 매 요청마다 읽지 않습니다.
 * (CHANGELOG.md는 next.config.ts의 outputFileTracingIncludes로 이 경로의 함수에 함께 배포합니다.)
 */
async function loadFeedXml(): Promise<string> {
  // 함수 맨 위의 이 지시문이 "이 함수의 결과를 캐시하라"는 뜻입니다(Next.js 16 Cache Components).
  "use cache";
  // 가능한 한 오래 둡니다. 내용은 배포할 때만 바뀌기 때문입니다.
  cacheLife("max");
  // process.cwd()는 앱을 실행한 폴더(저장소 맨 위)입니다.
  const markdown = await readFile(path.join(process.cwd(), "CHANGELOG.md"), "utf8");
  return renderChangelogFeed(markdown);
}

/**
 * 소식 피드(RSS 2.0)의 응답을 만듭니다. `src/app/feed.xml/route.ts`가 GET 처리기로 다시 내보냅니다.
 * 유물·인물 항목에는 추가 시점이 없어서, 날짜가 있는 변경 기록(CHANGELOG.md)을 소식으로 냅니다.
 * 빌드할 때 만들어지는 정적 응답이라 오프라인 빌드와 로컬 실행에서도 같게 동작합니다.
 */
export async function feed(): Promise<Response> {
  // 웹 표준 Response 객체를 직접 만들어 돌려줍니다. Content-Type으로 "이건 RSS 문서"라고 알립니다.
  return new Response(await loadFeedXml(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
