// 메뉴를 여닫고 지금 주소를 읽으므로 클라이언트 컴포넌트입니다.
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
// 지금 주소의 경로를 알려 주는 훅. 화면을 옮기면 값이 바뀝니다.
import { usePathname } from "next/navigation";

import { SITE } from "@/shared/config";
import { pad2 } from "@/shared/lib";
import { HandNote, HandScribble, Logo } from "@/shared/ui";

import { getNavItems } from "../model/nav";
import { PreferenceToggle } from "./PreferenceToggle";
import styles from "./SiteHeader.module.css";

/**
 * 사이트 머리글
 * - 넓은 화면: 양옆의 검은 세로 띠. 왼쪽은 로고(대체 텍스트는 사이트 이름)와 소개, 오른쪽은 메뉴와 화면 설정입니다.
 * - 작은 화면: 위쪽의 검은 띠
 * - 메뉴 버튼은 전체 화면 메뉴(모달 dialog)를 엽니다. dialog가 초점 가두기와 Esc 닫기를 처리합니다.
 * 세 모양(위 띠, 왼쪽 띠, 오른쪽 띠)을 모두 그려 두고 CSS가 화면 폭에 맞는 것만 보여 줍니다.
 */
export function SiteHeader() {
  const items = getNavItems();
  const pathname = usePathname();
  // <dialog> 요소를 가리키는 상자
  const dialogRef = useRef<HTMLDialogElement>(null);
  // showModal(): 모달로 엽니다(뒤 화면을 막고 초점을 가둠). 열림 여부는 브라우저가 기억하므로 state가 필요 없습니다.
  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  // 다른 화면으로 옮기면 메뉴를 닫습니다. (뒤로·앞으로 가기처럼 링크를 누르지 않고 옮긴 경우도 닫힙니다)
  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  return (
    <header>
      {/* 작은 화면: 위쪽 띠 */}
      <div className={styles.topBar}>
        <Link href="/" className={styles.topBrand}>
          <Logo label={SITE.name} className={styles.logo} />
        </Link>
        {/* aria-haspopup="dialog": 이 버튼이 대화상자를 연다는 것을 알립니다. */}
        <button type="button" className={styles.menuButton} aria-haspopup="dialog" onClick={open}>
          메뉴
        </button>
      </div>

      {/* 넓은 화면: 왼쪽 세로 띠 */}
      <div className={`${styles.rail} ${styles.left}`}>
        <Link href="/" className={`${styles.railLink} ${styles.railBrand}`}>
          <Logo label={SITE.name} className={styles.logo} />
        </Link>
        <p className={`${styles.vertical} ${styles.flip}`}>세계 신화 도서관</p>
      </div>

      {/* 넓은 화면: 오른쪽 세로 띠 */}
      <div className={`${styles.rail} ${styles.right}`}>
        <button
          type="button"
          className={`${styles.vertical} ${styles.railLink}`}
          aria-haspopup="dialog"
          onClick={open}
        >
          메뉴
        </button>
        <div className={styles.settings}>
          <PreferenceToggle name="motion" label="움직임" />
          <PreferenceToggle name="annotations" label="주석" />
        </div>
      </div>

      {/* 전체 화면 메뉴. 네이티브 <dialog>라 Esc로 닫히고, 닫으면 초점이 연 버튼으로 돌아갑니다. */}
      <dialog ref={dialogRef} className={`${styles.dialog} theme-dark`} aria-label="메뉴">
        <div className={styles.dialogInner}>
          <div className={styles.dialogTop}>
            <Link href="/" className={styles.dialogHome} onClick={close}>
              처음으로
            </Link>
            <button type="button" className={styles.closeButton} onClick={close}>
              닫기
            </button>
          </div>
          <nav aria-label="전체 화면 메뉴">
            <ol className={styles.dialogList}>
              {items.map((item, index) => (
                <li key={item.href} className={styles.dialogItem}>
                  {/* 같은 화면 안의 자리(/#figures)로 가는 링크는 경로가 바뀌지 않아 위 effect가 돌지 않으므로, 누를 때 직접 닫습니다. */}
                  <Link href={item.href} className={styles.dialogLink} onClick={close}>
                    <span className={styles.dialogNumber} aria-hidden="true">
                      ({pad2(index + 1)})
                    </span>
                    {item.label}
                    <HandScribble className={styles.scribble} />
                  </Link>
                  <HandNote className={styles.dialogNote}>{item.note}</HandNote>
                </li>
              ))}
            </ol>
          </nav>
          <div className={styles.dialogSettings}>
            <PreferenceToggle name="motion" label="움직임" />
            <PreferenceToggle name="annotations" label="주석" />
          </div>
        </div>
      </dialog>
    </header>
  );
}
