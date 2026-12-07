/**
 * 클래스 이름 여러 개를 띄어쓰기로 이어 붙입니다. 거짓인 값(false, null, undefined, "")은 건너뜁니다.
 * 예) cx(styles.root, isOpen && styles.open, className) → "root open 바깥에서-준-이름"
 * `조건 && 이름` 모양으로 "조건이 참일 때만 붙는 클래스"를 간단히 쓸 수 있습니다.
 * (`...names`는 나머지 매개변수입니다. 인자를 몇 개 넘기든 배열 하나로 받습니다.)
 */
export function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(" ");
}
