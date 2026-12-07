// 입력과 거르기(상태·이벤트)가 있어 클라이언트 컴포넌트입니다.
"use client";

// useId: 서버와 브라우저에서 똑같이 나오는 고유한 id를 만들어 줍니다(레이블과 입력 칸을 잇는 데 씁니다).
// useSyncExternalStore: React 밖의 값(여기서는 주소)을 구독해 화면과 맞춥니다.
import { useId, useSyncExternalStore } from "react";

import { FIGURE_KIND_LABEL, FIGURE_KINDS } from "@/entities/figure";
import { CONTINENT_LABEL, CONTINENTS } from "@/entities/pantheon";
import { FilterGroup } from "@/shared/ui";
import { FigureGrid } from "@/widgets/figure-grid";

import { findMatch, matches, type SearchItem, SORT_LABEL, sortItems, SORTS } from "../model/search";
import { parseSearch, type SearchState, toSearch } from "../model/url-state";
import styles from "./FigureSearch.module.css";

/** 우리가 주소를 바꿨을 때 스스로 알리는 이벤트의 이름입니다. replaceState는 아무 이벤트도 일으키지 않기 때문에 직접 만듭니다. */
const SEARCH_EVENT = "ark:search";

/**
 * 주소가 바뀌는 두 경우를 듣다가 React가 준 onChange를 부릅니다.
 * - SEARCH_EVENT: 이 화면이 직접 주소를 고쳤을 때
 * - popstate: 뒤로·앞으로 가기
 * 돌려주는 함수는 구독을 끊는 함수입니다.
 */
function subscribe(onChange: () => void) {
  window.addEventListener(SEARCH_EVENT, onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(SEARCH_EVENT, onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/** 브라우저에서 지금 주소의 검색 부분("?q=…")을 읽습니다. */
const getSearch = () => window.location.search;
/** 서버에서 그릴 때는 주소를 모르므로 빈 값(거르지 않음)으로 둡니다. */
const getServerSearch = () => "";

/**
 * 신·인물 찾기
 * 입력하는 대로 목록을 거르고, 결과 개수를 화면 낭독기에 알립니다. 초성(ㅈㅇㅅ)과 입력하는 중인 글자(오디 → 오딘)로도 찾습니다.
 * 왜 찾아졌는지 보이도록 맞은 글자를 강조하고, 카드에 보이지 않는 글(영역·유물 등)에서 찾았으면 그 글을 한 줄 덧붙입니다.
 * 검색어와 거르기, 정렬은 주소(?q=&continent=&kind=&sort=)에 남겨, 결과를 공유하거나 뒤로 가기로 돌아올 수 있습니다.
 * 자바스크립트가 없으면 거르지 않은 전체 목록이 보입니다.
 *
 * 상태를 useState가 아니라 "주소"에 둔 것이 핵심입니다. 주소가 유일한 원본이고, 화면은 주소를 읽어 그립니다.
 */
export function FigureSearch({ items }: { items: SearchItem[] }) {
  const inputId = useId();
  const hintId = useId();
  // 주소의 검색 부분을 구독합니다. 바뀌면 이 컴포넌트가 다시 그려집니다.
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  // 글자를 상태로 풀어 냅니다.
  const { query, continent, kind, sort } = parseSearch(search);

  /** 상태의 일부만 바꿉니다. `Partial<SearchState>`: SearchState의 칸을 모두 "있어도 되고 없어도 되게" 만든 타입 */
  const update = (patch: Partial<SearchState>) => {
    // 지금 상태 위에 바꿀 부분을 덮어써 새 주소를 만듭니다.
    const next = toSearch({ query, continent, kind, sort, ...patch }, window.location.search);
    // pushState가 아니라 replaceState: 기록을 쌓지 않아 뒤로 가기가 글자마다 멈추지 않습니다.
    // 첫 인자에 지금의 history.state를 그대로 넘겨 Next.js가 넣어 둔 값을 지킵니다.
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}`);
    // 주소가 바뀌었다고 알립니다. 위 subscribe가 듣고 다시 그립니다.
    window.dispatchEvent(new Event(SEARCH_EVENT));
  };

  // ── 거르기 ──
  // 검색어에 맞는 사람들
  const byQuery = items.filter((item) => matches(item, query));
  // 대륙·분류 조건. "all"이면 모두 통과합니다.
  const inContinent = (item: SearchItem) => continent === "all" || item.continent === continent;
  const ofKind = (item: SearchItem) => kind === "all" || item.kind === kind;
  // 화면에 보여 줄 사람들: 세 조건을 모두 만족
  const filtered = byQuery.filter((item) => inContinent(item) && ofKind(item));
  // 고른 방식으로 정렬하고, 카드마다 "어디에서 맞았는지"를 붙입니다. 검색어가 없으면 match는 null입니다.
  const shown = sortItems(filtered, sort).map((item) => ({
    ...item,
    match: findMatch(item, query),
  }));
  // 각 버튼의 개수는 "다른 거르기만 적용한 상태"에서 셉니다.
  // 대륙 버튼의 숫자는 분류만 적용한 목록에서, 분류 버튼의 숫자는 대륙만 적용한 목록에서 세야
  // "이 버튼을 누르면 몇 명이 나오는지"가 됩니다.
  const byKind = byQuery.filter(ofKind);
  const byContinent = byQuery.filter(inContinent);
  const continentOptions = [
    { value: "all" as const, label: "전체", count: byKind.length },
    ...CONTINENTS.map((value) => ({
      value,
      label: CONTINENT_LABEL[value],
      count: byKind.filter((item) => item.continent === value).length,
    })),
  ];
  const kindOptions = [
    { value: "all" as const, label: "전체", count: byContinent.length },
    ...FIGURE_KINDS.map((value) => ({
      value,
      label: FIGURE_KIND_LABEL[value],
      count: byContinent.filter((item) => item.kind === value).length,
    })),
  ];

  return (
    <>
      {/* <search>: "여기가 찾기 영역"이라고 알리는 HTML 요소입니다. 화면 낭독기가 이 영역으로 바로 건너올 수 있습니다. */}
      <search className={styles.search}>
        {/* Enter를 눌러도 화면을 새로 고치지 않게 기본 제출을 막습니다(입력하는 대로 이미 걸러지므로). */}
        <form onSubmit={(event) => event.preventDefault()}>
          <label htmlFor={inputId} className={styles.label}>
            이름·별칭·영역·유물로 찾기
          </label>
          <input
            id={inputId}
            type="search"
            // 값은 주소에서 읽고, 바뀌면 주소를 고칩니다(제어 입력).
            value={query}
            onChange={(event) => update({ query: event.target.value })}
            // 아래 안내 문장을 이 입력 칸의 설명으로 잇습니다.
            aria-describedby={hintId}
            autoComplete="off"
            className={styles.input}
          />
          <p id={hintId} className={styles.hint}>
            예: 천둥, 바다, Odin, 그리스, 영웅, 묠니르. 초성(ㅈㅇㅅ)으로도 찾습니다.
          </p>
        </form>
        <FilterGroup
          label="대륙으로 거르기"
          options={continentOptions}
          value={continent}
          onChange={(value) => update({ continent: value })}
        />
        <FilterGroup
          label="분류로 거르기"
          options={kindOptions}
          value={kind}
          onChange={(value) => update({ kind: value })}
        />
        {/* 정렬에는 개수가 뜻이 없어 count 없이 이름만 넘깁니다. */}
        <FilterGroup
          label="정렬"
          options={SORTS.map((value) => ({ value, label: SORT_LABEL[value] }))}
          value={sort}
          onChange={(value) => update({ sort: value })}
        />
      </search>

      {/* role="status": 결과 개수가 바뀌면 화면 낭독기가 읽어 줍니다. */}
      <p className={styles.count} role="status">
        {shown.length > 0
          ? `신과 인물 ${shown.length}명`
          : "찾는 신이 없습니다. 다른 이름이나 영역으로 찾아 보세요."}
      </p>
      {/* 넓은 화면은 한 줄에 3장이라 첫 줄을 바로 받습니다. */}
      <FigureGrid figures={shown} eagerCount={3} />
    </>
  );
}
