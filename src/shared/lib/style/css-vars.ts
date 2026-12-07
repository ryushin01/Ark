import type { CSSProperties } from "react";

/** CSS 변수 묶음의 모양입니다. 키는 반드시 `--`로 시작해야 합니다. 예) { "--i": 2, "--left": 20 } */
type CssVars = Record<`--${string}`, string | number | undefined>;

/**
 * CSS 변수(`--이름`)를 style 속성에 넣을 수 있는 객체로 만듭니다.
 * React의 CSSProperties 타입에는 `--이름` 키가 없어서, 그대로 쓰면 타입 오류가 나고 곳곳에 `as CSSProperties`를 붙이게 됩니다.
 * 이 함수 하나로 모아 두면 컴포넌트에서는 단언 없이 `style={cssVars({ "--i": index })}`처럼 쓸 수 있습니다.
 * 두 번째 인자로 평범한 스타일(aspectRatio 등)을 함께 넘길 수 있습니다.
 */
export function cssVars(vars: CssVars, style: CSSProperties = {}): CSSProperties {
  // 평범한 스타일 뒤에 변수를 펼쳐 한 객체로 합칩니다.
  return { ...style, ...vars };
}
