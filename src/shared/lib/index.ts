// shared/lib의 공개 API입니다. 브라우저와 서버 어디서든 쓸 수 있는 것만 여기로 내보냅니다.
// (서버에서만 쓰는 것은 index.server.ts에 따로 있습니다.)

// 자료 이미지의 타입과 변환 함수
export type { ArchiveImage, ImageCredit, ShownImage, ThumbImage } from "./archive-image";
export { formatCredit, hasKnownArtist, isAttributionFree, toShown, toThumb } from "./archive-image";
// CSS 변수를 style에 넣는 도우미
export { cssVars } from "./style/css-vars";
// 클래스 이름 이어 붙이기
export { cx } from "./style/cx";
// 어드민 폼의 입력 규칙과 결과 상태
export { fieldProps } from "./form/field-props";
export { optionalText, SLUG_PATTERN, slugField } from "./form/form-fields";
export {
  duplicateKeyError,
  fieldError,
  fieldErrorsState,
  formError,
  type FormState,
  type FormValues,
  INITIAL_FORM_STATE,
  readForm,
  splitList,
  splitParagraphs,
  toFieldErrors,
  withValues,
} from "./form/form-state";
export { useSubmitLock } from "./form/use-submit-lock";
// React가 넘겨받았는지, 화면에 들어왔는지, 움직임을 꺼야 하는지 알려 주는 훅
export { useHydrated } from "./hooks/use-hydrated";
export { useInView } from "./hooks/use-in-view";
export { isMotionOff, useMotionOff } from "./hooks/use-motion-off";
// 오류 수집(Sentry, 선택)
export { initMonitoring, reportError } from "./monitoring";
export { errorDigest } from "./monitoring/digest";
// 한글 찾기(초성·입력 중인 글자까지 맞춤)
export { includesKorean, matchRange, normalize } from "./text/korean-search";
// 그림이 없을 때 쓰는 이름 첫 글자
export { monogram } from "./text/monogram";
// 필름(작은 그림 줄)의 가로세로 비율
export { thumbRatio } from "./thumb-ratio";
// 번호를 두 자리로 맞추기
export { pad2 } from "./text/pad";
// 자료 그림 주소 고르기(원본 그대로 / 작은 그림)
export { skipsOptimization, smallSrc, tinySrc } from "./original-images";
// 주소의 검색 조건 읽기
export { firstParam } from "./search-params";
// 문장을 단어로 나누기
export { splitWords } from "./text/split-words";
