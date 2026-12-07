// Next.js의 오류 경계(error.tsx)가 그리는 화면은 클라이언트 컴포넌트여야 합니다.
"use client";

import { useEffect } from "react";
import Link from "next/link";

import { errorDigest, reportError } from "@/shared/lib";

import styles from "./SiteErrorPage.module.css";

/** error: 잡힌 오류, retry: 실패한 부분을 다시 그려 보는 함수(Next.js가 넘겨줍니다) */
type ErrorPageProps = { error: unknown; retry: () => void };

/**
 * 공개 사이트 오류 화면
 * 데이터베이스가 잠시 응답하지 않을 때 등에 보입니다. 오류 내용은 보여 주지 않고(비밀이 새지 않게),
 * 서버 기록과 맞춰 볼 수 있는 식별자(digest)만 보여 줍니다.
 */
export function SiteErrorPage({ error, retry }: ErrorPageProps) {
  const digest = errorDigest(error);

  // 오류를 콘솔에 찍고 오류 수집(Sentry, 켜져 있을 때)으로 보냅니다.
  // 그리는 도중이 아니라 그린 뒤에 해야 하는 "바깥일"이라 effect에 둡니다. 같은 오류로는 한 번만 실행됩니다.
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);

  return (
    <section className={`${styles.page} px-global`} aria-labelledby="error-title">
      <h1 id="error-title" className={styles.title}>
        기록을 불러오지 못했습니다.
      </h1>
      {/* 무엇이 잘못됐는지보다 "어떻게 하면 되는지"를 알려 줍니다. */}
      <p>잠시 뒤 다시 시도해 주세요. 문제가 계속되면 처음 화면에서 다시 들어와 주세요.</p>
      {digest && <p className={styles.digest}>오류 식별자: {digest}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => retry()}>
          다시 시도
        </button>
        <Link href="/" className={styles.link}>
          처음 화면으로 가기
        </Link>
      </div>
    </section>
  );
}
