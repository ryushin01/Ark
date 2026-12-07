// 끌기·휠·키보드로 움직이는 캔버스라 클라이언트 컴포넌트입니다.
"use client";

// useMemo: 계산 결과를 기억해 두고, 재료가 바뀔 때만 다시 계산합니다.
import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";

import {
  cssVars,
  type ShownImage,
  skipsOptimization,
  smallSrc,
  useHydrated,
  useMotionOff,
} from "@/shared/lib";
import { SafeImage } from "@/shared/ui/safe-image";

import { CANVAS_START_X, layoutCanvas, placeCell } from "../model/canvas";
import { type Filterable, isFiltering, matchesFilter, NO_FILTER } from "../model/filter";
import { useVaultFilter } from "./use-vault-filter";
import styles from "./VaultCanvas.module.css";

/**
 * 캔버스 타일 하나에 필요한 값. 서버(VaultPage)가 골라 넘깁니다.
 * `& Filterable`: 거르기에 쓰는 값(갈래·계열·견줄 말)을 더합니다. 전시 목록(VaultIndex)도 이 타입을 그대로 씁니다.
 */
export type CanvasTile = Filterable & {
  slug: string;
  name: string;
  /** 전시 번호 (예: 004) */
  no: string;
  /** 그림이 없을 때 새길 영문 첫 글자 */
  glyph: string;
  image: ShownImage | null;
};

/** 넓은 화면의 첫 화면 범위(열 폭 단위). 이 안의 그림은 지연 로딩하지 않습니다. */
const FIRST_VIEW = { x: 4.4, y: 2.7 };
/** 첫 화면 가운데의 통째로 보이는 타일인지. 이런 타일의 그림을 가장 먼저 받습니다(LCP 후보). */
const isPriority = ({ x, y }: { x: number; y: number }) => x >= 0 && x < 3.6 && y >= 0 && y < 1.6;
/** 끌기와 클릭을 가르는 거리(px). 이보다 적게 움직였으면 클릭으로 봅니다. */
const DRAG_THRESHOLD = 6;
/** 방향키·버튼 한 번에 옮기는 거리(열 폭 단위) */
const STEP = 0.75;
/** 놓은 뒤 미끄러지는 속도가 프레임마다 줄어드는 비율(1에 가까울수록 오래 미끄러짐) */
const FRICTION = 0.92;
/** 목표 자리까지 프레임마다 다가가는 비율(클수록 빨리 따라붙음) */
const EASE = 0.16;
/** 화면 밖 이만큼(열 폭 단위)까지 들어온 타일의 그림은 미리 받습니다. */
const PRELOAD_MARGIN = 1;
/** 이보다 작은 차이는 "멈췄다"고 봅니다. */
const EPSILON = 1e-4;

/** 방향키마다 캔버스를 옮길 방향 [가로, 세로]. 오른쪽 키는 "오른쪽을 보고 싶다"이므로 캔버스는 왼쪽(-1)으로 갑니다. */
const ARROWS = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
} as const satisfies Record<string, readonly [number, number]>;
type ArrowKey = keyof typeof ARROWS;
/**
 * 누른 키가 방향키인지 확인하는 타입 가드. 통과하면 ARROWS[key]를 안전하게 읽을 수 있습니다.
 * `key in ARROWS`는 "toString"처럼 물려받은 이름에도 참이 되므로, 자기 것만 보는 Object.hasOwn을 씁니다.
 */
const isArrowKey = (key: string): key is ArrowKey => Object.hasOwn(ARROWS, key);

/** 화면 구석의 이동 버튼들: [이름, 방향키, 기호]. 키보드 초점 순서(위·왼쪽·아래·오른쪽)대로 적습니다. */
const PAD_BUTTONS = [
  ["위쪽", "ArrowUp", "↑"],
  ["왼쪽", "ArrowLeft", "←"],
  ["아래쪽", "ArrowDown", "↓"],
  ["오른쪽", "ArrowRight", "→"],
] as const;

/**
 * 비밀 전시실의 무한 캔버스
 * - 유물 타일을 열마다 높이가 다른 벽돌형으로 깔고, 끌기(관성)·휠·방향키·버튼으로 사방으로 움직입니다. 끝은 반대쪽과 이어집니다.
 * - 타일은 전시 순서대로 놓인 순서 있는 목록의 링크라, 화면 낭독기와 Tab으로 모두 닿습니다. 초점을 받은 타일은 화면 가운데로 옵니다.
 * - 첫 위치는 서버에서 CSS 변수(열 폭 단위)로 그려 두므로, 자바스크립트를 받기 전에도 같은 화면이 보입니다.
 * - 움직임을 끄면(동작 줄이기, 사이트 설정) 또는 자바스크립트가 없으면 CSS가 정적인 벽돌형 목록으로 바꾸고, 페이지를 그대로 스크롤합니다.
 * - 전시 목록에서 찾거나 거르면(주소의 ?q=&kind=&pantheon=) 맞지 않는 타일의 그림을 어둡게 가라앉히고, 맞는 첫 타일을 가운데로 옮깁니다.
 *
 * 구현의 핵심: 움직임은 React state가 아니라 "DOM 스타일을 직접" 바꿔 그립니다(requestAnimationFrame).
 * 프레임마다 state를 바꾸면 타일 수십 개를 React가 매번 다시 그려야 해서 버벅입니다.
 */
export function VaultCanvas({ tiles }: { tiles: CanvasTile[] }) {
  // 타일들의 자리. 타일 수가 바뀔 때만 다시 계산합니다(같은 객체를 유지해야 아래 effect도 다시 돌지 않습니다).
  const layout = useMemo(() => layoutCanvas(tiles.length), [tiles.length]);
  // 캔버스 전체(이벤트를 거는 곳)
  const stageRef = useRef<HTMLDivElement>(null);
  // 타일 요소들(<li>)의 목록. 순서가 tiles와 같습니다.
  const tileRefs = useRef<(HTMLLIElement | null)[]>([]);
  // "캔버스를 이만큼 옮겨라" 함수. effect 안에서 만들어지므로 상자에 넣어 버튼의 onClick이 꺼내 씁니다.
  const nudgeRef = useRef<(dx: number, dy: number) => void>(() => {});
  // "index번째 타일을 가운데로 옮겨라" 함수. 같은 이유로 상자에 넣어, 거르기가 바뀔 때 꺼내 씁니다.
  const centerRef = useRef<(index: number) => void>(() => {});
  const motionOff = useMotionOff();
  // 넘겨받은 뒤이고 움직임이 켜져 있을 때만 캔버스를 움직입니다.
  const active = useHydrated() && !motionOff;
  // 거르기 상태. 전시 목록(VaultIndex)이 주소를 고치면 이 컴포넌트도 다시 그려집니다.
  const { filter, update } = useVaultFilter(tiles);
  const filtering = isFiltering(filter);
  // 타일마다 거르기에 맞는지(tiles와 같은 순서). 거르지 않을 때는 모두 맞습니다.
  const matched = tiles.map((tile) => matchesFilter(tile, filter));
  const matchedCount = matched.filter(Boolean).length;
  // 맞는 첫 타일의 자리. 거르지 않거나 맞는 것이 없으면 -1입니다.
  const firstMatch = filtering ? matched.indexOf(true) : -1;

  useEffect(() => {
    const stage = stageRef.current;
    const elements = tileRefs.current;
    if (!active || !stage) return;

    // ── 움직임의 상태(React state가 아닌 평범한 변수) ──
    // 열 폭(px). 열 폭 단위의 값에 이것을 곱하면 화면의 px가 됩니다.
    let unit = elements[0]?.offsetWidth || 1;
    // 지금 그려진 자리(x, y)와 가려는 자리(target). 지금 자리가 목표를 부드럽게 따라갑니다.
    let x = CANVAS_START_X;
    let y = 0;
    let targetX = x;
    let targetY = y;
    // 끌다 놓았을 때의 속도(관성)
    let velocityX = 0;
    let velocityY = 0;
    // 예약한 프레임 번호. 0이면 멈춰 있는 상태입니다.
    let frame = 0;
    // 끌고 있는 포인터의 정보. 끌지 않으면 null
    let pointer: { id: number; x: number; y: number; moved: number } | null = null;
    // 끈 직후의 클릭을 막을지
    let suppressClick = false;
    // 캔버스의 크기(열 폭 단위). 어떤 타일이 화면 가까이 왔는지 가리는 데 씁니다.
    let viewWidth = stage.clientWidth / unit;
    let viewHeight = stage.clientHeight / unit;
    // 그림을 미리 받게 해 둔 타일의 번호. 한 번 처리한 타일은 다시 보지 않습니다.
    const preloaded = new Set<number>();

    /** 지금 자리(x, y)대로 모든 타일을 옮깁니다. */
    const render = () => {
      layout.cells.forEach((cell, index) => {
        const element = elements[index];
        if (!element) return;
        const position = placeCell(cell, layout, x, y);
        // translate3d는 레이아웃을 다시 계산하지 않고 GPU 합성으로만 움직입니다.
        element.style.transform = `translate3d(${position.x * unit}px, ${position.y * unit}px, 0)`;
        // 화면 바로 밖(한 열 이내)까지 온 타일의 그림을 미리 받습니다.
        // 브라우저의 지연 로딩(loading="lazy")은 보통 화면에 닿기 전에 미리 받지만, 이 캔버스처럼
        // overflow: clip으로 잘린 영역 안에서는 그 여유를 주지 않아 타일이 보인 뒤에야 받기 시작합니다.
        // 그래서 끌 때 가장자리 그림이 한 박자 늦게 떴습니다. loading을 eager로 바꾸면 브라우저가 바로 받습니다.
        if (
          !preloaded.has(index) &&
          position.x + 1 > -PRELOAD_MARGIN &&
          position.x < viewWidth + PRELOAD_MARGIN &&
          position.y + cell.height > -PRELOAD_MARGIN &&
          position.y < viewHeight + PRELOAD_MARGIN
        ) {
          preloaded.add(index);
          element.querySelector("img")?.setAttribute("loading", "eager");
        }
      });
    };

    /** 한 프레임의 움직임을 계산하고 그립니다. 멈출 때까지 스스로 다음 프레임을 예약합니다. */
    const tick = () => {
      frame = 0;
      // 손을 뗀 상태면 관성으로 목표를 더 밀고, 속도를 조금 줄입니다.
      if (!pointer) {
        targetX += velocityX;
        targetY += velocityY;
        velocityX *= FRICTION;
        velocityY *= FRICTION;
      }
      // 남은 거리의 일정 비율만큼 다가갑니다. 멀면 빠르게, 가까우면 천천히 움직여 부드럽게 멈춥니다.
      x += (targetX - x) * EASE;
      y += (targetY - y) * EASE;
      // 목표에 거의 닿았고 속도도 거의 없으면 멈춘 것입니다.
      const settled =
        Math.abs(targetX - x) < EPSILON &&
        Math.abs(targetY - y) < EPSILON &&
        Math.abs(velocityX) < EPSILON &&
        Math.abs(velocityY) < EPSILON;
      // 멈췄으면 남은 미세한 차이를 없애 정확히 목표에 둡니다.
      if (settled) {
        x = targetX;
        y = targetY;
      }
      render();
      // 아직 움직이거나 끌고 있으면 다음 프레임도 돕니다. 멈추면 예약하지 않아 배터리를 쓰지 않습니다.
      if (!settled || pointer) frame = requestAnimationFrame(tick);
    };
    /** 멈춰 있던 움직임을 깨웁니다. 이미 돌고 있으면 아무것도 하지 않습니다. */
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    /** 캔버스를 (dx, dy)만큼 옮깁니다(열 폭 단위). 방향키·버튼·초점 이동이 씁니다. */
    const nudge = (dx: number, dy: number) => {
      // 미끄러지던 관성은 끄고
      velocityX = 0;
      velocityY = 0;
      // 목표만 옮기면 tick이 부드럽게 따라갑니다.
      targetX += dx;
      targetY += dy;
      wake();
    };
    nudgeRef.current = nudge;

    /** index번째 타일을 화면 가운데로 옮깁니다. instant면 미끄러지지 않고 바로 옮깁니다. */
    const center = (index: number, instant = false) => {
      const element = elements[index];
      const cell = layout.cells[index];
      if (!element || !cell) return;
      // 목표 자리 기준으로 그 타일이 어디에 있을지
      const position = placeCell(cell, layout, targetX, targetY);
      const { width, height } = stage.getBoundingClientRect();
      // 화면 가운데(열 폭 단위)에서 타일 가운데까지의 차이
      const dx = width / 2 / unit - (position.x + 0.5);
      const dy = height / 2 / unit - (position.y + cell.height / 2);
      if (instant) {
        targetX += dx;
        targetY += dy;
        x = targetX;
        y = targetY;
        render();
      } else nudge(dx, dy);
    };
    centerRef.current = center;

    /** 마우스 휠·트랙패드 */
    const onWheel = (event: WheelEvent) => {
      // 페이지가 스크롤되지 않게 막습니다(그래서 아래에서 passive: false로 겁니다).
      event.preventDefault();
      // deltaMode: 0은 px, 1은 줄, 2는 페이지 단위입니다. 모두 px로 맞춥니다.
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      // Shift를 누르고 세로 휠을 굴리면 가로로 움직입니다.
      const horizontal = event.shiftKey && event.deltaX === 0;
      velocityX = 0;
      velocityY = 0;
      targetX -= ((horizontal ? event.deltaY : event.deltaX) * scale) / unit;
      targetY -= ((horizontal ? 0 : event.deltaY) * scale) / unit;
      wake();
    };

    /** 누르기 시작(마우스·터치·펜 공통) */
    const onPointerDown = (event: PointerEvent) => {
      // 마우스 왼쪽 단추(또는 터치)만
      if (event.button !== 0) return;
      // 이동 버튼을 누른 것이면 끌기로 보지 않습니다.
      if (event.target instanceof Element && event.target.closest("button")) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
      velocityX = 0;
      velocityY = 0;
      suppressClick = false;
    };
    /** 누른 채 움직임 */
    const onPointerMove = (event: PointerEvent) => {
      // 끌기를 시작한 그 포인터일 때만(두 손가락이 섞이지 않게)
      if (!pointer || event.pointerId !== pointer.id) return;
      // 지난번 위치에서 움직인 거리(열 폭 단위)
      const dx = (event.clientX - pointer.x) / unit;
      const dy = (event.clientY - pointer.y) / unit;
      // 지금까지 움직인 총 거리(px). 클릭인지 끌기인지 가리는 데 씁니다.
      pointer.moved += Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (pointer.moved > DRAG_THRESHOLD) {
        suppressClick = true;
        // CSS가 이 속성을 보고 커서 모양을 바꿉니다.
        stage.dataset.dragging = "";
      }
      // 끄는 동안에는 미끄러짐 없이 손가락을 그대로 따라갑니다.
      targetX += dx;
      targetY += dy;
      x = targetX;
      y = targetY;
      // 속도는 이전 값과 이번 값을 반씩 섞어 튀지 않게 합니다. 놓았을 때 이 속도로 미끄러집니다.
      velocityX = velocityX * 0.5 + dx * 0.5;
      velocityY = velocityY * 0.5 + dy * 0.5;
      wake();
    };
    /** 떼거나 취소됨 */
    const onPointerUp = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      pointer = null;
      delete stage.dataset.dragging;
      // 관성으로 계속 움직이게 깨웁니다.
      wake();
    };
    /** 끌고 난 뒤의 클릭은 링크로 가지 않게 막습니다. */
    const onClick = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    /** 방향키 */
    const onKeyDown = (event: KeyboardEvent) => {
      // 방향키가 아니거나 조합 키(Alt+← 뒤로 가기 등)와 함께면 건드리지 않습니다.
      if (!isArrowKey(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const [dx, dy] = ARROWS[event.key];
      nudge(dx * STEP, dy * STEP);
    };
    /** Tab으로 초점을 받은 타일이 화면 밖이거나 가장자리에 걸리면 가운데로 옮깁니다(초점이 보이도록, KWCAG 6.1.2). */
    const onFocusIn = (event: FocusEvent) => {
      const item = event.target instanceof Element ? event.target.closest("li") : null;
      const index = item ? elements.indexOf(item) : -1;
      if (!item || index < 0) return;
      const box = item.getBoundingClientRect();
      const view = stage.getBoundingClientRect();
      // 가장자리에서 이만큼은 안쪽에 있어야 "잘 보인다"고 봅니다.
      const margin = unit * 0.4;
      const inside =
        box.left >= view.left + margin &&
        box.right <= view.right - margin &&
        box.top >= view.top + margin &&
        box.bottom <= view.bottom - margin;
      if (!inside) center(index);
    };
    /** 창 크기가 바뀌면 열 폭을 다시 재고 그립니다. */
    const onResize = () => {
      unit = elements[0]?.offsetWidth || unit;
      viewWidth = stage.clientWidth / unit;
      viewHeight = stage.clientHeight / unit;
      render();
    };

    // 주소의 #유물 이름으로 열면(또는 #만 바꾸면) 그 타일을 가운데에 둡니다(주소 공유).
    const hashIndex = () =>
      tiles.findIndex((tile) => tile.slug === decodeURIComponent(location.hash.slice(1)));
    const onHashChange = () => {
      const index = hashIndex();
      if (index >= 0) center(index);
    };
    // 처음 그리기: #이 있으면 그 타일을 바로 가운데에, 없으면 시작 자리 그대로
    const initialIndex = hashIndex();
    if (initialIndex >= 0) center(initialIndex, true);
    else render();

    // AbortController 하나로 아래 리스너를 한꺼번에 뗍니다. (removeEventListener를 열 번 쓰지 않아도 됩니다)
    const controller = new AbortController();
    const { signal } = controller;
    // preventDefault를 부르려면 passive: false여야 합니다.
    stage.addEventListener("wheel", onWheel, { passive: false, signal });
    stage.addEventListener("pointerdown", onPointerDown, { signal });
    // 움직임과 떼기는 창 전체에서 듣습니다. 끌다가 캔버스 밖으로 나가도 놓치지 않습니다.
    window.addEventListener("pointermove", onPointerMove, { signal });
    window.addEventListener("pointerup", onPointerUp, { signal });
    window.addEventListener("pointercancel", onPointerUp, { signal });
    // capture: true → 링크(자식)보다 먼저 클릭을 받아 막을 수 있습니다.
    stage.addEventListener("click", onClick, { capture: true, signal });
    stage.addEventListener("keydown", onKeyDown, { signal });
    // focusin은 focus와 달리 부모로 올라오므로(버블링) 캔버스 하나에서 모든 타일의 초점을 듣습니다.
    stage.addEventListener("focusin", onFocusIn, { signal });
    window.addEventListener("resize", onResize, { signal });
    window.addEventListener("hashchange", onHashChange, { signal });

    // 정리 함수: 화면을 떠나거나 움직임 설정이 바뀌면 모두 원래대로 돌립니다.
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
      // 우리가 넣은 transform을 지워, CSS가 정한 정적인 배치로 돌아가게 합니다.
      for (const element of elements) element?.style.removeProperty("transform");
      nudgeRef.current = () => {};
      centerRef.current = () => {};
    };
  }, [active, layout, tiles]);

  // 거르기가 바뀌어 "맞는 첫 타일"이 달라지면 그 타일을 가운데로 옮깁니다(캔버스 안에서 찾기).
  // 위 effect보다 아래에 적어야 합니다. effect는 적힌 순서대로 돌므로, 이때는 centerRef가 채워져 있습니다.
  useEffect(() => {
    // 맞는 것이 없으면 그대로 둡니다. 주소에 #유물이 있으면(상세에서 돌아옴) 그 자리가 우선입니다.
    if (!active || firstMatch < 0 || location.hash) return;
    centerRef.current(firstMatch);
  }, [active, firstMatch]);

  return (
    // data-lenis-prevent: 이 안에서는 부드러운 스크롤(Lenis)이 휠을 가로채지 않게 합니다.
    <div ref={stageRef} className={styles.stage} data-lenis-prevent="">
      {/* 거르는 중이라는 안내와 지우기 버튼. 타일이 왜 어두운지, 어떻게 되돌리는지 화면에서 바로 알 수 있게 합니다. */}
      {filtering && (
        <div className={styles.filterBar}>
          {/* role="status": 거르기가 바뀌면 화면 낭독기가 읽어 줍니다. */}
          <p role="status">
            {matchedCount > 0
              ? `${tiles.length}점 가운데 ${matchedCount}점을 비추는 중`
              : "찾는 유물이 없습니다"}
          </p>
          <button type="button" className={styles.filterClear} onClick={() => update(NO_FILTER)}>
            거르기 지우기
          </button>
        </div>
      )}
      {/* 전시 순서가 있는 목록이라 <ol>입니다. */}
      <ol className={styles.list} aria-label={`전시된 유물 ${tiles.length}점`}>
        {tiles.map((tile, index) => {
          const cell = layout.cells[index];
          // tiles와 layout.cells는 길이가 같아 항상 있지만, 타입이 그것을 알도록 확인합니다.
          if (!cell) return null;
          // 서버에서도 계산할 수 있는 "처음 자리". CSS 변수로 넘겨 자바스크립트 없이도 같은 화면을 그립니다.
          const start = placeCell(cell, layout, CANVAS_START_X, 0);
          const priority = isPriority(start);
          const firstView = start.x < FIRST_VIEW.x && start.y < FIRST_VIEW.y;
          return (
            <li
              key={tile.slug}
              // 주소의 #slug로 이 타일을 가리킬 수 있습니다.
              id={tile.slug}
              // ref 콜백: 이 <li>가 만들어지면 목록의 index 자리에 넣어 둡니다(사라지면 null이 들어옵니다).
              ref={(element) => {
                tileRefs.current[index] = element;
              }}
              className={styles.tile}
              // 거르기에 맞지 않는 타일 표시. CSS가 그림을 어둡게 합니다. undefined면 속성을 아예 달지 않습니다.
              // 링크는 그대로 살아 있어, 가리키거나 초점을 주면 다시 밝아지고 이름표도 보입니다.
              data-dim={matched[index] ? undefined : ""}
              style={cssVars({ "--x": start.x, "--y": start.y, "--h": cell.height })}
            >
              {/* draggable={false}: 브라우저의 기본 "링크 끌어다 놓기"가 캔버스 끌기를 방해하지 않게 합니다. */}
              <Link href={`/vault/${tile.slug}`} className={styles.link} draggable={false}>
                {tile.image ? (
                  <SafeImage
                    src={smallSrc(tile.image.src)}
                    alt={tile.image.alt}
                    fill
                    sizes="(min-width: 1024px) 23vw, (min-width: 640px) 31vw, 45vw"
                    // 가운데 타일은 바로, 나머지는 가까워질 때 받습니다.
                    loading={priority ? "eager" : "lazy"}
                    // 가운데는 높게, 첫 화면의 나머지는 보통, 화면 밖은 낮게
                    fetchPriority={priority ? "high" : firstView ? "auto" : "low"}
                    unoptimized={skipsOptimization(tile.image.src)}
                    draggable={false}
                    className={styles.image}
                  />
                ) : (
                  <span className={styles.glyph} aria-hidden="true" lang="en">
                    {tile.glyph}
                  </span>
                )}
                <span className={styles.caption}>
                  <span className={styles.no} lang="en">
                    N°{tile.no}
                  </span>
                  <span className={styles.name}>{tile.name}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      {/* 끌기만으로 되는 기능에 누르는 대안을 둡니다(KWCAG 6.5.1 단일 포인터 입력). */}
      <div className={styles.pad} role="group" aria-label="캔버스 움직이기">
        {PAD_BUTTONS.map(([label, key, symbol]) => (
          <button
            key={key}
            type="button"
            className={styles.padButton}
            // CSS가 이 값을 보고 버튼을 십자 모양으로 놓습니다.
            data-dir={key}
            aria-label={`캔버스 ${label} 보기`}
            onClick={() => nudgeRef.current(ARROWS[key][0] * STEP, ARROWS[key][1] * STEP)}
          >
            <span aria-hidden="true">{symbol}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
