import Link from "next/link";

import styles from "./NotFoundPage.module.css";

/** 없는 주소로 들어왔을 때의 화면입니다. 코드에서 notFound()를 불렀을 때도 이 화면이 보입니다. */
export function NotFoundPage() {
  return (
    <section className={`${styles.page} px-global`} aria-labelledby="not-found-title">
      {/* 큰 숫자 404는 장식입니다. 뜻은 아래 제목이 전하므로 화면 낭독기에는 숨깁니다. */}
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 id="not-found-title" className={styles.title}>
        찾는 기록이 이 도서관에 없습니다.
      </h1>
      <p>주소가 바뀌었거나 아직 공개하지 않은 자료일 수 있습니다.</p>
      {/* 막다른 길이 되지 않게 돌아갈 곳을 줍니다. */}
      <Link href="/" className={styles.link}>
        처음 화면으로 가기
      </Link>
    </section>
  );
}
