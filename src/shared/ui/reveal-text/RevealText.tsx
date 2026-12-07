// 화면에 들어왔는지 지켜봐야 하므로 클라이언트 컴포넌트입니다.
"use client";

// ElementType: "h1"이나 "p" 같은 태그 이름(또는 컴포넌트)의 타입
// Fragment: 여분의 요소 없이 묶어 주는 <>…</>의 정식 이름. key를 줘야 할 때는 이 이름으로 씁니다.
import { type ElementType, Fragment, type ReactNode, useRef } from "react";

import { cssVars, cx, splitWords, useInView } from "@/shared/lib";

import styles from "./RevealText.module.css";

/**
 * 속성 타입입니다. 공통 속성에 "둘 중 하나"인 부분을 `&`와 `|`로 붙였습니다(구별된 유니온).
 * mode가 "words"면 text는 반드시 문자열이어야 한다는 규칙을 타입으로 강제합니다.
 */
type RevealTextProps = {
  /** 렌더링할 요소. 제목이면 h1~h3, 본문이면 p */
  as?: ElementType;
  className?: string;
  id?: string;
} & (
  | {
      /** block: 문단 전체가 떠오릅니다. (본문) */
      mode?: "block";
      /** 보여 줄 문장. 낱말 하나에 글꼴을 따로 줄 수 있게 React 노드도 받습니다 (예: 브랜드 이름) */
      text: ReactNode;
    }
  | {
      /** words: 단어마다 아래에서 떠오릅니다. (제목처럼 짧고 큰 글) */
      mode: "words";
      /** 보여 줄 문장. 단어로 나누므로 문자열만 받습니다 */
      text: string;
    }
);

/**
 * 화면에 들어오면 글자가 떠오르는 텍스트입니다.
 * - 자바스크립트가 없거나 사용자가 동작 줄이기를 켰으면 처음부터 그대로 보입니다.
 * - 단어를 span으로 나눠도 공백을 남기므로 화면 낭독기는 문장을 그대로 읽습니다.
 * - 처음 열 때 화면에 보이는 글은 `EarlyReveal` 스크립트가 자바스크립트 번들을 기다리지 않고 바로 떠오르게 합니다.
 */
export function RevealText(props: RevealTextProps) {
  // `as: Tag = "p"`: as를 Tag라는 이름으로 꺼내고 기본값을 "p"로 둡니다. JSX에서 태그로 쓰려면 대문자로 시작해야 합니다.
  const { as: Tag = "p", className, id } = props;
  // 요소를 가리키는 상자. 어떤 태그가 올지 모르므로 가장 넓은 HTMLElement로 둡니다.
  const ref = useRef<HTMLElement>(null);
  // 화면에 들어오면 true
  const isInView = useInView(ref);
  // 단어 단위 모드인지. 아래에서 props.mode를 직접 비교해야 TypeScript가 text를 문자열로 좁혀 줍니다.
  const mode = props.mode ?? "block";

  return (
    <Tag
      ref={ref}
      id={id}
      // styles[mode]: 변수로 클래스를 고릅니다(styles.block 또는 styles.words).
      className={cx(styles.root, styles[mode], isInView && styles.inView, className)}
      // data-reveal: 첫 화면의 글은 React가 넘겨받기 전에 페이지 끝의 스크립트가 먼저 보이게 합니다(data-revealed를 붙임).
      data-reveal=""
      // 그 속성은 서버 HTML에 없으므로 "서버와 다르다"는 hydration 경고를 끕니다.
      suppressHydrationWarning
    >
      {props.mode === "words"
        ? // 단어마다 span 두 겹(가리개 mask + 움직이는 word)으로 감쌉니다.
          splitWords(props.text).map((word, index) => (
            // 같은 단어가 두 번 나올 수 있어 key에 순서를 함께 넣습니다. 이 목록은 순서가 바뀌지 않아 안전합니다.
            <Fragment key={`${word}-${index}`}>
              {/* 공백을 inline-block 밖에 두어야 접근 가능한 이름에서 단어가 붙지 않습니다. */}
              {index > 0 && " "}
              <span className={styles.mask}>
                {/* --i: 몇 번째 단어인지. CSS가 이 값으로 단어마다 조금씩 늦게 떠오르게 합니다. */}
                <span className={styles.word} style={cssVars({ "--i": index })}>
                  {word}
                </span>
              </span>
            </Fragment>
          ))
        : props.text}
    </Tag>
  );
}
