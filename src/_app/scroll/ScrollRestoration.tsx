// 브라우저의 스크롤·기록(history)을 다루므로 클라이언트 컴포넌트입니다.
"use client";

// useEffect: 그린 뒤에 브라우저 쪽 일을 시작·정리
// useEffectEvent: effect 안에서 부르되 "항상 최신 값"을 읽는 함수를 만듭니다(React 19.2+)
// useRef: 다시 그려져도 유지되는 상자(바꿔도 다시 그리지 않음)
import { useEffect, useEffectEvent, useRef } from "react";
// 지금 주소의 경로(/figures/zeus 등)를 알려 주는 Next.js 훅입니다. 화면을 옮기면 값이 바뀝니다.
import { usePathname } from "next/navigation";
// 화면 전환이 진행 중인지 알려 주는 SSGOI 훅입니다.
import { useSsgoiTransition } from "@ssgoi/react";

// 스크롤 위치를 저장·복원하는 순수 함수들입니다.
import { isBackForwardLoad, loadedKey, loadScroll, saveScroll, scrollKey } from "./scroll-memory";

/** 화면 전환이 끝난 뒤에도 이 시간(ms)은 자리를 붙잡아 둡니다. 늦게 그려지는 내용이 높이를 바꿀 수 있어서입니다. */
const SETTLE_MS = 600;
/** 이 시간(ms)이 지나면 붙잡기를 그만둡니다. 내용이 끝내 짧아 그 자리까지 갈 수 없는 경우를 위한 안전장치입니다. */
const GIVE_UP_MS = 3000;
/** popstate(뒤로·앞으로) 뒤 경로가 바뀌어 다시 그려지기까지 걸리는 시간을 넉넉히 잡은 값(ms)입니다. */
const TRAVERSAL_WINDOW_MS = 1500;
/** 사용자가 직접 움직였다고 볼 입력들입니다. `as const`로 고정해 두면 이벤트 이름 오타를 타입이 잡아 줍니다. */
const USER_INPUT_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

/** "어디에 붙잡을지"를 그때그때 계산해 주는 함수의 모양입니다. 대상이 사라졌으면 undefined를 돌려줍니다. */
type ScrollTarget = () => number | undefined;

/** 세션 저장소를 돌려줍니다. 저장소 접근을 막아 둔 브라우저에서는 읽는 것만으로 예외가 나므로 try로 감쌉니다. */
const storage = () => {
  try {
    return window.sessionStorage;
  } catch {
    // 저장소가 없으면 기억 기능만 꺼지고 나머지는 그대로 동작합니다.
    return undefined;
  }
};

/** 주소의 `#` 뒤 이름에 해당하는 요소를 찾습니다. 없으면 null입니다. */
const hashTarget = () => {
  // "#%EC%8B%A0" 같은 인코딩을 풀고 맨 앞의 #을 떼어 냅니다.
  const id = decodeURIComponent(window.location.hash.slice(1));
  // 이름이 비어 있으면 찾지 않습니다.
  return id ? document.getElementById(id) : null;
};

/** 요소를 (CSS의 scroll-margin-top을 지켜) 화면 맨 위에 둘 때의 스크롤 위치를 계산합니다. */
const topOf = (element: HTMLElement) =>
  // 화면 위쪽에서 요소까지의 거리
  element.getBoundingClientRect().top +
  // + 지금까지 스크롤한 거리 = 문서 맨 위에서 요소까지의 거리
  window.scrollY -
  // - 머리글에 가리지 않게 띄워 둔 여백. 숫자로 바꾸지 못하면(NaN) 0으로 칩니다.
  (Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0);

/**
 * Next.js가 관리하는 기록 항목인지 알아봅니다.
 * Next는 history.state에 `__`로 시작하는 키를 넣어 둡니다. 반면 같은 화면 안의 `#` 링크(본문 바로가기, 목차)는
 * 브라우저가 상태 없이 새 항목을 만들기 때문에 이 키가 없습니다.
 */
const isAppHistoryEntry = (state: unknown) =>
  // 객체여야 하고(null 제외),
  typeof state === "object" &&
  state !== null &&
  // 그 안에 `__`로 시작하는 키가 하나라도 있어야 합니다.
  Object.keys(state).some((key) => key.startsWith("__"));

/**
 * 스크롤 위치 되돌리기. 화면에는 아무것도 그리지 않습니다.
 * - 뒤로·앞으로 가면 그 주소에서 보던 자리로 되돌립니다. Next(`cacheComponents`)는 이전 화면을 숨겨 두었다가 다시 보여 주므로
 *   대개 자리가 남지만, 같은 경로의 다른 화면(신 → 다른 신)이나 새로고침한 뒤에는 남지 않아 따로 기억합니다.
 * - 주소에 `#`이 붙은 채 화면을 열면 그 요소로 갑니다.
 * - 같은 화면 안의 `#` 이동은 브라우저에 맡깁니다(popstate가 일어나도 되돌리지 않음).
 * 어느 쪽이든 화면 전환(SSGOI)이 끝나기를 기다렸다가 자리를 잡고, 그사이 사용자가 직접 움직이면 멈춥니다.
 */
export function ScrollRestoration() {
  // 화면 전환 상태: "idle" 또는 "transitioning"
  const { status } = useSsgoiTransition();
  /**
   * "지금 전환 중인가"를 읽는 Effect Event입니다.
   * 아래의 큰 effect는 한 번만 설치하고 싶은데(의존성 []), 그 안의 함수들은 "최신" status를 알아야 합니다.
   * 예전에는 status를 ref에 옮겨 적는 effect를 하나 더 썼지만, useEffectEvent를 쓰면 이 함수가 불릴 때마다
   * 가장 최근 렌더의 status를 읽습니다. 그래서 의존성 배열에 넣을 필요도, 옮겨 적을 필요도 없습니다.
   */
  const isTransitioning = useEffectEvent(() => status === "transitioning");

  /** 자리 붙잡기를 시작하는 함수를 담는 상자입니다. 아래 큰 effect가 채우고, 맨 아래 `#` effect가 꺼내 씁니다. */
  const holdRef = useRef<((target: ScrollTarget) => void) | null>(null);
  /** 마지막으로 뒤로·앞으로 이동한 시각입니다. 그 직후의 경로 변화는 저장된 자리로 돌아가는 중이라 `#` 이동을 하지 않습니다. */
  const traversedAt = useRef(Number.NEGATIVE_INFINITY);

  // [effect 1] 스크롤 저장과 되돌리기. 의존성이 []라 화면에 붙을 때 한 번 설치하고 떠날 때 한 번 치웁니다.
  useEffect(() => {
    // 지금 붙잡고 있는 자리의 정보입니다. 붙잡고 있지 않으면 null입니다.
    // target: 붙잡을 위치 계산 함수, start: 시작 시각, idleSince: 전환이 끝나 가만히 있기 시작한 시각(0이면 아직)
    let holding: { target: ScrollTarget; start: number; idleSince: number } | null = null;
    // 붙잡기용으로 예약한 프레임 번호(취소하려고 기억)
    let holdFrame = 0;
    // 저장용으로 예약한 프레임 번호
    let saveFrame = 0;

    /** 붙잡기를 그만둡니다. */
    const stopHold = () => {
      // 상태를 비우고
      holding = null;
      // 예약해 둔 다음 프레임도 취소합니다.
      cancelAnimationFrame(holdFrame);
    };

    /** 매 프레임 불려, 목표 자리에서 벗어나 있으면 다시 그 자리로 옮깁니다. now는 브라우저가 넘겨주는 현재 시각(ms)입니다. */
    const step = (now: number) => {
      // 그사이 붙잡기가 풀렸으면 아무것도 하지 않습니다.
      if (!holding) return;
      // 목표 위치를 지금 다시 계산합니다(그림이 늦게 떠서 요소가 밀렸을 수 있습니다).
      const y = holding.target();
      // 대상이 사라졌거나 너무 오래 걸렸으면 포기합니다.
      if (y === undefined || now - holding.start >= GIVE_UP_MS) return stopHold();
      // 화면 전환 중이면 기다립니다. "가만히 있던 시간"도 처음부터 다시 셉니다.
      if (isTransitioning()) holding.idleSince = 0;
      else {
        // 전환이 끝난 첫 프레임이면 지금을 기준 시각으로 삼습니다.
        if (!holding.idleSince) holding.idleSince = now;
        // 목표와 1px 이상 어긋나 있으면 즉시(애니메이션 없이) 옮깁니다.
        if (Math.abs(window.scrollY - y) >= 1) {
          window.scrollTo({ top: y, left: 0, behavior: "instant" });
        }
      }
      // "다 됐다"의 조건: 전환이 끝난 뒤 SETTLE_MS 동안 지켜봤고, 지금 목표 자리에 있다.
      const settled =
        holding.idleSince > 0 &&
        now - holding.idleSince >= SETTLE_MS &&
        Math.abs(window.scrollY - y) < 1;
      // 다 됐으면 끝냅니다.
      if (settled) return stopHold();
      // 아니면 다음 프레임에 다시 확인합니다.
      holdFrame = requestAnimationFrame(step);
    };

    /** 주어진 자리를 붙잡기 시작합니다. */
    const hold = (target: ScrollTarget) => {
      // 이전에 붙잡던 것이 있으면 먼저 놓습니다.
      stopHold();
      // 새 붙잡기 상태를 만들고
      holding = { target, start: performance.now(), idleSince: 0 };
      // 다음 프레임부터 확인을 시작합니다.
      holdFrame = requestAnimationFrame(step);
    };
    // 다른 effect(아래의 `#` 처리)가 쓸 수 있게 상자에 넣어 둡니다.
    holdRef.current = hold;

    /** 지금 주소에 저장해 둔 자리가 있으면 그 자리를 붙잡습니다. */
    const restoreSaved = () => {
      const y = loadScroll(storage(), scrollKey(window.location));
      // 저장된 값은 변하지 않으므로 항상 같은 값을 돌려주는 함수를 넘깁니다.
      if (y !== undefined) hold(() => y);
    };

    /** 뒤로·앞으로 가기를 했을 때 */
    const onPopState = (event: PopStateEvent) => {
      // 앞서 붙잡던 자리(이전 화면의 위치)는 언제나 놓습니다.
      stopHold();
      // 이동 시각을 남깁니다. 아래 `#` effect가 이 값을 보고 저장된 자리를 존중합니다.
      traversedAt.current = performance.now();
      // 같은 화면 안의 # 이동이거나 그 기록으로 돌아온 경우는 브라우저가 맡으므로, Next의 기록일 때만 되돌립니다.
      if (isAppHistoryEntry(event.state)) restoreSaved();
    };

    /** 지금 스크롤 위치를 저장합니다. */
    const save = () => {
      // 자리를 붙잡는 중이거나 화면 전환 중의 위치는 "사용자가 보던 자리"가 아니므로 저장하지 않습니다.
      if (holding || isTransitioning()) return;
      saveScroll(storage(), scrollKey(window.location), window.scrollY);
    };
    /** 스크롤할 때마다 불립니다. 스크롤 이벤트는 매우 잦으므로 한 프레임에 한 번만 저장합니다. */
    const onScroll = () => {
      // 이미 예약한 저장이 있으면 취소하고
      cancelAnimationFrame(saveFrame);
      // 다음 프레임에 한 번만 저장합니다.
      saveFrame = requestAnimationFrame(save);
    };

    // AbortController 하나로 아래 리스너를 한꺼번에 뗄 수 있습니다. (removeEventListener를 일일이 부르지 않아도 됩니다)
    const controller = new AbortController();
    const { signal } = controller;
    // 뒤로·앞으로 가기
    window.addEventListener("popstate", onPopState, { signal });
    // 스크롤. passive: true는 "이 처리기는 스크롤을 막지 않는다"는 약속이라 브라우저가 기다리지 않고 바로 스크롤합니다.
    window.addEventListener("scroll", onScroll, { passive: true, signal });
    // 화면을 떠날 때(탭 닫기, 다른 사이트로 이동) 마지막 자리를 저장합니다.
    window.addEventListener("pagehide", save, { signal });
    // 사용자가 직접 움직이면 붙잡기를 멈춥니다. (사용자와 싸우지 않습니다)
    for (const type of USER_INPUT_EVENTS) {
      window.addEventListener(type, stopHold, { passive: true, signal });
    }

    // React가 화면을 넘겨받기 전에 뒤로·앞으로 갔으면(새로고침 직후 바로 뒤로 가기 등) popstate를 듣지 못했습니다.
    // 그래서 "지금 주소가 문서를 연 주소와 다르고 Next의 기록 항목이면" 그 이동이 있었다고 보고 저장된 자리로 되돌립니다.
    const loaded = loadedKey();
    const traversedBeforeMount =
      loaded !== undefined &&
      loaded !== scrollKey(window.location) &&
      isAppHistoryEntry(window.history.state);
    // popstate 처리기처럼 이동 시각을 먼저 남겨, 아래 `#` 처리가 저장된 자리 대신 # 대상을 붙잡지 않게 합니다.
    if (traversedBeforeMount) traversedAt.current = performance.now();
    // 뒤로·앞으로 가기로 문서를 새로 불러왔거나, 위의 경우면 저장된 자리로 되돌립니다.
    if (isBackForwardLoad() || traversedBeforeMount) restoreSaved();
    // React가 화면을 넘겨받기 전에 한 스크롤은 위 처리기가 듣지 못했으므로 지금 자리를 한 번 기록합니다.
    // (느린 기기에서 넘겨받기 전에 스크롤하고 바로 링크를 누르면 목록의 자리가 남지 않아, 새로고침한 뒤 뒤로 가면 맨 위로 갔습니다)
    // 위에서 되돌리기를 시작했으면 save가 건너뛰어, 브라우저가 잘라 되살린 자리로 저장값을 덮지 않습니다.
    save();

    // 정리 함수: 컴포넌트가 화면에서 사라질 때 불립니다.
    return () => {
      // 붙잡기를 멈추고
      stopHold();
      // 상자를 비우고
      holdRef.current = null;
      // 예약한 저장을 취소하고
      cancelAnimationFrame(saveFrame);
      // 걸어 둔 리스너를 모두 뗍니다.
      controller.abort();
    };
  }, []);

  // [effect 2] 화면을 열거나 다른 화면으로 옮겼을 때 주소에 #이 있으면 그 요소로 갑니다.
  const pathname = usePathname();
  useEffect(() => {
    // #이 없거나, 뒤로·앞으로 가기로 문서를 불러온 경우(저장된 자리가 우선)는 건너뜁니다.
    if (!window.location.hash || isBackForwardLoad()) return;
    // 방금 뒤로·앞으로 이동으로 이 화면에 돌아왔으면 저장된 자리를 지킵니다.
    if (performance.now() - traversedAt.current < TRAVERSAL_WINDOW_MS) return;
    // # 대상 요소의 위치를 붙잡습니다. 요소가 아직 없으면 undefined를 돌려줘 붙잡기가 끝납니다.
    holdRef.current?.(() => {
      const element = hashTarget();
      return element ? topOf(element) : undefined;
    });
    // 경로가 바뀔 때마다 다시 확인합니다.
  }, [pathname]);

  // 동작만 하는 컴포넌트라 그릴 것이 없습니다.
  return null;
}
