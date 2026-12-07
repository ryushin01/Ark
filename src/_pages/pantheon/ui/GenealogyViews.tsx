// 버튼으로 보기 방식을 바꾸는 상태가 있어 클라이언트 컴포넌트입니다.
"use client";

// Activity: 안의 화면을 "보이게/숨기게" 하는 React의 컴포넌트입니다(React 19.2부터).
// 조건부 렌더링(view === "list" && …)과 달리 숨긴 화면을 없애지 않고 display: none으로 감춰 두므로,
// 다시 보일 때 처음부터 그리지 않고 스크롤 위치 같은 상태도 남습니다. 숨겨진 쪽은 한가할 때 미리 그려 둡니다.
import { Activity, type ReactNode, useState } from "react";

import { FilterGroup } from "@/shared/ui";

import styles from "./GenealogyViews.module.css";

/** 보기 방식. 버튼의 순서와 이름입니다. */
const VIEWS = [
  { value: "list", label: "목록으로 보기" },
  { value: "diagram", label: "나무로 보기" },
] as const;
/** VIEWS에서 뽑아 낸 타입: "list" | "diagram" */
type View = (typeof VIEWS)[number]["value"];

/**
 * 계보의 두 보기(목록·나무) 가운데 하나를 고르게 합니다.
 * list와 diagram은 서버에서 이미 만든 화면입니다. 이 컴포넌트는 무엇을 보일지만 정하므로,
 * 브라우저로 내려가는 자바스크립트는 이 파일만큼뿐입니다.
 * 처음에는 목록입니다. 자바스크립트가 없으면 버튼을 숨기고(CSS) 목록만 보여 줍니다.
 */
export function GenealogyViews({ list, diagram }: { list: ReactNode; diagram: ReactNode }) {
  const [view, setView] = useState<View>("list");

  return (
    <>
      <div className={styles.switch}>
        {/* [...VIEWS]: as const로 만든 읽기 전용 배열을, FilterGroup이 받는 보통 배열로 복사해 넘깁니다. */}
        <FilterGroup label="계보 보기 방식" options={[...VIEWS]} value={view} onChange={setView} />
      </div>
      <Activity mode={view === "list" ? "visible" : "hidden"}>{list}</Activity>
      <Activity mode={view === "diagram" ? "visible" : "hidden"}>{diagram}</Activity>
    </>
  );
}
