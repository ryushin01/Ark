import { cx } from "@/shared/lib";

import styles from "./Hand.module.css";

import type { ReactNode } from "react";

/** 악보에 연필로 적어 둔 듯한 주석입니다. 장식이라 보조기기에는 숨기고, 세로 띠의 주석 설정으로 끌 수 있습니다. */
export function HandNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={cx(styles.note, className)}>
      {children}
    </span>
  );
}

/** 아래 세 그림이 함께 쓰는 속성: 크기·자리를 정할 클래스를 밖에서 받습니다. */
type MarkProps = { className?: string };

/** 그림 공통 클래스(선 색·굵기·그려지는 애니메이션)에 밖에서 준 클래스를 더합니다. */
const mark = (className?: string) => cx(styles.mark, className);

// 아래 SVG들의 공통 사항
// - aria-hidden="true": 장식이라 화면 낭독기가 읽지 않습니다.
// - pathLength={1}: 선의 전체 길이를 1로 칩니다. CSS에서 stroke-dasharray/offset을 0~1로 움직여 "그려지는" 효과를 냅니다.
// - preserveAspectRatio="none": 비율을 지키지 않고 부모 크기에 맞춰 늘립니다.
// - vectorEffect="non-scaling-stroke": 그림이 늘어나도 선 굵기는 그대로 둡니다.

/** 손으로 그린 타원. 부모 크기에 맞춰 늘어납니다. */
export function HandCircle({ className }: MarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={mark(className)}
      viewBox="0 0 120 48"
      preserveAspectRatio="none"
      fill="none"
    >
      <path
        pathLength={1}
        vectorEffect="non-scaling-stroke"
        d="M92 5C60 1 18 5 6 20c-9 12 12 24 48 25 38 1 66-9 62-24C113 9 80 3 44 6"
      />
    </svg>
  );
}

/** 글자를 지나가는 낙서 선 */
export function HandScribble({ className }: MarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={mark(className)}
      viewBox="0 0 400 40"
      preserveAspectRatio="none"
      fill="none"
    >
      <path
        pathLength={1}
        vectorEffect="non-scaling-stroke"
        d="M2 26C60 14 120 12 190 18c50 4 110-6 150-10 22-2 34 2 20 8-30 12-120 18-200 16-40-1-60-6-30-10 60-8 170-6 268-12"
      />
    </svg>
  );
}

/** 아래를 가리키는 손글씨 화살표. 비율이 틀어지면 어색해서 이것만 비율을 지킵니다. */
export function HandArrow({ className }: MarkProps) {
  return (
    <svg aria-hidden="true" className={mark(className)} viewBox="0 0 60 44" fill="none">
      <path pathLength={1} d="M2 12C14 4 34 0 44 8c8 7 8 20 5 32M40 31l9 10 9-11" />
    </svg>
  );
}
