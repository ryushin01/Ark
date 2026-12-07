/**
 * 이름 앞의 관사·칭호를 찾는 정규식입니다(뒤의 of까지).
 * - ^: 맨 앞에서만, (?:…): 묶기만 하고 기억하지 않는 그룹, i: 대소문자 무시
 * 'An'처럼 이름의 일부일 수 있는 낱말은 넣지 않습니다.
 */
const LEADING = /^(?:the|king|queen|prince|princess|lady|lord|saint|st\.|sir)\s+(?:of\s+)?/i;

/**
 * 그림이 없을 때 새길 영문 이름 첫 글자를 고릅니다(신 카드의 기본 그림, 비밀 전시실의 빈 진열장).
 * "The Dagda" → D, "King Munmu" → M, "Princess of Nangnang" → N 처럼 관사·칭호로 시작하면 건너뛰고 이름의 첫 글자를 씁니다.
 */
export function monogram(name: string): string {
  // 앞뒤 공백을 지운 이름에서 시작합니다.
  let rest = name.trim();
  // 칭호가 여러 겹일 수 있어("The Lady of …") 더 벗겨지지 않을 때까지 되풀이합니다.
  for (;;) {
    // 맨 앞의 칭호 하나를 벗겨 봅니다.
    const next = rest.replace(LEADING, "");
    // 다 벗겨져 빈 글자가 되거나(이름이 칭호뿐) 더 벗길 것이 없으면 멈춥니다.
    if (!next || next === rest) break;
    rest = next;
  }
  // 남은 글자의 첫 글자를 대문자로. 남은 것이 없으면 원래 이름의 첫 글자를 씁니다.
  return (rest || name).charAt(0).toUpperCase();
}
