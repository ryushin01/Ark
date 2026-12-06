import styles from "./AdminLoadingPage.module.css";

/**
 * 어드민 화면 사이를 오갈 때 보이는 로딩 화면.
 * 위에서 흐르는 가는 선과 "불러오는 중" 글자로 알리고, 화면 낭독기에는 role="status"로 전합니다.
 */
export function AdminLoadingPage() {
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <span className={styles.bar} aria-hidden="true" />
      <p className={styles.label}>불러오는 중</p>
    </div>
  );
}
