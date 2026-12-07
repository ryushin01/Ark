import type { FormState, FormValues } from "./form-state";

/**
 * 어드민 폼의 입력 칸에 펼쳐 넣을 속성(name, defaultValue, error)을 만들어 주는 함수를 돌려줍니다.
 * 여섯 개의 폼이 똑같이 쓰던 코드를 한곳에 모았습니다.
 *
 * 쓰는 법:
 *   const field = fieldProps(state, 처음 값);
 *   <TextInput {...field("name")} label="이름" />
 *
 * - 값: 한 번이라도 보냈으면 서버가 돌려준 "방금 입력한 값"(state.values), 아니면 처음 값을 씁니다.
 *   그래서 검사에 걸려도 입력한 내용이 사라지지 않습니다.
 * - 오류: 그 칸의 오류 문장 가운데 첫 번째만 보여 줍니다.
 */
export function fieldProps(state: FormState, initial: FormValues) {
  const values = state.values ?? initial;
  // 함수를 돌려주는 함수입니다. 돌려준 함수는 바깥의 values·state를 계속 기억합니다(클로저).
  return (name: string) => ({
    name,
    // 여러 값을 가진 칸(체크박스)은 이 함수로 다루지 않으므로 글자로 바꿔 넣습니다.
    defaultValue: String(values[name] ?? ""),
    error: state.fieldErrors?.[name]?.[0],
  });
}
