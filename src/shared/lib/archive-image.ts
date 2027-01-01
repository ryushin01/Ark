/** 자료 이미지의 출처 정보입니다. 퍼블릭 도메인이 아니면 저작자와 라이선스를 반드시 표기합니다. */
export type ImageCredit = {
  /** 저작자. 모르면 null */
  artist: string | null;
  /** 라이선스 이름. 예) "Public domain", "CC BY 2.5" */
  license: string;
  /** 라이선스 전문 주소. 퍼블릭 도메인처럼 없을 수 있습니다. */
  licenseUrl: string | null;
  /** 원본 자료 페이지 주소 */
  sourceUrl: string;
};

/** 화면에 보여 줄 이미지 한 장 */
export type ArchiveImage = {
  src: string;
  width: number;
  height: number;
  /** 이미지가 무엇을 보여 주는지 설명하는 대체 텍스트 */
  alt: string;
  credit: ImageCredit;
};

/**
 * 그림만 그리는 곳(콜라주, 목록 썸네일)에 넘기는 최소 정보입니다.
 * `Pick<T, 키>`는 T에서 그 키들만 골라 새 타입을 만듭니다.
 * 서버 컴포넌트가 클라이언트 컴포넌트에 넘기는 값은 모두 글자로 바뀌어(RSC 페이로드) HTML과 함께 전송되므로,
 * 쓰지 않는 출처와 대체 텍스트를 빼면 그만큼 전송량이 줄어듭니다.
 */
export type ThumbImage = Pick<ArchiveImage, "src" | "width" | "height">;

/** ArchiveImage에서 썸네일에 필요한 값만 골라 냅니다. 매개변수 자리에서 바로 구조 분해합니다. */
export const toThumb = ({ src, width, height }: ArchiveImage): ThumbImage => ({
  src,
  width,
  height,
});

/**
 * 대체 텍스트와 함께 보여 주는 자료 이미지(RevealImage)용 정보입니다. 그림마다의 출처는 화면 대신 README의 출처에
 * 모으므로 출처를 빼고 넘깁니다. 출처를 화면에 표기하는 곳(어드민에서 올린 작품 일러스트)만 ArchiveImage를 씁니다.
 */
export type ShownImage = Pick<ArchiveImage, "src" | "width" | "height" | "alt">;

/** ArchiveImage에서 화면 표시에 필요한 값만 골라 냅니다. */
export const toShown = ({ src, width, height, alt }: ArchiveImage): ShownImage => ({
  src,
  width,
  height,
  alt,
});

/**
 * 저작자를 아는 자료인지 알려 줍니다. 비었거나 "Unknown…"으로 시작하면 모르는 것으로 봅니다.
 * 반환 타입 `credit is …`는 타입 가드입니다. true면 그 뒤로 credit.artist를 string으로 다룰 수 있습니다.
 */
export function hasKnownArtist(credit: ImageCredit): credit is ImageCredit & { artist: string } {
  return Boolean(credit.artist) && !/^unknown/i.test(credit.artist ?? "");
}

/** 출처 표기 문구를 만듭니다. 예) "Marie-Lan Nguyen · CC BY 2.5", 저작자를 모르면 "Public domain" */
export function formatCredit(credit: ImageCredit) {
  // 알면 "저작자 · 라이선스", 모르면 라이선스만
  return hasKnownArtist(credit) ? `${credit.artist} · ${credit.license}` : credit.license;
}

/** 저작자 표기 의무가 없는 자료인지. 작은 필름과 콜라주에는 이런 자료만 씁니다(화면에 출처를 적을 자리가 없어서). */
export const isAttributionFree = (image: ArchiveImage) =>
  /^(public domain|cc0|no restrictions)/i.test(image.credit.license);
