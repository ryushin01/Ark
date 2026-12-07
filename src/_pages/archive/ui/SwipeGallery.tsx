// 스크롤 위치를 읽고 버튼으로 넘기므로 클라이언트 컴포넌트입니다.
"use client";

import { useEffect, useRef, useState } from "react";

import { type ArchiveImage, isMotionOff } from "@/shared/lib";
import { CreditLine } from "@/shared/ui";
import { SafeImage } from "@/shared/ui/safe-image";

import styles from "./SwipeGallery.module.css";

type SwipeGalleryProps = {
  /** 갤러리 이름. 화면 낭독기가 "○○ 이미지, 캐러셀"로 읽습니다. */
  label: string;
  images: ArchiveImage[];
};

/**
 * 손가락으로 밀어 넘기는 이미지 갤러리입니다. 넘기는 동작 자체는 CSS(scroll-snap)가 하고,
 * 자바스크립트는 "지금 몇 번째인지"를 읽고 버튼으로 옮기는 일만 합니다.
 * - 터치: 좌우로 밀기 / 마우스·키보드: 이전·다음 버튼 (KWCAG 6.5.1 단일 포인터 입력: 밀기만으로 되는 기능에는 누르는 대안을 둡니다)
 * - 이미지가 없으면 자리표시 슬라이드 하나를 보여 줍니다.
 */
export function SwipeGallery({ label, images }: SwipeGalleryProps) {
  // 가로로 스크롤되는 목록(<ul>)
  const trackRef = useRef<HTMLUListElement>(null);
  // 지금 보이는 슬라이드의 순서(0부터)
  const [current, setCurrent] = useState(0);
  // 슬라이드 수. 이미지가 없어도 자리표시 한 장이 있으므로 최소 1입니다.
  const total = Math.max(images.length, 1);

  // 스크롤 위치를 보고 지금 순서를 맞춥니다.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      // 스크롤한 거리 ÷ 한 장의 너비 = 몇 번째 장인지. 0으로 나누지 않게 최소 1로 둡니다.
      const index = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      // 범위(0 ~ 마지막) 안에 가둡니다. 값이 같으면 React가 다시 그리지 않습니다.
      setCurrent(Math.min(total - 1, Math.max(0, index)));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
    // 슬라이드 수가 바뀌면 범위가 달라지므로 다시 겁니다.
  }, [total]);

  /** index번째 슬라이드로 옮깁니다. */
  const goTo = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({
      left: index * track.clientWidth,
      // 움직임을 껐으면 미끄러지지 않고 바로 옮깁니다. 누를 때 한 번만 알면 되므로 훅 대신 함수로 읽습니다.
      behavior: isMotionOff() ? "auto" : "smooth",
    });
  };

  return (
    <section
      className={styles.gallery}
      // 화면 낭독기가 "구역" 대신 "캐러셀"이라고 읽게 합니다.
      aria-roledescription="캐러셀"
      aria-label={`${label} 이미지`}
    >
      <ul ref={trackRef} className={styles.track}>
        {images.length === 0 ? (
          <li className={styles.slide} aria-roledescription="슬라이드" aria-label="1 / 1">
            <div className={styles.placeholder}>
              <p>이미지 준비 중</p>
              <p className={styles.placeholderNote}>
                작품 이미지는 저작권을 확인한 뒤 출처와 함께 등록합니다.
              </p>
            </div>
          </li>
        ) : (
          images.map((image, index) => (
            <li
              key={image.src}
              className={styles.slide}
              aria-roledescription="슬라이드"
              // 예) "2 / 5"
              aria-label={`${index + 1} / ${images.length}`}
            >
              <figure className={styles.figure}>
                <div className={styles.media}>
                  <SafeImage
                    src={image.src}
                    // 작품 이미지는 내용이므로 대체 텍스트를 넣습니다.
                    alt={image.alt}
                    fill
                    sizes="(min-width: 768px) 60vw, 100vw"
                    className={styles.image}
                  />
                </div>
                {/* 저작권자가 있는 그림이라 화면에 출처를 적습니다. */}
                <figcaption className={styles.credit}>
                  <CreditLine credit={image.credit} />
                </figcaption>
              </figure>
            </li>
          ))
        )}
      </ul>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.button}
          onClick={() => goTo(current - 1)}
          // 첫 장에서는 "이전"을 누를 수 없게 합니다.
          disabled={current === 0}
        >
          <span aria-hidden="true">←</span> 이전 이미지
        </button>
        {/* role="status": 넘길 때마다 "2 / 5"를 화면 낭독기가 읽어 줍니다. */}
        <p className={styles.counter} role="status">
          {current + 1} / {total}
        </p>
        <button
          type="button"
          className={styles.button}
          onClick={() => goTo(current + 1)}
          disabled={current >= total - 1}
        >
          다음 이미지 <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
