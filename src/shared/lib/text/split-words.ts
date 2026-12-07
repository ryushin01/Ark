/**
 * 문장을 단어 단위로 나눕니다. 예) "신화의  계열" → ["신화의", "계열"]
 * - /\s+/: 공백(띄어쓰기·탭·줄바꿈)이 한 번 이상 이어진 곳을 기준으로 자릅니다.
 * - filter(Boolean): 맨 앞·뒤 공백 때문에 생기는 빈 문자열("")을 걸러 냅니다. 빈 문자열은 거짓으로 취급됩니다.
 */
export function splitWords(text: string) {
  return text.split(/\s+/).filter(Boolean);
}
