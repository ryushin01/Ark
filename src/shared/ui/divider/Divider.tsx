// 화면에 들어왔는지 지켜봐야 하므로 클라이언트 컴포넌트입니다.
"use client";

// useRef: 실제 DOM 요소를 가리키는 상자를 만듭니다.
import { useRef } from "react";

import { cx, useInView } from "@/shared/lib";

import styles from "./Divider.module.css";

/** 화면에 들어오면 왼쪽에서 오른쪽으로 펼쳐지는 1px 구분선입니다. 장식용이라 보조기기에는 숨깁니다. */
export function Divider({ className }: { className?: string }) {
  // 아래 div가 만들어지면 React가 이 상자에 그 요소를 넣어 줍니다.
  const ref = useRef<HTMLDivElement>(null);
  // 요소가 화면에 들어오면 true로 바뀌고, 컴포넌트가 다시 그려집니다.
  const isInView = useInView(ref);

  return (
    <div
      ref={ref}
      // 의미 없는 장식이라 화면 낭독기가 건너뛰게 합니다.
      aria-hidden="true"
      // 들어왔을 때만 inView 클래스가 붙어 CSS 전환이 시작됩니다.
      className={cx(styles.divider, isInView && styles.inView, className)}
    />
  );
}
