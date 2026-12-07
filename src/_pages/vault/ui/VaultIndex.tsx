// 버튼으로 대화상자를 여닫으므로 클라이언트 컴포넌트입니다.
"use client";

import { useRef } from "react";
import Link from "next/link";

import styles from "./VaultChrome.module.css";

/** 전시 목록의 한 묶음(신화 계열 하나)에 필요한 값 */
export type IndexGroup = {
  key: string;
  label: string;
  relics: { slug: string; name: string; no: string }[];
};

/**
 * 오른쪽 위의 '전시 목록'입니다. 누르면 신화 계열별 전체 목록을 모달로 엽니다.
 * 네이티브 <dialog>의 showModal()을 쓰면 초점 가두기, Esc로 닫기, 뒤 화면 막기를 브라우저가 해 주고,
 * 닫으면 초점이 연 버튼으로 돌아옵니다. 그래서 열림 여부를 state로 들고 있을 필요가 없습니다.
 */
export function VaultIndex({ groups, total }: { groups: IndexGroup[]; total: number }) {
  // <dialog> 요소를 가리키는 상자. 여닫는 함수(showModal, close)를 부르는 데 씁니다.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        className={styles.menuLead}
        // 이 버튼이 대화상자를 연다는 것을 보조기기에 알립니다.
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        전시 목록
      </button>
      <dialog ref={dialogRef} className={styles.index} aria-labelledby="vault-index-title">
        <div className={styles.indexTop}>
          <h2 id="vault-index-title" className={styles.indexTitle}>
            전시 목록 <span className={styles.indexCount}>{total}</span>
          </h2>
          <button type="button" className={styles.indexClose} onClick={close}>
            닫기
          </button>
        </div>
        <nav aria-labelledby="vault-index-title" className={styles.indexGroups}>
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`vault-group-${group.key}`}>
              <h3 id={`vault-group-${group.key}`} className={styles.groupTitle}>
                {group.label} <span className={styles.indexCount}>{group.relics.length}</span>
              </h3>
              <ol className={styles.indexList}>
                {group.relics.map((relic) => (
                  <li key={relic.slug}>
                    <Link
                      href={`/vault/${relic.slug}`}
                      className={styles.indexLink}
                      // 링크로 이동할 때 대화상자를 닫아, 뒤로 돌아왔을 때 열린 채 남지 않게 합니다.
                      onClick={close}
                    >
                      <span className={styles.indexNo} lang="en">
                        N°{relic.no}
                      </span>
                      {relic.name}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </nav>
      </dialog>
    </>
  );
}
