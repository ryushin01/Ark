import styles from "./VisuallyHidden.module.css";

import type { ReactNode } from "react";

/**
 * 화면에는 보이지 않고 화면 낭독기만 읽는 글입니다.
 * `display: none`으로 숨기면 화면 낭독기도 읽지 못하므로, CSS로 1px 크기에 잘라 넣는 방식으로 숨깁니다.
 * 예) 아이콘만 있는 링크에 "출처"라는 말을 덧붙일 때 씁니다.
 */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className={styles.hidden}>{children}</span>;
}
