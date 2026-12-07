/**
 * 숫자를 두 자리 글자로 만듭니다. 한 자리면 앞에 0을 채웁니다. 예) 3 → "03", 12 → "12"
 * 목록의 번호((01), [02] …)를 같은 폭으로 맞춰 줄이 가지런해 보이게 합니다.
 */
export function pad2(value: number) {
  return String(value).padStart(2, "0");
}
