import type { CSSProperties, ReactNode } from "react";

/** 브라우저가 fieldset에 기본으로 주는 테두리와 여백을 없앱니다. */
const FIELDSET_STYLE: CSSProperties = { border: 0, margin: 0, padding: 0 };
/** 묶음 이름(legend)을 다른 칸의 레이블과 같은 크기·굵기로 맞춥니다. 값은 Radix Themes의 CSS 변수입니다. */
const LEGEND_STYLE: CSSProperties = {
  padding: 0,
  marginBottom: "var(--space-2)",
  fontSize: "var(--font-size-2)",
  fontWeight: "var(--font-weight-medium)",
};
const ERROR_STYLE: CSSProperties = { color: "var(--red-11)", marginTop: "var(--space-2)" };

type FieldGroupProps = {
  /** 묶음의 이름. 화면 낭독기가 안의 체크박스·라디오를 읽을 때 함께 알려 줍니다. */
  legend: string;
  /** 오류 문장의 id를 만드는 데 쓰는 칸 이름. 오류를 보여 줄 묶음에만 넘깁니다. */
  name?: string;
  error?: string;
  children: ReactNode;
};

/**
 * 체크박스나 라디오처럼 "여러 입력이 한 질문"인 칸의 묶음입니다.
 * 입력 하나에는 <label>을 쓰지만, 여러 입력의 공통 이름은 <fieldset> + <legend>로 줍니다(KWCAG 7.3.2 레이블 제공).
 * 유물·작품 폼이 같은 모양을 따로 갖고 있던 것을 모았습니다.
 */
export function FieldGroup({ legend, name, error, children }: FieldGroupProps) {
  // 오류가 있을 때만 id를 만들어 묶음과 이어 줍니다.
  const errorId = error && name ? `${name}-error` : undefined;
  return (
    <fieldset style={FIELDSET_STYLE} aria-describedby={errorId}>
      <legend style={LEGEND_STYLE}>{legend}</legend>
      {children}
      {error && (
        <p id={errorId} style={ERROR_STYLE}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
