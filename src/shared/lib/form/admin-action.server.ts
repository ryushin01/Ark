// updateTag: 이름표(tag)가 붙은 캐시를 "지금 바로" 버리게 하는 Next.js 함수입니다. Server Action 안에서만 씁니다.
import { updateTag } from "next/cache";
// redirect: 다른 주소로 보냅니다. 부르면 예외를 던져 함수가 거기서 끝납니다.
import { redirect } from "next/navigation";

// 이 파일을 브라우저 번들이 가져오면 빌드가 실패하게 하는 안전장치입니다.
import "server-only";

/**
 * 어드민 저장·삭제를 마무리합니다. 공개 화면의 캐시를 바로 갱신하고 목록으로 돌아가 결과를 알립니다.
 * 예) finishAdminAction("figures", "/admin/figures", "saved", "odin") → /admin/figures?saved=odin
 * 반환 타입 never: "이 함수는 정상적으로 돌아오지 않는다"는 뜻입니다(redirect가 예외를 던지므로).
 * 덕분에 부른 쪽에서 이 뒤에 return을 쓰지 않아도 TypeScript가 흐름을 올바르게 이해합니다.
 */
export function finishAdminAction(
  tag: string,
  listPath: string,
  result: "saved" | "deleted",
  key: string,
): never {
  // 이 이름표로 캐시한 데이터(예: 신 목록)를 버려, 공개 화면이 새 내용을 보여 주게 합니다.
  updateTag(tag);
  // 주소에 넣는 값은 인코딩합니다(한글·특수문자가 주소를 깨지 않게).
  redirect(`${listPath}?${result}=${encodeURIComponent(key)}`);
}
