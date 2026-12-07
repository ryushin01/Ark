/** 이미지 업로드 제한입니다. 서버(Server Action)와 브라우저(파일 고르기)가 같은 값을 쓰도록 한곳에 둡니다. */
export const UPLOAD = {
  /** 올릴 수 있는 최대 크기(바이트). 서버 함수의 요청 본문 한도(4.5MB) 안에 들어오도록 4MB로 제한합니다. */
  maxBytes: 4 * 1024 * 1024,
  /** 받는 형식(MIME 타입). 파일 고르기 창의 accept에도 그대로 씁니다. */
  types: ["image/jpeg", "image/png", "image/webp"],
} as const;

/** 받는 형식 가운데 하나인지 확인합니다. 문자열 배열로 넓혀 비교해 타입 단언 없이 includes를 씁니다. */
const isAllowedType = (type: string) => {
  const allowed: readonly string[] = UPLOAD.types;
  return allowed.includes(type);
};

/**
 * 올릴 수 있는 이미지인지 확인합니다. 문제가 없으면 null, 있으면 사용자에게 보여 줄 안내 문장을 돌려줍니다.
 * 매개변수를 File 전체가 아니라 `{ size, type }`만 요구하게 해 두면 테스트에서 가짜 객체를 넣기 쉽습니다.
 */
export function describeUploadProblem(file: { size: number; type: string } | null | undefined) {
  // 파일을 고르지 않았거나 빈 파일이면
  if (!file || file.size === 0) return "이미지 파일을 골라 주세요.";
  // 받지 않는 형식이면
  if (!isAllowedType(file.type)) return "JPG, PNG, WebP 이미지만 올릴 수 있습니다.";
  // 너무 크면, 고른 파일의 크기를 함께 알려 줘 얼마나 줄여야 하는지 알 수 있게 합니다.
  if (file.size > UPLOAD.maxBytes) {
    // 바이트 → MB, 소수 첫째 자리까지
    const megabytes = (file.size / 1024 / 1024).toFixed(1);
    return `이미지는 4MB 이하로 올려 주세요. 고른 파일은 ${megabytes}MB입니다.`;
  }
  // 문제 없음
  return null;
}
