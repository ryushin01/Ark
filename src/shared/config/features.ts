/**
 * 기능 플래그: 코드는 이미 있지만 켜고 끌 수 있게 해 둔 스위치입니다.
 * - archive: 서브컬처 영향 아카이브. 작품 이미지의 저작권을 확인하기 전까지 꺼 둡니다.
 *   켜려면 환경 변수 NEXT_PUBLIC_FEATURE_ARCHIVE=true를 설정합니다.
 */
export const features = {
  // `NEXT_PUBLIC_`으로 시작하는 환경 변수는 빌드할 때 값이 코드에 그대로 박혀 브라우저에서도 읽을 수 있습니다.
  // (그래서 비밀값은 절대 이 접두사로 두지 않습니다.) 글자 "true"일 때만 켜집니다.
  archive: process.env.NEXT_PUBLIC_FEATURE_ARCHIVE === "true",
  // `as const`: 값이 바뀌지 않는 읽기 전용 객체로 만듭니다.
} as const;
