// 눌러서 설정을 바꾸므로 클라이언트 컴포넌트입니다.
"use client";

import { HandCircle } from "@/shared/ui";

import { type Preference, usePreference } from "../model/preferences";
import styles from "./SiteHeader.module.css";

/** 세로 띠의 켬·끔 설정 버튼입니다. 현재 상태에 손으로 그린 타원을 두릅니다. */
export function PreferenceToggle({ name, label }: { name: Preference; label: string }) {
  const [isOn, toggle] = usePreference(name);
  return (
    // aria-pressed: 눌린(켜진) 상태를 화면 낭독기에 알립니다. "움직임, 토글 버튼, 눌림"처럼 읽힙니다.
    <button type="button" className={styles.toggle} aria-pressed={isOn} onClick={toggle}>
      {label}
      {/* 켬·끔 글자와 타원은 눈으로 보는 표시입니다. 상태는 위의 aria-pressed가 이미 알려 주므로 숨깁니다. */}
      <span className={styles.toggleStates} aria-hidden="true">
        <span className={styles.toggleState}>
          {isOn && <HandCircle className={styles.toggleCircle} />}켬
        </span>
        <span className={styles.toggleState}>
          {!isOn && <HandCircle className={styles.toggleCircle} />}끔
        </span>
      </span>
    </button>
  );
}
