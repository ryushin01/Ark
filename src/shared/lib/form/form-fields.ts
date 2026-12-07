// zod: 값이 기대한 모양인지 검사하고, 통과하면 타입까지 보장해 주는 라이브러리입니다.
import { z } from "zod";

/**
 * 주소 이름(slug)의 모양: 영문 소문자·숫자를 하이픈으로 잇습니다. 예) zeus, final-fantasy
 * [a-z0-9]+ 로 시작하고, (?:-[a-z0-9]+)* 가 0번 이상 이어집니다. 그래서 "-zeus"나 "a--b"는 맞지 않습니다.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * 주소 이름 입력 칸의 검사 규칙을 만듭니다. example은 안내 문구에 넣을 예시입니다.
 * 상수가 아니라 "함수"로 둔 이유: 모듈을 불러오는 순간 스키마를 만들면 이 파일을 가져오는 공개 화면 번들에도
 * zod가 딸려 갑니다. 부를 때 만들면 실제로 쓰는 곳(어드민)에만 들어갑니다.
 */
export const slugField = (example: string) =>
  z
    .string()
    // 앞뒤 공백을 지운 뒤
    .trim()
    // 모양을 검사하고, 틀리면 이 문장을 오류로 돌려줍니다.
    .regex(
      SLUG_PATTERN,
      `주소 이름은 영문 소문자, 숫자, 하이픈(-)으로 입력해 주세요. 예) ${example}`,
    );

/** 비워 둘 수 있는 글자 칸의 규칙입니다. 앞뒤 공백을 지우고, 비었으면 null로 바꿉니다(DB에 빈 글자 대신 null을 넣으려고). */
export const optionalText = () =>
  z
    .string()
    .trim()
    // transform: 검사를 통과한 값을 다른 값으로 바꿉니다. 빈 글자("")는 거짓이라 null이 됩니다.
    .transform((value) => value || null);
