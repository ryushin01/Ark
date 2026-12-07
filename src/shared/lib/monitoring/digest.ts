/**
 * Next.js가 서버 오류에 붙여 주는 digest(오류를 찾는 짧은 번호)를 꺼냅니다. 없으면 null입니다.
 * 운영에서는 서버 오류의 내용이 브라우저로 넘어오지 않고(비밀이 새지 않게) 이 번호만 옵니다.
 * 화면에 이 번호를 보여 주면, 서버 기록에서 같은 번호를 찾아 실제 오류를 확인할 수 있습니다.
 *
 * catch로 잡은 값은 무엇이든 될 수 있어 unknown으로 받습니다. 객체인지 → digest가 있는지를 차례로 확인하면
 * 타입 단언(as) 없이 `error.digest`를 읽을 수 있습니다.
 */
export function errorDigest(error: unknown): string | null {
  return typeof error === "object" && error !== null && "digest" in error
    ? String(error.digest)
    : null;
}
