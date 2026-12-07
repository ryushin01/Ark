import styles from "./AdminLoadingPage.module.css";

/**
 * 어드민 화면 사이를 오갈 때 보이는 로딩 화면입니다.
 * Next.js는 loading.tsx가 있으면 다음 화면의 데이터를 기다리는 동안 이 화면을 먼저 보여 줍니다(자동 Suspense).
 * 위에서 흐르는 가는 선과 "불러오는 중" 글자로 알리고, 화면 낭독기에는 role="status"로 전합니다.
 */
export function AdminLoadingPage() {
  return (
    // aria-live="polite": 하던 말을 끊지 않고 차례가 오면 "불러오는 중"을 읽습니다.
    <div className={styles.wrap} role="status" aria-live="polite">
      {/* 움직이는 선은 장식입니다. */}
      <span className={styles.bar} aria-hidden="true" />
      <p className={styles.label}>불러오는 중</p>
    </div>
  );
}
