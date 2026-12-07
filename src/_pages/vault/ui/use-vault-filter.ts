// 브라우저의 주소를 읽고 고치는 훅이라 클라이언트에서만 씁니다.
"use client";

// useSyncExternalStore: React 밖의 값(여기서는 주소)을 구독해 화면과 맞춥니다.
import { useSyncExternalStore } from "react";

import { type Filterable, parseFilter, toSearch, type VaultFilter } from "../model/filter";

/** 우리가 주소를 바꿨을 때 스스로 알리는 이벤트의 이름입니다. replaceState는 아무 이벤트도 일으키지 않아 직접 만듭니다. */
const FILTER_EVENT = "ark:vault-filter";

/**
 * 주소가 바뀌는 두 경우(우리가 고침, 뒤로·앞으로 가기)를 듣다가 React가 준 onChange를 부릅니다.
 * 돌려주는 함수는 구독을 끊는 함수입니다.
 */
function subscribe(onChange: () => void) {
  // AbortController 하나로 두 리스너를 한꺼번에 뗍니다.
  const controller = new AbortController();
  window.addEventListener(FILTER_EVENT, onChange, { signal: controller.signal });
  window.addEventListener("popstate", onChange, { signal: controller.signal });
  return () => controller.abort();
}

/** 브라우저에서 지금 주소의 검색 부분("?q=…")을 읽습니다. */
const getSearch = () => window.location.search;
/** 서버에서 그릴 때는 주소를 모르므로 빈 값(거르지 않음)으로 둡니다. */
const getServerSearch = () => "";

/**
 * 전시실 거르기 상태를 주소에서 읽고, 고치는 함수와 함께 돌려줍니다.
 * 상태를 useState가 아니라 "주소"에 두었기 때문에, 서로 떨어져 있는 전시 목록(대화상자)과 캔버스가
 * 값을 주고받는 통로 없이도 같은 상태를 봅니다. 둘 다 이 훅으로 같은 주소를 구독할 뿐입니다.
 *
 * items: 전시된 유물들. 여기에 있는 계열만 주소의 pantheon 값으로 인정합니다.
 */
export function useVaultFilter(items: readonly Filterable[]) {
  // 주소의 검색 부분을 구독합니다. 바뀌면 이 훅을 쓰는 컴포넌트가 다시 그려집니다.
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  const filter = parseFilter(
    search,
    items.map((item) => item.pantheon),
  );

  /** 상태의 일부만 바꿉니다. `Partial<VaultFilter>`: 칸을 모두 "있어도 되고 없어도 되게" 만든 타입 */
  const update = (patch: Partial<VaultFilter>) => {
    const next = toSearch({ ...filter, ...patch }, window.location.search);
    // replaceState: 기록을 쌓지 않아 뒤로 가기가 글자마다 멈추지 않습니다.
    // 첫 인자에 지금의 history.state를 그대로 넘겨 Next.js가 넣어 둔 값을 지킵니다.
    // 주소의 #유물(상세에서 돌아온 자리 표시)은 거르기를 바꾸는 순간 낡은 값이 되므로 붙이지 않습니다.
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}`);
    // 주소가 바뀌었다고 알립니다. 위 subscribe가 듣고 다시 그립니다.
    window.dispatchEvent(new Event(FILTER_EVENT));
  };

  return { filter, update };
}
