/** 변경 기록의 버전 절 하나 */
export type ChangelogEntry = {
  /** 예) "1.9.0" */
  version: string;
  /** YYYY-MM-DD */
  date: string;
  /** 절 안의 줄 (빈 줄 제외, 마크다운 그대로) */
  lines: string[];
};

/**
 * 버전 절 제목의 모양입니다. 예) "## 1.9.0 - 2026-12-06"
 * ^…$: 줄 전체가 맞아야 함, (\d+\.\d+\.\d+): 버전(1번 묶음), (\d{4}-\d{2}-\d{2}): 날짜(2번 묶음)
 * 이 형식을 지키지 않은 절은 피드에 실리지 않습니다.
 */
const VERSION_HEADING = /^## (\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2})\s*$/;

/**
 * 문서를 한 줄씩 내보내는 제너레이터입니다(`function*`).
 * `text.split("\n")`은 문서 전체의 줄 목록을 한 번에 만들지만, 이 함수는 달라고 할 때마다 다음 줄 하나만 잘라 줍니다.
 * 그래서 앞부분만 쓰고 멈추면 뒤는 아예 읽지 않습니다.
 */
function* eachLine(text: string): Generator<string> {
  // 이번 줄이 시작하는 자리
  let start = 0;
  while (start <= text.length) {
    // 다음 줄바꿈의 자리를 찾습니다.
    const end = text.indexOf("\n", start);
    // 더 이상 줄바꿈이 없으면 마지막 줄입니다.
    if (end === -1) {
      // 남은 글자가 있을 때만 내보냅니다(문서가 줄바꿈으로 끝나면 빈 줄을 만들지 않습니다).
      if (start < text.length) yield text.slice(start);
      return;
    }
    // 줄바꿈 앞까지를 한 줄로 내보냅니다.
    yield text.slice(start, end);
    // 줄바꿈 다음 글자부터 다시 찾습니다.
    start = end + 1;
  }
}

/**
 * CHANGELOG를 위에서부터 버전 절 하나씩 돌려줍니다.
 * 호출한 쪽이 필요한 만큼만 받고 멈추면(break) 나머지 문서는 읽지 않습니다.
 */
export async function* changelogEntries(
  markdown: string,
): AsyncGenerator<ChangelogEntry, void, undefined> {
  // 지금 채우고 있는 절입니다. 버전 절 밖(문서 제목 등)에 있으면 null입니다.
  let current: ChangelogEntry | null = null;
  for (const raw of eachLine(markdown)) {
    // 줄 끝의 공백(Windows의 \r 포함)을 지웁니다.
    const line = raw.trimEnd();
    // "## "로 시작하면 새 절의 제목입니다.
    if (line.startsWith("## ")) {
      // 채우던 절이 있으면 완성된 것이니 내보냅니다.
      if (current) yield current;
      // 제목이 버전 형식에 맞는지 봅니다. 맞으면 [전체, 버전, 날짜] 배열, 아니면 null입니다.
      const [, version, date] = VERSION_HEADING.exec(line) ?? [];
      // 형식에 맞으면 새 절을 시작하고, 아니면 이 절은 건너뜁니다.
      current = version && date ? { version, date, lines: [] } : null;
      // 제목 줄 자체는 본문에 넣지 않습니다.
      continue;
    }
    // 버전 절 안의 빈 줄이 아닌 줄만 모읍니다.
    if (current && line.trim() !== "") current.lines.push(line);
  }
  // 문서가 끝났을 때 채우던 마지막 절을 내보냅니다.
  if (current) yield current;
}

/** 목록 기호와 마크다운 서식(굵게·코드·링크)을 지운 한 줄 텍스트로 바꿉니다. */
export function toPlainText(line: string): string {
  return (
    line
      // 줄 앞의 "- ", "* ", "1. " 같은 목록 기호
      .replace(/^\s*(?:[-*]|\d+\.)\s+/, "")
      // [글자](주소) → 글자
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      // **굵게** → 굵게
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      // `코드` → 코드
      .replace(/`([^`]+)`/g, "$1")
      .trim()
  );
}

/** 요약의 최대 글자 수 */
const SUMMARY_LIMIT = 60;

/** 피드 제목에 붙일 한 줄 요약입니다. 첫 줄을 순수 텍스트로 바꿔 60자까지만 씁니다. */
export function summarize(lines: readonly string[]): string {
  // 구조 분해로 첫 줄만 꺼냅니다.
  const [first] = lines;
  // 본문이 없는 절이면 요약도 없습니다.
  if (!first) return "";
  const text = toPlainText(first);
  // 길면 잘라 말줄임표를 붙입니다.
  return text.length > SUMMARY_LIMIT ? `${text.slice(0, SUMMARY_LIMIT)}…` : text;
}
