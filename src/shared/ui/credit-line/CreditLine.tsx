import { hasKnownArtist, type ImageCredit } from "@/shared/lib";

import { VisuallyHidden } from "../visually-hidden";

/**
 * 이미지 출처 표기: 저작자 · 라이선스(전문 링크) · 원본 링크
 * CC 라이선스의 권장 표기(저작자, 출처, 라이선스)를 따릅니다. 저작자를 모르면 빼고, 라이선스 주소가 없으면 글자만 씁니다.
 */
export function CreditLine({
  credit,
  linkClassName,
}: {
  credit: ImageCredit;
  /** 링크에 줄 클래스. 쓰는 화면마다 링크 모양이 달라 밖에서 받습니다. */
  linkClassName?: string;
}) {
  return (
    // 감싸는 요소 없이 글자와 링크만 돌려줍니다. 부모(<p>, <figcaption>)가 문단을 정합니다.
    <>
      {/* 저작자를 알 때만 "이름 · "을 앞에 붙입니다. */}
      {hasKnownArtist(credit) && <>{credit.artist} · </>}
      {/* 삼항 연산자: 라이선스 전문 주소가 있으면 링크로, 없으면 글자로 */}
      {credit.licenseUrl ? (
        <a href={credit.licenseUrl} className={linkClassName}>
          {/* 보이는 글자는 "CC BY 2.5"뿐이지만, 화면 낭독기에는 "CC BY 2.5 라이선스 전문"으로 읽힙니다. */}
          {credit.license} <VisuallyHidden>라이선스 전문</VisuallyHidden>
        </a>
      ) : (
        credit.license
      )}
      {/* JSX에서 앞뒤 공백을 지키려면 글자로 감싸 줍니다. */}
      {" · "}
      <a href={credit.sourceUrl} className={linkClassName}>
        원본 <VisuallyHidden>출처</VisuallyHidden>
      </a>
    </>
  );
}
