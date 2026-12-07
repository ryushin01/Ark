/**
 * 한글 찾기 도우미
 * 신·인물 찾기와 비밀 전시실 찾기가 함께 씁니다. 초성(ㅁㄴㄹ)과 입력하는 중인 글자(묠니 → 묠니르)로도 맞춥니다.
 * React도 브라우저도 쓰지 않는 순수 함수라 단위 테스트로 검사합니다.
 */

/**
 * 비교하기 좋게 글자를 다듬습니다. 대소문자, 띄어쓰기, 유니코드 조합 차이를 없앱니다.
 * 예) "Odin"과 "odin", "바바 야가"와 "바바야가"가 같아집니다.
 * NFC: 한글이 "ㅎ+ㅏ+ㄴ"처럼 풀린 채 들어와도(macOS 파일 이름 등) "한" 한 글자로 모읍니다.
 */
export function normalize(text: string) {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, "");
}

// ── 한글 음절 다루기 ─────────────────────────────────────────────────
// 유니코드에서 한글 음절(가~힣)은 "초성 19 × 중성 21 × 종성 28"의 순서로 줄지어 있습니다.
// 그래서 (글자 번호 - '가'의 번호)를 588(=21×28)로 나누면 초성 순서가, 28로 나눈 나머지가 종성(받침) 순서가 나옵니다.

/** '가'의 번호 */
const SYLLABLE_START = 0xac00;
/** '힣'의 번호 */
const SYLLABLE_END = 0xd7a3;
/** 초성 하나에 딸린 음절 수(중성 21 × 종성 28) */
const SYLLABLES_PER_CHOSEONG = 588;
/** 같은 초성·중성에 딸린 음절 수(종성 없음 + 종성 27) */
const SYLLABLES_PER_JUNGSEONG = 28;
/** 초성 순서대로의 호환용 자모 (ㄱ ㄲ ㄴ …). 자판으로 치는 낱자가 이 글자들입니다. */
const CHOSEONG = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";

const isSyllable = (code: number) => code >= SYLLABLE_START && code <= SYLLABLE_END;
const isConsonantJamo = (char: string) => CHOSEONG.includes(char);

/** 한글 음절의 초성(호환용 자모)을 돌려줍니다. 음절이 아니면 null입니다. 예) "오" → "ㅇ" */
function choseongOf(char: string) {
  const code = char.charCodeAt(0);
  return isSyllable(code)
    ? CHOSEONG[Math.floor((code - SYLLABLE_START) / SYLLABLES_PER_CHOSEONG)]
    : null;
}

/**
 * 검색어 한 글자가 대상 한 글자와 맞는지 봅니다.
 * - 같은 글자면 맞습니다.
 * - 초성만 쓴 글자(ㅇ)는 그 초성으로 시작하는 음절(오)과 맞습니다.
 * - 검색어의 마지막 글자가 받침 없는 음절이면(디) 받침만 다른 음절(딘)과도 맞습니다.
 *   한글은 "오디"까지 친 순간에는 아직 "오딘"이 아니므로, 입력하는 중에도 결과가 끊기지 않게 하려는 것입니다.
 */
function charMatches(query: string, target: string, isLast: boolean) {
  if (query === target) return true;
  if (isConsonantJamo(query)) return choseongOf(target) === query;
  // 받침 규칙은 마지막 글자에만 적용합니다.
  if (!isLast) return false;
  const queryCode = query.charCodeAt(0);
  const targetCode = target.charCodeAt(0);
  if (!isSyllable(queryCode) || !isSyllable(targetCode)) return false;
  // '가'에서 몇 번째 음절인지
  const q = queryCode - SYLLABLE_START;
  const t = targetCode - SYLLABLE_START;
  // 28로 나눈 나머지가 0이면 받침이 없습니다.
  const hasFinal = q % SYLLABLES_PER_JUNGSEONG !== 0;
  // 28로 나눈 몫이 같으면 초성·중성이 같은 음절입니다(받침만 다름).
  return (
    !hasFinal && Math.floor(q / SYLLABLES_PER_JUNGSEONG) === Math.floor(t / SYLLABLES_PER_JUNGSEONG)
  );
}

/**
 * 원래 글에서 검색어와 맞은 자리를 [시작, 끝) 으로 돌려줍니다. 맞은 곳이 없거나 검색어가 비었으면 null입니다.
 * 돌려주는 숫자는 `text.normalize("NFC")`의 자리입니다(대부분의 글은 이미 NFC라 원래 글과 같습니다).
 *
 * 찾을 때는 띄어쓰기와 대소문자를 무시하지만(normalize), 화면에 강조하려면 "원래 글의 몇 번째부터 몇 번째까지"가
 * 필요합니다. 그래서 공백을 뺀 글자마다 원래 자리를 함께 적어 두고, 맞은 글자들의 첫 자리와 끝 자리를 돌려줍니다.
 * 예) matchRange("바바 야가", "바야") → [1, 4]  ("바 야"가 맞음)
 */
export function matchRange(text: string, query: string): [start: number, end: number] | null {
  const needle = [...normalize(query)];
  if (needle.length === 0) return null;
  const source = text.normalize("NFC");
  /** 공백이 아닌 글자와 그 글자의 원래 자리(시작, 끝). 이모지처럼 두 칸짜리 글자도 있어 끝을 따로 적습니다. */
  const chars: { char: string; start: number; end: number }[] = [];
  let offset = 0;
  for (const char of source) {
    // \s: 띄어쓰기·탭·줄바꿈. 찾을 때는 없는 셈 치지만 자리는 세어야 합니다.
    if (!/\s/.test(char)) {
      chars.push({ char: char.toLowerCase(), start: offset, end: offset + char.length });
    }
    offset += char.length;
  }
  for (let from = 0; from + needle.length <= chars.length; from += 1) {
    const hit = needle.every((char, index) =>
      charMatches(char, chars[from + index]?.char ?? "", index === needle.length - 1),
    );
    // 맞은 첫 글자의 시작부터 마지막 글자의 끝까지
    const first = chars[from];
    const last = chars[from + needle.length - 1];
    if (hit && first && last) return [first.start, last.end];
  }
  return null;
}

/** 정규화한 대상 글에 정규화한 검색어가 (초성·입력 중인 글자를 고려해) 들어 있는지 봅니다. */
export function includesKorean(target: string, needle: string) {
  // [...글자]: 글자를 한 자씩 배열로 나눕니다(이모지처럼 두 칸짜리 글자도 한 자로 나눕니다).
  const chars = [...needle];
  const text = [...target];
  // 대상의 각 자리에서 시작해 검색어 길이만큼 차례로 맞춰 봅니다.
  for (let start = 0; start + chars.length <= text.length; start += 1) {
    if (
      chars.every((char, index) =>
        // 반복 조건(start + chars.length <= text.length) 덕분에 이 자리는 항상 범위 안입니다.
        charMatches(char, text[start + index] ?? "", index === chars.length - 1),
      )
    )
      return true;
  }
  return false;
}
