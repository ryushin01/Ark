// 그림을 받지 못했는지 지켜봐야 하므로 클라이언트 컴포넌트입니다.
"use client";

// ComponentProps<typeof X>: 컴포넌트 X가 받는 속성의 타입을 그대로 빌려 옵니다.
import { type ComponentProps, useCallback, useState } from "react";
// Next.js의 이미지 컴포넌트. 크기별 파일(srcset), 지연 로딩, 자리 잡기를 알아서 해 줍니다.
import Image from "next/image";

/** 그림을 받지 못했을 때 대신 보여 주는 저장소 안의 흐린 자리 표시 그림(외부 요청 없음) */
export const IMAGE_PLACEHOLDER_SRC = "/images/placeholder.svg";

/** next/image와 똑같은 속성을 받습니다. 쓰는 쪽에서는 Image를 SafeImage로 바꾸기만 하면 됩니다. */
type SafeImageProps = ComponentProps<typeof Image>;

/**
 * 받지 못한 그림을 흐린 자리 표시로 바꾸는 next/image입니다.
 * 어드민에서 올린 그림(Supabase Storage)이나 이미지 최적화가 끊겨도 깨진 그림 아이콘 대신
 * 같은 크기의 자리 표시를 보여 줍니다. 대체 텍스트는 그대로 두어 무엇이 있던 자리인지 알 수 있게 합니다.
 *
 * 실패는 next/image의 onError 대신 img 요소의 error 이벤트로 듣습니다. next/image는 onError를 받으면
 * 하이드레이션 뒤 src를 다시 넣어 아직 받는 중인 그림을 처음부터 다시 받게 해, 첫 화면 LCP가 늦어집니다
 * (비밀 전시실 Lighthouse 성능 0.90 → 0.88). 하이드레이션 전에 이미 실패한 그림은 연결할 때 확인합니다.
 */
export function SafeImage({ src, alt, unoptimized, ...props }: SafeImageProps) {
  // "실패했다(true/false)"가 아니라 "실패한 주소"를 기억합니다.
  // 그래야 src가 다른 그림으로 바뀌었을 때, 상태를 따로 되돌리지 않아도 자동으로 "실패 아님"이 됩니다.
  const [failedSrc, setFailedSrc] = useState<SafeImageProps["src"] | null>(null);
  const failed = failedSrc !== null && failedSrc === src;

  /**
   * ref 콜백: img 요소가 만들어지면 React가 이 함수를 그 요소와 함께 부릅니다.
   * React 19부터는 ref 콜백이 "정리 함수"를 돌려줄 수 있어, 요소가 사라질 때 리스너를 뗄 수 있습니다(useEffect와 같은 방식).
   * useCallback으로 감싼 이유: 함수가 렌더마다 새로 만들어지면 React가 매번 "이전 ref 정리 → 새 ref 연결"을 되풀이합니다.
   * src·failed가 바뀔 때만 새로 만들어 그 낭비를 막습니다.
   */
  const watch = useCallback(
    (image: HTMLImageElement | null) => {
      // 요소가 없거나 이미 자리 표시로 바꿨으면 지켜볼 것이 없습니다.
      if (!image || failed) return;
      const fail = () => setFailedSrc(src);
      // 다 받았다는데(complete) 그림 폭이 0이면 실패한 것입니다. React가 넘겨받기 전에 일어난 실패를 여기서 잡습니다.
      // currentSrc 확인: 아직 받기를 시작하지 않은 지연 로딩 그림을 실패로 오해하지 않기 위해서입니다.
      if (image.complete && image.naturalWidth === 0 && image.currentSrc) fail();
      // 앞으로 일어날 실패를 듣습니다.
      image.addEventListener("error", fail);
      // 정리 함수: 요소가 사라지거나 이 콜백이 새로 만들어질 때 불립니다.
      return () => image.removeEventListener("error", fail);
    },
    [src, failed],
  );

  return (
    <Image
      // 받은 나머지 속성(fill, sizes, className 등)을 그대로 넘깁니다.
      {...props}
      ref={watch}
      alt={alt}
      // 실패했으면 자리 표시 그림으로 바꿉니다.
      src={failed ? IMAGE_PLACEHOLDER_SRC : src}
      // 자리 표시(SVG)는 최적화할 필요가 없습니다.
      unoptimized={failed || unoptimized}
      // 테스트와 CSS가 "대체된 그림"을 찾을 수 있게 표시합니다. undefined면 속성 자체가 붙지 않습니다.
      data-image-fallback={failed ? "" : undefined}
    />
  );
}
