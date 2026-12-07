/**
 * 주소의 검색 조건 값 하나를 꺼냅니다.
 * Next.js는 `?saved=a&saved=b`처럼 같은 이름이 여러 번 오면 배열로, 한 번이면 문자열로 줍니다.
 * 화면에서는 값 하나만 필요하므로 배열이면 첫 값을 씁니다.
 */
export function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
