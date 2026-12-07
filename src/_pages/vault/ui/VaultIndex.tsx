// 버튼으로 대화상자를 여닫고 입력으로 목록을 거르므로 클라이언트 컴포넌트입니다.
"use client";

// useId: 서버와 브라우저에서 똑같이 나오는 고유한 id를 만들어 줍니다(레이블과 입력 칸을 잇는 데 씁니다).
import { useId, useRef } from "react";
import Link from "next/link";

import { RELIC_KIND_LABEL, RELIC_KINDS } from "@/entities/relic";

import { isFiltering, matchesFilter, matchesQuery, NO_FILTER } from "../model/filter";
import { useVaultFilter } from "./use-vault-filter";
import styles from "./VaultChrome.module.css";

import type { CanvasTile } from "./VaultCanvas";

/** 전시 목록의 한 묶음(신화 계열 하나)의 열쇠와 이름. 묶음에 든 유물은 타일의 pantheon 값으로 찾습니다. */
export type IndexGroup = { key: string; label: string };

/**
 * 오른쪽 위의 '전시 목록'입니다. 누르면 신화 계열별 전체 목록을 모달로 열고, 그 안에서 찾고 거릅니다.
 * - 네이티브 <dialog>의 showModal()을 쓰면 초점 가두기, Esc로 닫기, 뒤 화면 막기를 브라우저가 해 주고,
 *   닫으면 초점이 연 버튼으로 돌아옵니다. 그래서 열림 여부를 state로 들고 있을 필요가 없습니다.
 * - 찾는 말·갈래·계열은 주소(?q=&kind=&pantheon=)에 둡니다. 캔버스(VaultCanvas)도 같은 주소를 읽어
 *   맞지 않는 타일을 어둡게 하므로, 목록에서 거른 결과를 닫은 뒤 캔버스에서 그대로 봅니다.
 *
 * tiles: 캔버스와 같은 배열을 그대로 받습니다(전시 순서대로). 서버가 같은 배열을 두 컴포넌트에 넘기면
 * React가 한 번만 실어 보내므로, 목록용 사본을 따로 만들지 않습니다.
 */
export function VaultIndex({ tiles, groups }: { tiles: CanvasTile[]; groups: IndexGroup[] }) {
  // <dialog> 요소를 가리키는 상자. 여닫는 함수(showModal, close)를 부르는 데 씁니다.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();
  const inputId = useId();
  const selectId = useId();
  const { filter, update } = useVaultFilter(tiles);
  const filtering = isFiltering(filter);

  // ── 거르기 ──
  // 화면에 보여 줄 유물: 세 조건(찾는 말·갈래·계열)을 모두 만족
  const shown = tiles.filter((tile) => matchesFilter(tile, filter));
  // 갈래 버튼의 숫자는 "갈래만 빼고" 거른 목록에서 셉니다. 그래야 "이 버튼을 누르면 몇 점이 나오는지"가 됩니다.
  const exceptKind = tiles.filter((tile) => matchesFilter(tile, { ...filter, kind: "all" }));
  const kindOptions = [
    { value: "all" as const, label: "전체", count: exceptKind.length },
    ...RELIC_KINDS.map((value) => ({
      value,
      label: RELIC_KIND_LABEL[value],
      count: exceptKind.filter((tile) => tile.kind === value).length,
    })),
  ];
  // 계열 고르기의 숫자도 같은 이유로 "계열만 빼고" 거른 목록에서 셉니다.
  const exceptPantheon = tiles.filter(
    (tile) =>
      (filter.kind === "all" || tile.kind === filter.kind) && matchesQuery(tile, filter.query),
  );
  const countIn = (key: string) => exceptPantheon.filter((tile) => tile.pantheon === key).length;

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
            전시 목록 <span className={styles.indexCount}>{tiles.length}</span>
          </h2>
          <button type="button" className={styles.indexClose} onClick={close}>
            닫기
          </button>
        </div>
        {/* <search>: "여기가 찾기 영역"이라고 알리는 HTML 요소입니다. 화면 낭독기가 이 영역으로 바로 건너올 수 있습니다. */}
        <search className={styles.filter}>
          {/* Enter(제출)는 대화상자를 닫아, 거른 결과를 캔버스에서 바로 보게 합니다. 화면을 새로 고치지는 않습니다. */}
          <form
            className={styles.filterForm}
            onSubmit={(event) => {
              event.preventDefault();
              close();
            }}
          >
            <label htmlFor={inputId} className={styles.filterLabel}>
              유물·지닌 이·계열로 찾기
            </label>
            <div className={styles.filterRow}>
              <input
                id={inputId}
                type="search"
                // 값은 주소에서 읽고, 바뀌면 주소를 고칩니다(제어 입력).
                value={filter.query}
                onChange={(event) => update({ query: event.target.value })}
                autoComplete="off"
                placeholder="예: 묠니르, 토르, ㅅㅂ"
                className={styles.filterInput}
              />
              <button type="submit" className={styles.filterButton}>
                캔버스에서 보기
              </button>
            </div>
          </form>
          <div className={styles.filterRow}>
            {/* role="group" + aria-label: 버튼들이 한 묶음이라는 것과 그 이름을 보조기기에 알립니다. */}
            <div role="group" aria-label="갈래로 거르기" className={styles.filterKinds}>
              {kindOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={styles.filterKind}
                  // 고른 버튼인지 보조기기에 알립니다. CSS도 이 값을 보고 테두리를 밝힙니다.
                  aria-pressed={filter.kind === option.value}
                  onClick={() => update({ kind: option.value })}
                >
                  {option.label} <span className={styles.filterCount}>{option.count}</span>
                </button>
              ))}
            </div>
            <div className={styles.filterSelect}>
              <label htmlFor={selectId} className={styles.filterLabel}>
                신화 계열
              </label>
              {/* 계열은 열 개가 넘어 버튼 대신 네이티브 <select>를 씁니다. 키보드·터치 조작을 브라우저가 맡습니다. */}
              <select
                id={selectId}
                className={styles.filterInput}
                value={filter.pantheon}
                onChange={(event) => update({ pantheon: event.target.value })}
              >
                <option value="all">모든 계열 ({exceptPantheon.length})</option>
                {groups.map((group) => (
                  <option key={group.key} value={group.key}>
                    {group.label} ({countIn(group.key)})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={styles.filterRow}>
            {/* role="status": 결과 개수가 바뀌면 화면 낭독기가 읽어 줍니다. */}
            <p role="status" className={styles.filterStatus}>
              {shown.length > 0
                ? `유물 ${shown.length}점`
                : "찾는 유물이 없습니다. 다른 이름이나 갈래로 찾아 보세요."}
            </p>
            {/* 거르는 중일 때만 보이는 "처음으로" 버튼 */}
            {filtering && (
              <button
                type="button"
                className={styles.filterButton}
                onClick={() => update(NO_FILTER)}
              >
                거르기 지우기
              </button>
            )}
          </div>
        </search>
        <nav aria-labelledby="vault-index-title" className={styles.indexGroups}>
          {groups.map((group) => {
            // 이 계열에 속하면서 거르기에 맞는 유물들. 타일이 전시 순서대로라 그대로 전시 순서입니다.
            const relics = shown.filter((tile) => tile.pantheon === group.key);
            // 맞는 유물이 없는 계열은 제목도 그리지 않습니다.
            if (relics.length === 0) return null;
            return (
              <section key={group.key} aria-labelledby={`vault-group-${group.key}`}>
                <h3 id={`vault-group-${group.key}`} className={styles.groupTitle}>
                  {group.label} <span className={styles.indexCount}>{relics.length}</span>
                </h3>
                <ol className={styles.indexList}>
                  {relics.map((relic) => (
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
            );
          })}
        </nav>
      </dialog>
    </>
  );
}
