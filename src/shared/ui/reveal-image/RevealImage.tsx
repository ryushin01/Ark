// 화면에 들어왔는지, 그림을 다 받았는지 지켜봐야 하므로 클라이언트 컴포넌트입니다.
"use client";

import { useRef, useState } from "react";

import { cx, type ShownImage, skipsOptimization, useInView } from "@/shared/lib";

import { SafeImage } from "../safe-image";
import styles from "./RevealImage.module.css";

type RevealImageProps = {
  image: ShownImage;
  /** next/image sizes. "이 그림이 화면에서 얼마나 넓게 보이는지"를 알려 줘 알맞은 크기의 파일을 받게 합니다. */
  sizes: string;
  /**
   * natural: 원본 비율 그대로
   * cover: 부모(className으로 크기 지정)를 가득 채웁니다.
   */
  fit?: "natural" | "cover";
  /**
   * 첫 화면에 보이는 이미지면 true (LCP 후보)
   * 지연 로딩을 끄고 먼저 받습니다. (Next.js 16에서 priority는 deprecated)
   */
  eager?: boolean;
  className?: string;
};

/**
 * 화면에 들어오고 이미지가 다 받아지면 위에서 아래로 드러나는 자료 이미지입니다.
 * 그림마다의 저작자·라이선스는 화면 대신 README의 출처에 모읍니다(바닥글의 '자료 출처').
 */
export function RevealImage({
  image,
  sizes,
  fit = "natural",
  eager = false,
  className,
}: RevealImageProps) {
  const ref = useRef<HTMLElement>(null);
  // 화면 아래쪽 5%를 뺀 영역에 들어오면 true
  const isInView = useInView(ref, { rootMargin: "0px 0px -5% 0px" });
  // 그림을 다 받았는지(또는 받기에 실패했는지)
  const [isLoaded, setIsLoaded] = useState(false);
  // 두 조건이 모두 참일 때만 드러냅니다. 다른 상태에서 계산할 수 있는 값은 state로 따로 두지 않습니다.
  const isShown = isInView && isLoaded;
  /** 받기가 끝나면(성공이든 실패든) 드러낼 수 있게 표시합니다. 실패해도 자리 표시 그림이 보여야 합니다. */
  const markLoaded = () => setIsLoaded(true);

  return (
    <figure
      ref={ref}
      className={cx(styles.figure, styles[fit], isShown && styles.shown, className)}
      // 첫 화면의 그림은 React가 넘겨받기 전에 EarlyReveal 스크립트가 다 받는 대로 드러냅니다(data-revealed).
      data-reveal="image"
      suppressHydrationWarning
    >
      <SafeImage
        src={image.src}
        // 목록에 있는 그림은 이미지 최적화를 거치지 않고 정적 파일을 그대로 받습니다.
        unoptimized={skipsOptimization(image.src)}
        alt={image.alt}
        // cover면 부모를 가득 채우고(fill), natural이면 원본 크기를 알려 줘 자리를 미리 잡습니다(레이아웃 밀림 방지).
        // 조건에 따라 서로 다른 속성 묶음을 펼쳐 넣습니다.
        {...(fit === "cover" ? { fill: true } : { width: image.width, height: image.height })}
        sizes={sizes}
        // 첫 화면 그림은 바로, 나머지는 가까워질 때 받습니다.
        loading={eager ? "eager" : "lazy"}
        // 첫 화면 그림은 다른 자원보다 먼저 받게 합니다.
        fetchPriority={eager ? "high" : "auto"}
        className={styles.image}
        onLoad={markLoaded}
        onError={markLoaded}
      />
    </figure>
  );
}
